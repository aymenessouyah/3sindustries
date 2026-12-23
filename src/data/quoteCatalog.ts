import { QuoteLine } from '../types';

export interface CatalogItem {
  category: string;
  designation: string;
  specs: string;
  unit: string;
  unitPrice: number;
}

export const QUOTE_CATALOG: CatalogItem[] = [
  { category: 'Convoyage', designation: 'Convoyeur à bande inox 304 (au mètre linéaire)', specs: 'Profilés brossés inox 304, châssis pieds carrés réglables, hors bande spéciale', unit: 'm', unitPrice: 1450 },
  { category: 'Convoyage', designation: 'Bande transporteuse sombre alimentaire', specs: 'Bande surface sombre mate, soudure bout à bout, résistance à l’huile', unit: 'm', unitPrice: 390 },
  { category: 'Moules', designation: 'Moule oblong embouti inox 304 (135 × 92 × 72 mm)', specs: 'Format cake oblong, fond légèrement conique, collerette renforcée, satiné', unit: 'U', unitPrice: 95 },
  { category: 'Moules', designation: 'Plaque de transfert 5 moules en inox poli', specs: '940 × 280 mm avec 2 poignées tubulaires et positionnement des 5 empreintes', unit: 'U', unitPrice: 340 },
  { category: 'Trempage', designation: 'Lame de trempage / huilage en inox brossé 304', specs: 'Lame verticale 98 × 200 mm usinée avec serre-lame boulonné, finition alimentaire', unit: 'U', unitPrice: 320 },
  { category: 'Trempage', designation: "Bac à huile inox à 5 compartiments", specs: '5 cases séparées par cloisons soudées TIG, piètement réglable, vidange et sonde', unit: 'U', unitPrice: 5900 },
  { category: 'Trempage', designation: 'Pont portique 4 montants avec porte-5 lames mobile', specs: 'Portique tubes carrés inox, rails linéaires Z, chariot, vérin vertical et 5 lames inox', unit: 'ens', unitPrice: 21500 },
  { category: 'Sécurité', designation: 'Capotage de sécurité inox à panneaux grillagés', specs: 'Cadres tubes inox soudés, panneaux grillage inox, portillons avec arrêt de sécurité', unit: 'm', unitPrice: 980 },
  { category: 'Électricité', designation: 'Motoréducteur inox avec variateur de fréquence', specs: 'Puissance 0,55 kW, boîtier variateur dans coffret inox, arrêt d’urgence', unit: 'ens', unitPrice: 3650 },
  { category: 'Études', designation: 'Études mécaniques CAO 3D & fichiers GLB', specs: 'Conception 3D paramétrique, maquette GLB, simulation de cycle, nomenclature', unit: 'forfait', unitPrice: 4800 },
  { category: 'Études', designation: 'Élaboration du cahier des charges technique', specs: 'Spécifications fonctionnelles, matériaux, normes, essais de réception', unit: 'forfait', unitPrice: 1650 },
  { category: 'Service', designation: 'Montage, mise en service & essais sur site', specs: 'Intervention d’équipe technique, alignement, réglages cycle et formation opérateurs', unit: 'jour', unitPrice: 1150 },
];

export function createCatalogLine(item: CatalogItem, uid: string): QuoteLine {
  return {
    id: uid,
    designation: item.designation,
    specs: item.specs,
    quantity: 1,
    unit: item.unit,
    unitPrice: item.unitPrice,
  };
}
