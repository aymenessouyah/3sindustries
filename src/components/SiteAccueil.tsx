import React, { useRef, useState } from 'react';
import {
  ArrowRight,
  Box,
  Calculator,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Compass,
  Factory,
  FileSpreadsheet,
  Film,
  Layers,
  Maximize2,
  Play,
  ShieldCheck,
  Sparkles,
  Video,
  X,
} from 'lucide-react';
import { AppView, CahierCharge, CompanyProfile, NavContext, ProjectItem, Quote, VideoItem } from '../types';
import { Logo3SI } from './Logo3SI';
import { GLBViewerCanvas, GLBViewerHandle } from './GLBViewerCanvas';

interface Props {
  company: CompanyProfile;
  quotes: Quote[];
  cahiers: CahierCharge[];
  videos: VideoItem[];
  projects: ProjectItem[];
  onNavigate: (view: AppView, ctx?: NavContext) => void;
  onOpenCahierId?: never;
}

const GALLERY_ITEMS = [
  {
    thumb: '/media/photos/WA0015_thumb.jpg',
    full: '/media/photos/WA0015.jpg',
    title: 'Ligne de convoyage inox brossé sous carters grillagés',
    caption: 'Châssis et profilés latéraux en inox brossé, guidages réglables, carters de protection à panneaux grillagés et trémie associée.',
    tag: 'Atelier • Convoyage inox',
  },
  {
    thumb: '/media/photos/WA0016_thumb.jpg',
    full: '/media/photos/WA0016.jpg',
    title: 'Ensemble de ligne avec trémie inox et instrumentation',
    caption: 'Vue longitudinale d’une ligne de production alimentaire : châssis inox, trémie de dosage avec voyant de niveau, réseaux pneumatiques et cheminements en hauteur.',
    tag: 'Ligne alimentaire • Trémies',
  },
  {
    thumb: '/media/photos/WA0017_thumb.jpg',
    full: '/media/photos/WA0017.jpg',
    title: 'Poste de distribution / dosage et pupitre de commande',
    caption: 'Vue de face : châssis inox brossé sur pieds réglables, guidages parallèles, trémie supérieure et pupitre inox équipé de bouton d’arrêt d’urgence.',
    tag: 'Atelier • Poste de dosage',
  },
  {
    thumb: '/media/photos/WA0018_thumb.jpg',
    full: '/media/photos/WA0018.jpg',
    title: 'Vue d’ensemble en plongée du bâti inox et guidages',
    caption: 'Perspective descendante sur les modules de guidage et de dosage montés sur bâti inox brossé, rails de guidage réglables et capotage grillagé.',
    tag: 'Tôlerie & guidages inox',
  },
  {
    thumb: '/media/photos/WA0019_thumb.jpg',
    full: '/media/photos/WA0019.jpg',
    title: 'Tête de dosage inox et guidages du convoyeur',
    caption: 'Gros plan sur le carter inox brossé de la tête de dosage équipée d’un tapis à striures vertes, montée au-dessus du convoyeur à guidages blancs.',
    tag: 'Détail mécanique inox',
  },
];

export const SiteAccueil: React.FC<Props> = ({
  company,
  quotes,
  cahiers,
  videos,
  projects,
  onNavigate,
}) => {
  const [heroCycle, setHeroCycle] = useState(false);
  const [heroModelKey, setHeroModelKey] = useState(0);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const heroCanvasRef = useRef<GLBViewerHandle>(null);

  const featuredProjects = projects.slice(0, 4);

  return (
    <div className="bg-white">
      {/* ================= HERO PRINCIPAL ================= */}
      <section className="steel-gradient blueprint-grid text-white relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 relative">
          <div className="grid lg:grid-cols-12 gap-10 items-center">
            {/* Texte de présentation */}
            <div className="lg:col-span-5 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-blue-300/25 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-blue-100 backdrop-blur">
                <Sparkles className="w-3.5 h-3.5 text-blue-300" />
                Site & Application • Société Sghaeir Service Industriel
              </div>

              <div>
                <h1 className="text-4xl sm:text-5xl font-extrabold leading-[1.08] tracking-tight">
                  <span className="steel-text">3SI</span> — La mécanique inox de l’étude au devis.
                </h1>
                <p className="mt-5 text-base sm:text-lg text-blue-100/85 leading-relaxed">
                  <strong className="text-white font-semibold">{company.name}</strong> conçoit et équipe des machines industrielles en acier inoxydable brossé : convoyeurs à bande sombre, moules oblongs, bacs d’huile et ensembles automatisés.
                </p>
                <p className="mt-3 text-sm sm:text-base text-slate-300 leading-relaxed">
                  Cette plateforme réunit dans un seul espace les <strong className="text-blue-100">devis chiffrés</strong>, les <strong className="text-blue-100">cahiers des charges</strong>, les <strong className="text-blue-100">vidéos techniques</strong>, la <strong className="text-blue-100">conception de projets</strong> et une <strong className="text-blue-100">visionneuse de fichiers 3D .glb</strong>.
                </p>
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  onClick={() => onNavigate('devis')}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-500 hover:bg-blue-400 text-white font-semibold px-5 py-3 text-sm shadow-lg shadow-blue-900/40 transition-colors"
                >
                  <Calculator className="w-4 h-4" />
                  Créer / gérer un devis
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  onClick={() => onNavigate('visionneuse')}
                  className="inline-flex items-center gap-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-semibold px-5 py-3 text-sm transition-colors"
                >
                  <Box className="w-4 h-4 text-blue-200" />
                  Ouvrir la visionneuse GLB
                </button>
              </div>

              <div className="grid grid-cols-3 gap-4 pt-4 border-t border-white/10">
                <div>
                  <div className="text-2xl font-bold text-white">304 / 316L</div>
                  <div className="text-xs text-blue-200/80">Inox brossé alimentaire</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-white">.glb</div>
                  <div className="text-xs text-blue-200/80">Modèles 3D interactifs</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-white">5 modules</div>
                  <div className="text-xs text-blue-200/80">Connectés en un outil</div>
                </div>
              </div>
            </div>

            {/* Aperçu 3D interactif immédiat */}
            <div className="lg:col-span-7">
              <div className="rounded-3xl bg-white shadow-2xl shadow-black/40 overflow-hidden ring-1 ring-white/20">
                <div className="flex items-center justify-between px-4 py-3 bg-slate-900 text-white">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shrink-0" />
                    <div className="truncate">
                      <div className="text-xs font-semibold text-white truncate">Ligne 5 lames & 5 moules oblongs — Maquette CAO inox brossé</div>
                      <div className="text-[10px] text-slate-400 truncate font-mono">ligne-trempe-5-moules.glb • GLTF 2.0</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => setHeroCycle((v) => !v)}
                      className={`text-xs font-semibold rounded-lg px-3 py-1.5 transition-colors flex items-center gap-1.5 ${
                        heroCycle ? 'bg-blue-500 text-white' : 'bg-blue-500/20 text-blue-100 hover:bg-blue-500/30'
                      }`}
                    >
                      <Play className="w-3 h-3" />
                      {heroCycle ? 'Pause cycle' : 'Simuler le cycle'}
                    </button>
                    <button
                      onClick={() => onNavigate('visionneuse', { openModelUrl: '/models/ligne-trempe-5-moules.glb' })}
                      className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white"
                      title="Ouvrir dans la visionneuse complète"
                    >
                      <Maximize2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <div className="h-[340px] sm:h-[430px] w-full">
                  <GLBViewerCanvas
                    key={heroModelKey}
                    ref={heroCanvasRef}
                    modelUrl="/models/ligne-trempe-5-moules.glb"
                    cyclePlaying={heroCycle}
                    autoRotate={!heroCycle}
                    autoRotateSpeed={0.8}
                    showGrid
                    hintText="Glisser : pivoter • Clic droit : déplacer • Molette : zoom"
                  />
                </div>
                <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
                  <span>Tout métal en inox brossé • Bande sombre • Bac à huile ambré à 5 compartiments</span>
                  <button
                    onClick={() => onNavigate('conception', { prefillProjectId: 'prj-ligne-5-lames' })}
                    className="font-semibold text-blue-700 hover:text-blue-800 inline-flex items-center gap-1"
                  >
                    Étudier ce projet <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= MODULES DE L'APPLICATION ================= */}
      <section className="py-14 bg-[#f6f8fb] border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <div className="text-xs font-bold uppercase tracking-widest text-blue-700 mb-2">Application 3SI</div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                Cinq modules métier connectés au service de vos projets
              </h2>
              <p className="text-slate-600 mt-2 text-sm sm:text-base max-w-3xl">
                Un cahier des charges donne naissance à une conception 3D, validée par des vidéos et la simulation GLB, puis chiffrée en devis professionnel.
              </p>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <ModuleCard
              icon={<Calculator className="w-6 h-6" />}
              title="Devis"
              countLabel={`${quotes.length} devis enregistrés`}
              desc="Bordereau de prix, remises, TVA (19 % par défaut), devis PDF / impression et export CSV."
              cta="Ouvrir Devis"
              onClick={() => onNavigate('devis')}
            />
            <ModuleCard
              icon={<ClipboardList className="w-6 h-6" />}
              title="Cahiers des charges"
              countLabel={`${cahiers.length} cahiers rédigés`}
              desc="Chapitres techniques structurés, normes, matériaux, impressions A4 et modèles 3D liés."
              cta="Ouvrir Cahiers"
              onClick={() => onNavigate('cahiers')}
            />
            <ModuleCard
              icon={<Film className="w-6 h-6" />}
              title="Vidéos"
              countLabel={`${videos.length} vidéos + import`}
              desc="Simulation du cycle automatique, vidéos d'atelier en inox et import de vos propres vidéos."
              cta="Voir les vidéos"
              onClick={() => onNavigate('videos')}
            />
            <ModuleCard
              icon={<Compass className="w-6 h-6" />}
              title="Conception projets"
              countLabel={`${projects.length} projets CAO`}
              desc="Études mécaniques, nomenclatures, génération de devis depuis les composants et notes CAO."
              cta="Explorer les projets"
              onClick={() => onNavigate('conception')}
            />
            <ModuleCard
              icon={<Box className="w-6 h-6" />}
              title="Visionneuse GLB"
              countLabel="4 fichiers .glb inclus"
              desc="Ouvrez vos fichiers .glb : rotation, filaire, coupe, vue éclatée, inox brossé et simulation."
              cta="Ouvrir un .glb"
              onClick={() => onNavigate('visionneuse')}
              highlight
            />
          </div>
        </div>
      </section>

      {/* ================= COMPÉTENCES INOX & PHOTOS RÉELLES ================= */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-12 gap-10 items-center mb-14">
            <div className="lg:col-span-5 space-y-5">
              <div className="text-xs font-bold uppercase tracking-widest text-blue-700">Savoir-faire Sghaeir Service Industriel</div>
              <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight leading-tight">
                Machines et lignes en acier inoxydable brossé, pensées pour l’atelier.
              </h2>
              <p className="text-slate-600 leading-relaxed">
                Nos études et équipements privilégient l’inox brossé pour ses propriétés mécaniques, sa résistance à la corrosion et sa compatibilité avec les environnements de production alimentaire. Le convoyeur utilise une bande sombre et le bain de traitement un bac à huile intégré.
              </p>
              <ul className="space-y-3 text-sm text-slate-700">
                {[
                  'Conception mécanique 3D et simulation de cinématique (cycles automatiques multi-axes)',
                  'Convoyeurs à bande sombre et bâtis tubulaires en inox brossé 304',
                  'Moules oblongs emboutis, plaques multi-moules 5 positions et outillage alimentaire',
                  'Bacs à huile thermostatés à compartiments, pompes, filtration et tuyauterie inox',
                  'Capotages de sécurité à carters grillagés et pupitres de commande conformes',
                ].map((line, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-7 grid sm:grid-cols-2 gap-4">
              <div className="group relative rounded-2xl overflow-hidden shadow-md border border-slate-200 sm:row-span-2 aspect-[3/4] bg-slate-100">
                <img
                  src="/media/photos/WA0015.jpg"
                  alt="Ligne de convoyage en inox brossé sous carters de sécurité grillagés"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/85 via-slate-950/50 to-transparent p-4 pt-14 text-white">
                  <div className="text-xs text-blue-200 font-semibold uppercase tracking-wider">Environnement d’atelier</div>
                  <div className="font-bold text-base mt-1">Convoyage et guidage sous carters inox</div>
                </div>
              </div>
              <PhotoMini
                src="/media/photos/WA0017_thumb.jpg"
                title="Poste de dosage inox et pupitre"
                onClick={() => setLightboxIndex(2)}
              />
              <PhotoMini
                src="/media/photos/WA0018_thumb.jpg"
                title="Bâti inox brossé vu en plongée"
                onClick={() => setLightboxIndex(3)}
              />
            </div>
          </div>

          {/* Galerie complète */}
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2">
              <Factory className="w-5 h-5 text-blue-700" />
              <h3 className="font-bold text-lg text-slate-900">Galerie photos — Inox brossé et ligne industrielle</h3>
            </div>
            <span className="text-xs text-slate-500 hidden sm:inline">Cliquez sur une photo pour l’agrandir</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {GALLERY_ITEMS.map((item, idx) => (
              <button
                key={item.thumb}
                onClick={() => setLightboxIndex(idx)}
                className="group text-left rounded-2xl overflow-hidden bg-slate-50 border border-slate-200 hover:border-blue-300 hover:shadow-lg transition-all"
              >
                <div className="aspect-[4/3] bg-slate-200 overflow-hidden">
                  <img
                    src={item.thumb}
                    alt={item.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
                <div className="p-3">
                  <div className="text-[10px] font-semibold uppercase tracking-wide text-blue-700">{item.tag}</div>
                  <div className="text-xs font-semibold text-slate-800 mt-1 leading-snug line-clamp-2">{item.title}</div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ================= VIDÉOS TECHNIQUES ================= */}
      <section className="py-16 bg-slate-50 border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-blue-700 mb-2">
                <Video className="w-4 h-4" /> Médiathèque vidéo
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                Vidéos de cinématique et de fonctionnement en atelier
              </h2>
            </div>
            <button
              onClick={() => onNavigate('videos')}
              className="self-start inline-flex items-center gap-2 text-sm font-semibold text-blue-700 hover:text-blue-800"
            >
              Accéder à toute la médiathèque <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {videos.slice(0, 2).map((v) => (
              <div key={v.id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition-shadow flex flex-col">
                <button
                  onClick={() => onNavigate('videos', { prefillVideoId: v.id })}
                  className="relative h-64 bg-slate-900 overflow-hidden group text-left block w-full"
                >
                  {v.poster && (
                    <>
                      <img src={v.poster} alt="" className="absolute inset-0 w-full h-full object-cover blur-lg opacity-35 scale-110" />
                      <img
                        src={v.poster}
                        alt={v.title}
                        className="relative w-full h-full object-contain group-hover:scale-[1.03] transition-transform duration-300"
                      />
                    </>
                  )}
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-14 h-14 rounded-full bg-blue-600/90 group-hover:bg-blue-500 text-white flex items-center justify-center shadow-xl transition-transform group-hover:scale-110">
                      <Play className="w-6 h-6 ml-0.5" fill="currentColor" />
                    </div>
                  </div>
                  <div className="absolute top-3 left-3 bg-slate-900/80 text-white text-[11px] font-semibold px-2.5 py-1 rounded-full">
                    {v.badge}
                  </div>
                  <div className="absolute bottom-3 right-3 bg-slate-950/85 text-white text-xs font-mono px-2 py-0.5 rounded">
                    {v.durationLabel}
                  </div>
                </button>
                <div className="p-5 flex-1 flex flex-col">
                  <h3 className="font-bold text-slate-900 text-base leading-snug">{v.title}</h3>
                  <p className="text-sm text-slate-600 mt-2 leading-relaxed flex-1">{v.description}</p>
                  <div className="flex flex-wrap gap-2 mt-4">
                    <button
                      onClick={() => onNavigate('videos', { prefillVideoId: v.id })}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 px-3 py-2"
                    >
                      <Play className="w-3.5 h-3.5" /> Lire dans Vidéos
                    </button>
                    {v.linkedModelUrl && (
                      <button
                        onClick={() => onNavigate('visionneuse', { openModelUrl: v.linkedModelUrl })}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 px-3 py-2"
                      >
                        <Box className="w-3.5 h-3.5" /> Voir le modèle 3D inox
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ================= PROJETS CAO & MÉTHODE ================= */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-8">
            <div className="text-xs font-bold uppercase tracking-widest text-blue-700 mb-2">Conception mécanique • Fichiers .glb</div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">Nos projets de référence en modèles 3D</h2>
            <p className="text-slate-600 mt-2 max-w-3xl text-sm sm:text-base">
              Chaque projet dispose d’un fichier binaire glTF 2.0 (.glb) en inox brossé, d’une nomenclature d’estimation et d’un cahier des charges associé.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-16">
            {featuredProjects.map((p) => (
              <div key={p.id} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5 flex flex-col hover:border-blue-300 hover:shadow-lg transition-all">
                <div className="flex items-center justify-between text-[11px] font-semibold text-blue-700 mb-3">
                  <span className="font-mono bg-blue-50 px-2 py-0.5 rounded">{p.code}</span>
                  <Layers className="w-4 h-4" />
                </div>
                <h3 className="font-bold text-slate-900 leading-snug">{p.name}</h3>
                <p className="text-xs text-slate-600 mt-2 leading-relaxed flex-1 line-clamp-3">{p.subtitle}</p>
                <div className="mt-4 space-y-1.5 text-xs text-slate-600">
                  <div className="truncate"><strong className="text-slate-800">Encombrement :</strong> {p.dimensions}</div>
                  <div className="truncate"><strong className="text-slate-800">Fichier :</strong> <span className="font-mono text-[11px]">{p.modelLabel}</span></div>
                </div>
                <div className="mt-4 pt-3 border-t border-slate-200 flex flex-col gap-2">
                  <button
                    onClick={() => onNavigate('conception', { prefillProjectId: p.id })}
                    className="w-full inline-flex items-center justify-center gap-1.5 text-xs font-semibold rounded-lg bg-slate-900 hover:bg-slate-800 text-white py-2"
                  >
                    Voir la conception <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => onNavigate('visionneuse', { openModelUrl: p.modelUrl })}
                    className="w-full inline-flex items-center justify-center gap-1.5 text-xs font-semibold rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 py-2"
                  >
                    <Box className="w-3.5 h-3.5" /> Ouvrir le .glb
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Processus en 5 étapes reliées à l'application */}
          <div className="rounded-3xl steel-gradient blueprint-grid text-white p-6 sm:p-10">
            <h3 className="text-xl sm:text-2xl font-bold mb-2">La méthode 3SI — du besoin à la mise en service</h3>
            <p className="text-blue-100/80 text-sm mb-8 max-w-3xl">
              Suivez un projet tout au long de notre application, sans quitter l’espace de travail.
            </p>
            <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {[
                { n: '01', t: 'Cahier des charges', d: 'Définition du besoin, matières inox, normes de sécurité.', view: 'cahiers' as AppView },
                { n: '02', t: 'Conception CAO', d: 'Modélisation des machines, assemblages et nomenclatures.', view: 'conception' as AppView },
                { n: '03', t: 'Visualisation & 3D GLB', d: 'Inspection 3D des fichiers .glb, coupe, éclaté et cycle.', view: 'visionneuse' as AppView },
                { n: '04', t: 'Validation vidéo', d: 'Analyse des séquences de cinématique et essais atelier.', view: 'videos' as AppView },
                { n: '05', t: 'Chiffrage & devis', d: 'Bordereau de prix clair, TVA, impression ou PDF.', view: 'devis' as AppView },
              ].map((s) => (
                <button
                  key={s.n}
                  onClick={() => onNavigate(s.view)}
                  className="text-left rounded-2xl bg-white/10 hover:bg-white/18 border border-white/15 p-4 transition-colors group"
                >
                  <div className="text-2xl font-black text-blue-300 group-hover:text-white">{s.n}</div>
                  <div className="font-bold text-sm mt-2">{s.t}</div>
                  <div className="text-xs text-blue-100/75 mt-1.5 leading-relaxed">{s.d}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ================= APPEL CONTACT ================= */}
      <section className="py-12 bg-slate-100 border-t border-slate-200">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <Logo3SI size={56} darkBg={false} showFullName />
          <h2 className="mt-6 text-2xl font-extrabold text-slate-900">Prêt à lancer votre prochain projet mécanique ?</h2>
          <p className="mt-2 text-slate-600 text-sm sm:text-base max-w-2xl mx-auto">
            {company.tagline} — {company.address}{company.email ? ` • ${company.email}` : ''}{company.phone ? ` • ${company.phone}` : ''}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              onClick={() => onNavigate('devis', { openNewQuote: true })}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold px-6 py-3 text-sm"
            >
              <FileSpreadsheet className="w-4 h-4" /> Demander un devis
            </button>
            <button
              onClick={() => onNavigate('cahiers')}
              className="inline-flex items-center gap-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 font-semibold px-6 py-3 text-sm"
            >
              <ShieldCheck className="w-4 h-4 text-slate-600" /> Rédiger un cahier des charges
            </button>
          </div>
        </div>
      </section>

      {/* Lightbox photos */}
      {lightboxIndex !== null && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/92 backdrop-blur flex items-center justify-center p-4"
          onClick={() => setLightboxIndex(null)}
        >
          <button
            onClick={() => setLightboxIndex(null)}
            className="absolute top-4 right-4 p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white"
            aria-label="Fermer"
          >
            <X className="w-6 h-6" />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              setLightboxIndex((i) => (i === null ? null : (i - 1 + GALLERY_ITEMS.length) % GALLERY_ITEMS.length));
            }}
            className="absolute left-3 sm:left-6 p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white"
            aria-label="Photo précédente"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
          <div className="max-w-4xl max-h-[88vh] flex flex-col items-center" onClick={(e) => e.stopPropagation()}>
            <img
              src={GALLERY_ITEMS[lightboxIndex].full}
              alt={GALLERY_ITEMS[lightboxIndex].title}
              className="max-h-[76vh] max-w-full object-contain rounded-xl shadow-2xl"
            />
            <div className="text-center text-white mt-4 max-w-2xl">
              <div className="font-bold">{GALLERY_ITEMS[lightboxIndex].title}</div>
              <div className="text-sm text-slate-300 mt-1">{GALLERY_ITEMS[lightboxIndex].caption}</div>
            </div>
          </div>
          <button
            onClick={(e) => {
              e.stopPropagation();
              setLightboxIndex((i) => (i === null ? null : (i + 1) % GALLERY_ITEMS.length));
            }}
            className="absolute right-3 sm:right-6 p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white"
            aria-label="Photo suivante"
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        </div>
      )}
    </div>
  );
};

const ModuleCard: React.FC<{
  icon: React.ReactNode;
  title: string;
  countLabel: string;
  desc: string;
  cta: string;
  onClick: () => void;
  highlight?: boolean;
}> = ({ icon, title, countLabel, desc, cta, onClick, highlight }) => (
  <button
    onClick={onClick}
    className={`text-left rounded-2xl p-5 border transition-all flex flex-col group ${
      highlight
        ? 'bg-blue-600 border-blue-600 text-white shadow-xl shadow-blue-600/20 hover:bg-blue-700'
        : 'bg-white border-slate-200 hover:border-blue-300 hover:shadow-lg text-slate-900'
    }`}
  >
    <div
      className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 ${
        highlight ? 'bg-white/20 text-white' : 'bg-blue-50 text-blue-700 group-hover:bg-blue-100'
      }`}
    >
      {icon}
    </div>
    <div className="font-bold text-lg">{title}</div>
    <div className={`text-[11px] font-semibold mt-0.5 ${highlight ? 'text-blue-100' : 'text-blue-700'}`}>{countLabel}</div>
    <p className={`text-xs mt-3 leading-relaxed flex-1 ${highlight ? 'text-blue-50/90' : 'text-slate-600'}`}>{desc}</p>
    <div className={`mt-4 inline-flex items-center gap-1 text-xs font-bold ${highlight ? 'text-white' : 'text-slate-900 group-hover:text-blue-700'}`}>
      {cta} <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
    </div>
  </button>
);

const PhotoMini: React.FC<{ src: string; title: string; onClick: () => void }> = ({ src, title, onClick }) => (
  <button
    onClick={onClick}
    className="group relative rounded-2xl overflow-hidden shadow-md border border-slate-200 aspect-[4/3] bg-slate-100 text-left"
  >
    <img src={src} alt={title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/85 to-transparent p-3 pt-8 text-white text-xs font-semibold">
      {title}
    </div>
  </button>
);
