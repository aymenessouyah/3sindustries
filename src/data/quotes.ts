import { ProjectItem, Quote } from '../types';
import { addDaysIso, todayIso } from '../utils/format';

export function bomToLines(project: ProjectItem) {
  return project.bom.map((item, i) => ({
    id: `bom-${project.id}-${i}-${Math.random().toString(36).slice(2, 6)}`,
    designation: item.designation,
    specs: item.specs,
    quantity: item.quantity,
    unit: item.unit,
    unitPrice: item.unitPrice,
  }));
}

export function createInitialQuotes(projects: ProjectItem[]): Quote[] {
  const now = todayIso();
  const d = addDaysIso;
  const find = (id: string) => projects.find((p) => p.id === id)!;

  const p1 = find('prj-ligne-5-lames');
  const p2 = find('prj-convoyeur-inox');
  const p3 = find('prj-plaque-moules');
  const p4 = find('prj-bac-huile');

  return [
    {
      id: 'q-dev-2026-001',
      number: 'DEV-2026-0001',
      date: d(-1, now),
      validUntil: d(29, now),
      clientName: 'Direction Technique',
      clientCompany: 'Société Pâtisserie Moderne du Nord',
      clientPhone: '',
      clientEmail: 'technique@patisserie-moderne.tn',
      projectTitle: "Ligne de cycle automatique — trempage 5 lames & 5 cakes oblongs (étude & fourniture)",
      material: 'Inox 304 brossé, bande transporteuse sombre',
      notes:
        "Chiffrage établi sur la base de la maquette CAO 3D PRJ-3SI-001 et de la vidéo de principe du cycle automatique (5 lames • 1 lame par cake). Les dimensions, courses et interfaces de raccordement seront définitivement validées sur site avant lancement de fabrication.",
      paymentTerms: '30 % à la commande, 40 % à la fin de fabrication en atelier (FAT), 30 % après essais de réception sur site.',
      lines: bomToLines(p1),
      tvaRate: 19,
      discountRate: 0,
      currency: 'TND',
      status: 'envoyé',
      createdAt: d(-1, now),
    },
    {
      id: 'q-dev-2026-002',
      number: 'DEV-2026-0002',
      date: d(-3, now),
      validUntil: d(27, now),
      clientName: 'Responsable Maintenance & Projets',
      clientCompany: 'Conserverie & Agroalimentaire du Sahel',
      clientPhone: '',
      clientEmail: '',
      projectTitle: '2 convoyeurs modulaires inox 304 (3,6 m) pour ligne pâtisserie',
      material: 'Inox 304 brossé 304L',
      notes:
        "Prix indicatif basé sur des convoyeurs standards de 3,6 m avec réglettes réglables et armoires variateur inox. Longueur et hauteur d'interface adaptables sur demande (±300 mm).",
      paymentTerms: '40 % à la commande, 60 % à la livraison.',
      lines: bomToLines(p2).map((l) => (l.unit === 'ens' ? { ...l, quantity: 2 } : l)),
      tvaRate: 19,
      discountRate: 0,
      currency: 'TND',
      status: 'accepté',
      createdAt: d(-3, now),
    },
    {
      id: 'q-dev-2026-003',
      number: 'DEV-2026-0003',
      date: d(-5, now),
      validUntil: d(25, now),
      clientName: 'Service Achats',
      clientCompany: 'Biscuiterie & Four du Centre',
      clientPhone: '',
      clientEmail: '',
      projectTitle: 'Fourniture de moules oblongs inox 304 et plaques de transfert 5 positions',
      material: 'Inox 304 satiné contact alimentaire',
      notes:
        "Échantillon de validation préalable : fabrication et livraison gratuite (hors quantité) d'1 moule prototype avant série de 25 pièces — à confirmer à la commande.",
      paymentTerms: 'Paiement à 30 jours fin de mois après réception.',
      lines: bomToLines(p3),
      tvaRate: 19,
      discountRate: 5,
      currency: 'TND',
      status: 'brouillon',
      createdAt: d(-5, now),
    },
    {
      id: 'q-dev-2026-004',
      number: 'DEV-2026-0004',
      date: d(-11, now),
      validUntil: d(-5, now),
      clientName: 'Monsieur S. Ben Ali',
      clientCompany: 'Atelier Industrial Foods SARL',
      clientPhone: '',
      clientEmail: '',
      projectTitle: 'Station de bain d’huile thermostatée 5 compartiments + groupe filtration',
      material: 'Inox 304 brossé',
      notes: 'Devis initial avant révision de capacité thermique.',
      paymentTerms: '50 % à la commande, 50 % à la livraison.',
      lines: bomToLines(p4),
      tvaRate: 19,
      discountRate: 0,
      currency: 'TND',
      status: 'refusé',
      createdAt: d(-11, now),
    },
  ];
}
