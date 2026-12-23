import { VideoItem } from '../types';

export const INITIAL_VIDEOS: VideoItem[] = [
  {
    id: 'vid-cycle-5-lames',
    title: 'Simulation du cycle automatique — 5 lames dans l’huile (1 lame par cake)',
    category: 'cinématique',
    src: '/media/videos/WA0026.mp4',
    poster: '/media/videos/WA0026_poster.jpg',
    durationLabel: '00:08',
    resolutionLabel: '1100 × 650 • 12 i/s',
    badge: 'Schéma cinématique • Principe',
    description:
      "Animation de principe en coupe présentant la séquence automatique « SIMULATION DU CYCLE AUTOMATIQUE — 5 lames • 1 lame par cake » : trempage des 5 lames dans le bac à huile à 5 compartiments, retour au-dessus des 5 cakes, descente simultanée sur les 5 cakes puis remontée et retour initial.",
    tags: ['5 lames', '1 lame par cake', 'bac à huile', 'cycle automatique', 'cinématique', 'schéma de principe'],
    linkedProjectId: 'prj-ligne-5-lames',
    linkedModelUrl: '/models/ligne-trempe-5-moules.glb',
    note:
      "Schéma animé de principe — les dimensions, positions schématiques et courses devront être validées sur la machine réelle. Le contenu géométrique 3D réaliste de 3SI est fourni sous forme de modèle CAO en inox brossé dans le projet PRJ-3SI-001.",
  },
  {
    id: 'vid-ligne-atelier',
    title: 'Repère atelier — Ligne industrielle existante (convoyeur de cakes oblongs & dosage)',
    category: 'ligne',
    src: '/media/videos/WA0025.mp4',
    poster: '/media/videos/WA0025_poster.jpg',
    durationLabel: '00:15',
    resolutionLabel: '478 × 850 • 29,94 i/s • son',
    badge: 'Vidéo atelier • Contexte',
    description:
      "Vidéo d'une ligne industrielle de production de cakes oblongs en fonctionnement dans un atelier équipé de machines inox brossées : bande sombre, barquettes/moules en papier cannelé sur plaques noires, tête de dépose/découpe en inox et carters de protection grillagés.",
    tags: ['atelier', 'cakes oblongs', 'convoyeur sombre', 'inox brossé', 'sécurité grillage', 'environnement industriel'],
    linkedProjectId: 'prj-convoyeur-inox',
    linkedModelUrl: '/models/convoyeur-inox-modulaire.glb',
    note:
      "Cette vidéo montre une machine de production existante utilisée comme référence d'environnement d'atelier (sols résine, capotage grillagé inox, bandes sombres, type de cakes oblongs). Elle est distincte de la machine à 5 lames conçue dans le projet PRJ-3SI-001.",
  },
];
