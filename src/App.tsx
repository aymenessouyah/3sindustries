import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Box,
  Building2,
  Calculator,
  ClipboardList,
  Compass,
  Factory,
  Film,
  Home,
  RotateCcw,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  AppView,
  CahierCharge,
  CompanyProfile,
  NavContext,
  ProjectItem,
  Quote,
  VideoItem,
} from './types';
import { DEFAULT_COMPANY } from './data/company';
import { INITIAL_PROJECTS } from './data/projects';
import { INITIAL_Cahiers } from './data/cahiers';
import { INITIAL_VIDEOS } from './data/videos';
import { createInitialQuotes } from './data/quotes';
import { useLocalStorage } from './utils/storage';
import { Logo3SI } from './components/Logo3SI';
import { SiteAccueil } from './components/SiteAccueil';
import { DevisPage } from './components/DevisPage';
import { CahiersPage } from './components/CahiersPage';
import { VideosPage } from './components/VideosPage';
import { ConceptionPage } from './components/ConceptionPage';
import { VisionneusePage } from './components/VisionneusePage';

const VALID_VIEWS: AppView[] = ['accueil', 'devis', 'cahiers', 'videos', 'conception', 'visionneuse'];

interface NavItem {
  id: AppView;
  label: string;
  shortLabel: string;
  icon: React.ReactNode;
  accent?: boolean;
}

export function App() {
  const [view, setView] = useState<AppView>(() => {
    const hash = window.location.hash.replace('#', '') as AppView;
    return VALID_VIEWS.includes(hash) ? hash : 'accueil';
  });

  const [company, setCompany] = useLocalStorage<CompanyProfile>('3si_company_v1', DEFAULT_COMPANY);
  const [quotes, setQuotes] = useLocalStorage<Quote[]>('3si_quotes_v1', () => createInitialQuotes(INITIAL_PROJECTS));
  const [cahiers, setCahiers] = useLocalStorage<CahierCharge[]>('3si_cahiers_v1', INITIAL_Cahiers);
  const [projects, setProjects] = useLocalStorage<ProjectItem[]>('3si_projects_v1', INITIAL_PROJECTS);
  const [customUrlVideos, setCustomUrlVideos] = useLocalStorage<VideoItem[]>('3si_custom_url_videos_v1', []);
  const [sessionVideos, setSessionVideos] = useState<VideoItem[]>([]);

  const [navContext, setNavContext] = useState<NavContext | undefined>(undefined);
  const [navNonce, setNavNonce] = useState(0);

  const [showCompanyModal, setShowCompanyModal] = useState(false);
  const [companyDraft, setCompanyDraft] = useState<CompanyProfile>(company);

  const navigate = useCallback((target: AppView, ctx?: NavContext) => {
    setView(target);
    setNavContext(ctx);
    setNavNonce((n) => n + 1);
    try {
      window.history.replaceState(null, '', target === 'accueil' ? window.location.pathname : `#${target}`);
    } catch {
      // ignore
    }
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      const h = window.location.hash.replace('#', '') as AppView;
      if (VALID_VIEWS.includes(h)) {
        setView(h);
        setNavContext(undefined);
      } else if (!window.location.hash) {
        setView('accueil');
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const allVideosCount = INITIAL_VIDEOS.length + customUrlVideos.length + sessionVideos.length;

  const navItems: NavItem[] = useMemo(
    () => [
      { id: 'accueil', label: 'Site & Services', shortLabel: 'Site', icon: <Home className="w-4 h-4" /> },
      { id: 'devis', label: 'Devis', shortLabel: 'Devis', icon: <Calculator className="w-4 h-4" /> },
      { id: 'cahiers', label: 'Cahiers des charges', shortLabel: 'Cahiers', icon: <ClipboardList className="w-4 h-4" /> },
      { id: 'videos', label: 'Vidéos', shortLabel: 'Vidéos', icon: <Film className="w-4 h-4" /> },
      { id: 'conception', label: 'Conception projets', shortLabel: 'Conception', icon: <Compass className="w-4 h-4" /> },
      { id: 'visionneuse', label: 'Visionneuse GLB', shortLabel: 'GLB 3D', icon: <Box className="w-4 h-4" />, accent: true },
    ],
    []
  );

  const badgeFor = (id: AppView): string | null => {
    switch (id) {
      case 'devis':
        return String(quotes.length);
      case 'cahiers':
        return String(cahiers.length);
      case 'videos':
        return String(allVideosCount);
      case 'conception':
        return String(projects.length);
      default:
        return null;
    }
  };

  const openCompanyModal = () => {
    setCompanyDraft(company);
    setShowCompanyModal(true);
  };

  const saveCompanyModal = () => {
    setCompany(companyDraft);
    setShowCompanyModal(false);
  };

  const resetDemoData = () => {
    if (!window.confirm('Restaurer les projets, devis et cahiers des charges initiaux de 3SI ? Vos modifications sur ces données seront remplacées.')) {
      return;
    }
    setQuotes(createInitialQuotes(INITIAL_PROJECTS));
    setCahiers(INITIAL_Cahiers);
    setProjects(INITIAL_PROJECTS);
    setCustomUrlVideos([]);
    setCompany(DEFAULT_COMPANY);
    setShowCompanyModal(false);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f4f6fa]">
      {/* Barre de navigation principale */}
      <header className="no-print sticky top-0 z-40 bg-slate-950 text-white shadow-xl shadow-slate-950/20 ring-1 ring-white/10">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-[72px] gap-4">
            <button onClick={() => navigate('accueil')} className="text-left focus:outline-none" title="Retour au site 3SI">
              <Logo3SI size={42} darkBg />
            </button>

            {/* Nav large écran */}
            <nav className="hidden xl:flex items-center gap-1">
              {navItems.map((item) => {
                const active = view === item.id;
                const count = badgeFor(item.id);
                return (
                  <button
                    key={item.id}
                    onClick={() => navigate(item.id)}
                    className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${
                      active
                        ? item.accent
                          ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/30'
                          : 'bg-white text-slate-950 shadow-md'
                        : item.accent
                        ? 'bg-blue-500/15 text-blue-200 hover:bg-blue-500/25 ring-1 ring-blue-400/25'
                        : 'text-slate-300 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                    {count && (
                      <span
                        className={`text-[10px] font-bold rounded-md px-1.5 py-0.5 ${
                          active && !item.accent
                            ? 'bg-slate-900 text-white'
                            : item.accent
                            ? 'bg-blue-400/30 text-blue-100'
                            : 'bg-white/10 text-slate-200'
                        }`}
                      >
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={openCompanyModal}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold px-3 py-2 text-blue-100"
                title="Personnaliser les coordonnées de 3SI affichées sur les documents"
              >
                <Building2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Infos société</span>
              </button>
            </div>
          </div>
        </div>

        {/* Barre d'onglets défilante pour écrans < xl (mobile, tablette, laptop) */}
        <div className="xl:hidden border-t border-white/10 bg-slate-900/95 backdrop-blur">
          <div className="max-w-[1600px] mx-auto px-3 py-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {navItems.map((item) => {
              const active = view === item.id;
              const count = badgeFor(item.id);
              return (
                <button
                  key={item.id}
                  onClick={() => navigate(item.id)}
                  className={`shrink-0 inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                    active
                      ? item.accent
                        ? 'bg-blue-500 text-white'
                        : 'bg-white text-slate-950'
                      : item.accent
                      ? 'bg-blue-500/15 text-blue-200'
                      : 'text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {item.icon}
                  <span className="sm:hidden">{item.shortLabel}</span>
                  <span className="hidden sm:inline">{item.label}</span>
                  {count && (
                    <span className={`text-[10px] rounded px-1 ${active ? 'bg-slate-900/15' : 'bg-white/10'}`}>{count}</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Contenu principal */}
      <main className={`flex-1 ${view === 'accueil' ? 'bg-white' : 'bg-[#f4f6fa]'}`}>
        {view === 'accueil' && (
          <SiteAccueil
            company={company}
            quotes={quotes}
            cahiers={cahiers}
            videos={[...INITIAL_VIDEOS, ...customUrlVideos, ...sessionVideos]}
            projects={projects}
            onNavigate={navigate}
          />
        )}

        {view === 'devis' && (
          <DevisPage
            quotes={quotes}
            setQuotes={setQuotes}
            projects={projects}
            company={company}
            navContext={navContext}
            navNonce={navNonce}
          />
        )}

        {view === 'cahiers' && (
          <CahiersPage
            cahiers={cahiers}
            setCahiers={setCahiers}
            projects={projects}
            videos={[...INITIAL_VIDEOS, ...customUrlVideos, ...sessionVideos]}
            company={company}
            onNavigate={navigate}
            navContext={navContext}
            navNonce={navNonce}
          />
        )}

        {view === 'videos' && (
          <VideosPage
            builtInVideos={INITIAL_VIDEOS}
            customUrlVideos={customUrlVideos}
            setCustomUrlVideos={setCustomUrlVideos}
            sessionVideos={sessionVideos}
            setSessionVideos={setSessionVideos}
            onNavigate={navigate}
            navContext={navContext}
            navNonce={navNonce}
          />
        )}

        {view === 'conception' && (
          <ConceptionPage
            projects={projects}
            setProjects={setProjects}
            quotes={quotes}
            onNavigate={navigate}
            navContext={navContext}
            navNonce={navNonce}
          />
        )}

        {view === 'visionneuse' && (
          <VisionneusePage
            projects={projects}
            onNavigate={(v) => navigate(v)}
            navContext={navContext}
            navNonce={navNonce}
          />
        )}
      </main>

      {/* Pied de page commun */}
      <footer className="no-print bg-slate-950 text-slate-400 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="flex flex-col md:flex-row items-start justify-between gap-8">
            <div className="space-y-3 max-w-sm">
              <Logo3SI size={40} darkBg />
              <p className="text-xs text-slate-400 leading-relaxed mt-2">
                {company.tagline}. Conception en acier inoxydable brossé, chiffrage, dossiers techniques, vidéos et maquettes CAO au format .glb.
              </p>
              <div className="text-[11px] text-slate-500">
                {company.address} {company.phone ? `• ${company.phone}` : ''} {company.email ? `• ${company.email}` : ''}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-8 gap-y-2.5 text-xs">
              {navItems.map((n) => (
                <button
                  key={n.id}
                  onClick={() => navigate(n.id)}
                  className={`text-left hover:text-white transition-colors ${
                    view === n.id ? 'text-blue-300 font-semibold' : 'text-slate-300'
                  }`}
                >
                  {n.label}
                </button>
              ))}
            </div>

            <div className="text-xs space-y-2">
              <div className="flex items-center gap-2 text-emerald-400 font-semibold text-[11px]">
                <ShieldCheck className="w-4 h-4" /> Enregistrement local automatique
              </div>
              <p className="text-[11px] text-slate-500 max-w-xs leading-relaxed">
                Vos devis, cahiers des charges et modifications de projets sont conservés dans le stockage local de ce navigateur.
              </p>
              <button
                onClick={() => navigate('accueil')}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-300 hover:text-blue-200"
              >
                <Factory className="w-3 h-3" /> Retour au site vitrine
              </button>
            </div>
          </div>

          <div className="mt-8 pt-5 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-3 text-[11px] text-slate-500">
            <span>© {new Date().getFullYear()} 3SI — Société Sghaeir Service Industriel. Tous droits réservés.</span>
            <span>Site & Application intégrée • Devis • Cahiers des charges • Vidéos • Conception • Fichiers GLB</span>
          </div>
        </div>
      </footer>

      {/* Modal infos société */}
      {showCompanyModal && (
        <div className="no-print fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-lg text-slate-900 flex items-center gap-2">
                <Building2 className="w-5 h-5 text-blue-600" /> Coordonnées de 3SI sur les documents
              </h3>
              <button onClick={() => setShowCompanyModal(false)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-500 -mt-2">
              Ces informations apparaissent sur vos devis imprimés, les cahiers des charges et le pied de page du site.
            </p>
            <div className="space-y-3 text-xs">
              <label className="block">
                <span className="font-semibold text-slate-700">Raison sociale / en-tête</span>
                <input
                  value={companyDraft.name}
                  onChange={(e) => setCompanyDraft({ ...companyDraft, name: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </label>
              <label className="block">
                <span className="font-semibold text-slate-700">Signature / slogan d’activité</span>
                <input
                  value={companyDraft.tagline}
                  onChange={(e) => setCompanyDraft({ ...companyDraft, tagline: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="font-semibold text-slate-700">Adresse</span>
                  <input
                    value={companyDraft.address}
                    onChange={(e) => setCompanyDraft({ ...companyDraft, address: e.target.value })}
                    placeholder="Adresse, ville, pays"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </label>
                <label className="block">
                  <span className="font-semibold text-slate-700">Téléphone</span>
                  <input
                    value={companyDraft.phone}
                    onChange={(e) => setCompanyDraft({ ...companyDraft, phone: e.target.value })}
                    placeholder="+216 ..."
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </label>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="font-semibold text-slate-700">E-mail</span>
                  <input
                    value={companyDraft.email}
                    onChange={(e) => setCompanyDraft({ ...companyDraft, email: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </label>
                <label className="block">
                  <span className="font-semibold text-slate-700">Matricule fiscal (optionnel)</span>
                  <input
                    value={companyDraft.mf}
                    onChange={(e) => setCompanyDraft({ ...companyDraft, mf: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </label>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <button
                onClick={resetDemoData}
                className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-rose-600 hover:text-rose-700"
                title="Réinitialiser les données d'exemple et les coordonnées"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Réinitialiser les données initiales
              </button>
              <div className="flex gap-2">
                <button
                  onClick={() => setShowCompanyModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-semibold text-xs"
                >
                  Annuler
                </button>
                <button
                  onClick={saveCompanyModal}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs"
                >
                  Enregistrer
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
