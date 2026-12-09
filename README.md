# STILLWATER

Jeu d'horreur liminal, d'audit d'anomalies et de speedrun 100% procédural développé en **Babylon.js 9**, **TypeScript strict**, **Vite 8**, **Recast/Detour** et **WebAudio pur** — zéro asset externe (ni `.glb`, ni `.png`, ni `.mp3`, ni police externe).

## Lancement

```bash
npm install
npm run dev
```

Validation TypeScript & build de production :

```bash
npm run typecheck
npm run build
```

## Concept & Mécaniques

- **Caméscope-Scanner VHS / EMF** (`F` lampe, `Clic D` / `V` viseur VHS, `E` / `Clic G` maintenir pour purger, `A` surcharge Flash) :
  - **Vraie anomalie purgée** : stabilisation, split speedrun, +XP.
  - **Faux positif** : Résonance sonore attirant les entités, -25% batterie, brouillage VHS 3s.
  - **Pièges de L'Écho** : repérables au **double-pic irrégulier** sur l'oscilloscope EMF — ne pas purger ! Couper la lampe et détourner le regard 2 secondes (ou utiliser le Flash).
- **3 Strates procédurales par Seed** :
  1. **Strate I — Les Bassins** (*Poolrooms*)
  2. **Strate II — L'Annexe Humide** (*Maintenance & Backrooms inondées*, débloquée Niveau 10 ou 2 fins)
  3. **Strate III — Le Réservoir** (*Brutalisme & Eau Noire*, débloquée Niveau 20 ou 3 fins)
- **Entités & Contre-Jeu** : *Le Sillage* (prédateur aquatique/acoustique pisteur de `WetTracks`), *L'Écho* (parasite acoustique/optique), *La Colonne Nulle* (stalker de ligne de vue & lumière), *La Déferlante* (crue cyclique +1.4m).
- **5 Fins complètes** avec cinématiques courtes (12–15s) et épilogues :
  1. *Protocole Conforme*
  2. *Brèche de Confinement*
  3. *Drainage Total*
  4. *Strate -1 : L'Abysse*
  5. *Effacement* (Vraie Fin)
- **32 Badges persistants** (Commun / Rare / Épique / 6 Secrets Easter Eggs) avec notifications **Toast temps réel style Roblox** (file d'attente, médaillons SVG procéduraux, carillon aquatique).
- **Couche Speedrun** : Chrono haute précision, LiveSplits, Ghost PB 3D, Classement par Seed (dont `LEVEL37` / `SUBLIMITY`), 6 Modificateurs, et Autopilot anti-softlock.