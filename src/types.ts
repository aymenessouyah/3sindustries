export type AppView = 'accueil' | 'devis' | 'cahiers' | 'videos' | 'conception' | 'visionneuse';

export interface CompanyProfile {
  name: string;
  shortName: string;
  tagline: string;
  address: string;
  phone: string;
  email: string;
  mf: string; // Matricule fiscal (optionnel)
}

export type QuoteStatus = 'brouillon' | 'envoyé' | 'accepté' | 'refusé';
export type QuoteCurrency = 'TND' | 'EUR';

export interface QuoteLine {
  id: string;
  designation: string;
  specs: string;
  quantity: number;
  unit: string;
  unitPrice: number;
}

export interface Quote {
  id: string;
  number: string;
  date: string;
  validUntil: string;
  clientName: string;
  clientCompany: string;
  clientPhone: string;
  clientEmail: string;
  clientMf?: string;
  projectTitle: string;
  material: string;
  notes: string;
  paymentTerms?: string;
  lines: QuoteLine[];
  tvaRate: number;
  discountRate?: number;
  currency?: QuoteCurrency;
  status: QuoteStatus;
  createdAt: string;
}

export interface SpecChapter {
  id: string;
  title: string;
  content: string;
}

export interface CahierCharge {
  id: string;
  code: string;
  title: string;
  client: string;
  domain: string;
  material: string;
  status: 'brouillon' | 'en étude' | 'validé';
  updatedAt: string;
  summary: string;
  norms: string[];
  chapters: SpecChapter[];
  linkedModel?: string; // URL du fichier .glb
  linkedProjectId?: string;
  linkedVideo?: string; // id vidéo
}

export interface VideoItem {
  id: string;
  title: string;
  category: 'cinématique' | 'ligne' | 'machine';
  src: string;
  poster?: string;
  durationLabel: string;
  resolutionLabel?: string;
  badge: string;
  description: string;
  tags: string[];
  isCustom?: boolean;
  sessionOnly?: boolean;
  linkedProjectId?: string;
  linkedModelUrl?: string;
  note?: string;
}

export interface ProjectBOMItem {
  designation: string;
  specs: string;
  quantity: number;
  unit: string;
  unitPrice: number;
}

export interface ProjectItem {
  id: string;
  code: string;
  name: string;
  subtitle: string;
  category: string;
  material: string;
  dimensions: string;
  massKg: number;
  cycleTime: string;
  capacityLabel: string;
  summary: string;
  modelUrl: string;
  modelLabel: string;
  features: string[];
  specs: { label: string; value: string }[];
  bom: ProjectBOMItem[];
  image?: string;
  imageFit?: 'cover' | 'contain';
  videoId?: string;
  cahierId?: string;
  hasCycleSimulation?: boolean;
  customNotes?: string;
}

export interface NavContext {
  openModelUrl?: string; // chemin GLB à charger dans la visionneuse ou conception
  startCycle?: boolean;
  seekCycleTime?: number;
  prefillProjectId?: string; // pour pré-remplir un devis ou cahier
  prefillQuoteId?: string; // ouvrir un devis précis
  prefillCahierId?: string;
  prefillVideoId?: string; // ouvrir une vidéo précise
  openNewQuote?: boolean;
}
