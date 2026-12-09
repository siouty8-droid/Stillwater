import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { AiSystem } from "../ai/AiSystem";
import { SoundDirector } from "../audio/SoundDirector";
import { Autopilot } from "../autopilot/Autopilot";
import { CinemaOverlay } from "../cinema/CinemaOverlay";
import { Director } from "../cinema/Director";
import { buildEndingScript } from "../cinema/endingScripts";
import { buildIntroScript } from "../cinema/introScripts";
import { CONFIG, DIFFICULTIES } from "../config";
import type { GameplayContext } from "../gameplay/Context";
import { Gameplay } from "../gameplay/Gameplay";
import { SpawnPlanner } from "../gameplay/SpawnPlanner";
import { Player } from "../player/Player";
import { GhostRunner } from "../render/GhostRunner";
import { Renderer } from "../render/Renderer";
import { WaterGlobals } from "../render/WaterPlugin";
import { AchievementsStore } from "../run/Achievements";
import { CodexStore } from "../run/Codex";
import { CosmeticsStore } from "../run/Cosmetics";
import { EndingsTracker } from "../run/Endings";
import { GhostStore } from "../run/Ghosts";
import { RunHistory } from "../run/History";
import { resolveModifiers } from "../run/Modifiers";
import { ProgressionStore } from "../run/Progression";
import { RecordsStore } from "../run/Records";
import { RunManager } from "../run/RunManager";
import { SeedBoard } from "../run/SeedBoard";
import { BadgeToast } from "../ui/BadgeToast";
import { BrightnessScreen } from "../ui/BrightnessScreen";
import { CodexScreen } from "../ui/CodexScreen";
import { CustomizeScreen } from "../ui/CustomizeScreen";
import { FpsCounter } from "../ui/FpsCounter";
import { GameOverlays } from "../ui/GameOverlays";
import { HUD } from "../ui/HUD";
import { LoadingScreen } from "../ui/LoadingScreen";
import { MainMenu } from "../ui/MainMenu";
import { MenuBackground } from "../ui/MenuBackground";
import { OptionsMenu } from "../ui/OptionsMenu";
import { PauseMenu } from "../ui/PauseMenu";
import { ProgressionScreen } from "../ui/ProgressionScreen";
import { RecordsMenu } from "../ui/RecordsMenu";
import { ResultsScreen } from "../ui/ResultsScreen";
import { RunMap } from "../ui/RunMap";
import { World } from "../world/World";
import { attachDebugWindow } from "./Debug";
import { EventBus, type EndingId } from "./Events";
import { Input } from "./Input";
import { KeyBindings } from "./KeyBindings";
import { MapChoice } from "./MapChoice";
import { isDreamSeed, Rng } from "./Rng";
import { Settings } from "./Settings";

type AppState = "menu" | "loading" | "intro" | "playing" | "paused" | "ending" | "results";

interface ActiveRun {
  world: World;
  player: Player;
  gameplay: Gameplay;
  ai: AiSystem;
  director: Director;
  ghostRunner: GhostRunner;
  unsubs: Array<() => void>;
}

/**
 * Orchestrateur racine de STILLWATER :
 * gère la boucle de rendu 60 FPS, les transitions Menu 3D <-> Chargement <-> Intro <-> Jeu <-> Fins <-> Résultats.
 */
export class App {
  private readonly renderer: Renderer;
  private readonly events = new EventBus();
  private readonly settings = new Settings();
  private readonly bindings = new KeyBindings();
  private readonly input: Input;
  private readonly choice = new MapChoice();
  private readonly sound: SoundDirector;

  private readonly progression = new ProgressionStore();
  private readonly achievements: AchievementsStore;
  private readonly endings = new EndingsTracker();
  private readonly records = new RecordsStore();
  private readonly ghosts = new GhostStore();
  private readonly history = new RunHistory();
  private readonly seedBoard = new SeedBoard();
  private readonly codex = new CodexStore();
  private readonly cosmetics = new CosmeticsStore();
  private readonly runManager: RunManager;

  private readonly uiRoot: HTMLElement;
  private readonly menuBg = new MenuBackground();
  private readonly loading: LoadingScreen;
  private readonly hud: HUD;
  private readonly runMap: RunMap;
  private readonly gameOverlays: GameOverlays;
  private readonly cinemaOverlay: CinemaOverlay;
  private readonly fpsCounter: FpsCounter;
  private readonly mainMenu: MainMenu;
  private readonly pauseMenu: PauseMenu;
  private readonly optionsMenu: OptionsMenu;
  private readonly resultsScreen: ResultsScreen;
  private readonly progressionScreen: ProgressionScreen;
  private readonly codexScreen: CodexScreen;
  private readonly recordsMenu: RecordsMenu;
  private readonly customizeScreen: CustomizeScreen;
  private readonly brightnessScreen: BrightnessScreen;
  private readonly autopilot = new Autopilot();

  private state: AppState = "menu";
  private run: ActiveRun | null = null;
  private restartHold = 0;
  private lastTime = performance.now();

  constructor(canvas: HTMLCanvasElement, uiRoot: HTMLElement) {
    this.uiRoot = uiRoot;
    this.renderer = new Renderer(canvas);
    this.input = new Input(canvas, this.bindings);
    this.sound = new SoundDirector(this.events);
    this.sound.applySettings(this.settings.data);

    this.achievements = new AchievementsStore(this.events, this.progression);
    this.runManager = new RunManager(
      this.events,
      this.achievements,
      this.endings,
      this.progression,
      this.records,
      this.ghosts,
      this.history,
      this.seedBoard,
      this.codex,
    );

    // Composants UI permanents (BadgeToast toujours actif par-dessus jeu et menus)
    new BadgeToast(this.uiRoot, this.events);
    this.fpsCounter = new FpsCounter(this.uiRoot);
    this.loading = new LoadingScreen(this.uiRoot);
    this.hud = new HUD(this.uiRoot, this.events);
    this.runMap = new RunMap(this.uiRoot);
    this.gameOverlays = new GameOverlays(this.uiRoot);
    this.cinemaOverlay = new CinemaOverlay(this.uiRoot, this.sound);

    this.optionsMenu = new OptionsMenu(this.uiRoot, this.settings, this.bindings);
    this.progressionScreen = new ProgressionScreen(this.uiRoot, this.progression, this.achievements, this.endings);
    this.codexScreen = new CodexScreen(this.uiRoot, this.codex);
    this.recordsMenu = new RecordsMenu(this.uiRoot, this.records, this.seedBoard, this.history);
    this.customizeScreen = new CustomizeScreen(this.uiRoot, this.cosmetics, this.progression, this.achievements);
    this.brightnessScreen = new BrightnessScreen(this.uiRoot, this.settings);

    this.mainMenu = new MainMenu(
      this.uiRoot,
      this.choice,
      this.progression,
      this.achievements,
      this.endings,
      {
        onStartRun: () => void this.startRun(false),
        onOpenProgression: () => this.progressionScreen.show(),
        onOpenCodex: () => this.codexScreen.show(),
        onOpenRecords: () => this.recordsMenu.show(),
        onOpenCustomize: () => this.customizeScreen.show(),
        onOpenOptions: () => this.optionsMenu.show(() => this.applySettingsLive()),
      },
    );

    this.pauseMenu = new PauseMenu(this.uiRoot, {
      onResume: () => this.resumeGame(),
      onRestart: () => void this.startRun(true),
      onOptions: () => {
        this.pauseMenu.hide();
        this.optionsMenu.show(() => {
          this.applySettingsLive();
          if (this.state === "paused") this.pauseMenu.show();
        });
      },
      onQuit: () => void this.returnToMenu(),
    });

    this.resultsScreen = new ResultsScreen(this.uiRoot, {
      onReplaySameSeed: () => void this.startRun(true),
      onNewSeed: () => void this.startRun(false),
      onMainMenu: () => void this.returnToMenu(),
    });

    this.settings.onChange(() => this.applySettingsLive());
    this.applySettingsLive();

    this.input.setPointerLockHandler((locked) => {
      if (this.state === "playing" && !locked && !this.runMap.visible && !this.gameOverlays.codeOpen) {
        this.gameOverlays.setLockPrompt(true);
      } else {
        this.gameOverlays.setLockPrompt(false);
      }
    });

    canvas.addEventListener("click", () => {
      if (this.state === "playing" && !this.runMap.visible && !this.gameOverlays.codeOpen && !this.input.isPointerLocked) {
        this.sound.engine.unlock();
        this.input.requestPointerLock();
      }
    });

    attachDebugWindow({
      getState: () => ({
        state: this.state,
        hasRun: Boolean(this.run),
        runTime: this.runManager.timer.elapsed,
        purged: this.run?.gameplay.anomalies.purgedCount ?? 0,
        totalAnomalies: this.run?.gameplay.anomalies.totalRequired ?? 0,
        playerPos: this.run ? [this.run.player.position.x, this.run.player.position.y, this.run.player.position.z] : null,
        entitiesCount: this.run?.ai.entities.length ?? 0,
        audit: this.autopilot.lastAudit,
      }),
      triggerEnding: (e: EndingId) => this.handleEnding(e),
      auditSeed: () => (this.run ? this.autopilot.audit(this.run.gameplay, this.run.ai) : null),
      toggleAutopilot: () => (this.run ? this.autopilot.toggle(this.run.gameplay, this.run.ai) : false),
      unlockBadge: (id: string) => this.achievements.unlock(id),
      teleportToAnomaly: (idx = 0) => {
        if (!this.run) return false;
        const a = this.run.gameplay.anomalies.list.filter((x) => !x.purged && !x.type.isTrap && !x.type.isZero)[idx];
        if (!a) return false;
        const pos = a.pos.add(new Vector3(0, 0, -1.8));
        pos.y = Math.max(0, a.pos.y - 0.8);
        this.run.player.teleport(pos, 0);
        return true;
      },
      unlockAllStrata: () => {
        this.progression.addXp(80000);
        this.mainMenu.render();
      },
    });

    this.renderer.engine.runRenderLoop(() => {
      try {
        this.tick();
      } catch (err) {
        console.error("[STILLWATER] Erreur dans la boucle de rendu :", err);
      }
    });
    void this.bootMenu();
  }

  private async bootMenu(): Promise<void> {
    this.state = "menu";
    const scene = this.renderer.createFreshScene();
    await this.menuBg.build(scene);
    this.mainMenu.show();

    if (!this.settings.data.brightnessCalibrated) {
      this.brightnessScreen.show(() => {
        this.applySettingsLive();
      });
    }
  }

  private applySettingsLive(): void {
    const s = this.settings.data;
    this.sound.applySettings(s);
    this.renderer.dynamicRes.enabled = s.dynamicResolution;
    this.renderer.postFx.brightness = s.brightness;
    this.renderer.postFx.filterMode = this.cosmetics.getFilterMode();
    this.fpsCounter.setVisible(s.showFps);
    this.hud.splits.setVisible(s.showSplits && this.state === "playing");
    this.hud.camOverlay.setStyle(this.cosmetics.getHudColor(), this.cosmetics.getCharm());
    const l = s.keyboardLayout;
    const k = (act: Parameters<KeyBindings["primaryLabel"]>[0]) => this.bindings.primaryLabel(act, l);
    this.hud.updateControlsHint(
      `[${k("flashlight")}] Lampe · [${k("camcorder")}] Viseur VHS · [${k("interact")}] Purger/Interagir · [${k("flash")}] Flash · [${k("lookBehind")}] Arrière · [${k("journal")}] Carnet · [${k("restart")}] Relancer`,
    );
    if (this.run) {
      this.run.ghostRunner.setVisible(s.showGhost);
    }
  }

  private disposeCurrentRun(): void {
    if (!this.run) return;
    for (const u of this.run.unsubs) u();
    this.run.ghostRunner.dispose();
    this.run.ai.dispose();
    this.run.gameplay.dispose();
    this.run.player.dispose();
    this.run.world.dispose();
    this.run = null;
    this.runManager.cleanupListeners();
    this.sound.stopRunAudio();
    this.hud.setVisible(false);
    this.runMap.hide();
    this.pauseMenu.hide();
    this.gameOverlays.setLockPrompt(false);
    this.cinemaOverlay.hide();
    this.autopilot.active = false;
  }

  async returnToMenu(): Promise<void> {
    this.input.exitPointerLock();
    this.disposeCurrentRun();
    this.resultsScreen.hide();
    this.state = "menu";
    const scene = this.renderer.createFreshScene();
    await this.menuBg.build(scene);
    this.mainMenu.show();
  }

  async startRun(keepSeed: boolean): Promise<void> {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    this.sound.engine.unlock();
    this.input.exitPointerLock();
    this.input.clearAll();
    this.mainMenu.hide();
    this.pauseMenu.hide();
    this.resultsScreen.hide();
    this.menuBg.dispose();
    this.disposeCurrentRun();

    this.state = "loading";
    const seed = keepSeed ? this.choice.setup.seed : this.choice.rerollSeedIfRandom();
    const stratum = this.choice.setup.stratum;
    const diff = DIFFICULTIES[this.choice.setup.difficulty];
    const mods = resolveModifiers(this.choice.setup.modifiers);
    const dreamSeed = isDreamSeed(seed);
    const limitSec = mods.expressTimer ? 360 : diff.timeLimit;

    this.loading.show("Initialisation de la scène WebGL...", 14);
    const scene = this.renderer.createFreshScene();
    WaterGlobals.reset();
    this.renderer.lightAnimator.reset();

    const rng = new Rng(`${stratum}:${seed}`);
    this.loading.show("Génération procédurale de la Strate & textures PBR...", 38);
    const world = await World.build(scene, stratum, rng.fork("world"), dreamSeed, this.renderer.zoneCulling);

    this.renderer.atmosphere.apply(scene, stratum, dreamSeed, mods.blackout);

    const spawnPoi = world.grid.layout.pois.find((p) => p.kind === "player_spawn");
    const spawnPos = spawnPoi ? new Vector3(spawnPoi.x, spawnPoi.y, spawnPoi.z) : new Vector3(34, 0, 8);
    const player = new Player(scene, spawnPos, spawnPoi?.yaw ?? 0, this.events, this.sound);
    player.camcorder.configure(diff.flashCooldown, diff.batteryDrainMul * (mods.lowBattery ? 2.0 : 1.0));

    this.renderer.postFx.attach(player.rig.camera, this.renderer.engine);
    this.applySettingsLive();

    const resetCode = SpawnPlanner.generateResetCode(rng.fork("code"));
    const ctx: GameplayContext = {
      scene,
      world,
      player,
      events: this.events,
      sound: this.sound,
      postFx: this.renderer.postFx,
      lightAnimator: this.renderer.lightAnimator,
      rng: rng.fork("gameplay"),
      stratum,
      seed,
      dreamSeed,
      difficulty: diff,
      modifiers: mods,
      resetCode,
    };

    this.loading.show("Placement des anomalies, pompes, vannes & secrets...", 64);
    const gameplay = new Gameplay(ctx, () => this.runManager.timer.elapsed);

    gameplay.exits.setCodePadHandler((expectedCode, onSuccess) => {
      this.input.exitPointerLock();
      player.controlEnabled = false;
      this.gameOverlays.openCodePad(
        expectedCode,
        () => {
          onSuccess();
          player.controlEnabled = true;
          this.input.requestPointerLock();
        },
        () => {
          player.controlEnabled = true;
          this.input.requestPointerLock();
        },
      );
    });

    this.loading.show("Construction du maillage de navigation Recast/Detour...", 84);
    const ai = new AiSystem(gameplay);
    await ai.init();

    // Audit automatique anti-softlock
    this.autopilot.audit(gameplay, ai);

    // Chargement du Ghost PB si présent
    const ghostRunner = new GhostRunner();
    const savedGhost = this.ghosts.get(stratum, diff.id);
    if (savedGhost) {
      ghostRunner.load(scene, savedGhost.samples);
      ghostRunner.setVisible(this.settings.data.showGhost);
    }

    const pb = this.records.get(stratum, diff.id);
    this.hud.splits.reset(pb?.splits ?? [], this.settings.data.showSplits);

    const director = new Director(this.cinemaOverlay, player);

    const unsubs: Array<() => void> = [
      this.events.on("exit:triggered", ({ ending }) => this.handleEnding(ending)),
      this.events.on("player:killed", ({ killer, reason }) => this.handleLoss(killer, reason)),
      this.events.on("player:submerged", ({ submerged }) => {
        this.renderer.atmosphere.setUnderwater(scene, submerged, stratum === "reservoir");
      }),
      this.events.on("split:recorded", ({ label }) => {
        this.hud.splits.addSplit(label, this.runManager.timer.elapsed);
      }),
    ];

    this.run = { world, player, gameplay, ai, director, ghostRunner, unsubs };
    this.runManager.beginRun(stratum, diff.id, seed, this.choice.setup.modifiers, limitSec, gameplay.anomalies.totalRequired);
    this.sound.startRunAudio(stratum, dreamSeed);

    this.loading.show("Démarrage du caméscope...", 100);
    await new Promise((r) => setTimeout(r, 80));
    this.loading.hide();

    // Lancer la cinématique d'intro (10-12s), puis démarrer le chrono à la frame exacte de fin d'intro
    this.state = "intro";
    const skipLbl = this.bindings.primaryLabel("skip", this.settings.data.keyboardLayout);
    director.play(
      buildIntroScript(ctx, director),
      () => {
        if (this.state !== "intro") return;
        this.state = "playing";
        this.hud.setVisible(true);
        this.hud.splits.setVisible(this.settings.data.showSplits);
        this.runManager.timer.start();
        this.input.requestPointerLock();
      },
      skipLbl,
      this.settings.data.subtitles,
    );
  }

  private handleEnding(ending: EndingId): void {
    if (!this.run || (this.state !== "playing" && this.state !== "paused")) return;
    this.state = "ending";
    this.runManager.timer.stop();
    this.hud.setVisible(false);
    this.runMap.hide();
    this.pauseMenu.hide();
    this.input.exitPointerLock();

    const summary = this.runManager.finishWin(ending, this.run.gameplay.ctx.difficulty.xpMul);
    const skipLbl = this.bindings.primaryLabel("skip", this.settings.data.keyboardLayout);
    this.run.director.play(
      buildEndingScript(ending, this.run.gameplay.ctx, this.run.director),
      () => {
        this.state = "results";
        this.resultsScreen.show(summary);
      },
      skipLbl,
      this.settings.data.subtitles,
    );
  }

  private handleLoss(killer: string, reason: string): void {
    if (!this.run || this.state !== "playing") return;
    this.state = "results";
    this.input.exitPointerLock();
    this.hud.setVisible(false);
    this.runMap.hide();
    const summary = this.runManager.finishLoss(killer, reason);
    this.resultsScreen.show(summary);
  }

  private pauseGame(): void {
    if (this.state !== "playing" || !this.run) return;
    this.state = "paused";
    this.run.player.controlEnabled = false;
    this.runMap.hide();
    this.input.exitPointerLock();
    this.pauseMenu.show();
  }

  private resumeGame(): void {
    if (this.state !== "paused" || !this.run) return;
    this.state = "playing";
    this.pauseMenu.hide();
    this.run.player.controlEnabled = true;
    this.input.suppressInput(100);
    this.input.requestPointerLock();
  }

  private tick(): void {
    const now = performance.now();
    const rawDt = Math.max(0.001, (now - this.lastTime) / 1000);
    const dt = Math.min(0.05, rawDt);
    this.lastTime = now;

    this.renderer.dynamicRes.update(dt);
    this.fpsCounter.update(dt, this.renderer.dynamicRes.currentScale);

    if (this.state === "loading") {
      this.input.endFrame();
      return;
    }

    if (this.state === "menu") {
      this.menuBg.update(dt);
      this.renderer.renderSafe();
      this.input.endFrame();
      return;
    }

    const r = this.run;
    if (!r) {
      this.renderer.renderSafe();
      this.input.endFrame();
      return;
    }

    const s = this.settings.data;
    const critical = this.runManager.timer.elapsed >= r.gameplay.ctx.difficulty.criticalAt;
    this.renderer.lightAnimator.update(dt, critical, r.gameplay.ctx.modifiers.blackout);
    this.renderer.postFx.update(dt);

    // Décroissance naturelle de la distorsion VHS
    const targetVhs = r.player.camcorder.vhsActive ? 0.48 + s.vhsIntensity * 0.45 : s.vhsIntensity * 0.14;
    this.renderer.postFx.vhsAmount += (targetVhs - this.renderer.postFx.vhsAmount) * Math.min(1, dt * 8);
    const jamDist = r.player.camcorder.jamTimer > 0 ? 0.82 : 0;
    this.renderer.postFx.distortion = Math.max(jamDist, this.renderer.postFx.distortion - dt * 1.4);
    this.renderer.postFx.underwater += ((r.player.submerged ? 1 : 0) - this.renderer.postFx.underwater) * Math.min(1, dt * 7);

    if (this.state === "intro" || this.state === "ending") {
      r.director.update(dt, this.input, rawDt);
      r.gameplay.water.update(dt);
    } else if (this.state === "playing") {
      // Pause via Échap/P
      if (this.input.wasPressed("pause") && !this.gameOverlays.codeOpen) {
        if (this.runMap.visible) {
          this.runMap.hide();
          r.player.controlEnabled = true;
          this.input.requestPointerLock();
        } else {
          this.pauseGame();
        }
      }

      // Carnet / Codex de run via Tab
      if (this.input.wasPressed("journal") && !this.gameOverlays.codeOpen) {
        this.runMap.toggle(r.gameplay);
        if (this.runMap.visible) {
          r.player.controlEnabled = false;
          this.input.exitPointerLock();
        } else {
          r.player.controlEnabled = true;
          this.input.requestPointerLock();
        }
      }

      // Relance rapide (maintenir R 0.5s)
      if (this.input.isDown("restart") && !this.gameOverlays.codeOpen) {
        this.restartHold += Math.min(0.25, rawDt);
        if (this.restartHold >= CONFIG.input.restartHold) {
          this.restartHold = 0;
          void this.startRun(true);
          this.input.endFrame();
          return;
        }
      } else {
        this.restartHold = 0;
      }

      // Chrono (confinement verrouillé si temps écoulé)
      const timedOut = this.runManager.timer.update(dt);
      if (timedOut) {
        this.handleLoss("Confinement", "Le délai imparti est écoulé — la Strate s'est verrouillée définitivement.");
      } else {
        this.autopilot.update(dt, r.gameplay, r.ai);
        r.player.update(dt, this.input, s, r.world.collision, (x, y, z) => r.gameplay.water.sampleAt(x, y, z));
        r.gameplay.update(dt, this.input);
        r.ai.update(dt);
        r.ghostRunner.update(this.runManager.timer.elapsed);
        this.renderer.zoneCulling.update(r.player.position);

        this.runManager.recordFrame(
          dt,
          r.player.position.x,
          r.player.position.y,
          r.player.position.z,
          r.player.rig.yaw,
          r.player.submerged,
          r.gameplay.water.allDrained,
        );

        this.hud.update(
          dt,
          r.gameplay,
          this.runManager.timer.elapsed,
          this.runManager.timer.limitSec,
          r.ai.undertow.statusText,
          this.restartHold / CONFIG.input.restartHold,
          this.bindings.primaryLabel("interact", s.keyboardLayout),
        );
      }
    } else if (this.state === "paused") {
      if (this.input.wasPressed("pause")) {
        this.resumeGame();
      }
    }

    this.renderer.renderSafe();
    this.input.endFrame();
  }
}
