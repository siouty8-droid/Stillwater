# STILLWATER — Plan d'Architecture & Roadmap

## Vision
**STILLWATER** est un jeu d'horreur liminal, d'audit d'anomalies et de speedrun 100% procédural (WebGL / Babylon.js 9 / TypeScript strict / Vite 8 / WebAudio / Recast-Detour), sans aucun asset externe.

## Phases de réalisation
1. **Phase 1 — Fondation & Pipeline** : configuration Vite/TS, noyau (`core/`), physique (`physics/`), moteur de rendu (`render/` : textures Web Worker, `BakedLightPlugin`, `WaterPlugin` avec caustiques/rides, `PostFx` VHS + sous-marin + dissolution, `ZoneCulling`, `DynamicResolution`).
2. **Phase 2 — Monde & 3 Strates** : `LayoutGrid`, générateurs des 3 Strates (*Strate I : Les Bassins*, *Strate II : L'Annexe Humide*, *Strate III : Le Réservoir*), `LightBaker` voxel avec rebonds indirects, `WaterSystem`, `AudioEngine` (réverbération à convolution + filtre passe-bas sous-marin), `Player` + `BreathReserve` + `Camcorder`.
3. **Phase 3 — Cœur Gameplay** : 4 familles d'anomalies (20 types distincts), `AnomalyScanner` (diagnostic EMF, purge avec `HoldRing`, faux positifs avec résonance), pompes de vidange, vannes de pression, disjoncteurs, 4 bandes magnétiques, Anomalie #0, cachettes, et 6 Easter Eggs secrets.
4. **Phase 4 — IA des Entités** : Recast/Detour (`Navigation.ts`), *Le Sillage* (`RippleEntity`), *L'Écho* (`EchoEntity`), *La Colonne Nulle* (`ColumnEntity`), événement hydraulique *La Déferlante* (`UndertowEvent`), `WetTracks`, modèles et animations procédurales.
5. **Phase 5 — Cinématiques (10–15s), 5 Fins & Badges Toast** : `Director` Catmull-Rom, 3 intros dédiées, 5 fins complètes + épilogues, 32 badges persistants (`Achievements.ts`), icônes SVG procédurales (`BadgeIcons.ts`), et `BadgeToast.ts` (notifications temps réel style Roblox avec file d'attente et carillon aquatique).
6. **Phase 6 — Meta Speedrun, UI complète & Audit Qualité** : MainMenu avec fond 3D Poolrooms animé, Codex des Anomalies, Galerie de Badges, Progression/Cosmétiques, Options/KeyBindings AZERTY/QWERTY, LiveSplits, GhostRunner, SeedBoard, Modifiers, Autopilot anti-softlock et vérification `npm run build`.
