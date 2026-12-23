import { CahierCharge } from '../types';

export const INITIAL_Cahiers: CahierCharge[] = [
  {
    id: 'cc-ligne-5-lames',
    code: 'CC-3SI-2026-001',
    title: "Cahier des charges — Cycle automatique de trempage des 5 lames dans l’huile (5 cakes)",
    client: 'Projet industriel — ligne pâtisserie / cakes oblongs',
    domain: 'Ligne de traitement inox, cinématique multi-axes',
    material: 'Inox 304 brossé (pièces en contact avec produit/huile)',
    status: 'en étude',
    updatedAt: '2026-12-21',
    summary:
      "Spécifications fonctionnelles et techniques pour une ligne compacte en inox brossé intégrant 5 moules oblongs (cakes) transportés sur convoyeur à bande sombre, un bac à huile disposé en latéral et un portique portant 5 lames verticales (« 5 lames • 1 lame par cake »). Les cotes et courses issues de la maquette 3D et du schéma animé restent indicatives et doivent être validées par relevés sur site.",
    norms: ['NF EN 1672-2 (sécurité machines alimentaires)', 'NF EN ISO 12100 (sécurité & réduction des risques)', 'NF EN 60204-1 (équipement électrique)', 'Directive Machines 2006/42/CE', 'Inox 304 / AISI 304'],
    linkedModel: '/models/ligne-trempe-5-moules.glb',
    linkedProjectId: 'prj-ligne-5-lames',
    linkedVideo: 'vid-cycle-5-lames',
    chapters: [
      {
        id: 'ch1',
        title: '1. Objet du document et périmètre',
        content:
          "Le présent cahier des charges définit les exigences relatives à la conception, la fabrication, l'assemblage, la mise en service et la réception d'une installation automatique d'alimentation en huile des lames et de traitement des 5 cakes oblongs (désignation ci-après « ligne 5 lames »).\n\n" +
          "Le périmètre couvre :\n" +
          "• le convoyeur à bande sombre et son bâti en tubes et profilés inox brossé ;\n" +
          "• la plaque support et les 5 moules oblongs alignés le long du convoyeur ;\n" +
          "• le bac à huile latéral divisé en 5 compartiments, son piètement et sa régulation thermique ;\n" +
          "• le portique inox enjambant le convoyeur et le bac à huile, portant l'axe de translation transversale ;\n" +
          "• le pont mobile équipé de 5 lames en inox (1 lame par cake) et son actionneur vertical ;\n" +
          "• l'automatisme de commande, le capotage de sécurité grillagé et les essais de réception.",
      },
      {
        id: 'ch2',
        title: '2. Cycle automatique de fonctionnement (cinématique de référence)',
        content:
          "La séquence automatique est définie en quatre phases de référence issues de la vidéo de principe « SIMULATION DU CYCLE AUTOMATIQUE — 5 lames • 1 lame par cake » :\n\n" +
          "Étape 1 — Trempage des 5 lames dans l'huile : en position d'attente au-dessus du bac à huile, les 5 lames descendent simultanément le long de l'axe vertical Z/Y de levage dans les 5 compartiments d'huile. Elles demeurent immergées pendant la durée de trempage réglable.\n\n" +
          "Étape 2 — Retour au-dessus des 5 cakes : les 5 lames remontent hors du bain d'huile jusqu'à une hauteur de sécurité (hauteur de passage dégagée par rapport au rebord du bac). Une fois lames relevées, le chariot effectue la translation horizontale transversale (perpendiculairement à la direction d'avance X du convoyeur) afin de placer chacune des 5 lames exactement au-dessus de l'un des 5 cakes / moules oblongs.\n\n" +
          "Étape 3 — Descente simultanée sur les 5 cakes : depuis la position de survol des moules, les 5 lames descendent ensemble de manière synchronisée au niveau de travail au-dessus / au sein supérieur des 5 moules oblongs (1 lame par cake), suivie d'une temporisation d'application réglable.\n\n" +
          "Étape 4 — Remontée et retour initial : les lames remontent verticalement hors des moules, puis le porte-lames effectue la translation horizontale de retour au-dessus du bac à huile (position initiale), prêt pour un nouveau cycle.\n\n" +
          "Interverrouillage : tout déplacement horizontal entre le bain et le convoyeur doit être interdit tant que les lames ne sont pas revenues au-dessus du niveau maximal des rebords (bac et moules).",
      },
      {
        id: 'ch3',
        title: '3. Caractéristiques dimensionnelles indicatives (maquette CAO)',
        content:
          "Cotes de la maquette CAO de principe (encombrements relevés sur le fichier GLB de conception) :\n" +
          "• Encombrement global de l'installation modélisée : 4 900 mm (longueur X convoyeur et moteur) × 1 565 mm (largeur transversale Z) × 2 235 mm (hauteur hors tout).\n" +
          "• Convoyeur : longueur de bande 4 400 mm, largeur de bande 480 mm, hauteur de plan de travail de bande environ 900 mm.\n" +
          "• Moules oblongs : 5 empreintes alignées sur une plaque inox de 940 mm de long, entraxe entre centres de moules de 160 mm, chaque moule environ 132 mm (longueur) × 84 mm (largeur) × 85 mm (hauteur).\n" +
          "• Bac à huile : longueur extérieure environ 860 mm, largeur transversale 380 mm, rebord supérieur à 970 mm du sol ; 5 compartiments au pas de 160 mm séparés par 4 cloisons internes.\n" +
          "• Lames inox : 5 lames larges d'environ 88 mm, hauteur 200 mm, épaisseur 12 mm, écartement au pas de 160 mm (alignées exactement sur les 5 moules).\n" +
          "• Courses issues de la simulation : course transversale Z bain → moules de 500 mm ; course verticale de trempage dans l'huile de 370 mm ; course verticale d'application au-dessus des cakes de 250 mm.\n\n" +
          "IMPORTANT : les dimensions, courses, cadences et positions des interverrouillages chiffrées ci-dessus proviennent du modèle 3D et du schéma de principe. Elles sont données à titre indicatif et devront impérativement être mesurées et validées sur la machine réelle avant lancement de fabrication.",
      },
      {
        id: 'ch4',
        title: '4. Matériaux, finition de surface et règles d’hygiène',
        content:
          "• Toutes les pièces métalliques de structure, montants du portique, longerons, pieds, platines, flasques et bavettes latérales sont réalisées en acier inoxydable 304 brossé (aspect inox satiné brossé homogène), sans peinture jaune, bleue ou orange type modèle CAO.\n" +
          "• Les pièces en contact direct avec l'huile (cuve, cloisons, tuyauterie, sondes, lames de trempage) sont en inox 304 (ou 316L sur demande spécifique de l'exploitant).\n" +
          "• La bande de transport du convoyeur est de couleur sombre / noire, adaptée au contact alimentaire indirect avec les cakes.\n" +
          "• Assemblages principaux par soudure TIG sous protection gazeuse argon, cordons continus meulés et polis afin de supprimer tout ressaut ou zone de rétention de produit (hygiène de type agroalimentaire).\n" +
          "• Éléments de guidage mobiles : tiges chromées dur, paliers à billes protégés et rails linéaires graissables à la graisse de qualité alimentaire (NSF H1).\n" +
          "• Tous les pieds de machine sont équipés de platines carrées percées et de semelles réglables en inox pour un calage stable et un nettoyage aisé sous la machine.",
      },
      {
        id: 'ch5',
        title: '5. Sécurité des personnes, capotage et arrêt d’urgence',
        content:
          "• L'ensemble des zones de mouvement des lames et du porte-lames, ainsi que les parties mobiles du convoyeur, sont protégés par des carters de protection fixes ou sur portillons articulés en cadre tubes inox équipés de panneaux grillagés inox conformes à la norme NF EN ISO 14120, conformément à l'aménagement constaté en atelier.\n" +
          "• Les portillons d'accès aux 5 lames et au bac d'huile sont équipés de contacteurs / interrupteurs de position : l'ouverture d'un portillon impose l'arrêt contrôlé des mouvements de translation et de plongée.\n" +
          "• Boutons d'arrêt d'urgence à coup de poing (champignon rouge à déverrouillage par rotation sur fond jaune) positionnés à hauteur accessible au poste de commande et à proximité immédiate de la ligne.\n" +
          "• Protection électrique conforme NF EN 60204-1 : sectionneur général à verrouillage, protection contre les courts-circuits et surintensités, mise à la terre de toutes les masses métalliques.",
      },
      {
        id: 'ch6',
        title: '6. Essais, réception, livrables et conditions commerciales',
        content:
          "• Essais d'usine (FAT) sur banc avant expédition : vérification de l'alignment des 5 lames par rapport aux 5 compartiments d'huile et aux 5 moules oblongs sur toute la course horizontale ; mesure des temps de cycle et réglage des rampes de vérin.\n" +
          "• Essais d'eau ou d'huile de test sans produit agroalimentaire en cuisson pour valider l'absence de fuites au niveau des cloisons et soudures du bac à huile et le bon fonctionnement de la régulation thermique.\n" +
          "• Livrables 3SI attendus : plans d'ensemble cotés PDF/DXF, plans de détail de fabrication, nomenclature complète des composants, modèles CAO 3D exportés au format GLB (.glb) pour visualisation client, vidéos de l'essai du cycle automatique, notices d'utilisation et de maintenance.\n" +
          "• Devis détaillé chiffré ligne par ligne (quantités, unités, prix unitaires HT, TVA, montant total HT/TTC), accompagné des délais de fabrication et des conditions de livraison.",
      },
    ],
  },
  {
    id: 'cc-convoyeur-inox',
    code: 'CC-3SI-2026-002',
    title: 'Cahier des charges — Convoyeur à bande modulaire inox 304 pour ligne de cakes',
    client: 'Atelier de production agroalimentaire — intégration en ligne',
    domain: 'Convoyage horizontal sous capots de sécurité grillagés',
    material: 'Inox 304 brossé & bande transporteuse sombre',
    status: 'validé',
    updatedAt: '2026-12-19',
    summary:
      "Spécifications pour la fourniture de convoyeurs modulaires inox 304 longueur standard 3,6 m, équipés de réglettes latérales réglables, moteur à entraînement varié et compatible avec un environnement de production sous trémies et guidages polymère.",
    norms: ['NF EN 1672-2', 'NF EN ISO 14120', 'Inox 304 brossé', 'Contact alimentaire (bande)'],
    linkedModel: '/models/convoyeur-inox-modulaire.glb',
    linkedProjectId: 'prj-convoyeur-inox',
    linkedVideo: 'vid-ligne-atelier',
    chapters: [
      {
        id: 'ch1',
        title: '1. Destination et conditions d’intégration',
        content:
          "Le convoyeur est destiné au transport plan de 5 moules oblongs (cakes) sur une longueur de 3,6 m, sous des carters de sécurité grillagés et à proximité des postes de dosage / trémies inox visibles sur les photos d'atelier de référence.\n" +
          "Le sol de l'atelier est en résine époxy/industrielle de teinte ocre. Le piètement doit donc être équipé de semelles de nivellement en inox et protégé contre l'humidité de lavage d'atelier.",
      },
      {
        id: 'ch2',
        title: '2. Architecture mécanique et guidage produit',
        content:
          "• Bâti composé de deux profilés latéraux en tôle pliée inox 304 brossé de 2 mm d'épaisseur min., avec bord retourné pour rigidité et sécurité.\n" +
          "• Longueur de bande 3 600 mm, largeur utile 520 mm, hauteur nominale de convoyage 880 mm réglable à ±20 mm par vérins de pieds.\n" +
          "• Bande transporteuse sombre/noire sur deux tambours en inox usinés avec tendeur mécanique accessible sur les extrémités.\n" +
          "• Deux réglettes de guidage longitudinales montées sur potences verticales et barres de réglage permettant de centrer les plaques/moules oblongs.\n" +
          "• Entraînement par motoréducteur à montage latéral avec variateur de vitesse intégré dans l'armoire de commande.",
      },
      {
        id: 'ch3',
        title: '3. Matériaux et fabrication',
        content:
          "Tôlerie et tubes carrés 45×45 mm en inox 304 brossé (finition grain 220–320), soudures meulées lisses et passivation des zones soudées. Les embouts filetés et axes sont en acier inoxydable. Les roulettes de guidage ou galets latéraux sont facilement démontables sans outil spécial.",
      },
      {
        id: 'ch4',
        title: '4. Essais et réception',
        content:
          "Essai à vide pendant 2 heures en continu à différentes vitesses variées : absence de déport de la bande, bruit normal, température moteur conforme. Essai en charge avec un lot complet de moules pour vérifier la stabilité des 5 empreintes et l'alignement avec le portique de lames.",
      },
    ],
  },
  {
    id: 'cc-plaque-moules',
    code: 'CC-3SI-2026-003',
    title: 'Cahier des charges — Plaque de 5 moules oblongs et moules emboutis inox',
    client: 'Production pâtissière — format cakes oblongs',
    domain: 'Outillage de cuisson / cuisson et transfert',
    material: 'Inox 304 embouti satiné alimentaire',
    status: 'validé',
    updatedAt: '2026-12-18',
    summary:
      "Spécifications des moules oblongs unitaires et de la plaque multi-moules à 5 empreintes. Le pas de positionnement de 160 mm est imposé par la correspondance exacte avec les 5 lames du système d'huilage.",
    norms: ['Inox 304 contact alimentaire', 'Décret cadre compatibilité alimentaire (règlement (CE) n° 1935/2004)'],
    linkedModel: '/models/plaque-5-moules-oblongs.glb',
    linkedProjectId: 'prj-plaque-moules',
    chapters: [
      {
        id: 'ch1',
        title: '1. Description géométrique des moules',
        content:
          "Les moules ont une forme oblongue à extrémités arrondies (profil à flancs rectilignes et congés généreux), adaptée au façonnage ou à la cuisson des cakes. Dimensions de référence de la maquette CAO : longueur au bord supérieur 135 mm, largeur 92 mm, hauteur 72 mm, épaisseur de paroi nominale 4,5 mm (modèle CAO épaissi à des fins de visualisation — épaisseur de production à valider par l'atelier de tôlerie, typiquement 1,2 à 2 mm).\n" +
          "Parois légèrement coniques (environ 10 à 13 % de retrait au fond) assurant le démoulage aisé sans arrachement. Collerette périphérique extérieure sur toute la longueur supérieure pour rigidifier le moule à chaud.",
      },
      {
        id: 'ch2',
        title: '2. Plaque support multi-moules 5 positions',
        content:
          "Plaque rectangulaire en inox 304 de 940 × 280 mm présentant 5 positions alignées au pas de 160 mm, dont les centres de moules sont alignés avec la position d'immersion des 5 lames et avec la position de descente des 5 lames sur le convoyeur.\n" +
          "Deux poignées tubulaires inox soudées de chaque côté court de la plaque permettent une préhension manuelle stable ou par outil de levage.",
      },
      {
        id: 'ch3',
        title: '3. Finition et tolérances',
        content:
          "Finition satinée uniforme en surface intérieure, absence de bavures de découpe ou d'ébarbage, rayons arrondis sans aspérité. Tolérance générale sur les dimensions extérieures : ±1,5 mm (sauf entre-axe de positionnement sur plaque toléré à ±0,5 mm).",
      },
    ],
  },
  {
    id: 'cc-bac-huile',
    code: 'CC-3SI-2026-004',
    title: 'Cahier des charges — Station de bain d’huile thermostaté 5 compartiments & filtration',
    client: 'Cellule de trempage — ligne 5 lames',
    domain: 'Thermostatage d’huile industrielle',
    material: 'Inox 304 brossé et tubes inox poli',
    status: 'brouillon',
    updatedAt: '2026-12-20',
    summary:
      "Spécifications de la cuve de bain d'huile divisée en 5 cases d'immersion pour les 5 lames, équipée d'un système de chauffage régulé par thermostat et d'un circuit fermé de recirculation et filtration de l'huile.",
    norms: ['Inox 304', 'NF EN 60204-1 (chauffage électrique)'],
    linkedModel: '/models/station-bac-huile-thermostate.glb',
    linkedProjectId: 'prj-bac-huile',
    linkedVideo: 'vid-cycle-5-lames',
    chapters: [
      {
        id: 'ch1',
        title: '1. Fonction et capacité d’immersion',
        content:
          "Le bain d'huile sert à immerger simultanément les 5 lames de l'installation PRJ-3SI-001 (« 5 lames • 1 lame par cake »). Pour éviter tout choc mécanique entre lames adjacentes pendant la descente, la cuve est divisée en 5 compartiments indépendants par 4 cloisons verticales inox.\n" +
          "Dimensions utiles du modèle : longueur totale extérieure 1 060 mm (cuve autonome) / 860 mm intégrée à la ligne, largeur intérieure de cuve 590 mm, niveau d'huile nominal 55 mm sous le rebord. Les entraxes des compartiments doivent être strictement identiques au pas de moules de la ligne (160 mm en version intégrée ligne).",
      },
      {
        id: 'ch2',
        title: '2. Isolation, chauffage et sécurité thermique',
        content:
          "Cuve double enveloppe en inox 304 avec bandeau de rigidité externe soudé. Résistances électriques montées sur brides boulonnées accessibles pour démontage nettoyage. Sécurité thermique par double régulation (consigne et limite de sécurité manuelle réarmable) empêchant toute surchauffe de l'huile au-dessus de sa température de fonctionnement admissible.",
      },
      {
        id: 'ch3',
        title: '3. Filtration, recirculation et maintenance',
        content:
          "Pompe de recirculation avec moteur caréné inox/métallisé montée sur un châssis/pallette inox juxtaposé. Filtre à cartouche inox à couvercle bridé et boulonné (8 boulons sur maquette) pour retenir les microparticules issues des lames. Tuyauterie inox polie, retour huile propre en haut de cuve. Vidange totale possible par robinet situé au bas de la paroi latérale.",
      },
    ],
  },
];
