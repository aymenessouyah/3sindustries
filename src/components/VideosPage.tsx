import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Box,
  CheckCircle2,
  Download,
  ExternalLink,
  Film,
  Info,
  Link2,
  Play,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { AppView, NavContext, VideoItem } from '../types';
import { CYCLE_STEPS, CYCLE_VIDEO_TIMESTAMPS } from '../data/cycle';
import { uid } from '../utils/format';

interface Props {
  builtInVideos: VideoItem[];
  customUrlVideos: VideoItem[];
  setCustomUrlVideos: React.Dispatch<React.SetStateAction<VideoItem[]>>;
  sessionVideos: VideoItem[];
  setSessionVideos: React.Dispatch<React.SetStateAction<VideoItem[]>>;
  onNavigate: (view: AppView, ctx?: NavContext) => void;
  navContext?: NavContext;
  navNonce?: number;
}

function formatDuration(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '—';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const VideosPage: React.FC<Props> = ({
  builtInVideos,
  customUrlVideos,
  setCustomUrlVideos,
  sessionVideos,
  setSessionVideos,
  onNavigate,
  navContext,
  navNonce = 0,
}) => {
  const allVideos = useMemo(
    () => [...builtInVideos, ...customUrlVideos, ...sessionVideos],
    [builtInVideos, customUrlVideos, sessionVideos]
  );

  const [selectedId, setSelectedId] = useState<string>(builtInVideos[0]?.id || 'vid-cycle-5-lames');
  const [filter, setFilter] = useState<'toutes' | 'cinématique' | 'ligne' | 'perso'>('toutes');
  const [search, setSearch] = useState('');
  const [showUrlModal, setShowUrlModal] = useState(false);
  const [urlValue, setUrlValue] = useState('');
  const [urlTitle, setUrlTitle] = useState('');
  const [urlCategory, setUrlCategory] = useState<VideoItem['category']>('machine');
  const [toast, setToast] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const notify = (m: string) => {
    setToast(m);
    setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => {
    if (navNonce === 0 || !navContext?.prefillVideoId) return;
    const exists = allVideos.some((v) => v.id === navContext.prefillVideoId);
    if (exists) {
      setSelectedId(navContext.prefillVideoId);
      setFilter('toutes');
      setSearch('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navNonce]);

  const selected = useMemo(
    () => allVideos.find((v) => v.id === selectedId) || allVideos[0],
    [allVideos, selectedId]
  );

  const filtered = useMemo(() => {
    return allVideos.filter((v) => {
      if (filter === 'cinématique' && v.category !== 'cinématique') return false;
      if (filter === 'ligne' && v.category === 'cinématique') return false;
      if (filter === 'perso' && !v.isCustom) return false;
      if (!search.trim()) return true;
      const n = search.toLowerCase();
      return v.title.toLowerCase().includes(n) || v.tags.join(' ').toLowerCase().includes(n) || v.description.toLowerCase().includes(n);
    });
  }, [allVideos, filter, search]);

  // Vérifier que selected est bien visible dans le filtre courant quand on change de filtre
  useEffect(() => {
    if (filtered.length > 0 && !filtered.some((v) => v.id === selected?.id)) {
      setSelectedId(filtered[0].id);
    }
  }, [filtered, selected]);

  const jumpToTime = (t: number, play = true) => {
    const vid = videoRef.current;
    if (!vid) return;
    try {
      vid.currentTime = t;
      if (play) vid.play().catch(() => {});
    } catch {
      // ignore
    }
  };

  const handleFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList).filter((f) => f.type.startsWith('video/') || /\.(mp4|webm|mov|ogg|m4v)$/i.test(f.name));
    if (files.length === 0) {
      notify('Veuillez sélectionner un fichier vidéo (MP4, WebM, MOV…).');
      return;
    }

    files.forEach((file) => {
      const objectUrl = URL.createObjectURL(file);
      const probe = document.createElement('video');
      probe.preload = 'metadata';
      probe.muted = true;
      probe.src = objectUrl;

      const buildItem = (durationLabel: string, resolutionLabel?: string, poster?: string) => {
        const item: VideoItem = {
          id: uid('vid'),
          title: file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '),
          category: 'machine',
          src: objectUrl,
          poster,
          durationLabel,
          resolutionLabel,
          badge: 'Vidéo importée',
          description: `Vidéo importée depuis votre appareil : ${file.name}. Disponible dans la médiathèque pendant cette session de navigation.`,
          tags: ['importée', 'atelier', '3SI'],
          isCustom: true,
          sessionOnly: true,
          note:
            'Les fichiers vidéo importés restent disponibles pendant la session actuelle de votre navigateur (ils ne sont pas copiés sur un serveur).',
        };
        setSessionVideos((prev) => [item, ...prev]);
        setSelectedId(item.id);
        setFilter('toutes');
        setSearch('');
      };

      let finalized = false;
      const finishOnce = (durationLabel: string, resolutionLabel?: string, poster?: string) => {
        if (finalized) return;
        finalized = true;
        buildItem(durationLabel, resolutionLabel, poster);
      };

      probe.onloadedmetadata = () => {
        const dur = formatDuration(probe.duration);
        const res = probe.videoWidth ? `${probe.videoWidth} × ${probe.videoHeight}` : undefined;
        // Capturer une image courte pour servir de vignette
        try {
          probe.currentTime = Math.min(0.6, (probe.duration || 1) / 3);
        } catch {
          finishOnce(dur, res);
          return;
        }
        const done = () => {
          let poster: string | undefined;
          try {
            const c = document.createElement('canvas');
            c.width = probe.videoWidth || 640;
            c.height = probe.videoHeight || 360;
            const ctx = c.getContext('2d');
            if (ctx && probe.videoWidth) {
              ctx.drawImage(probe, 0, 0, c.width, c.height);
              poster = c.toDataURL('image/jpeg', 0.78);
            }
          } catch {
            poster = undefined;
          }
          finishOnce(dur, res, poster);
        };
        probe.onseeked = done;
        setTimeout(done, 900); // sécurité si l'événement seeked ne se déclenche pas
      };
      probe.onerror = () => {
        finishOnce('Vidéo', undefined, undefined);
      };
    });

    notify(`${files.length} vidéo(s) ajoutée(s) à la médiathèque.`);
  };

  const addVideoByUrl = () => {
    if (!urlValue.trim()) return;
    const item: VideoItem = {
      id: uid('vid'),
      title: urlTitle.trim() || urlValue.split('/').pop() || 'Vidéo par lien URL',
      category: urlCategory,
      src: urlValue.trim(),
      durationLabel: 'URL',
      badge: 'Lien externe',
      description: `Vidéo externe chargée depuis ${urlValue.trim()}. Si la lecture dépend d'un hébergeur externe, une connexion réseau vers ce serveur est nécessaire.`,
      tags: ['lien externe'],
      isCustom: true,
    };
    setCustomUrlVideos((prev) => [item, ...prev]);
    setSelectedId(item.id);
    setShowUrlModal(false);
    setUrlValue('');
    setUrlTitle('');
    notify('Vidéo par lien ajoutée à la médiathèque.');
  };

  const deleteCustomVideo = (v: VideoItem) => {
    if (!window.confirm('Retirer cette vidéo de votre médiathèque ?')) return;
    setCustomUrlVideos((prev) => prev.filter((x) => x.id !== v.id));
    setSessionVideos((prev) => prev.filter((x) => x.id !== v.id));
    if (selectedId === v.id) setSelectedId(builtInVideos[0].id);
  };

  const isMainCycleVideo = selected?.id === 'vid-cycle-5-lames';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* En-tête */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
        <div>
          <div className="text-xs font-bold uppercase tracking-widest text-blue-700">Application 3SI • Médiathèque industrielle</div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mt-1">Vidéos & Cinématique</h1>
          <p className="text-sm text-slate-600 mt-1">
            Simulation du cycle des 5 lames, vidéos d’atelier en inox brossé et lecture de vos propres fichiers vidéo.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <input
            ref={fileInputRef}
            type="file"
            accept="video/*,.mkv"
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
            <Upload className="w-4 h-4" /> Importer une vidéo
          </button>
          <button
            onClick={() => setShowUrlModal(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 font-semibold px-4 py-2.5 text-sm"
          >
            <Link2 className="w-4 h-4" /> Ajouter par URL
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Lecteur principal */}
        <div className="lg:col-span-8 space-y-5">
          {selected && (
            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="bg-slate-950 flex items-center justify-center min-h-[260px] relative">
                <video
                  key={selected.src}
                  ref={videoRef}
                  src={selected.src}
                  poster={selected.poster}
                  controls
                  playsInline
                  className="w-full max-h-[520px] object-contain bg-slate-950"
                />
              </div>

              <div className="p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="max-w-2xl">
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <span className="text-[11px] font-semibold rounded-full bg-blue-50 text-blue-700 px-2.5 py-1">
                        {selected.badge}
                      </span>
                      <span className="text-xs font-mono text-slate-500">
                        {selected.durationLabel}{selected.resolutionLabel ? ` • ${selected.resolutionLabel}` : ''}
                      </span>
                    </div>
                    <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 leading-snug">{selected.title}</h2>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {!selected.sessionOnly && (
                      <a
                        href={selected.src}
                        download
                        className="inline-flex items-center gap-1.5 text-xs font-semibold rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-2"
                      >
                        <Download className="w-3.5 h-3.5" /> Télécharger
                      </a>
                    )}
                    {selected.linkedModelUrl && (
                      <button
                        onClick={() =>
                          onNavigate('visionneuse', {
                            openModelUrl: selected.linkedModelUrl,
                            startCycle: isMainCycleVideo ? true : undefined,
                          })
                        }
                        className="inline-flex items-center gap-1.5 text-xs font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-2"
                      >
                        <Box className="w-3.5 h-3.5" /> Voir le modèle 3D inox
                      </button>
                    )}
                    {selected.isCustom && (
                      <button
                        onClick={() => deleteCustomVideo(selected)}
                        className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg"
                        title="Retirer cette vidéo"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                <p className="text-sm text-slate-700 leading-relaxed">{selected.description}</p>

                {selected.note && (
                  <div className="rounded-xl bg-blue-50/80 border border-blue-100 p-3.5 flex items-start gap-2.5 text-xs text-blue-950 leading-relaxed">
                    <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                    <span>{selected.note}</span>
                  </div>
                )}

                <div className="flex flex-wrap gap-1.5">
                  {selected.tags.map((t) => (
                    <span key={t} className="text-[11px] rounded-md bg-slate-100 text-slate-600 px-2 py-1 font-medium">
                      #{t}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Détail interactif des 4 étapes du cycle */}
          {selected && isMainCycleVideo && (
            <div className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div>
                  <h3 className="font-extrabold text-base sm:text-lg text-slate-900">
                    Les 4 étapes du cycle automatique « 5 lames • 1 lame par cake »
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Cliquez sur une étape pour aller à l’instant correspondant de la vidéo, ou visualisez-la en 3D sur la machine inox.
                  </p>
                </div>
                <button
                  onClick={() =>
                    onNavigate('visionneuse', {
                      openModelUrl: '/models/ligne-trempe-5-moules.glb',
                      startCycle: true,
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold px-3.5 py-2 text-xs"
                >
                  <Box className="w-3.5 h-3.5" /> Simuler tout le cycle en 3D
                </button>
              </div>

              <div className="grid sm:grid-cols-2 gap-3.5">
                {CYCLE_STEPS.map((step) => {
                  const vTime = CYCLE_VIDEO_TIMESTAMPS[step.index];
                  const modelTimes = [0.4, 5.4, 7.8, 11.4];
                  return (
                    <div
                      key={step.index}
                      className="rounded-2xl border border-slate-200 hover:border-blue-300 bg-slate-50/70 p-4 flex flex-col justify-between transition-colors"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <div className="w-7 h-7 rounded-lg bg-blue-600 text-white font-bold text-xs flex items-center justify-center">
                            {step.number}
                          </div>
                          <button
                            onClick={() => jumpToTime(vTime, true)}
                            className="text-[11px] font-semibold rounded-lg bg-white border border-slate-200 hover:border-blue-400 text-blue-700 px-2.5 py-1 flex items-center gap-1"
                          >
                            <Play className="w-3 h-3" /> Vidéo à {vTime.toFixed(1).replace('.', ',')} s
                          </button>
                        </div>
                        <div className="font-bold text-sm text-slate-900 mt-3 leading-snug">{step.title}</div>
                        <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{step.description}</p>
                      </div>
                      <button
                        onClick={() =>
                          onNavigate('visionneuse', {
                            openModelUrl: '/models/ligne-trempe-5-moules.glb',
                            startCycle: true,
                            seekCycleTime: modelTimes[step.index],
                          })
                        }
                        className="mt-3 inline-flex items-center justify-center gap-1.5 text-xs font-semibold rounded-lg bg-white hover:bg-indigo-50 border border-slate-200 text-indigo-700 py-2"
                      >
                        <Box className="w-3.5 h-3.5" /> Voir cette étape en 3D inox <ExternalLink className="w-3 h-3" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Bibliothèque / playlist à droite */}
        <aside className="lg:col-span-4 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher une vidéo…"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <div className="grid grid-cols-2 gap-1.5">
              {[
                { id: 'toutes', label: `Toutes (${allVideos.length})` },
                { id: 'cinématique', label: 'Cinématique' },
                { id: 'ligne', label: 'Atelier & ligne' },
                { id: 'perso', label: 'Mes vidéos' },
              ].map((f) => (
                <button
                  key={f.id}
                  onClick={() => setFilter(f.id as typeof filter)}
                  className={`text-xs font-semibold rounded-lg py-2 px-2 ${
                    filter === f.id ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2.5">
            {filtered.map((v) => {
              const active = selected?.id === v.id;
              return (
                <div
                  key={v.id}
                  onClick={() => setSelectedId(v.id)}
                  className={`cursor-pointer rounded-2xl border p-2.5 flex gap-3 items-center transition-all ${
                    active ? 'bg-blue-50 border-blue-400 ring-1 ring-blue-200' : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="w-24 h-20 rounded-xl bg-slate-900 relative overflow-hidden shrink-0 flex items-center justify-center">
                    {v.poster ? (
                      <>
                        <img src={v.poster} alt="" className="absolute inset-0 w-full h-full object-cover blur-md opacity-30 scale-110" />
                        <img src={v.poster} alt={v.title} className="relative w-full h-full object-contain" />
                      </>
                    ) : (
                      <Film className="w-7 h-7 text-slate-500" />
                    )}
                    <div className="absolute bottom-1 right-1 bg-black/80 text-white text-[9px] font-mono px-1 rounded">
                      {v.durationLabel}
                    </div>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-xs text-slate-900 leading-snug line-clamp-2">{v.title}</div>
                    <div className="text-[10px] text-slate-500 mt-1 truncate">
                      {v.badge}
                      {v.sessionOnly ? ' • Session' : ''}
                    </div>
                  </div>
                  {v.isCustom && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteCustomVideo(v);
                      }}
                      className="p-1.5 text-slate-300 hover:text-rose-600 shrink-0"
                      title="Supprimer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
            {filtered.length === 0 && (
              <div className="bg-white rounded-2xl border border-dashed border-slate-300 py-10 text-center text-xs text-slate-500 px-4">
                Aucune vidéo dans cette catégorie pour le moment.
                <div className="mt-3">
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1 font-semibold text-blue-700"
                  >
                    <Plus className="w-3.5 h-3.5" /> Importer une vidéo
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Encart pédagogique */}
          <div className="rounded-2xl bg-slate-900 text-white p-4 space-y-2.5">
            <div className="flex items-center gap-2 font-bold text-xs text-blue-300">
              <CheckCircle2 className="w-4 h-4" /> Bien distinguer nos vidéos de référence
            </div>
            <ul className="text-[11px] text-slate-300 space-y-2 leading-relaxed">
              <li>
                <strong className="text-white">WA0026.mp4 (8 s) :</strong> schéma animé 2D de principe expliquant la séquence des 5 lames, du bain d’huile et des 5 cakes.
              </li>
              <li>
                <strong className="text-white">WA0025.mp4 (15 s) :</strong> film d’une ligne industrielle existante (cakes en caissettes sur bande sombre) servant de contexte d’atelier inox.
              </li>
              <li>
                <strong className="text-white">Modèles 3D GLB :</strong> reproductions CAO réalistes en inox brossé (jamais les couleurs plastique du plan CAO ou du schéma 2D).
              </li>
            </ul>
          </div>
        </aside>
      </div>

      {/* Modal ajout par URL */}
      {showUrlModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-lg text-slate-900 flex items-center gap-2">
                <Link2 className="w-5 h-5 text-blue-600" /> Ajouter une vidéo par lien
              </h3>
              <button onClick={() => setShowUrlModal(false)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <label className="block">
                <span className="font-semibold text-slate-700">Adresse URL de la vidéo (.mp4, .webm…)</span>
                <input
                  value={urlValue}
                  onChange={(e) => setUrlValue(e.target.value)}
                  placeholder="https://exemple.com/ma-video.mp4"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-mono"
                />
              </label>
              <label className="block">
                <span className="font-semibold text-slate-700">Titre</span>
                <input
                  value={urlTitle}
                  onChange={(e) => setUrlTitle(e.target.value)}
                  placeholder="Titre de la vidéo"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                />
              </label>
              <label className="block">
                <span className="font-semibold text-slate-700">Catégorie</span>
                <select
                  value={urlCategory}
                  onChange={(e) => setUrlCategory(e.target.value as VideoItem['category'])}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                >
                  <option value="machine">Machine / équipement</option>
                  <option value="cinématique">Cinématique / mouvement</option>
                  <option value="ligne">Ligne d’atelier</option>
                </select>
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setShowUrlModal(false)}
                className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 font-semibold text-xs"
              >
                Annuler
              </button>
              <button
                onClick={addVideoByUrl}
                className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs"
              >
                Ajouter
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white text-xs font-semibold px-4 py-3 rounded-xl shadow-xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" /> {toast}
        </div>
      )}
    </div>
  );
};
