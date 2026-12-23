import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Box,
  Upload,
  Camera,
  Maximize2,
  FileBox,
  Link2,
  RotateCcw,
  Rotate3d,
  CircleDot,
  Layers,
  Grid3x3,
  Sun,
  Moon,
  X,
  Move,
  Pause,
  Play,
  Download,
  Expand,
  Scissors,
  Search,
  EyeOff,
  Eye,
  Info,
} from 'lucide-react';
import { AppView, NavContext, ProjectItem } from '../types';
import {
  GLBViewerCanvas,
  CameraPreset,
  CycleUiState,
  GLBViewerHandle,
  LoadedModelInfo,
} from './GLBViewerCanvas';
import { CYCLE_STEPS, CYCLE_TOTAL_DURATION } from '../data/cycle';

interface Props {
  projects: ProjectItem[];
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

function ToolbarButton({
  active,
  onClick,
  label,
  darkBg,
  icon,
  title,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  darkBg?: boolean;
  icon: React.ReactNode;
  title?: string;
}) {
  return (
    <button
      onClick={onClick}
      title={title || label}
      className={`inline-flex items-center gap-1 text-[11px] font-semibold rounded-lg px-2.5 py-1.5 transition-colors ${
        active
          ? 'bg-blue-600 text-white shadow-sm'
          : darkBg
          ? 'bg-slate-800 text-slate-200 hover:bg-slate-700'
          : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
      }`}
    >
      {icon}
      <span className="hidden sm:inline">{label}</span>
    </button>
  );
}

export function VisionneusePage({ projects, navContext, navNonce = 0 }: Props) {
  const [modelUrl, setModelUrl] = useState('/models/ligne-trempe-5-moules.glb');
  const [localFiles, setLocalFiles] = useState<File[]>([]);
  const [urlInput, setUrlInput] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const [wireframe, setWireframe] = useState(false);
  const [inoxMaterial, setInoxMaterial] = useState(false);
  const [explode, setExplode] = useState(0);
  const [showGrid, setShowGrid] = useState(true);
  const [darkBg, setDarkBg] = useState(false);
  const [autoRotate, setAutoRotate] = useState(false);
  const [lightIntensity, setLightIntensity] = useState(1);
  const [clipEnabled, setClipEnabled] = useState(false);
  const [clipAxis, setClipAxis] = useState<'x' | 'y' | 'z'>('y');
  const [clipValue, setClipValue] = useState(55);
  const [loadedInfo, setLoadedInfo] = useState<LoadedModelInfo | null>(null);
  const [hiddenUuids, setHiddenUuids] = useState<string[]>([]);
  const [highlightedUuid, setHighlightedUuid] = useState<string | null>(null);
  const [partSearch, setPartSearch] = useState('');
  const [activeTab, setActiveTab] = useState<'proprietes' | 'pieces' | 'aide'>('proprietes');
  const [cyclePlaying, setCyclePlaying] = useState(false);
  const [cycleSpeed] = useState(1);
  const [cycleSeek, setCycleSeek] = useState<{ time: number; nonce: number } | null>(null);
  const [cycleUi, setCycleUi] = useState<CycleUiState>(INITIAL_CYCLE_UI);
  const [manualMode, setManualMode] = useState(false);
  const [manualTrans, setManualTrans] = useState(0);
  const [manualDesc, setManualDesc] = useState(0);

  const viewerRef = useRef<GLBViewerHandle | null>(null);
  const fullscreenRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [toast, setToast] = useState<string | null>(null);
  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => {
    if (navNonce === 0 || !navContext) return;
    if (navContext.openModelUrl) {
      setLocalFiles([]);
      setModelUrl(navContext.openModelUrl);
      setInoxMaterial(false);
      setExplode(0);
    }
    if (navContext.seekCycleTime !== undefined) {
      setManualMode(false);
      setCycleSeek({ time: navContext.seekCycleTime, nonce: Date.now() });
    }
    if (navContext.startCycle) {
      setManualMode(false);
      setCyclePlaying(true);
    }
  }, [navNonce]);

  const loadModelUrl = useCallback((url: string, startCycle = false) => {
    setLocalFiles([]);
    setModelUrl(url);
    setHiddenUuids([]);
    setHighlightedUuid(null);
    setExplode(0);
    if (startCycle) {
      setManualMode(false);
      setCyclePlaying(true);
    }
  }, []);

  const handleFiles = (files: FileList | null) => {
    if (!files) return;
    const all = Array.from(files);
    const glbs = all.filter((f) => /\.glb$/i.test(f.name));
    if (glbs.length === 0) {
      notify('Veuillez choisir un ou plusieurs fichiers avec l’extension .glb (glTF binaire).');
      return;
    }
    if (glbs.length < all.length) {
      notify('Seuls les fichiers .glb ont été chargés (format glTF binaire).');
    }
    setLocalFiles(glbs);
    setHiddenUuids([]);
    setHighlightedUuid(null);
    setExplode(0);
    setManualMode(false);
    setCyclePlaying(false);
  };

  const manualKinematics = useMemo(
    () => (manualMode ? { transPercent: manualTrans, descendMm: manualDesc } : null),
    [manualMode, manualTrans, manualDesc]
  );

  const handleModelLoaded = useCallback((info: LoadedModelInfo) => {
    setLoadedInfo(info);
    setHiddenUuids([]);
    setHighlightedUuid(null);
  }, []);

  const handleSelectByClick = useCallback((uuid: string | null) => {
    setHighlightedUuid(uuid);
  }, []);

  const toggleHidden = (uuid: string) => {
    setHiddenUuids((prev) =>
      prev.includes(uuid) ? prev.filter((u) => u !== uuid) : [...prev, uuid]
    );
  };

  const exportPng = () => {
    const url = viewerRef.current?.capturePng();
    if (!url) {
      notify('Capture 3D non disponible pour le moment.');
      return;
    }
    const a = document.createElement('a');
    a.href = url;
    a.download = `3SI_vue3D_${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    notify('Capture PNG de la vue 3D téléchargée.');
  };

  const toggleFullscreen = () => {
    try {
      if (document.fullscreenElement) {
        void document.exitFullscreen?.();
      } else {
        void fullscreenRef.current?.requestFullscreen?.();
      }
    } catch {
      notify('Le mode plein écran n’est pas autorisé par le navigateur.');
    }
  };

  const seekCycle = (t: number) => {
    setCycleSeek({ time: t, nonce: Date.now() });
  };

  const visibleMeshes = useMemo(() => {
    if (!loadedInfo) return [];
    const q = partSearch.trim().toLowerCase();
    return loadedInfo.meshes.filter(
      (m) => !q || m.name.toLowerCase().includes(q) || m.materialName.toLowerCase().includes(q)
    );
  }, [loadedInfo, partSearch]);

  const selectedPart = useMemo(
    () => (!loadedInfo || !highlightedUuid ? null : loadedInfo.meshes.find((m) => m.uuid === highlightedUuid) || null),
    [loadedInfo, highlightedUuid]
  );

  const maxDesc = manualTrans <= 8 ? 370 : manualTrans >= 92 ? 250 : 50;

  const presets: { id: CameraPreset; label: string }[] = [
    { id: 'iso', label: 'Iso' },
    { id: 'front', label: 'Face' },
    { id: 'back', label: 'Dos' },
    { id: 'top', label: 'Dessus' },
    { id: 'left', label: 'Gauche' },
    { id: 'right', label: 'Droite' },
  ];

  return (
    <div
      className="max-w-[1600px] mx-auto px-3 sm:px-6 lg:px-8 py-6"
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setDragOver(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setDragOver(false);
        handleFiles(e.dataTransfer.files);
      }}
    >
      {/* En-tête */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 mb-5">
        <div>
          <div className="text-xs font-bold uppercase tracking-widest text-blue-700">
            Application 3SI • Inspection CAO temps réel
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mt-1 flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-md">
              <Box className="w-6 h-6" />
            </span>
            Visionneuse de fichiers 3D (.glb)
          </h1>
          <p className="text-sm text-slate-600 mt-1.5">
            Visualisez, inspectez et animez des modèles{' '}
            <code className="bg-slate-200/70 px-1 rounded text-xs">.glb</code> — les 4 projets 3SI en inox brossé ou vos propres fichiers CAO.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".glb"
            multiple
            className="hidden"
            onChange={(e) => {
              handleFiles(e.target.files);
              e.target.value = '';
            }}
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold px-4 py-2.5 text-sm shadow-sm"
          >
            <Upload className="w-4 h-4" /> Importer un fichier .glb
          </button>
          <button
            onClick={exportPng}
            className="inline-flex items-center gap-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 font-semibold px-4 py-2.5 text-sm"
          >
            <Camera className="w-4 h-4" /> Exporter vue PNG
          </button>
          <button
            onClick={toggleFullscreen}
            className="inline-flex items-center gap-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 font-semibold px-4 py-2.5 text-sm"
          >
            <Maximize2 className="w-4 h-4" /> Plein écran
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-4 items-start">
        {/* Colonne gauche : sources */}
        <div className="lg:col-span-3 xl:col-span-3 space-y-4">
          <div
            onClick={() => fileInputRef.current?.click()}
            className={`cursor-pointer rounded-2xl border-2 border-dashed p-5 text-center transition-all ${
              dragOver
                ? 'border-blue-500 bg-blue-50 scale-[1.01]'
                : 'border-blue-300 bg-blue-50/50 hover:border-blue-500 hover:bg-blue-50'
            }`}
          >
            <FileBox className="w-10 h-10 text-blue-600 mx-auto mb-2.5" />
            <div className="font-bold text-sm text-slate-900">Déposez votre fichier .glb ici</div>
            <p className="text-[11px] text-slate-600 mt-1 leading-relaxed">
              ou cliquez pour parcourir votre ordinateur (un ou plusieurs fichiers .glb).
            </p>
            <div className="mt-3 inline-block text-[10px] font-semibold rounded-md bg-white px-2.5 py-1 text-blue-700 ring-1 ring-blue-200">
              Fichiers traités localement dans votre navigateur
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <div className="text-xs font-bold text-slate-800 mb-2 flex items-center gap-1.5">
              <Link2 className="w-3.5 h-3.5 text-blue-600" /> Charger un .glb depuis une URL
            </div>
            <div className="flex gap-1.5">
              <input
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && urlInput.trim()) loadModelUrl(urlInput.trim());
                }}
                placeholder="https://…/modele.glb"
                className="flex-1 min-w-0 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-mono"
              />
              <button
                onClick={() => {
                  if (urlInput.trim()) loadModelUrl(urlInput.trim());
                }}
                className="rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold px-3 py-1.5"
              >
                OK
              </button>
            </div>
          </div>

          {localFiles.length > 0 && (
            <div className="bg-blue-50 rounded-2xl border border-blue-200 p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-blue-900">Fichiers locaux ({localFiles.length})</span>
                <button
                  onClick={() => loadModelUrl('/models/ligne-trempe-5-moules.glb')}
                  className="text-[11px] font-semibold text-blue-700 hover:underline"
                >
                  Revenir aux modèles 3SI
                </button>
              </div>
              <div className="space-y-1">
                {localFiles.map((f, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between bg-white rounded-lg px-2.5 py-1.5 text-[11px] text-slate-700 ring-1 ring-blue-100"
                  >
                    <span className="truncate font-mono">{f.name}</span>
                    <span className="text-slate-400 ml-2 shrink-0">{(f.size / 1024).toFixed(0)} Ko</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <div className="text-xs font-bold text-slate-900 mb-3 flex items-center justify-between">
              <span>Modèles CAO 3SI (.glb)</span>
              <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                Inox brossé
              </span>
            </div>
            <div className="space-y-2">
              {projects.map((p) => {
                const selected = !localFiles.length && modelUrl === p.modelUrl;
                return (
                  <div
                    key={p.id}
                    data-model-url={p.modelUrl}
                    className={`rounded-xl border p-3 transition-all cursor-pointer ${
                      selected
                        ? 'bg-blue-50 border-blue-400 ring-1 ring-blue-200'
                        : 'bg-slate-50/70 border-slate-200 hover:border-blue-300'
                    }`}
                    onClick={() => loadModelUrl(p.modelUrl, false)}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-mono font-bold text-blue-700">{p.code}</span>
                      {p.hasCycleSimulation && (
                        <span className="text-[9px] font-semibold bg-indigo-100 text-indigo-700 rounded px-1.5 py-0.5">
                          Cyclique
                        </span>
                      )}
                    </div>
                    <div className="text-xs font-semibold text-slate-900 mt-1 leading-snug">{p.name}</div>
                    <div className="text-[10px] text-slate-500 font-mono mt-1 truncate">{p.modelLabel}</div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Colonne centrale : scène 3D */}
        <div className="lg:col-span-6 xl:col-span-6 space-y-3">
          <div
            ref={fullscreenRef}
            className={`rounded-3xl border border-slate-200 overflow-hidden shadow-lg bg-white ${darkBg ? 'ring-1 ring-slate-700' : ''}`}
          >
            <div
              className={`px-3 py-2.5 border-b flex flex-wrap items-center justify-between gap-2 ${
                darkBg
                  ? 'bg-slate-900 border-slate-800 text-slate-200'
                  : 'bg-slate-50 border-slate-200 text-slate-700'
              }`}
            >
              <div className="flex flex-wrap items-center gap-1">
                <span className="text-[10px] font-bold uppercase tracking-wider mr-1 opacity-70 hidden sm:inline">
                  Caméra
                </span>
                {presets.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => viewerRef.current?.setView(p.id)}
                    className={`text-[11px] font-semibold px-2 py-1 rounded-md transition-colors ${
                      darkBg ? 'hover:bg-slate-700 text-slate-200' : 'hover:bg-slate-200 text-slate-700'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
                <button
                  onClick={() => viewerRef.current?.fitCamera()}
                  className={`p-1.5 rounded-md ${darkBg ? 'hover:bg-slate-700' : 'hover:bg-slate-200'}`}
                  title="Réajuster la vue sur l’objet"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <ToolbarButton
                  active={autoRotate}
                  onClick={() => setAutoRotate((v) => !v)}
                  label="Rotation"
                  darkBg={darkBg}
                  icon={<Rotate3d className="w-3.5 h-3.5" />}
                />
                <ToolbarButton
                  active={wireframe}
                  onClick={() => setWireframe((v) => !v)}
                  label="Filaire"
                  darkBg={darkBg}
                  icon={<CircleDot className="w-3.5 h-3.5" />}
                />
                <ToolbarButton
                  active={inoxMaterial}
                  onClick={() => setInoxMaterial((v) => !v)}
                  label="Inox brossé"
                  darkBg={darkBg}
                  icon={<Layers className="w-3.5 h-3.5" />}
                  title="Transformer les pièces métalliques en acier inox brossé (conserve bande sombre, huile et voyants 3SI)"
                />
                <ToolbarButton
                  active={showGrid}
                  onClick={() => setShowGrid((v) => !v)}
                  label="Grille"
                  darkBg={darkBg}
                  icon={<Grid3x3 className="w-3.5 h-3.5" />}
                />
                <button
                  onClick={() => setDarkBg((v) => !v)}
                  className={`p-1.5 rounded-md ${
                    darkBg ? 'bg-slate-700 text-amber-300' : 'hover:bg-slate-200 text-slate-600'
                  }`}
                  title={darkBg ? 'Passer en fond clair atelier' : 'Passer en fond sombre studio'}
                >
                  {darkBg ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            <div
              data-testid="glb-viewport"
              className="relative h-[470px] sm:h-[560px] xl:h-[640px] w-full"
            >
              <GLBViewerCanvas
                ref={viewerRef}
                modelUrl={modelUrl}
                localFiles={localFiles}
                wireframe={wireframe}
                inoxMaterial={inoxMaterial}
                explode={explode}
                showGrid={showGrid}
                darkBg={darkBg}
                autoRotate={autoRotate}
                lightIntensity={lightIntensity}
                clipEnabled={clipEnabled}
                clipAxis={clipAxis}
                clipValue={clipValue}
                hiddenUuids={hiddenUuids}
                highlightedUuid={highlightedUuid}
                cyclePlaying={cyclePlaying}
                cycleSpeed={cycleSpeed}
                cycleSeek={cycleSeek}
                manualKinematics={manualKinematics}
                onModelLoaded={handleModelLoaded}
                onCycleUpdate={setCycleUi}
                onSelectionByClick={handleSelectByClick}
                hintText="Clic gauche : pivoter / sélectionner • Molette : zoom • Clic droit : déplacer"
              />

              {loadedInfo && (
                <div
                  className={`absolute top-3 left-3 flex flex-col gap-1.5 pointer-events-none ${
                    darkBg ? 'text-white' : 'text-slate-900'
                  }`}
                >
                  <div
                    className={`text-[10px] font-mono rounded-lg px-2.5 py-1 backdrop-blur ${
                      darkBg
                        ? 'bg-slate-900/70 text-blue-200'
                        : 'bg-white/85 text-slate-700 ring-1 ring-slate-200'
                    } max-w-[260px] truncate`}
                  >
                    {loadedInfo.rootName}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <span
                      className={`text-[10px] font-semibold rounded-md px-2 py-1 backdrop-blur ${
                        darkBg ? 'bg-slate-900/70' : 'bg-white/85 ring-1 ring-slate-200'
                      }`}
                    >
                      {loadedInfo.meshes.length} pièces
                    </span>
                    <span
                      className={`text-[10px] font-semibold rounded-md px-2 py-1 backdrop-blur ${
                        darkBg ? 'bg-slate-900/70' : 'bg-white/85 ring-1 ring-slate-200'
                      }`}
                      title="Encombrement boîte englobante : X (longueur) × Y (hauteur) × Z (largeur/profondeur)"
                    >
                      {loadedInfo.sizeRaw.x.toFixed(2)} × {loadedInfo.sizeRaw.y.toFixed(2)} × {loadedInfo.sizeRaw.z.toFixed(2)} m
                    </span>
                  </div>
                </div>
              )}

              {selectedPart && (
                <div className="absolute top-3 right-3 max-w-[230px] rounded-xl bg-blue-600 text-white shadow-lg p-2.5 text-[11px] flex items-start gap-2">
                  <div className="min-w-0">
                    <div className="font-bold truncate">{selectedPart.name}</div>
                    <div className="text-blue-100 text-[10px] truncate">{selectedPart.materialName}</div>
                  </div>
                  <button
                    onClick={() => setHighlightedUuid(null)}
                    className="hover:bg-white/20 rounded p-0.5 shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            {loadedInfo?.supportsCycle ? (
              <div
                className={`border-t p-4 space-y-3 ${
                  darkBg ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold">Simulation du cycle automatique</span>
                    <span
                      className={`text-[10px] rounded-md px-2 py-0.5 font-semibold ${
                        darkBg ? 'bg-blue-500/20 text-blue-200' : 'bg-blue-50 text-blue-700'
                      }`}
                    >
                      5 lames • 1 lame par cake
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => {
                        setManualMode((v) => !v);
                        if (!manualMode) setCyclePlaying(false);
                      }}
                      className={`text-xs font-semibold rounded-lg px-3 py-1.5 transition-colors ${
                        manualMode
                          ? 'bg-amber-500 text-white'
                          : darkBg
                          ? 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {manualMode ? 'Quitter mode manuel' : 'Commande manuelle (Jog)'}
                    </button>
                  </div>
                </div>

                {manualMode ? (
                  <div className="rounded-xl bg-amber-50/90 border border-amber-200 p-4 text-xs text-slate-800 space-y-3">
                    <div>
                      <div className="flex justify-between font-semibold">
                        <span className="flex items-center gap-1">
                          <Move className="w-3.5 h-3.5 text-amber-700" /> Translation transversale (Bain → Moules)
                        </span>
                        <span className="font-mono text-amber-800">{manualTrans} %</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        step={1}
                        value={manualTrans}
                        onChange={(e) => setManualTrans(Number(e.target.value))}
                        className="w-full mt-1 accent-amber-600 cursor-pointer"
                      />
                      <div className="flex justify-between text-[10px] text-slate-500">
                        <span>0 % = au-dessus du bain d’huile</span>
                        <span>100 % = au-dessus des moules</span>
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between font-semibold">
                        <span>Descente verticale des lames (max sécurité {maxDesc} mm)</span>
                        <span className="font-mono text-amber-800">{manualDesc} mm</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={370}
                        step={1}
                        value={manualDesc}
                        onChange={(e) => setManualDesc(Number(e.target.value))}
                        className="w-full mt-1 accent-amber-600 cursor-pointer"
                      />
                    </div>
                    <div className="text-[11px] text-slate-600 leading-relaxed">
                      Verrouillage automatique simulé : descente limitée à <strong>370 mm</strong> dans le bain d’huile,{' '}
                      <strong>250 mm</strong> au-dessus des moules et <strong>50 mm</strong> en position intermédiaire pour protéger les rebords.
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => setCyclePlaying((v) => !v)}
                        className={`shrink-0 inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold text-white shadow-sm ${
                          cyclePlaying ? 'bg-amber-500 hover:bg-amber-600' : 'bg-blue-600 hover:bg-blue-700'
                        }`}
                      >
                        {cyclePlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                        {cyclePlaying ? 'Pause' : 'Lancer le cycle'}
                      </button>
                      <div className="flex-1 min-w-[140px]">
                        <input
                          type="range"
                          min={0}
                          max={CYCLE_TOTAL_DURATION}
                          step={0.05}
                          value={cycleUi.time}
                          onChange={(e) => seekCycle(Number(e.target.value))}
                          className="w-full accent-blue-600 cursor-pointer"
                        />
                      </div>
                      <div
                        className={`text-[11px] font-mono w-24 text-right shrink-0 ${darkBg ? 'text-slate-300' : 'text-slate-500'}`}
                      >
                        {cycleUi.time.toFixed(1)} / {CYCLE_TOTAL_DURATION} s
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {CYCLE_STEPS.map((s) => {
                        const active = cycleUi.stepIndex === s.index;
                        return (
                          <button
                            key={s.index}
                            onClick={() => {
                              setCyclePlaying(false);
                              seekCycle([2.4, 6.4, 10.0, 14.0][s.index]);
                            }}
                            className={`text-left rounded-xl px-2.5 py-2 text-[11px] border transition-all ${
                              active
                                ? 'bg-blue-600 border-blue-600 text-white shadow-md'
                                : darkBg
                                ? 'bg-slate-800/70 border-slate-700 text-slate-300 hover:border-slate-500'
                                : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-blue-300'
                            }`}
                          >
                            <div className="font-extrabold flex items-center gap-1.5">
                              <span>Étape {s.number}</span>
                            </div>
                            <div className="mt-0.5 leading-tight truncate" title={s.title}>
                              {s.shortTitle}
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    <div
                      className={`text-xs rounded-lg px-3 py-2 ${
                        darkBg ? 'bg-slate-800 text-slate-200' : 'bg-slate-50 text-slate-600'
                      }`}
                    >
                      <strong>En cours :</strong> {cycleUi.stepTitle}
                    </div>
                  </>
                )}
              </div>
            ) : null}
          </div>

          {localFiles.length === 0 && modelUrl && (
            <div className="flex flex-wrap items-center justify-between gap-2 px-2 text-xs text-slate-600">
              <span>
                Modèle chargé : <strong className="font-mono">{modelUrl.split('/').pop()}</strong>
              </span>
              <a
                href={modelUrl}
                download
                className="inline-flex items-center gap-1.5 font-semibold text-blue-700 hover:text-blue-800"
              >
                <Download className="w-3.5 h-3.5" /> Télécharger le fichier .glb
              </a>
            </div>
          )}
        </div>

        {/* Colonne droite : inspection, pièces, aide */}
        <div className="lg:col-span-3 xl:col-span-3 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
            <div className="grid grid-cols-3 border-b border-slate-200 bg-slate-50 text-xs font-semibold">
              <button
                onClick={() => setActiveTab('proprietes')}
                className={`py-2.5 px-2 ${
                  activeTab === 'proprietes'
                    ? 'bg-white text-blue-700 border-b-2 border-blue-600'
                    : 'text-slate-600'
                }`}
              >
                Réglages
              </button>
              <button
                onClick={() => setActiveTab('pieces')}
                className={`py-2.5 px-2 ${
                  activeTab === 'pieces'
                    ? 'bg-white text-blue-700 border-b-2 border-blue-600'
                    : 'text-slate-600'
                }`}
              >
                Pièces {loadedInfo ? `(${loadedInfo.meshes.length})` : ''}
              </button>
              <button
                onClick={() => setActiveTab('aide')}
                className={`py-2.5 px-2 ${
                  activeTab === 'aide'
                    ? 'bg-white text-blue-700 border-b-2 border-blue-600'
                    : 'text-slate-600'
                }`}
              >
                Aide
              </button>
            </div>

            {activeTab === 'proprietes' && (
              <div className="p-4 space-y-5 text-xs">
                <div>
                  <div className="font-bold text-slate-900 mb-2">Matériau des pièces</div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => setInoxMaterial(false)}
                      className={`rounded-lg py-2 px-2 font-semibold border ${
                        inoxMaterial
                          ? 'bg-white text-slate-700 border-slate-300'
                          : 'bg-slate-900 text-white border-slate-900'
                      }`}
                    >
                      Couleurs d’origine
                    </button>
                    <button
                      onClick={() => setInoxMaterial(true)}
                      className={`rounded-lg py-2 px-2 font-semibold border flex items-center justify-center gap-1 ${
                        inoxMaterial
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-white text-slate-700 border-slate-300 hover:border-blue-400'
                      }`}
                    >
                      <Layers className="w-3.5 h-3.5" /> Inox brossé
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-2 leading-relaxed">
                    Idéal pour les exports CAO colorés (pièces jaunes, bleues ou orange) : convertit le métal en{' '}
                    <strong>inox brossé réaliste</strong>.
                  </p>
                </div>

                <div className="space-y-3 pt-3 border-t border-slate-100">
                  <div className="font-bold text-slate-900">Inspection géométrique</div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-600">Vue filaire (arêtes)</span>
                    <input
                      type="checkbox"
                      checked={wireframe}
                      onChange={(e) => setWireframe(e.target.checked)}
                      className="accent-blue-600 w-4 h-4"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between font-semibold text-slate-700">
                      <span className="flex items-center gap-1">
                        <Expand className="w-3.5 h-3.5" /> Vue éclatée
                      </span>
                      <span>{Math.round(explode * 100)} %</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.01}
                      value={explode}
                      onChange={(e) => setExplode(Number(e.target.value))}
                      className="w-full mt-1.5 accent-blue-600"
                    />
                  </div>
                </div>

                <div className="space-y-3 pt-3 border-t border-slate-100">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900 flex items-center gap-1.5">
                      <Scissors className="w-3.5 h-3.5 text-blue-600" /> Plan de coupe
                    </span>
                    <input
                      type="checkbox"
                      checked={clipEnabled}
                      onChange={(e) => setClipEnabled(e.target.checked)}
                      className="accent-blue-600 w-4 h-4"
                    />
                  </div>
                  {clipEnabled && (
                    <div className="space-y-2 bg-slate-50 rounded-xl p-2.5">
                      <div className="flex gap-1">
                        {(['x', 'y', 'z'] as const).map((axis) => (
                          <button
                            key={axis}
                            onClick={() => setClipAxis(axis)}
                            className={`flex-1 rounded-md py-1 font-bold ${
                              clipAxis === axis
                                ? 'bg-blue-600 text-white'
                                : 'bg-white text-slate-700 ring-1 ring-slate-200'
                            }`}
                          >
                            Axe {axis.toUpperCase()}
                          </button>
                        ))}
                      </div>
                      <div className="flex justify-between text-slate-600 text-[11px]">
                        <span>Progression de la coupe</span>
                        <span>{clipValue} %</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={clipValue}
                        onChange={(e) => setClipValue(Number(e.target.value))}
                        className="w-full accent-blue-600"
                      />
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-100">
                  <div className="flex justify-between font-semibold text-slate-700">
                    <span>Intensité lumineuse</span>
                    <span>{Math.round(lightIntensity * 100)} %</span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={2}
                    step={0.05}
                    value={lightIntensity}
                    onChange={(e) => setLightIntensity(Number(e.target.value))}
                    className="w-full mt-1.5 accent-blue-600"
                  />
                </div>

                {loadedInfo && (
                  <div className="pt-3 border-t border-slate-100 space-y-1.5 text-[11px] text-slate-600">
                    <div className="font-bold text-slate-900 text-xs mb-1">
                      Dimensions de la boîte englobante
                    </div>
                    <div className="flex justify-between">
                      <span>Longueur (X) :</span> <strong>{loadedInfo.sizeRaw.x.toFixed(3)}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Hauteur (Y) :</span> <strong>{loadedInfo.sizeRaw.y.toFixed(3)}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Largeur (Z) :</span> <strong>{loadedInfo.sizeRaw.z.toFixed(3)}</strong>
                    </div>
                    <p className="text-[10px] text-slate-400 pt-1 leading-snug">
                      Unités natives du fichier GLB (standard glTF : mètre). Les modèles 3SI sont modélisés à l’échelle 1:1 en mètres.
                    </p>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'pieces' && (
              <div className="p-3 space-y-3 text-xs">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    value={partSearch}
                    onChange={(e) => setPartSearch(e.target.value)}
                    placeholder="Filtrer les noms de pièces…"
                    className="w-full rounded-lg border border-slate-300 pl-8 pr-2 py-1.5 text-xs"
                  />
                </div>
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-500">
                    {loadedInfo ? `${loadedInfo.meshes.length - hiddenUuids.length} visibles` : '—'}
                  </span>
                  <div className="flex gap-2">
                    {hiddenUuids.length > 0 && (
                      <button
                        onClick={() => setHiddenUuids([])}
                        className="font-semibold text-blue-700 hover:underline"
                      >
                        Tout afficher
                      </button>
                    )}
                    {highlightedUuid && (
                      <button
                        onClick={() => setHighlightedUuid(null)}
                        className="font-semibold text-slate-500 hover:underline"
                      >
                        Désélectionner
                      </button>
                    )}
                  </div>
                </div>
                <div className="max-h-[540px] overflow-y-auto space-y-1 pr-1">
                  {visibleMeshes.map((m) => {
                    const hidden = hiddenUuids.includes(m.uuid);
                    const selected = highlightedUuid === m.uuid;
                    return (
                      <div
                        key={m.uuid}
                        onClick={() => setHighlightedUuid(selected ? null : m.uuid)}
                        className={`flex items-center gap-1.5 rounded-lg px-2 py-1.5 cursor-pointer ${
                          selected ? 'bg-blue-50 ring-1 ring-blue-300' : 'hover:bg-slate-50'
                        } ${hidden ? 'opacity-50' : ''}`}
                      >
                        <button
                          onClick={(ev) => {
                            ev.stopPropagation();
                            toggleHidden(m.uuid);
                          }}
                          className="p-0.5 text-slate-500 hover:text-blue-700 shrink-0"
                          title={hidden ? 'Afficher cette pièce' : 'Masquer cette pièce'}
                        >
                          {hidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                        <div className="min-w-0 flex-1">
                          <div
                            className={`truncate text-[11px] ${
                              selected ? 'font-bold text-blue-800' : 'text-slate-800'
                            }`}
                          >
                            {m.name}
                          </div>
                          <div className="text-[10px] text-slate-400 truncate">
                            {m.triangles.toLocaleString('fr-FR')} tris • {m.materialName}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {activeTab === 'aide' && (
              <div className="p-4 space-y-4 text-xs text-slate-700 leading-relaxed">
                <div className="flex items-start gap-2.5">
                  <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-slate-900">Qu’est-ce qu’un fichier .glb ?</strong>
                    <p className="mt-1 text-slate-600">
                      C’est le format binaire standard <strong>glTF 2.0</strong> utilisé en CAO et sur le web pour partager des modèles 3D (géométrie, matériaux, hiérarchie) dans un seul fichier léger.
                    </p>
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50 p-3 space-y-1.5">
                  <div className="font-bold text-slate-900">Logiciels compatibles pour l’export .glb</div>
                  <div className="text-[11px] text-slate-600">
                    Blender (export direct glTF), SolidWorks (export glTF ou via plug-in), Fusion 360, FreeCAD, 3ds Max, SketchUp, Inventor.
                  </div>
                </div>
                <div className="rounded-xl bg-blue-50 p-3 text-[11px] text-blue-950 space-y-1">
                  <div className="font-bold">Astuce inox brossé</div>
                  <p>
                    Si votre modèle CAO exporté s’ouvre avec des pièces jaunes, bleues, vertes ou rouges, cliquez sur le bouton{' '}
                    <strong>Inox brossé</strong> pour uniformiser toutes les pièces métalliques en acier inoxydable brossé réaliste.
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3 text-[11px] space-y-2">
                  <div className="font-bold text-slate-900">Cycle automatique 5 lames inclus</div>
                  <p className="text-slate-600">
                    Le modèle <code>ligne-trempe-5-moules.glb</code> contient des groupes cinématiques animables (
                    <code>PorteLamesMobile</code> et <code>LamesPlongeur</code>) reproduisant la séquence de WA0026.
                  </p>
                  <button
                    onClick={() => loadModelUrl('/models/ligne-trempe-5-moules.glb', true)}
                    className="text-blue-700 font-bold hover:underline"
                  >
                    Charger et lancer la simulation →
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {toast && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white text-xs font-semibold px-4 py-3 rounded-xl shadow-xl">
          {toast}
        </div>
      )}
    </div>
  );
}
