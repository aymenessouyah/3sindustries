import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Box,
  Calculator,
  Check,
  CheckCircle2,
  ClipboardList,
  Compass,
  Download,
  Edit3,
  ExternalLink,
  FilePlus2,
  Film,
  Layers,
  Pause,
  Play,
  Rotate3d,
  Save,
  Sparkles,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import { AppView, NavContext, ProjectItem, Quote } from '../types';
import { CYCLE_STEPS, CYCLE_TOTAL_DURATION } from '../data/cycle';
import { downloadTextFile, formatMoney, uid } from '../utils/format';
import {
  CycleUiState,
  GLBViewerCanvas,
  GLBViewerHandle,
  ManualKinematics,
} from './GLBViewerCanvas';

interface Props {
  projects: ProjectItem[];
  setProjects: React.Dispatch<React.SetStateAction<ProjectItem[]>>;
  quotes: Quote[];
  onNavigate: (view: AppView, ctx?: NavContext) => void;
  navContext?: NavContext;
  navNonce?: number;
}

const INITIAL_CYCLE_UI: CycleUiState = {
  time: 0,
  progress: 0,
  stepIndex: 0,
  stepTitle: CYCLE_STEPS[0].title,
  shortTitle: CYCLE_STEPS[0].shortTitle,
  descantMm: 0,
  transPercent: 0,
};

const MODEL_CHOICES = [
  { url: '/models/ligne-trempe-5-moules.glb', label: 'Ligne complète 5 lames / 5 moules (animée)' },
  { url: '/models/convoyeur-inox-modulaire.glb', label: 'Convoyeur à bande modulaire inox 3,6 m' },
  { url: '/models/plaque-5-moules-oblongs.glb', label: 'Plaque 5 moules oblongs inox' },
  { url: '/models/station-bac-huile-thermostate.glb', label: 'Station bain d’huile thermostaté & filtration' },
];

export const ConceptionPage: React.FC<Props> = ({
  projects,
  setProjects,
  quotes,
  onNavigate,
  navContext,
  navNonce = 0,
}) => {
  const [selectedId, setSelectedId] = useState<string>(projects[0]?.id || 'prj-ligne-5-lames');
  const [detailTab, setDetailTab] = useState<'presentation' | 'bom' | 'docs'>('presentation');
  const [draft, setDraft] = useState<ProjectItem | null>(null);
  const [noteDraft, setNoteDraft] = useState<string>('');

  // Vue 3D
  const [autoRotate, setAutoRotate] = useState(true);
  const [wireframe, setWireframe] = useState(false);
  const [inoxMaterial, setInoxMaterial] = useState(false);
  const [explode, setExplode] = useState(0);

  // Simulation
  const [cyclePlaying, setCyclePlaying] = useState(false);
  const [cycleSpeed, setCycleSpeed] = useState(1);
  const [cycleSeek, setCycleSeek] = useState<{ time: number; nonce: number } | null>(null);
  const [cycleUi, setCycleUi] = useState<CycleUiState>(INITIAL_CYCLE_UI);
  const [manualMode, setManualMode] = useState(false);
  const [manualTrans, setManualTrans] = useState(0);
  const [manualDesc, setManualDesc] = useState(0);

  // Nouveau projet modal
  const [showNewModal, setShowNewModal] = useState(false);
  const [npName, setNpName] = useState('');
  const [npCode, setNpCode] = useState('');
  const [npCategory, setNpCategory] = useState('Machine inox sur étude');
  const [npMaterial, setNpMaterial] = useState('Inox 304 brossé');
  const [npDims, setNpDims] = useState('');
  const [npMass, setNpMass] = useState(250);
  const [npSummary, setNpSummary] = useState('');
  const [npModelUrl, setNpModelUrl] = useState(MODEL_CHOICES[0].url);

  const [toast, setToast] = useState<string | null>(null);
  const notify = (m: string) => {
    setToast(m);
    setTimeout(() => setToast(null), 2800);
  };

  useEffect(() => {
    if (navNonce === 0 || !navContext) return;
    if (navContext.prefillProjectId) {
      const exists = projects.some((p) => p.id === navContext.prefillProjectId);
      if (exists) {
        setSelectedId(navContext.prefillProjectId);
        setDraft(null);
        setDetailTab('presentation');
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navNonce]);

  const selected = useMemo(() => {
    return projects.find((p) => p.id === (draft ? draft.id : selectedId)) || projects[0];
  }, [projects, selectedId, draft]);

  useEffect(() => {
    if (selected) setNoteDraft(selected.customNotes || '');
  }, [selected?.id]);

  const bomTotalHt = useMemo(() => {
    return (selected?.bom || []).reduce((acc, b) => acc + b.quantity * b.unitPrice, 0);
  }, [selected]);

  const linkedCahierId = selected?.cahierId;
  const linkedVideoId = selected?.videoId;

  // Devis dont au moins une ligne correspond à un composant du projet
  const relatedQuotes = useMemo(() => {
    if (!selected) return [];
    const bomNames = new Set(selected.bom.map((b) => b.designation));
    return quotes.filter((q) => q.lines.some((l) => bomNames.has(l.designation)));
  }, [quotes, selected]);

  const exportBomCsv = () => {
    if (!selected) return;
    const esc = (s: string | number) => `"${String(s).replace(/"/g, '""')}"`;
    const rows = [
      ['Nomenclature', selected.code, selected.name],
      ['Matériau', selected.material],
      [],
      ['N°', 'Désignation', 'Spécifications', 'Quantité', 'Unité', 'Prix unitaire HT (TND)', 'Total HT (TND)'],
      ...selected.bom.map((b, i) => [
        String(i + 1),
        esc(b.designation),
        esc(b.specs),
        String(b.quantity),
        esc(b.unit),
        String(b.unitPrice),
        String(b.quantity * b.unitPrice),
      ]),
      [],
      ['Total HT estimatif', String(bomTotalHt)],
    ];
    downloadTextFile(`Nomenclature_${selected.code}.csv`, '\uFEFF' + rows.map((r) => r.map(esc).join(';')).join('\r\n'), 'text/csv;charset=utf-8');
    notify('Nomenclature exportée au format CSV (Excel).');
  };

  const startEditProject = () => {
    if (!selected) return;
    setDraft(JSON.parse(JSON.stringify(selected)));
  };

  const saveProjectDraft = () => {
    if (!draft) return;
    setProjects((prev) => prev.map((p) => (p.id === draft.id ? draft : p)));
    setSelectedId(draft.id);
    setDraft(null);
    notify('Données du projet mises à jour.');
  };

  const saveNote = () => {
    if (!selected) return;
    setProjects((prev) => prev.map((p) => (p.id === selected.id ? { ...p, customNotes: noteDraft } : p)));
    notify('Note de conception enregistrée.');
  };

  const createProjectVariant = () => {
    const chosen = MODEL_CHOICES.find((m) => m.url === npModelUrl) || MODEL_CHOICES[0];
    const isAnim = npModelUrl === '/models/ligne-trempe-5-moules.glb';
    const tpl = projects.find((p) => p.modelUrl === npModelUrl);
    const newPrj: ProjectItem = {
      id: uid('prj'),
      code: npCode.trim() || `PRJ-VAR-${String(projects.length + 1).padStart(3, '0')}`,
      name: npName.trim() || `Variante — ${tpl ? tpl.name : chosen.label}`,
      subtitle: `Variante de conception basée sur ${tpl ? tpl.code : 'maquette 3SI'}`,
      category: npCategory || 'Machine inox',
      material: npMaterial || 'Inox 304 brossé',
      dimensions: npDims || tpl?.dimensions || 'À définir',
      massKg: Number(npMass) || 100,
      cycleTime: tpl?.cycleTime || 'Selon cycle réglé',
      capacityLabel: tpl?.capacityLabel || 'À préciser',
      summary:
        npSummary ||
        `Variante de conception créée à partir de la base CAO « ${tpl?.name || chosen.label} », adaptée aux exigences spécifiques d’un client.`,
      modelUrl: npModelUrl,
      modelLabel: npModelUrl.split('/').pop() || 'modele.glb',
      features: tpl ? [...tpl.features] : ['Construction en inox brossé', 'Modèle 3D GLB associé'],
      specs: tpl ? [...tpl.specs] : [{ label: 'Matière', value: npMaterial }],
      bom: tpl ? JSON.parse(JSON.stringify(tpl.bom)) : [],
      videoId: isAnim ? 'vid-cycle-5-lames' : tpl?.videoId,
      cahierId: tpl?.cahierId,
      hasCycleSimulation: isAnim,
      customNotes: 'Variante créée dans le module Conception 3SI.',
    };
    setProjects((prev) => [...prev, newPrj]);
    setSelectedId(newPrj.id);
    setDraft(null);
    setDetailTab('presentation');
    setShowNewModal(false);
    setNpName('');
    setNpCode('');
    setNpSummary('');
    notify('Nouveau projet de conception créé.');
  };

  const deleteCustomVariant = (p: ProjectItem) => {
    if (!window.confirm(`Supprimer la variante « ${p.name} » de la liste des projets ?`)) return;
    const rest = projects.filter((x) => x.id !== p.id);
    setProjects(rest);
    setSelectedId(rest[0]?.id || '');
  };

  const manualKinematics = useMemo<ManualKinematics | null>(() => {
    return manualMode ? { transPercent: manualTrans, descendMm: manualDesc } : null;
  }, [manualMode, manualTrans, manualDesc]);

  const manualMax = manualTrans <= 8 ? 370 : manualTrans >= 92 ? 250 : 50;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* En-tête */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
        <div>
          <div className="text-xs font-bold uppercase tracking-widest text-blue-700">Application 3SI • Bureau d’études mécaniques</div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mt-1">Conception de projets</h1>
          <p className="text-sm text-slate-600 mt-1">
            Maquettes CAO 3D en inox brossé, simulation cinématique, nomenclatures, fiches techniques et génération directe de devis.
          </p>
        </div>
        <button
          onClick={() => setShowNewModal(true)}
          className="self-start inline-flex items-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold px-4 py-2.5 text-sm shadow-sm"
        >
          <FilePlus2 className="w-4 h-4" /> Nouveau projet / variante
        </button>
      </div>

      {/* Cartes projets sélectionnables */}
      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        {projects.map((p) => {
          const active = p.id === selected?.id;
          return (
            <button
              key={p.id}
              onClick={() => {
                setSelectedId(p.id);
                setDraft(null);
                setCyclePlaying(false);
                setManualMode(false);
                setExplode(0);
                setInoxMaterial(false);
              }}
              className={`text-left rounded-2xl border p-4 transition-all relative overflow-hidden ${
                active
                  ? 'bg-white border-blue-500 ring-2 ring-blue-200 shadow-md'
                  : 'bg-white border-slate-200 hover:border-blue-300 hover:shadow-sm'
              }`}
            >
              {p.hasCycleSimulation && (
                <span className="absolute top-3 right-3 text-[9px] font-bold rounded-md bg-blue-50 text-blue-700 px-1.5 py-0.5">
                  Animable 3D
                </span>
              )}
              <div className="font-mono text-[11px] font-bold text-blue-700">{p.code}</div>
              <div className="mt-1.5 font-bold text-sm text-slate-900 leading-snug pr-14 min-h-[2.5rem] line-clamp-2">{p.name}</div>
              <div className="mt-2 text-[11px] text-slate-500 line-clamp-1">{p.category}</div>
              <div className="mt-2 pt-2 border-t border-slate-100 text-[11px] text-slate-600 flex items-center justify-between">
                <span className="truncate">{p.modelLabel}</span>
                <Compass className={`w-4 h-4 shrink-0 ${active ? 'text-blue-600' : 'text-slate-300'}`} />
              </div>
            </button>
          );
        })}
      </div>

      {selected && (
        <div className="grid xl:grid-cols-12 gap-6 items-start">
          {/* Colonne GAUCHE : Visualisation 3D & simulation */}
          <div className="xl:col-span-7 space-y-4">
            <div className="rounded-3xl bg-white border border-slate-200 shadow-md overflow-hidden">
              <div className="px-4 py-3 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs font-bold text-white truncate">
                    {selected.name} — Maquette CAO .glb
                  </div>
                  <div className="text-[10px] font-mono text-blue-300 truncate">{selected.modelLabel} • Inox brossé • Échelle mètre</div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    onClick={() => setAutoRotate((a) => !a)}
                    className={`inline-flex items-center gap-1 text-[11px] font-semibold rounded-lg px-2.5 py-1.5 ${
                      autoRotate ? 'bg-blue-500 text-white' : 'bg-white/10 text-slate-200 hover:bg-white/20'
                    }`}
                  >
                    <Rotate3d className="w-3 h-3" /> Tourner
                  </button>
                  <button
                    onClick={() => setWireframe((w) => !w)}
                    className={`text-[11px] font-semibold rounded-lg px-2.5 py-1.5 ${
                      wireframe ? 'bg-blue-500 text-white' : 'bg-white/10 text-slate-200 hover:bg-white/20'
                    }`}
                  >
                    Filaire
                  </button>
                  <button
                    onClick={() => onNavigate('visionneuse', { openModelUrl: selected.modelUrl })}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold rounded-lg bg-white/15 hover:bg-white/25 px-2.5 py-1.5 text-white"
                    title="Ouvrir dans la visionneuse complète"
                  >
                    <ExternalLink className="w-3 h-3" /> Plein écran outils
                  </button>
                </div>
              </div>

              <div className="h-[440px] sm:h-[500px] w-full relative">
                <GLBViewerCanvas
                  key={selected.modelUrl}
                  modelUrl={selected.modelUrl}
                  autoRotate={autoRotate && !cyclePlaying}
                  autoRotateSpeed={0.7}
                  wireframe={wireframe}
                  inoxMaterial={inoxMaterial}
                  explode={explode}
                  showGrid
                  cyclePlaying={cyclePlaying}
                  cycleSpeed={cycleSpeed}
                  cycleSeek={cycleSeek}
                  manualKinematics={manualKinematics}
                  onCycleUpdate={setCycleUi}
                  hintText="Rotation par glisser • Molette pour zoom • Modèle 3D original au format .glb"
                />
              </div>

              {/* Réglages rapides sous le viewport */}
              <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex items-center gap-2 text-slate-600 font-medium">
                    Inox brossé complet
                    <input
                      type="checkbox"
                      checked={inoxMaterial}
                      onChange={(e) => setInoxMaterial(e.target.checked)}
                      className="accent-blue-600"
                    />
                  </label>
                  <div className="flex items-center gap-2">
                    <span className="text-slate-500 text-[11px]">Éclaté :</span>
                    <input
                      type="range"
                      min={0}
                      max={0.8}
                      step={0.02}
                      value={explode}
                      onChange={(e) => setExplode(Number(e.target.value))}
                      className="w-24 accent-blue-600"
                    />
                  </div>
                </div>
                <a
                  href={selected.modelUrl}
                  download
                  className="inline-flex items-center gap-1.5 font-semibold text-blue-700 hover:text-blue-800"
                >
                  <Download className="w-3.5 h-3.5" /> Télécharger le .glb
                </a>
              </div>
            </div>

            {/* Panneau de simulation du cycle */}
            {selected.hasCycleSimulation && (
              <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-extrabold text-slate-900 text-base">Simulation cinématique du cycle « 5 lames • 1 lame par cake »</h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Translation horizontale transversale (perpendiculaire au convoyeur) entre le bac à huile et les 5 moules oblongs.
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      setManualMode((m) => !m);
                      if (!manualMode) setCyclePlaying(false);
                    }}
                    className={`text-xs font-semibold rounded-lg px-3 py-2 ${
                      manualMode ? 'bg-amber-500 text-white' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                    }`}
                  >
                    {manualMode ? 'Retour cycle auto' : 'Pilotage manuel (Jog)'}
                  </button>
                </div>

                {!manualMode ? (
                  <>
                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        onClick={() => {
                          setAutoRotate(false);
                          setCyclePlaying((p) => !p);
                        }}
                        className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold text-white ${
                          cyclePlaying ? 'bg-amber-500 hover:bg-amber-600' : 'bg-blue-600 hover:bg-blue-700'
                        }`}
                      >
                        {cyclePlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                        {cyclePlaying ? 'Mettre en pause' : 'Lancer la simulation 3D'}
                      </button>
                      <input
                        type="range"
                        min={0}
                        max={CYCLE_TOTAL_DURATION}
                        step={0.05}
                        value={cycleUi.time}
                        onChange={(e) => setCycleSeek({ time: Number(e.target.value), nonce: Date.now() })}
                        className="flex-1 min-w-[120px] accent-blue-600 cursor-pointer"
                      />
                      <div className="flex items-center gap-1">
                        {[0.5, 1, 2].map((sp) => (
                          <button
                            key={sp}
                            onClick={() => setCycleSpeed(sp)}
                            className={`text-[10px] font-bold rounded px-2 py-1 ${
                              cycleSpeed === sp ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {sp}×
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                      {CYCLE_STEPS.map((s) => {
                        const active = cycleUi.stepIndex === s.index;
                        const seekPoints = [0.2, 3.8, 7.7, 11.3];
                        return (
                          <button
                            key={s.index}
                            onClick={() => setCycleSeek({ time: seekPoints[s.index], nonce: Date.now() })}
                            className={`text-left rounded-xl p-3 border transition-all ${
                              active ? 'bg-blue-600 text-white border-blue-600 shadow' : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-blue-300'
                            }`}
                          >
                            <div className={`text-[10px] font-bold uppercase ${active ? 'text-blue-100' : 'text-blue-700'}`}>
                              Étape {s.number} {active ? '• En cours' : ''}
                            </div>
                            <div className="text-xs font-bold mt-1 leading-snug">{s.shortTitle}</div>
                          </button>
                        );
                      })}
                    </div>
                    <div className="text-xs rounded-xl bg-blue-50/70 border border-blue-100 p-3 text-slate-700 leading-relaxed">
                      <strong className="text-blue-800">{cycleUi.stepTitle} :</strong>{' '}
                      {CYCLE_STEPS[cycleUi.stepIndex].description}
                    </div>
                  </>
                ) : (
                  <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 space-y-4 text-xs text-slate-800">
                    <div>
                      <div className="flex justify-between font-bold">
                        <span>Position transversale du pont (Bain ↔ Moules)</span>
                        <span>{manualTrans} %</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={manualTrans}
                        onChange={(e) => setManualTrans(Number(e.target.value))}
                        className="w-full mt-1 accent-amber-600"
                      />
                    </div>
                    <div>
                      <div className="flex justify-between font-bold">
                        <span>Descente des 5 lames (limite active : {manualMax} mm)</span>
                        <span>{manualDesc} mm</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={370}
                        value={manualDesc}
                        onChange={(e) => setManualDesc(Number(e.target.value))}
                        className="w-full mt-1 accent-amber-600"
                      />
                    </div>
                    <p className="text-[11px] text-slate-600">
                      Sécurité mécanique intégrée au simulateur : pendant une translation entre le bain et les moules, les lames restent escamotées en hauteur pour ne toucher aucun rebord.
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Références d'atelier qui inspirent les matériaux CAO */}
            <div className="bg-white rounded-3xl border border-slate-200 p-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-bold text-sm text-slate-900">Références photos d’atelier (inox brossé & bande sombre)</h3>
                <span className="text-[11px] text-slate-500">Matériaux réels de référence</span>
              </div>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { src: '/media/photos/WA0015_thumb.jpg', label: 'Capotage inox & guidages' },
                  { src: '/media/photos/WA0016_thumb.jpg', label: 'Bâti inox brossé en ligne' },
                  { src: '/media/photos/WA0017_thumb.jpg', label: 'Pupitre inox & dosage' },
                ].map((im, i) => (
                  <div key={i} className="rounded-xl overflow-hidden bg-slate-100 relative group">
                    <img src={im.src} alt={im.label} className="w-full h-32 object-cover" />
                    <div className="absolute inset-x-0 bottom-0 bg-slate-950/70 text-white text-[10px] px-2 py-1 font-medium truncate">
                      {im.label}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Colonne DROITE : Fiche technique, BOM, documents */}
          <div className="xl:col-span-5 space-y-4">
            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="grid grid-cols-3 bg-slate-50 border-b border-slate-200 text-xs font-bold">
                <button
                  onClick={() => setDetailTab('presentation')}
                  className={`py-3 px-2 ${detailTab === 'presentation' ? 'bg-white text-blue-700 border-b-2 border-blue-600' : 'text-slate-600'}`}
                >
                  Présentation
                </button>
                <button
                  onClick={() => setDetailTab('bom')}
                  className={`py-3 px-2 ${detailTab === 'bom' ? 'bg-white text-blue-700 border-b-2 border-blue-600' : 'text-slate-600'}`}
                >
                  Nomenclature ({selected.bom.length})
                </button>
                <button
                  onClick={() => setDetailTab('docs')}
                  className={`py-3 px-2 ${detailTab === 'docs' ? 'bg-white text-blue-700 border-b-2 border-blue-600' : 'text-slate-600'}`}
                >
                  Documents
                </button>
              </div>

              {/* Onglet présentation */}
              {detailTab === 'presentation' && (
                <div className="p-5 space-y-5">
                  {!draft ? (
                    <>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-[11px] font-mono font-bold text-blue-700">{selected.code} • {selected.category}</div>
                          <h2 className="text-lg font-extrabold text-slate-900 leading-snug mt-1">{selected.name}</h2>
                          <p className="text-xs text-slate-500 mt-0.5">{selected.subtitle}</p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            onClick={startEditProject}
                            className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700"
                            title="Modifier les données du projet"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          {!['prj-ligne-5-lames', 'prj-convoyeur-inox', 'prj-plaque-moules', 'prj-bac-huile'].includes(selected.id) && (
                            <button
                              onClick={() => deleteCustomVariant(selected)}
                              className="p-2 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600"
                              title="Supprimer cette variante"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      <p className="text-xs text-slate-700 leading-relaxed">{selected.summary}</p>

                      {/* Indicateurs chiffrés */}
                      <div className="grid grid-cols-2 gap-2.5 text-xs">
                        <div className="rounded-xl bg-slate-50 border border-slate-200 p-2.5">
                          <div className="text-[10px] text-slate-500 font-semibold">Masse estimée</div>
                          <div className="font-bold text-slate-900 mt-0.5">{selected.massKg} kg</div>
                        </div>
                        <div className="rounded-xl bg-slate-50 border border-slate-200 p-2.5">
                          <div className="text-[10px] text-slate-500 font-semibold">Cadence / cycle</div>
                          <div className="font-bold text-slate-900 mt-0.5 leading-tight">{selected.cycleTime}</div>
                        </div>
                        <div className="rounded-xl bg-slate-50 border border-slate-200 p-2.5 col-span-2">
                          <div className="text-[10px] text-slate-500 font-semibold">Encombrement</div>
                          <div className="font-bold text-slate-900 mt-0.5">{selected.dimensions}</div>
                        </div>
                        <div className="rounded-xl bg-blue-50/60 border border-blue-100 p-2.5 col-span-2">
                          <div className="text-[10px] text-blue-700 font-semibold">Matériaux de construction</div>
                          <div className="font-bold text-slate-900 mt-0.5">{selected.material}</div>
                        </div>
                      </div>

                      {/* Capacité */}
                      <div className="rounded-xl bg-slate-900 text-white p-3 text-xs font-semibold flex items-center gap-2">
                        <Layers className="w-4 h-4 text-blue-300 shrink-0" /> {selected.capacityLabel}
                      </div>

                      {/* Spécifications */}
                      <div>
                        <h3 className="font-bold text-xs uppercase tracking-wide text-slate-500 mb-2">Données techniques clés</h3>
                        <div className="rounded-xl border border-slate-200 divide-y divide-slate-100 overflow-hidden">
                          {selected.specs.map((sp, i) => (
                            <div key={i} className="grid grid-cols-5 text-xs">
                              <div className="col-span-2 bg-slate-50 px-3 py-2 font-semibold text-slate-600">{sp.label}</div>
                              <div className="col-span-3 px-3 py-2 text-slate-800">{sp.value}</div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Points forts */}
                      <div>
                        <h3 className="font-bold text-xs uppercase tracking-wide text-slate-500 mb-2">Équipements et sous-ensembles</h3>
                        <ul className="space-y-2">
                          {selected.features.map((f, i) => (
                            <li key={i} className="flex items-start gap-2 text-xs text-slate-700 leading-relaxed">
                              <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                              <span>{f}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Note CAO personnelle */}
                      <div className="pt-3 border-t border-slate-100">
                        <label className="text-xs font-bold text-slate-800 block mb-1.5 flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5 text-amber-500" /> Note de conception / hypothèses à valider
                        </label>
                        <textarea
                          rows={3}
                          value={noteDraft}
                          onChange={(e) => setNoteDraft(e.target.value)}
                          placeholder="Notes techniques du bureau d’études (courses à mesurer, interfaces client, matériaux spécifiques…)"
                          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                        />
                        <button
                          onClick={saveNote}
                          className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold rounded-lg bg-slate-900 hover:bg-slate-800 text-white px-3 py-1.5"
                        >
                          <Save className="w-3 h-3" /> Enregistrer la note
                        </button>
                      </div>
                    </>
                  ) : (
                    /* Formulaire de modification du projet */
                    <div className="space-y-3 text-xs">
                      <div className="font-bold text-slate-900 text-sm flex items-center gap-2">
                        <Edit3 className="w-4 h-4 text-blue-600" /> Modifier les données du projet
                      </div>
                      <label className="block">
                        <span className="font-semibold text-slate-700">Nom du projet</span>
                        <input
                          value={draft.name}
                          onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                        />
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <label className="block">
                          <span className="font-semibold text-slate-700">Code</span>
                          <input
                            value={draft.code}
                            onChange={(e) => setDraft({ ...draft, code: e.target.value })}
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono"
                          />
                        </label>
                        <label className="block">
                          <span className="font-semibold text-slate-700">Catégorie</span>
                          <input
                            value={draft.category}
                            onChange={(e) => setDraft({ ...draft, category: e.target.value })}
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                          />
                        </label>
                      </div>
                      <label className="block">
                        <span className="font-semibold text-slate-700">Matériau</span>
                        <input
                          value={draft.material}
                          onChange={(e) => setDraft({ ...draft, material: e.target.value })}
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                        />
                      </label>
                      <label className="block">
                        <span className="font-semibold text-slate-700">Dimensions</span>
                        <input
                          value={draft.dimensions}
                          onChange={(e) => setDraft({ ...draft, dimensions: e.target.value })}
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                        />
                      </label>
                      <label className="block">
                        <span className="font-semibold text-slate-700">Masse estimée (kg)</span>
                        <input
                          type="number"
                          value={draft.massKg}
                          onChange={(e) => setDraft({ ...draft, massKg: Number(e.target.value) || 0 })}
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                        />
                      </label>
                      <label className="block">
                        <span className="font-semibold text-slate-700">Description / résumé</span>
                        <textarea
                          rows={4}
                          value={draft.summary}
                          onChange={(e) => setDraft({ ...draft, summary: e.target.value })}
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                        />
                      </label>
                      <div className="flex justify-end gap-2 pt-2">
                        <button
                          onClick={() => setDraft(null)}
                          className="px-3 py-2 rounded-lg bg-slate-100 text-slate-700 font-semibold"
                        >
                          Annuler
                        </button>
                        <button
                          onClick={saveProjectDraft}
                          className="px-4 py-2 rounded-lg bg-blue-600 text-white font-semibold"
                        >
                          Enregistrer
                        </button>
                      </div>
                    </div>
                  )}

                  {!draft && (
                    <div className="pt-3 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <button
                        onClick={() => onNavigate('devis', { prefillProjectId: selected.id, openNewQuote: true })}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs py-2.5 px-3"
                      >
                        <Calculator className="w-4 h-4" /> Créer un devis du projet
                      </button>
                      {linkedCahierId && (
                        <button
                          onClick={() => onNavigate('cahiers', { prefillCahierId: linkedCahierId })}
                          className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-xs py-2.5 px-3"
                        >
                          <ClipboardList className="w-4 h-4" /> Cahier des charges
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Onglet nomenclature */}
              {detailTab === 'bom' && (
                <div className="p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-extrabold text-sm text-slate-900">Nomenclature & estimation des composants</h3>
                      <p className="text-[11px] text-slate-500">Prix indicatifs en dinars tunisiens (TND HT) à personnaliser dans les devis.</p>
                    </div>
                  </div>

                  <div className="space-y-2.5 max-h-[540px] overflow-y-auto pr-1">
                    {selected.bom.map((b, i) => (
                      <div key={i} className="rounded-xl border border-slate-200 p-3 bg-slate-50/70">
                        <div className="flex items-start justify-between gap-3">
                          <div className="font-semibold text-xs text-slate-900 leading-snug">
                            <span className="text-blue-700 mr-1.5">{i + 1}.</span>
                            {b.designation}
                          </div>
                          <div className="font-mono text-xs font-bold text-slate-900 shrink-0">
                            {formatMoney(b.quantity * b.unitPrice, 'TND')}
                          </div>
                        </div>
                        <p className="text-[11px] text-slate-600 mt-1 leading-relaxed">{b.specs}</p>
                        <div className="text-[11px] text-slate-500 mt-2 flex justify-between border-t border-slate-200/70 pt-1.5">
                          <span>
                            Qté : <strong>{b.quantity} {b.unit}</strong>
                          </span>
                          <span>P.U. HT : {formatMoney(b.unitPrice, 'TND')}</span>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="rounded-xl bg-slate-900 text-white p-4 flex items-center justify-between">
                    <div className="text-xs">
                      <div className="font-bold">Total composants estimatif</div>
                      <div className="text-[10px] text-slate-400">Hors remises, hors TVA (modifiable dans le devis)</div>
                    </div>
                    <div className="text-base font-black">{formatMoney(bomTotalHt, 'TND')}</div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      onClick={() => onNavigate('devis', { prefillProjectId: selected.id, openNewQuote: true })}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs py-2.5 px-3"
                    >
                      <Calculator className="w-4 h-4" /> Générer un devis
                    </button>
                    <button
                      onClick={exportBomCsv}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-xs py-2.5 px-3"
                    >
                      <Download className="w-4 h-4" /> Exporter BOM (.csv)
                    </button>
                  </div>
                </div>
              )}

              {/* Onglet documents liés */}
              {detailTab === 'docs' && (
                <div className="p-5 space-y-4 text-xs">
                  <h3 className="font-extrabold text-sm text-slate-900">Livrables et éléments liés au projet</h3>

                  {/* Fichier GLB */}
                  <div className="rounded-2xl border border-slate-200 p-4 flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
                      <Box className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-bold text-slate-900">Maquette CAO 3D (.glb)</div>
                      <div className="font-mono text-[11px] text-slate-500 break-all mt-0.5">{selected.modelUrl}</div>
                      <div className="flex flex-wrap gap-2 mt-2.5">
                        <button
                          onClick={() => onNavigate('visionneuse', { openModelUrl: selected.modelUrl })}
                          className="text-[11px] font-semibold rounded-lg bg-blue-600 text-white px-3 py-1.5"
                        >
                          Inspecter en 3D
                        </button>
                        <a
                          href={selected.modelUrl}
                          download
                          className="text-[11px] font-semibold rounded-lg bg-slate-100 text-slate-700 px-3 py-1.5 inline-flex items-center gap-1"
                        >
                          <Download className="w-3 h-3" /> Télécharger
                        </a>
                      </div>
                    </div>
                  </div>

                  {/* Cahier des charges */}
                  {linkedCahierId && (
                    <div className="rounded-2xl border border-slate-200 p-4 flex items-start gap-3">
                      <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
                        <ClipboardList className="w-5 h-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-bold text-slate-900">Cahier des charges technique</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">Spécifications fonctionnelles, matériaux inox, normes et séquence de cycle.</div>
                        <button
                          onClick={() => onNavigate('cahiers', { prefillCahierId: linkedCahierId })}
                          className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-bold text-blue-700 hover:underline"
                        >
                          Ouvrir le cahier des charges <ArrowRight className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Vidéo */}
                  {linkedVideoId && (
                    <div className="rounded-2xl border border-slate-200 p-4 flex items-start gap-3">
                      <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center shrink-0">
                        <Video className="w-5 h-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-bold text-slate-900">Vidéo de cinématique / atelier</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {linkedVideoId === 'vid-cycle-5-lames'
                            ? 'WA0026.mp4 — Simulation du cycle automatique (5 lames • 1 lame par cake).'
                            : 'WA0025.mp4 — Ligne industrielle de cakes oblongs en environnement d’atelier.'}
                        </div>
                        <button
                          onClick={() => onNavigate('videos', { prefillVideoId: linkedVideoId })}
                          className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-bold text-blue-700 hover:underline"
                        >
                          <Film className="w-3.5 h-3.5" /> Lire la vidéo <ArrowRight className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Devis correspondants */}
                  <div className="rounded-2xl border border-slate-200 p-4">
                    <div className="font-bold text-slate-900 mb-2">Devis associés aux composants de ce projet</div>
                    {relatedQuotes.length > 0 ? (
                      <div className="space-y-1.5">
                        {relatedQuotes.map((q) => (
                          <button
                            key={q.id}
                            onClick={() => onNavigate('devis', { prefillQuoteId: q.id })}
                            className="w-full flex items-center justify-between rounded-lg bg-slate-50 hover:bg-blue-50 px-3 py-2 text-left"
                          >
                            <span className="font-mono font-semibold text-slate-800">{q.number}</span>
                            <span className="text-[11px] text-slate-500">{q.status}</span>
                          </button>
                        ))}
                      </div>
                    ) : (
                      <div className="text-[11px] text-slate-500">Aucun devis existant reprend cette nomenclature pour le moment.</div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal création nouveau projet / variante */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl max-h-[90vh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-lg text-slate-900 flex items-center gap-2">
                <Compass className="w-5 h-5 text-blue-600" /> Nouveau projet / variante de conception
              </h3>
              <button onClick={() => setShowNewModal(false)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <label className="block">
                <span className="font-semibold text-slate-700">Base CAO (modèle 3D .glb)</span>
                <select
                  value={npModelUrl}
                  onChange={(e) => setNpModelUrl(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                >
                  {MODEL_CHOICES.map((m) => (
                    <option key={m.url} value={m.url}>{m.label}</option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="font-semibold text-slate-700">Nom du nouveau projet / variante</span>
                <input
                  value={npName}
                  onChange={(e) => setNpName(e.target.value)}
                  placeholder="Ex. Ligne 5 lames adaptée convoyeur large 600 mm"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="font-semibold text-slate-700">Code projet</span>
                  <input
                    value={npCode}
                    onChange={(e) => setNpCode(e.target.value)}
                    placeholder={`PRJ-VAR-${String(projects.length + 1).padStart(3, '0')}`}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 font-mono"
                  />
                </label>
                <label className="block">
                  <span className="font-semibold text-slate-700">Catégorie</span>
                  <input
                    value={npCategory}
                    onChange={(e) => setNpCategory(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5"
                  />
                </label>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <label className="col-span-2 block">
                  <span className="font-semibold text-slate-700">Matériau principal</span>
                  <input
                    value={npMaterial}
                    onChange={(e) => setNpMaterial(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5"
                  />
                </label>
                <label className="block">
                  <span className="font-semibold text-slate-700">Masse (kg)</span>
                  <input
                    type="number"
                    value={npMass}
                    onChange={(e) => setNpMass(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5"
                  />
                </label>
              </div>
              <label className="block">
                <span className="font-semibold text-slate-700">Encombrement (facultatif)</span>
                <input
                  value={npDims}
                  onChange={(e) => setNpDims(e.target.value)}
                  placeholder="Ex. 4 900 × 1 565 × 2 235 mm"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5"
                />
              </label>
              <label className="block">
                <span className="font-semibold text-slate-700">Objectif de conception / résumé</span>
                <textarea
                  rows={3}
                  value={npSummary}
                  onChange={(e) => setNpSummary(e.target.value)}
                  placeholder="Décrire l'adaptation mécanique souhaitée, les modifications prévues…"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5"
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
                onClick={createProjectVariant}
                className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs"
              >
                Créer le projet
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white text-xs font-semibold px-4 py-3 rounded-xl shadow-xl flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-400" /> {toast}
        </div>
      )}
    </div>
  );
};
