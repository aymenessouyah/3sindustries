/**
 * Cycle cinématique issu de la vidéo de simulation WA0026 :
 * « SIMULATION DU CYCLE AUTOMATIQUE — 5 lames • 1 lame par cake ».
 *
 * Étape 1 : Trempage des 5 lames dans l'huile
 * Étape 2 : Retour au-dessus des 5 cakes (remontée hors du bain puis translation transversale)
 * Étape 3 : Descente simultanée sur les 5 cakes
 * Étape 4 : Remontée et retour initial
 *
 * Coordonnées du modèle GLB "ligne-trempe-5-moules.glb" (Y haut, X direction convoyeur, Z axe transversal) :
 * - Groupe "PorteLamesMobile" : position de repos (0, 1.84, 0.50) au-dessus du bac à huile (Z = 0,50 m).
 *   Au-dessus des moules/cakes sur le convoyeur : Z = 0 m.
 * - Groupe "LamesPlongeur" (enfant du précédent) : offset Y local de 0 (lames levées) à -0.37 m (trempage dans l'huile)
 *   et -0.25 m au-dessus / au niveau supérieur des moules.
 */

export const CYCLE_TOTAL_DURATION = 16; // secondes

/** Instants exacts (en secondes) où démarre chaque étape dans la vidéo WA0026 (durée 8,33 s) */
export const CYCLE_VIDEO_TIMESTAMPS = [0, 2.45, 3.95, 6.05];

export interface CycleStepDef {
  index: number; // 0..3
  number: number; // 1..4
  title: string;
  shortTitle: string;
  description: string;
  start: number;
  end: number;
}

export const CYCLE_STEPS: CycleStepDef[] = [
  {
    index: 0,
    number: 1,
    title: "Trempage des 5 lames dans l'huile",
    shortTitle: "Trempage dans l'huile",
    description:
      "Les 5 lames en inox descendent simultanément dans les 5 compartiments du bac à huile (5 lames • 1 lame par cake) pour s'imprégner d'huile, puis s'immobilisent brièvement en fin de course.",
    start: 0,
    end: 3.6,
  },
  {
    index: 1,
    number: 2,
    title: 'Retour au-dessus des 5 cakes',
    shortTitle: 'Translation vers les 5 cakes',
    description:
      "Remontée verticale des 5 lames hors du bain d'huile jusqu'à la position haute, suivie de la translation horizontale transversale (perpendiculaire au convoyeur) pour se positionner exactement au-dessus des 5 cakes.",
    start: 3.6,
    end: 7.6,
  },
  {
    index: 2,
    number: 3,
    title: 'Descente simultanée sur les 5 cakes',
    shortTitle: 'Descente sur les 5 cakes',
    description:
      "Descente verticale simultanée et guidée des 5 lames au niveau des 5 moules / cakes disposés sur le convoyeur, application uniforme sur chaque cake (1 lame par cake), puis pause d'application.",
    start: 7.6,
    end: 11.2,
  },
  {
    index: 3,
    number: 4,
    title: 'Remontée et retour initial',
    shortTitle: 'Retour position initiale',
    description:
      "Remontée verticale des 5 lames hors des moules jusqu'en position haute de sécurité, puis retour horizontal au-dessus du bac à huile pour recommencer un nouveau cycle automatique.",
    start: 11.2,
    end: CYCLE_TOTAL_DURATION,
  },
];

function smooth(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export interface CyclePose {
  time: number;
  stepIndex: number;
  stepTitle: string;
  shortTitle: string;
  zMobile: number; // position monde Z de PorteLamesMobile (0.50 = bain, 0 = moules)
  yPlongeur: number; // position Y locale de LamesPlongeur (0 = haut, -0.37 = immergé)
  progress: number; // 0..1 sur le cycle complet
  descantMm: number; // course descendante courante en mm (par rapport au haut)
  transPercent: number; // 0 % = au-dessus du bain, 100 % = au-dessus des moules
}

export function sampleCyclePose(timeSec: number): CyclePose {
  const t = ((timeSec % CYCLE_TOTAL_DURATION) + CYCLE_TOTAL_DURATION) % CYCLE_TOTAL_DURATION;
  const Z_BATH = 0.5;
  const Z_MOLDS = 0.0;
  let zMobile = Z_BATH;
  let yPlongeur = 0;
  let stepIndex = 0;

  if (t < 1.8) {
    stepIndex = 0;
    yPlongeur = lerp(0, -0.37, smooth(t / 1.8));
  } else if (t < 3.6) {
    stepIndex = 0;
    yPlongeur = -0.37;
  } else if (t < 5.2) {
    stepIndex = 1;
    yPlongeur = lerp(-0.37, 0, smooth((t - 3.6) / 1.6));
  } else if (t < 7.6) {
    stepIndex = 1;
    zMobile = lerp(Z_BATH, Z_MOLDS, smooth((t - 5.2) / 2.4));
  } else if (t < 9.4) {
    stepIndex = 2;
    zMobile = Z_MOLDS;
    yPlongeur = lerp(0, -0.25, smooth((t - 7.6) / 1.8));
  } else if (t < 11.2) {
    stepIndex = 2;
    zMobile = Z_MOLDS;
    yPlongeur = -0.25;
  } else if (t < 12.8) {
    stepIndex = 3;
    zMobile = Z_MOLDS;
    yPlongeur = lerp(-0.25, 0, smooth((t - 11.2) / 1.6));
  } else if (t < 15.2) {
    stepIndex = 3;
    zMobile = lerp(Z_MOLDS, Z_BATH, smooth((t - 12.8) / 2.4));
    yPlongeur = 0;
  } else {
    stepIndex = 3;
    zMobile = Z_BATH;
    yPlongeur = 0;
  }

  const step = CYCLE_STEPS[stepIndex];
  return {
    time: t,
    stepIndex,
    stepTitle: step.title,
    shortTitle: step.shortTitle,
    zMobile,
    yPlongeur,
    progress: t / CYCLE_TOTAL_DURATION,
    descantMm: Math.round(-yPlongeur * 1000),
    transPercent: Math.round(((Z_BATH - zMobile) / (Z_BATH - Z_MOLDS)) * 100),
  };
}
