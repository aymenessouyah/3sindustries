import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Box,
  Check,
  ChevronRight,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Film,
  Link2,
  Plus,
  Printer,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { AppView, CahierCharge, CompanyProfile, NavContext, ProjectItem, VideoItem } from '../types';
import { downloadTextFile, todayIso, uid } from '../utils/format';
import { CahierDocument } from './CahierDocument';
import { GLBViewerCanvas } from './GLBViewerCanvas';

interface Props {
  cahiers: CahierCharge[];
  setCahiers: React.Dispatch<React.SetStateAction<CahierCharge[]>>;
  projects: ProjectItem[];
  videos: VideoItem[];
  company: CompanyProfile;
  onNavigate: (view: AppView, ctx?: NavContext) => void;
  navContext?: NavContext;
  navNonce?: number;
}

const STATUS_STYLE: Record<CahierCharge['status'], string> = {
  brouillon: 'bg-slate-100 text-slate-700 ring-slate-200',
  'en étude': 'bg-amber-50 text-amber-800 ring-amber-200',
  validé: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
};

const DEFAULT_NORMS = [
  'NF EN ISO 12100 (Sécurité des machines)',
  'NF EN 1672-2 (Sécurité des machines alimentaires)',
  'NF EN ISO 14120 (Capotages de protection)',
  'NF EN 60204-1 (Équipement électrique)',
];

const DEFAULT_CHAPTER_TITLES = [
  '1. Objet et périmètre du projet',
  '2. Spécifications fonctionnelles et cycle de fonctionnement',
  '3. Caractéristiques mécaniques, dimensions et matériaux (inox brossé)',
  '4. Sécurité, ergonomie et normes applicables',
  '5. Maintenance, hygiène et accessibilité',
  '6. Essais, réception et livrables (plans, fichiers GLB, vidéos)',
];

export const CahiersPage: React.FC<Props> = ({
  cahiers,
  setCahiers,
  projects,
  videos,
  company,
  onNavigate,
  navContext,
  navNonce = 0,
}) => {
  const [selectedId, setSelectedId] = useState<string | null>(cahiers[0]?.id ?? null);
  const [draft, setDraft] = useState<CahierCharge | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'tous' | CahierCharge['status']>('tous');
  const [showNewModal, setShowNewModal] = useState(false);
  const [normsInput, setNormsInput] = useState('');
  const [show3DPreview, setShow3DPreview] = useState(false);

  // Champs modal création
  const [tplProjectId, setTplProjectId] = useState<string>('prj-ligne-5-lames');
  const [newTitle, setNewTitle] = useState('');
  const [newClient, setNewClient] = useState('');
  const [newMaterial, setNewMaterial] = useState('Inox 304 brossé (matériaux en contact produit : Inox 304)');

  const [toast, setToast] = useState<string | null>(null);
  const notify = (m: string) => {
    setToast(m);
    setTimeout(() => setToast(null), 2800);
  };

  useEffect(() => {
    if (navNonce === 0 || !navContext) return;
    if (navContext.prefillCahierId) {
      const exists = cahiers.some((c) => c.id === navContext.prefillCahierId);
      if (exists) {
        setSelectedId(navContext.prefillCahierId);
        setDraft(null);
      }
    }
    if (navContext.prefillProjectId) {
      const linked = cahiers.find((c) => c.linkedProjectId === navContext.prefillProjectId);
      if (linked) {
        setSelectedId(linked.id);
        setDraft(null);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navNonce]);

  const filtered = useMemo(() => {
    return cahiers
      .filter((c) => (statusFilter === 'tous' ? true : c.status === statusFilter))
      .filter((c) => {
        if (!search.trim()) return true;
        const n = search.toLowerCase();
        return (
          c.code.toLowerCase().includes(n) ||
          c.title.toLowerCase().includes(n) ||
          c.client.toLowerCase().includes(n) ||
          c.material.toLowerCase().includes(n)
        );
      });
  }, [cahiers, search, statusFilter]);

  const selected = useMemo(() => {
    if (draft && (!selectedId || draft.id === selectedId)) return draft;
    return cahiers.find((c) => c.id === selectedId) || filtered[0] || null;
  }, [cahiers, draft, selectedId, filtered]);

  const shown = draft || selected;

  useEffect(() => {
    if (!draft && selected && selected.id !== selectedId) setSelectedId(selected.id);
  }, [selected, selectedId, draft]);

  const linkedProject = selected ? projects.find((p) => p.id === selected.linkedProjectId || p.cahierId === selected.id) : undefined;
  const linkedVideoItem = selected
    ? videos.find((v) => v.id === selected.linkedVideo) ||
      (linkedProject?.videoId ? videos.find((v) => v.id === linkedProject.videoId) : undefined)
    : undefined;

  const startEdit = (c: CahierCharge) => {
    setDraft(JSON.parse(JSON.stringify(c)));
    setNormsInput(c.norms.join(', '));
  };

  const saveDraft = () => {
    if (!draft) return;
    const finalItem: CahierCharge = {
      ...draft,
      norms: normsInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      updatedAt: todayIso(),
    };
    setCahiers((prev) => (prev.some((c) => c.id === finalItem.id) ? prev.map((c) => (c.id === finalItem.id ? finalItem : c)) : [finalItem, ...prev]));
    setSelectedId(finalItem.id);
    setDraft(null);
    notify('Cahier des charges enregistré.');
  };

  const exportTxt = (c: CahierCharge) => {
    const lines = [
      `3SI — Sghaeir Service Industriel`,
      `CAHIER DES CHARGES TECHNIQUE`,
      `${c.code} — ${c.title}`,
      `Statut : ${c.status} | Mise à jour : ${c.updatedAt}`,
      `Client : ${c.client} | Domaine : ${c.domain}`,
      `Matériaux : ${c.material}`,
      ``,
      `Résumé :`,
      c.summary,
      ``,
      `Normes et références :`,
      ...c.norms.map((n) => ` - ${n}`),
      ``,
      ...c.chapters.flatMap((ch) => [ch.title, ch.content, ``]),
    ];
    downloadTextFile(`${c.code}.txt`, lines.join('\n'));
    notify('Document texte téléchargé.');
  };

  const exportJson = (c: CahierCharge) => {
    downloadTextFile(`${c.code}.json`, JSON.stringify(c, null, 2), 'application/json');
  };

  const duplicateCahier = (c: CahierCharge) => {
    const year = new Date().getFullYear();
    const copy: CahierCharge = {
      ...JSON.parse(JSON.stringify(c)),
      id: uid('cc'),
      code: `${c.code}-COPIE`,
      title: `${c.title} (copie)`,
      status: 'brouillon',
      updatedAt: todayIso(),
      chapters: c.chapters.map((ch) => ({ ...ch, id: uid('ch') })),
    };
    void year;
    setCahiers((prev) => [copy, ...prev]);
    setSelectedId(copy.id);
    setDraft(null);
    notify('Cahier des charges dupliqué.');
  };

  const deleteCahier = (c: CahierCharge) => {
    if (!window.confirm(`Supprimer le cahier des charges « ${c.title} » ?`)) return;
    const rest = cahiers.filter((x) => x.id !== c.id);
    setCahiers(rest);
    setSelectedId(rest[0]?.id || null);
    if (draft?.id === c.id) setDraft(null);
  };

  const changeStatus = (c: CahierCharge, st: CahierCharge['status']) => {
    setCahiers((prev) => prev.map((x) => (x.id === c.id ? { ...x, status: st, updatedAt: todayIso() } : x)));
  };

  const openNewModal = (preProjectId?: string) => {
    setTplProjectId(preProjectId || 'blank');
    if (preProjectId) {
      const p = projects.find((x) => x.id === preProjectId);
      if (p) {
        setNewTitle(`Cahier des charges — ${p.name}`);
        setNewMaterial(p.material);
      }
    } else {
      setNewTitle('');
      setNewMaterial('Inox 304 brossé');
    }
    setShowNewModal(true);
  };

  const createFromModal = () => {
    const p = projects.find((x) => x.id === tplProjectId);
    const newCode = `CC-3SI-${new Date().getFullYear()}-${String(Math.floor(100 + Math.random() * 899))}`;
    let chapters: CahierCharge['chapters'];
    if (p) {
      // Réutiliser la structure des chapitres du cahier lié au projet comme base de rédaction
      const srcCc = cahiers.find((c) => c.linkedProjectId === p.id || p.cahierId === c.id);
      if (srcCc) {
        chapters = srcCc.chapters.map((ch) => ({ id: uid('ch'), title: ch.title, content: ch.content }));
      } else {
        chapters = DEFAULT_CHAPTER_TITLES.map((t) => ({ id: uid('ch'), title: t, content: `Caractéristiques prévues pour : ${p.name}\nMatériaux : ${p.material}\n\n(À compléter par le bureau d’études…)` }));
      }
    } else {
      chapters = DEFAULT_CHAPTER_TITLES.map((t) => ({ id: uid('ch'), title: t, content: '' }));
    }

    const item: CahierCharge = {
      id: uid('cc'),
      code: newCode,
      title: newTitle.trim() || (p ? `Cahier des charges — ${p.name}` : 'Nouveau cahier des charges technique'),
      client: newClient.trim() || 'À définir',
      domain: p ? p.category : 'Conception mécanique industrielle',
      material: newMaterial || p?.material || 'Inox 304 brossé',
      status: 'brouillon',
      updatedAt: todayIso(),
      summary: p
        ? `Dossier technique basé sur le projet ${p.code} (${p.name}). ${p.summary}`
        : 'Spécifiez dans ce résumé le contexte industriel, la finalité de l’équipement et les contraintes majeures du client.',
      norms: [...DEFAULT_NORMS],
      chapters,
      linkedModel: p?.modelUrl,
      linkedProjectId: p?.id,
      linkedVideo: p?.videoId,
    };
    setCahiers((prev) => [item, ...prev]);
    setSelectedId(item.id);
    setDraft(item);
    setNormsInput(item.norms.join(', '));
    setSearch('');
    setStatusFilter('tous');
    setShowNewModal(false);
    setNewClient('');
  };

  return (
    <>
      {shown && (
        <div className="print-only">
          <CahierDocument cahier={shown} company={company} />
        </div>
      )}

      <div className="no-print max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
          <div>
            <div className="text-xs font-bold uppercase tracking-widest text-blue-700">Application 3SI • Spécifications techniques</div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mt-1">Cahiers des charges</h1>
            <p className="text-sm text-slate-600 mt-1">
              Rédaction, structuration par chapitres, normes, liens directs vers les modèles GLB, vidéos et projets associés.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button
              onClick={() => openNewModal()}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold px-4 py-2.5 text-sm shadow-sm"
            >
              <Plus className="w-4 h-4" /> Nouveau cahier des charges
            </button>
          </div>
        </div>

        {/* Modèles de démarrage rapide */}
        <div className="mb-6 rounded-2xl bg-slate-900 blueprint-grid text-white p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="text-xs font-bold uppercase tracking-wider text-blue-200">Gabarits de cahiers des charges prêts à l'emploi</div>
            <span className="text-[11px] text-slate-300">Génère automatiquement un dossier structuré à personnaliser</span>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {projects.map((p) => (
              <button
                key={p.id}
                onClick={() => {
                  openNewModal(p.id);
                  setNewTitle(`Cahier des charges — ${p.name}`);
                  setNewMaterial(p.material);
                }}
                className="text-left rounded-xl bg-white/10 hover:bg-white/20 border border-white/10 p-3 transition-colors group"
              >
                <div className="text-[10px] font-mono text-blue-300">{p.code}</div>
                <div className="text-xs font-semibold mt-1 leading-snug line-clamp-2">{p.name}</div>
                <div className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-blue-300 group-hover:text-white">
                  Utiliser ce gabarit <ChevronRight className="w-3 h-3" />
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Liste */}
          <aside className="lg:col-span-4 xl:col-span-3 space-y-3">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Rechercher code, client, inox…"
                  className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(['tous', 'brouillon', 'en étude', 'validé'] as const).map((st) => (
                  <button
                    key={st}
                    onClick={() => setStatusFilter(st)}
                    className={`text-[11px] font-semibold rounded-lg px-2.5 py-1 ${
                      statusFilter === st ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {st === 'tous' ? 'Tous' : st}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              {filtered.map((c) => {
                const active = shown?.id === c.id;
                return (
                  <button
                    key={c.id}
                    onClick={() => {
                      setDraft(null);
                      setSelectedId(c.id);
                      setShow3DPreview(false);
                    }}
                    className={`w-full text-left rounded-2xl p-4 border transition-all ${
                      active ? 'bg-blue-50/80 border-blue-400 ring-1 ring-blue-300' : 'bg-white border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-bold text-blue-700">{c.code}</span>
                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ring-1 ${STATUS_STYLE[c.status]}`}>
                        {c.status}
                      </span>
                    </div>
                    <div className="mt-1.5 font-semibold text-xs text-slate-900 leading-snug">{c.title}</div>
                    <div className="mt-1.5 text-[11px] text-slate-500">
                      {c.chapters.length} chapitres • {c.norms.length} normes
                    </div>
                  </button>
                );
              })}
              {filtered.length === 0 && (
                <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-8 text-center text-xs text-slate-500">
                  Aucun cahier ne correspond à votre recherche.
                </div>
              )}
            </div>
          </aside>

          {/* Document sélectionné */}
          <div className="lg:col-span-8 xl:col-span-9 space-y-4">
            {shown ? (
              <>
                {/* Barre d'outils */}
                <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    {!draft && selected && (
                      <select
                        value={selected.status}
                        onChange={(e) => changeStatus(selected, e.target.value as CahierCharge['status'])}
                        className={`text-xs font-semibold rounded-lg border-0 ring-1 px-2.5 py-1.5 ${STATUS_STYLE[selected.status]}`}
                      >
                        <option value="brouillon">Statut : brouillon</option>
                        <option value="en étude">Statut : en étude</option>
                        <option value="validé">Statut : validé</option>
                      </select>
                    )}
                    {draft && <span className="text-xs font-semibold text-blue-700 bg-blue-50 rounded-lg px-3 py-1.5">Édition du document…</span>}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {!draft ? (
                      <>
                        <button
                          onClick={() => startEdit(shown)}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white px-3 py-2"
                        >
                          Modifier
                        </button>
                        {selected?.linkedModel && (
                          <button
                            onClick={() => setShow3DPreview((s) => !s)}
                            className={`inline-flex items-center gap-1.5 text-xs font-semibold rounded-lg px-3 py-2 ${
                              show3DPreview ? 'bg-indigo-600 text-white' : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
                            }`}
                          >
                            <Box className="w-3.5 h-3.5" /> {show3DPreview ? 'Masquer le 3D' : 'Aperçu 3D'}
                          </button>
                        )}
                        <button
                          onClick={() => exportTxt(shown)}
                          className="inline-flex items-center gap-1 text-xs font-semibold rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 px-2.5 py-2"
                        >
                          <Download className="w-3.5 h-3.5" /> .txt
                        </button>
                        <button
                          onClick={() => exportJson(shown)}
                          className="inline-flex items-center gap-1 text-xs font-semibold rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 px-2.5 py-2"
                          title="Exporter le document structuré en JSON"
                        >
                          JSON
                        </button>
                        <button
                          onClick={() => duplicateCahier(shown)}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-2"
                        >
                          <Copy className="w-3.5 h-3.5" /> Dupliquer
                        </button>
                        <button
                          onClick={() => window.print()}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold rounded-lg bg-slate-900 hover:bg-slate-800 text-white px-3 py-2"
                        >
                          <Printer className="w-3.5 h-3.5" /> Imprimer / PDF
                        </button>
                        <button
                          onClick={() => deleteCahier(shown)}
                          className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg"
                          title="Supprimer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          onClick={saveDraft}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2"
                        >
                          <Check className="w-3.5 h-3.5" /> Enregistrer
                        </button>
                        <button
                          onClick={() => setDraft(null)}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-2"
                        >
                          <X className="w-3.5 h-3.5" /> Annuler
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Liens croisés vers modèle GLB, projet, vidéo et devis */}
                {!draft && selected && (
                  <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center gap-2.5">
                    <span className="text-xs font-semibold text-slate-500 mr-1 flex items-center gap-1.5">
                      <Link2 className="w-3.5 h-3.5" /> Dossier connecté :
                    </span>
                    {selected.linkedModel && (
                      <button
                        onClick={() => onNavigate('visionneuse', { openModelUrl: selected.linkedModel })}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 px-3 py-1.5"
                      >
                        <Box className="w-3.5 h-3.5" /> Modèle GLB ({selected.linkedModel.split('/').pop()})
                      </button>
                    )}
                    {linkedProject && (
                      <button
                        onClick={() => onNavigate('conception', { prefillProjectId: linkedProject.id })}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-1.5"
                      >
                        <FileText className="w-3.5 h-3.5" /> Projet {linkedProject.code}
                      </button>
                    )}
                    {linkedVideoItem && (
                      <button
                        onClick={() => onNavigate('videos', { prefillVideoId: linkedVideoItem.id })}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-1.5"
                      >
                        <Film className="w-3.5 h-3.5" /> Vidéo liée
                      </button>
                    )}
                    <button
                      onClick={() => {
                        if (linkedProject) {
                          onNavigate('devis', { prefillProjectId: linkedProject.id, openNewQuote: true });
                        } else {
                          onNavigate('devis', { openNewQuote: true });
                        }
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 px-3 py-1.5"
                    >
                      <ExternalLink className="w-3.5 h-3.5" /> Chiffrer en devis
                    </button>
                  </div>
                )}

                {/* Aperçu 3D lié intégré */}
                {show3DPreview && selected?.linkedModel && !draft && (
                  <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-md">
                    <div className="flex items-center justify-between px-4 py-2.5 bg-slate-900 text-white text-xs">
                      <span>Maquette CAO associée au cahier des charges — glisser pour pivoter</span>
                      <button
                        onClick={() => onNavigate('visionneuse', { openModelUrl: selected.linkedModel })}
                        className="underline text-blue-300 hover:text-blue-200"
                      >
                        Ouvrir dans la visionneuse avancée
                      </button>
                    </div>
                    <div className="h-[420px]">
                      <GLBViewerCanvas modelUrl={selected.linkedModel} showGrid hintText="Vue 3D de référence — inox brossé" />
                    </div>
                  </div>
                )}

                {/* Contenu */}
                {!draft ? (
                  <CahierDocument cahier={selected!} company={company} />
                ) : (
                  <div className="space-y-4">
                    <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3 text-xs">
                      <h3 className="font-bold text-sm text-slate-900">Informations générales du cahier</h3>
                      <div className="grid sm:grid-cols-3 gap-3">
                        <label className="block">
                          <span className="font-semibold text-slate-700">Code document</span>
                          <input
                            value={draft.code}
                            onChange={(e) => setDraft({ ...draft, code: e.target.value })}
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono"
                          />
                        </label>
                        <label className="block sm:col-span-2">
                          <span className="font-semibold text-slate-700">Titre du cahier des charges</span>
                          <input
                            value={draft.title}
                            onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                          />
                        </label>
                      </div>
                      <div className="grid sm:grid-cols-3 gap-3">
                        <label className="block">
                          <span className="font-semibold text-slate-700">Client / Maître d'ouvrage</span>
                          <input
                            value={draft.client}
                            onChange={(e) => setDraft({ ...draft, client: e.target.value })}
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                          />
                        </label>
                        <label className="block">
                          <span className="font-semibold text-slate-700">Domaine / équipement</span>
                          <input
                            value={draft.domain}
                            onChange={(e) => setDraft({ ...draft, domain: e.target.value })}
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                          />
                        </label>
                        <label className="block">
                          <span className="font-semibold text-slate-700">Matériaux</span>
                          <input
                            value={draft.material}
                            onChange={(e) => setDraft({ ...draft, material: e.target.value })}
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                          />
                        </label>
                      </div>
                      <label className="block">
                        <span className="font-semibold text-slate-700">Résumé et objectifs</span>
                        <textarea
                          rows={3}
                          value={draft.summary}
                          onChange={(e) => setDraft({ ...draft, summary: e.target.value })}
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                        />
                      </label>
                      <label className="block">
                        <span className="font-semibold text-slate-700">Normes et références (séparées par des virgules)</span>
                        <input
                          value={normsInput}
                          onChange={(e) => setNormsInput(e.target.value)}
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                        />
                      </label>
                      <div className="flex items-center gap-2">
                        <label className="font-semibold text-slate-700">Modèle GLB lié (chemin URL du .glb) :</label>
                        <input
                          value={draft.linkedModel || ''}
                          onChange={(e) => setDraft({ ...draft, linkedModel: e.target.value || undefined })}
                          placeholder="/models/ligne-trempe-5-moules.glb"
                          className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 font-mono"
                        />
                      </div>
                    </section>

                    {/* Chapitres éditables */}
                    <div className="space-y-3">
                      {draft.chapters.map((ch, idx) => (
                        <section key={ch.id} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-blue-700">Chapitre {idx + 1}</span>
                            <div className="flex items-center gap-1">
                              <button
                                disabled={idx === 0}
                                onClick={() => {
                                  const arr = [...draft.chapters];
                                  [arr[idx - 1], arr[idx]] = [arr[idx], arr[idx - 1]];
                                  setDraft({ ...draft, chapters: arr });
                                }}
                                className="p-1.5 rounded-md hover:bg-slate-100 text-slate-500 disabled:opacity-30"
                                title="Déplacer vers le haut"
                              >
                                <ArrowUp className="w-4 h-4" />
                              </button>
                              <button
                                disabled={idx === draft.chapters.length - 1}
                                onClick={() => {
                                  const arr = [...draft.chapters];
                                  [arr[idx + 1], arr[idx]] = [arr[idx], arr[idx + 1]];
                                  setDraft({ ...draft, chapters: arr });
                                }}
                                className="p-1.5 rounded-md hover:bg-slate-100 text-slate-500 disabled:opacity-30"
                                title="Déplacer vers le bas"
                              >
                                <ArrowDown className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() =>
                                  setDraft({ ...draft, chapters: draft.chapters.filter((x) => x.id !== ch.id) })
                                }
                                className="p-1.5 rounded-md hover:bg-rose-50 text-slate-400 hover:text-rose-600"
                                title="Supprimer ce chapitre"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                          <input
                            value={ch.title}
                            onChange={(e) =>
                              setDraft({
                                ...draft,
                                chapters: draft.chapters.map((x) => (x.id === ch.id ? { ...x, title: e.target.value } : x)),
                              })
                            }
                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold"
                          />
                          <textarea
                            rows={Math.min(20, Math.max(5, ch.content.split('\n').length + 2))}
                            value={ch.content}
                            onChange={(e) =>
                              setDraft({
                                ...draft,
                                chapters: draft.chapters.map((x) => (x.id === ch.id ? { ...x, content: e.target.value } : x)),
                              })
                            }
                            placeholder="Saisissez les exigences techniques. Utilisez des tirets (•) et des sauts de ligne pour structurer la lecture."
                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs leading-relaxed"
                          />
                        </section>
                      ))}
                    </div>

                    <button
                      onClick={() =>
                        setDraft({
                          ...draft,
                          chapters: [
                            ...draft.chapters,
                            {
                              id: uid('ch'),
                              title: `${draft.chapters.length + 1}. Nouveau chapitre technique`,
                              content: '',
                            },
                          ],
                        })
                      }
                      className="w-full rounded-2xl border-2 border-dashed border-slate-300 hover:border-blue-400 hover:bg-blue-50/40 py-4 text-xs font-bold text-slate-600 hover:text-blue-700 flex items-center justify-center gap-2"
                    >
                      <Plus className="w-4 h-4" /> Ajouter un chapitre
                    </button>
                  </div>
                )}
              </>
            ) : (
              <div className="bg-white rounded-2xl border border-dashed border-slate-300 py-20 text-center">
                <FileText className="w-12 h-12 mx-auto text-slate-300 mb-3" />
                <div className="font-bold text-slate-700">Aucun cahier des charges sélectionné</div>
                <button
                  onClick={() => openNewModal()}
                  className="mt-4 inline-flex items-center gap-2 rounded-xl bg-blue-600 text-white font-semibold px-4 py-2.5 text-xs"
                >
                  <Plus className="w-4 h-4" /> Créer un cahier des charges
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal nouveau cahier */}
      {showNewModal && (
        <div className="no-print fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-lg text-slate-900 flex items-center gap-2">
                <FileText className="w-5 h-5 text-blue-600" /> Nouveau cahier des charges
              </h3>
              <button onClick={() => setShowNewModal(false)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <label className="block">
                <span className="font-semibold text-slate-700">Modèle de démarrage</span>
                <select
                  value={tplProjectId}
                  onChange={(e) => {
                    const val = e.target.value;
                    setTplProjectId(val);
                    const p = projects.find((x) => x.id === val);
                    if (p) {
                      setNewTitle(`Cahier des charges — ${p.name}`);
                      setNewMaterial(p.material);
                    } else {
                      setNewTitle('');
                      setNewMaterial('Inox 304 brossé');
                    }
                  }}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                >
                  <option value="blank">Cahier vierge structuré en 6 chapitres standards (inox)</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      Projet {p.code} — {p.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="font-semibold text-slate-700">Titre du cahier des charges</span>
                <input
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Ex. Cahier des charges — Ligne de conditionnement inox"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                />
              </label>
              <label className="block">
                <span className="font-semibold text-slate-700">Client / maître d’ouvrage</span>
                <input
                  value={newClient}
                  onChange={(e) => setNewClient(e.target.value)}
                  placeholder="Société cliente"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                />
              </label>
              <label className="block">
                <span className="font-semibold text-slate-700">Matériaux principaux</span>
                <input
                  value={newMaterial}
                  onChange={(e) => setNewMaterial(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                />
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setShowNewModal(false)}
                className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 font-semibold text-xs"
              >
                Annuler
              </button>
              <button
                onClick={createFromModal}
                className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs"
              >
                Créer et rédiger
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="no-print fixed bottom-6 right-6 z-50 bg-slate-900 text-white text-xs font-semibold px-4 py-3 rounded-xl shadow-xl flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-400" /> {toast}
        </div>
      )}
    </>
  );
};
