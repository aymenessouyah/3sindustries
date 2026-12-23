# 3SI — Sghaeir Service Industriel
## Site web et Application intégrée

Application web professionnelle pour **3SI (société Sghaeir Service Industriel)** qui regroupe les cinq métiers demandés autour d'un site vitrine présentant l'entreprise et ses équipements en acier inoxydable brossé.

### Modules inclus

1. **Site & Services (`#accueil`)** — Site vitrine de 3SI avec présentation de l'entreprise, domaines d'expertise (machines inox brossé, convoyeurs à bande sombre, moules oblongs, bacs d'huile), galerie des photos d'atelier réelles (avec visionneuse plein écran), aperçu 3D interactif immédiatement visible en page d'accueil, vidéos à la une et accès rapide aux outils.
2. **Devis (`#devis`)** — Création, modification, duplication, suppression de devis chiffrés ; bordereau de prix par ligne (désignation, spécifications, quantité, unité, PU HT) ; catalogue de composants 3SI et import de nomenclature de projets ; calculs HT, remise, TVA (19 % par défaut) et TTC en dinars tunisiens (TND à 3 décimales) ou euros (EUR) ; statuts (brouillon, envoyé, accepté, refusé) ; impression A4 / export PDF (`Imprimer / PDF`) et export `.csv` Excel. Coordonnées de l'entreprise modifiables via « Infos société ».
3. **Cahiers des charges (`#cahiers`)** — Cahiers techniques complets en français avec fiche signalétique, normes, matériaux et chapitres structurés ; éditeur par chapitres (ajout, suppression, réorganisation, modification) ; gabarits pré-remplis par projet ; impression A4 / PDF, export `.txt` et `.json` ; lien direct vers le projet 3D, la vidéo associée, la visionneuse GLB et la création d'un devis.
4. **Vidéos (`#videos`)** — Médiathèque vidéo comprenant :
   - `WA0026.mp4` (8,3 s) : schéma de simulation du cycle automatique « 5 lames • 1 lame par cake » avec ses 4 étapes interactives (cliquables pour positionner la lecture vidéo au bon instant, ou ouvrir cette étape en 3D sur la maquette CAO inox).
   - `WA0025.mp4` (15,2 s) : vidéo d'atelier réelle d'une ligne de production de cakes oblongs (présentée explicitement comme référence d'environnement, différente de la machine à 5 lames).
   - Import de fichiers vidéo locaux (`MP4`, `WebM`, `MOV`…) avec vignette et durée générées automatiquement, et ajout de vidéos par lien URL.
5. **Conception de projets (`#conception`)** — Portefeuille de 4 projets CAO en inox brossé ; fiches techniques détaillées, nomenclatures (BOM) estimées en TND HT exportables en CSV et utilisables pour générer un devis en 1 clic ; notes de conception enregistrées ; création de variantes de projets ; simulation cinématique 3D du cycle (trempage des 5 lames dans l'huile → retour au-dessus des 5 cakes → descente simultanée sur les 5 cakes → remontée et retour initial) et mode pilotage manuel (Jog) avec verrouillage de sécurité.
6. **Visionneuse de fichiers `.glb` (`#visionneuse`)** — Ouvre les 4 fichiers `.glb` fournis dans `public/models/` ou **n'importe quel fichier `.glb` local** par glisser-déposer ou sélection de fichier (plusieurs fichiers acceptés côte à côte), ainsi que des fichiers par URL.
   - Rotation / zoom / déplacement (OrbitControls), préréglages caméra (iso, face, dos, dessus, gauche, droite), plein écran et export PNG de la vue.
   - Matériaux réalistes inox brossé avec environnement de réflexion studio (RoomEnvironment PMREM) ; bouton **« Inox brossé »** transformant les pièces métalliques de modèles CAO colorés (jaune/bleu/orange…) en inox brossé tout en conservant bande sombre, huile ambrée et voyants des modèles 3SI.
   - Affichage filaire, vue éclatée, plan de coupe sur X/Y/Z, intensité lumineuse réglable, fond clair/sombre.
   - Arbre des pièces avec recherche, masquage/affichage individuel (icône œil) et sélection/surbrillance (dans la liste ou par clic sur le modèle).

### Stockage local
Les devis, cahiers des charges, variantes de projets, coordonnées de l'entreprise et liens vidéo externes sont enregistrés dans `localStorage` du navigateur. Les boutons « Infos société » → « Réinitialiser les données initiales » permettent de revenir aux données de démonstration.

### Installation et lancement

```bash
npm install
npm run dev        # serveur de développement Vite sur http://localhost:5173 (accessible sur 0.0.0.0)
npm run build      # vérification TypeScript puis build de production dans dist/
npm run preview    # prévisualisation du build sur le port 4173
```

### Fichiers 3D `.glb`
Les fichiers binaires glTF 2.0 sont stockés dans `public/models/` :
- `ligne-trempe-5-moules.glb` — ligne complète avec convoyeur à bande sombre, plaque de 5 moules oblongs, bac à huile 5 compartiments et portique avec 5 lames inox (groupes animables `PorteLamesMobile` et `LamesPlongeur`).
- `convoyeur-inox-modulaire.glb` — convoyeur inox modulaire 3,6 m à bande sombre avec réglettes latérales réglables et armoire variateur.
- `plaque-5-moules-oblongs.glb` — plaque de transfert 5 empreintes oblongues, poignées inox et moules emboutis inox.
- `station-bac-huile-thermostate.glb` — cuve inox double enveloppe 5 compartiments avec groupe pompe, filtre et tuyauterie inox.

Pour régénérer ces fichiers `.glb` à partir des scripts de modélisation paramétrique :
```bash
npm run models     # exécute node scripts/generate_glb_models.mjs
```
