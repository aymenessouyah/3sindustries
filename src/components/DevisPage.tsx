import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileSpreadsheet,
  Filter,
  FolderPlus,
  Layers,
  Plus,
  Printer,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { CompanyProfile, NavContext, ProjectItem, Quote, QuoteStatus } from '../types';
import { addDaysIso, computeQuoteTotals, downloadTextFile, formatDateFr, formatMoney, todayIso, uid } from '../utils/format';
import { bomToLines } from '../data/quotes';
import { CatalogItem, QUOTE_CATALOG, createCatalogLine } from '../data/quoteCatalog';
import { QuoteDocument } from './QuoteDocument';

interface Props {
  quotes: Quote[];
  setQuotes: React.Dispatch<React.SetStateAction<Quote[]>>;
  projects: ProjectItem[];
  company: CompanyProfile;
  navContext?: NavContext;
  navNonce?: number;
}

const STATUS_CONFIG: Record<QuoteStatus, { label: string; pill: string; bg: string }> = {
  brouillon: { label: 'Brouillon', pill: 'bg-slate-100 text-slate-700 ring-slate-200', bg: 'border-slate-400' },
  envoyé: { label: 'Envoyé', pill: 'bg-blue-50 text-blue-700 ring-blue-200', bg: 'border-blue-500' },
  accepté: { label: 'Accepté', pill: 'bg-emerald-50 text-emerald-700 ring-emerald-200', bg: 'border-emerald-500' },
  refusé: { label: 'Refusé', pill: 'bg-rose-50 text-rose-700 ring-rose-200', bg: 'border-rose-400' },
};

const UNITS = ['U', 'ens', 'lot', 'm', 'h', 'jour', 'forfait'];

export const DevisPage: React.FC<Props> = ({
  quotes,
  setQuotes,
  projects,
  company,
  navContext,
  navNonce = 0,
}) => {
  const [selectedId, setSelectedId] = useState<string | null>(quotes[0]?.id ?? null);
  const [editingDraft, setEditingDraft] = useState<Quote | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'tous' | QuoteStatus>('tous');
  const [showNewModal, setShowNewModal] = useState(false);
  const [newProjectId, setNewProjectId] = useState<string>('prj-ligne-5-lames');
  const [newClientCompany, setNewClientCompany] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
  };

  const nextQuoteNumber = () => {
    const year = new Date().getFullYear();
    let maxN = 0;
    for (const q of quotes) {
      const m = q.number.match(/(\d+)\s*$/);
      if (m) maxN = Math.max(maxN, parseInt(m[1], 10));
    }
    return `DEV-${year}-${String(maxN + 1).padStart(4, '0')}`;
  };

  const buildNewQuote = (projectId?: string, clientCompany?: string): Quote => {
    const now = todayIso();
    const project = projects.find((p) => p.id === projectId);
    return {
      id: uid('quote'),
      number: nextQuoteNumber(),
      date: now,
      validUntil: addDaysIso(30, now),
      clientName: '',
      clientCompany: clientCompany || '',
      clientPhone: '',
      clientEmail: '',
      clientMf: '',
      projectTitle: project ? `${project.name} — ${project.category}` : 'Nouveau projet industriel en inox brossé',
      material: project ? project.material : 'Inox 304 brossé',
      notes:
        "Chiffrage établi à partir du bordereau de prix 3SI. Les dimensions et interfaces techniques sont à confirmer par le client avant lancement en fabrication.",
      paymentTerms: '30 % à la commande, 40 % en fin de fabrication en atelier, 30 % après réception sur site.',
      lines: project ? bomToLines(project) : [],
      tvaRate: 19,
      discountRate: 0,
      currency: 'TND',
      status: 'brouillon',
      createdAt: now,
    };
  };

  // Réagir aux demandes de navigation venant d'autres modules (depuis un projet ou depuis l'accueil)
  useEffect(() => {
    if (navNonce === 0 || !navContext) return;
    if (navContext.prefillQuoteId) {
      const exists = quotes.some((q) => q.id === navContext.prefillQuoteId);
      if (exists) {
        setSelectedId(navContext.prefillQuoteId);
        setEditingDraft(null);
      }
    }
    if (navContext.openNewQuote || navContext.prefillProjectId) {
      const q = buildNewQuote(navContext.prefillProjectId, undefined);
      setSelectedId(q.id);
      setEditingDraft(q);
      // On l'ajoute tout de suite en brouillon afin de le retrouver même si l'utilisateur parcourt la liste
      setQuotes((prev) => (prev.some((x) => x.id === q.id) ? prev : [q, ...prev]));
      setStatusFilter('tous');
      setSearch('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navNonce]);

  const filteredQuotes = useMemo(() => {
    return quotes
      .filter((q) => (statusFilter === 'tous' ? true : q.status === statusFilter))
      .filter((q) => {
        if (!search.trim()) return true;
        const needle = search.toLowerCase();
        return (
          q.number.toLowerCase().includes(needle) ||
          q.clientCompany.toLowerCase().includes(needle) ||
          q.clientName.toLowerCase().includes(needle) ||
          q.projectTitle.toLowerCase().includes(needle)
        );
      })
      .sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.number || '').localeCompare(a.number || ''));
  }, [quotes, search, statusFilter]);

  const selectedQuote = useMemo(() => {
    if (editingDraft && (!selectedId || selectedId === editingDraft.id)) return editingDraft;
    return quotes.find((q) => q.id === selectedId) || filteredQuotes[0] || null;
  }, [quotes, selectedId, editingDraft, filteredQuotes]);

  const displayQuote = editingDraft || selectedQuote;

  // Sélectionner le premier devis quand la liste filtrée change et ne contient pas l'actuel
  useEffect(() => {
    if (editingDraft) return;
    if (selectedQuote && selectedQuote.id !== selectedId) {
      setSelectedId(selectedQuote.id);
    }
  }, [selectedQuote, selectedId, editingDraft]);

  const kpis = useMemo(() => {
    let totalTtc = 0;
    let acceptedTtc = 0;
    let pendingTtc = 0;
    let acceptedCount = 0;
    for (const q of quotes) {
      const { ttc } = computeQuoteTotals(q);
      totalTtc += ttc;
      if (q.status === 'accepté') {
        acceptedTtc += ttc;
        acceptedCount++;
      }
      if (q.status === 'envoyé') pendingTtc += ttc;
    }
    return { totalTtc, acceptedTtc, pendingTtc, acceptedCount };
  }, [quotes]);

  const startEdit = () => {
    if (!selectedQuote) return;
    setEditingDraft(JSON.parse(JSON.stringify(selectedQuote)));
  };

  const saveEdit = () => {
    if (!editingDraft) return;
    const clean: Quote = {
      ...editingDraft,
      lines: editingDraft.lines.map((l) => ({
        ...l,
        quantity: Number.isFinite(Number(l.quantity)) ? Number(l.quantity) : 0,
        unitPrice: Number.isFinite(Number(l.unitPrice)) ? Number(l.unitPrice) : 0,
      })),
      tvaRate: Number(editingDraft.tvaRate) || 0,
      discountRate: Number(editingDraft.discountRate) || 0,
    };
    setQuotes((prev) => {
      const exists = prev.some((q) => q.id === clean.id);
      if (exists) return prev.map((q) => (q.id === clean.id ? clean : q));
      return [clean, ...prev];
    });
    setSelectedId(clean.id);
    setEditingDraft(null);
    notify('Devis enregistré avec succès.');
  };

  const cancelEdit = () => {
    setEditingDraft(null);
  };

  const duplicateSelected = (q: Quote) => {
    const copy: Quote = {
      ...JSON.parse(JSON.stringify(q)),
      id: uid('quote'),
      number: nextQuoteNumber(),
      date: todayIso(),
      validUntil: addDaysIso(30),
      status: 'brouillon',
      createdAt: todayIso(),
    };
    copy.lines.forEach((l) => (l.id = uid('l')));
    setQuotes((prev) => [copy, ...prev]);
    setSelectedId(copy.id);
    notify(`Devis dupliqué sous le numéro ${copy.number}`);
  };

  const deleteSelected = (q: Quote) => {
    if (!window.confirm(`Supprimer définitivement le devis ${q.number} ?`)) return;
    const rest = quotes.filter((x) => x.id !== q.id);
    setQuotes(rest);
    setSelectedId(rest[0]?.id || null);
    if (editingDraft?.id === q.id) setEditingDraft(null);
    notify('Devis supprimé.');
  };

  const exportCsv = (q: Quote) => {
    const { ht, tva, ttc } = computeQuoteTotals(q);
    const rows = [
      ['Numéro de devis', q.number],
      ['Date', q.date],
      ['Client', q.clientCompany || q.clientName],
      ['Objet', q.projectTitle],
      [],
      ['N°', 'Désignation', 'Spécifications', 'Quantité', 'Unité', 'Prix unitaire HT', 'Total HT'],
      ...q.lines.map((l, i) => [
        String(i + 1),
        l.designation,
        l.specs,
        String(l.quantity),
        l.unit,
        String(l.unitPrice),
        String(l.quantity * l.unitPrice),
      ]),
      [],
      ['Total HT', String(ht)],
      [`TVA (${q.tvaRate} %)`, String(tva)],
      ['Total TTC', String(ttc)],
    ];
    const escape = (v: string) => `"${(v ?? '').replace(/"/g, '""')}"`;
    const csv = '\uFEFF' + rows.map((r) => r.map((c) => escape(c ?? '')).join(';')).join('\r\n');
    downloadTextFile(`${q.number.replace(/\s+/g, '_')}.csv`, csv, 'text/csv;charset=utf-8');
    notify('Fichier CSV exporté.');
  };

  const updateDraftLine = (lineId: string, patch: Partial<Quote['lines'][number]>) => {
    setEditingDraft((prev) =>
      prev ? { ...prev, lines: prev.lines.map((l) => (l.id === lineId ? { ...l, ...patch } : l)) } : prev
    );
  };

  const addEmptyLine = () => {
    setEditingDraft((prev) =>
      prev
        ? {
            ...prev,
            lines: [
              ...prev.lines,
              { id: uid('l'), designation: 'Nouvelle prestation / composant inox', specs: '', quantity: 1, unit: 'U', unitPrice: 0 },
            ],
          }
        : prev
    );
  };

  const importCatalogItem = (catIndexStr: string) => {
    if (!catIndexStr) return;
    const item: CatalogItem = QUOTE_CATALOG[Number(catIndexStr)];
    if (!item) return;
    const newLine = createCatalogLine(item, uid('l'));
    setEditingDraft((prev) => (prev ? { ...prev, lines: [...prev.lines, newLine] } : prev));
  };

  const importProjectBom = (projId: string) => {
    if (!projId) return;
    const p = projects.find((x) => x.id === projId);
    if (!p) return;
    setEditingDraft((prev) =>
      prev
        ? {
            ...prev,
            projectTitle: prev.projectTitle || p.name,
            material: prev.material || p.material,
            lines: [...prev.lines, ...bomToLines(p)],
          }
        : prev
    );
    notify(`Nomenclature de « ${p.code} » importée.`);
  };

  const changeDraftStatus = (q: Quote, status: QuoteStatus) => {
    setQuotes((prev) => prev.map((x) => (x.id === q.id ? { ...x, status } : x)));
  };

  return (
    <>
      {/* Version imprimable pure */}
      {displayQuote && (
        <div className="print-only">
          <QuoteDocument quote={displayQuote} company={company} />
        </div>
      )}

      <div className="no-print max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Titre page */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
          <div>
            <div className="text-xs font-bold uppercase tracking-widest text-blue-700">Application 3SI • Module commercial</div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mt-1">Devis & Bordereaux de prix</h1>
            <p className="text-sm text-slate-600 mt-1">
              Créez, éditez, imprimez ou exportez vos devis techniques en TND (3 décimales) ou en euros.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button
              onClick={() => setShowNewModal(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold px-4 py-2.5 text-sm shadow-sm"
            >
              <Plus className="w-4 h-4" /> Nouveau devis
            </button>
          </div>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <div className="text-xs font-semibold text-slate-500">Total cumulé (TTC)</div>
            <div className="text-xl font-extrabold text-slate-900 mt-1 truncate">{formatMoney(kpis.totalTtc, 'TND')}</div>
            <div className="text-[11px] text-slate-400 mt-0.5">Tous statuts confondus (réf. TND)</div>
          </div>
          <div className="bg-white rounded-2xl border border-emerald-200 bg-gradient-to-br from-white to-emerald-50/50 p-4">
            <div className="text-xs font-semibold text-emerald-700">Devis acceptés ({kpis.acceptedCount})</div>
            <div className="text-xl font-extrabold text-emerald-800 mt-1 truncate">{formatMoney(kpis.acceptedTtc, 'TND')}</div>
            <div className="text-[11px] text-emerald-600 mt-0.5">Chiffre d’affaires engagé (indicatif)</div>
          </div>
          <div className="bg-white rounded-2xl border border-blue-200 bg-gradient-to-br from-white to-blue-50/50 p-4">
            <div className="text-xs font-semibold text-blue-700">En attente de réponse</div>
            <div className="text-xl font-extrabold text-blue-800 mt-1 truncate">{formatMoney(kpis.pendingTtc, 'TND')}</div>
            <div className="text-[11px] text-blue-600 mt-0.5">Devis au statut « envoyé »</div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <div className="text-xs font-semibold text-slate-500">Devis enregistrés</div>
            <div className="text-xl font-extrabold text-slate-900 mt-1">{quotes.length}</div>
            <div className="text-[11px] text-slate-400 mt-0.5">Enregistrés automatiquement dans ce navigateur</div>
          </div>
        </div>

        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Liste des devis */}
          <aside className="lg:col-span-4 xl:col-span-3 space-y-3">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Rechercher (n°, client, projet…)"
                  className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(['tous', 'brouillon', 'envoyé', 'accepté', 'refusé'] as const).map((st) => (
                  <button
                    key={st}
                    onClick={() => setStatusFilter(st)}
                    className={`text-[11px] font-semibold rounded-lg px-2.5 py-1 transition-colors ${
                      statusFilter === st ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {st === 'tous' ? `Tous (${quotes.length})` : STATUS_CONFIG[st].label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 max-h-[720px] overflow-y-auto pr-1">
              {filteredQuotes.map((q) => {
                const active = displayQuote?.id === q.id;
                const { ttc } = computeQuoteTotals(q);
                return (
                  <button
                    key={q.id}
                    onClick={() => {
                      setEditingDraft(null);
                      setSelectedId(q.id);
                    }}
                    className={`w-full text-left rounded-2xl p-4 border transition-all ${
                      active
                        ? 'bg-blue-50/80 border-blue-400 ring-1 ring-blue-300 shadow-sm'
                        : 'bg-white border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-bold text-xs text-slate-900">{q.number}</span>
                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ring-1 ${STATUS_CONFIG[q.status].pill}`}>
                        {STATUS_CONFIG[q.status].label}
                      </span>
                    </div>
                    <div className="mt-1.5 font-semibold text-xs text-slate-800 truncate">
                      {q.clientCompany || q.clientName || 'Client à compléter'}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-500 line-clamp-1">{q.projectTitle}</div>
                    <div className="mt-2 flex items-center justify-between text-[11px]">
                      <span className="text-slate-400">{formatDateFr(q.date)}</span>
                      <span className="font-bold text-slate-900">
                        {formatMoney(ttc, q.currency || 'TND')} <span className="font-normal text-slate-400">TTC</span>
                      </span>
                    </div>
                  </button>
                );
              })}
              {filteredQuotes.length === 0 && (
                <div className="text-center py-10 bg-white rounded-2xl border border-dashed border-slate-300 text-sm text-slate-500">
                  <Filter className="w-6 h-6 mx-auto mb-2 text-slate-300" />
                  Aucun devis ne correspond à ces critères.
                </div>
              )}
            </div>
          </aside>

          {/* Détail / édition */}
          <div className="lg:col-span-8 xl:col-span-9">
            {displayQuote ? (
              <div>
                {/* Barre d'outils du devis sélectionné */}
                <div className="bg-white rounded-2xl border border-slate-200 p-4 mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-3">
                    {!editingDraft && selectedQuote && (
                      <>
                        <span className="font-mono font-bold text-sm text-slate-900">{selectedQuote.number}</span>
                        <select
                          value={selectedQuote.status}
                          onChange={(e) => changeDraftStatus(selectedQuote, e.target.value as QuoteStatus)}
                          className={`text-xs font-semibold rounded-lg border-0 ring-1 px-2.5 py-1.5 ${STATUS_CONFIG[selectedQuote.status].pill}`}
                        >
                          {(Object.keys(STATUS_CONFIG) as QuoteStatus[]).map((s) => (
                            <option key={s} value={s}>
                              Statut : {STATUS_CONFIG[s].label}
                            </option>
                          ))}
                        </select>
                      </>
                    )}
                    {editingDraft && (
                      <span className="inline-flex items-center gap-2 text-xs font-semibold text-blue-700 bg-blue-50 rounded-lg px-2.5 py-1.5">
                        Mode édition — {editingDraft.number}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {!editingDraft ? (
                      <>
                        <button
                          onClick={startEdit}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white px-3 py-2"
                        >
                          Modifier
                        </button>
                        <button
                          onClick={() => duplicateSelected(selectedQuote!)}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-2"
                        >
                          <Copy className="w-3.5 h-3.5" /> Dupliquer
                        </button>
                        <button
                          onClick={() => exportCsv(selectedQuote!)}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-2"
                        >
                          <Download className="w-3.5 h-3.5" /> CSV
                        </button>
                        <button
                          onClick={() => window.print()}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold rounded-lg bg-slate-900 hover:bg-slate-800 text-white px-3 py-2"
                        >
                          <Printer className="w-3.5 h-3.5" /> Imprimer / PDF
                        </button>
                        <button
                          onClick={() => deleteSelected(selectedQuote!)}
                          className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                          title="Supprimer ce devis"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          onClick={saveEdit}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2"
                        >
                          <Check className="w-3.5 h-3.5" /> Enregistrer
                        </button>
                        <button
                          onClick={cancelEdit}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-2"
                        >
                          <X className="w-3.5 h-3.5" /> Annuler
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {!editingDraft ? (
                  <QuoteDocument quote={selectedQuote!} company={company} />
                ) : (
                  /* ================= FORMULAIRE D'ÉDITION ================= */
                  <div className="space-y-5">
                    <datalist id="materials-list">
                      <option value="Inox 304 brossé (corps de machine et châssis)" />
                      <option value="Inox 316L alimentaire (contact huile direct)" />
                      <option value="Inox 304 brossé + bande sombre alimentaire" />
                      <option value="Inox 304 satiné embouti (moules)" />
                    </datalist>

                    <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
                      <h2 className="font-bold text-slate-900 flex items-center gap-2 text-sm">
                        <FileSpreadsheet className="w-4 h-4 text-blue-600" /> 1. Informations du devis et du client
                      </h2>
                      <div className="grid sm:grid-cols-4 gap-3">
                        <label className="block text-xs">
                          <span className="font-semibold text-slate-700">N° de devis</span>
                          <input
                            value={editingDraft.number}
                            onChange={(e) => setEditingDraft({ ...editingDraft, number: e.target.value })}
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono"
                          />
                        </label>
                        <label className="block text-xs">
                          <span className="font-semibold text-slate-700">Date d’émission</span>
                          <input
                            type="date"
                            value={editingDraft.date}
                            onChange={(e) =>
                              setEditingDraft({ ...editingDraft, date: e.target.value, validUntil: addDaysIso(30, e.target.value) })
                            }
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                          />
                        </label>
                        <label className="block text-xs">
                          <span className="font-semibold text-slate-700">Valable jusqu’au</span>
                          <input
                            type="date"
                            value={editingDraft.validUntil}
                            onChange={(e) => setEditingDraft({ ...editingDraft, validUntil: e.target.value })}
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                          />
                        </label>
                        <label className="block text-xs">
                          <span className="font-semibold text-slate-700">Statut</span>
                          <select
                            value={editingDraft.status}
                            onChange={(e) => setEditingDraft({ ...editingDraft, status: e.target.value as QuoteStatus })}
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                          >
                            {(Object.keys(STATUS_CONFIG) as QuoteStatus[]).map((s) => (
                              <option key={s} value={s}>{STATUS_CONFIG[s].label}</option>
                            ))}
                          </select>
                        </label>
                      </div>

                      <div className="grid sm:grid-cols-2 gap-3 pt-2">
                        <label className="block text-xs">
                          <span className="font-semibold text-slate-700">Société / Entreprise cliente</span>
                          <input
                            value={editingDraft.clientCompany}
                            onChange={(e) => setEditingDraft({ ...editingDraft, clientCompany: e.target.value })}
                            placeholder="Ex. Pâtisserie Moderne du Nord"
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                          />
                        </label>
                        <label className="block text-xs">
                          <span className="font-semibold text-slate-700">Nom du contact</span>
                          <input
                            value={editingDraft.clientName}
                            onChange={(e) => setEditingDraft({ ...editingDraft, clientName: e.target.value })}
                            placeholder="Nom et prénom du responsable"
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                          />
                        </label>
                        <label className="block text-xs">
                          <span className="font-semibold text-slate-700">Téléphone</span>
                          <input
                            value={editingDraft.clientPhone}
                            onChange={(e) => setEditingDraft({ ...editingDraft, clientPhone: e.target.value })}
                            placeholder="+216 …"
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                          />
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                          <label className="block text-xs">
                            <span className="font-semibold text-slate-700">E-mail</span>
                            <input
                              value={editingDraft.clientEmail}
                              onChange={(e) => setEditingDraft({ ...editingDraft, clientEmail: e.target.value })}
                              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                            />
                          </label>
                          <label className="block text-xs">
                            <span className="font-semibold text-slate-700">Matricule fiscal</span>
                            <input
                              value={editingDraft.clientMf || ''}
                              onChange={(e) => setEditingDraft({ ...editingDraft, clientMf: e.target.value })}
                              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                            />
                          </label>
                        </div>
                      </div>

                      <div className="grid sm:grid-cols-2 gap-3">
                        <label className="block text-xs sm:col-span-2">
                          <span className="font-semibold text-slate-700">Objet / intitulé du projet</span>
                          <input
                            value={editingDraft.projectTitle}
                            onChange={(e) => setEditingDraft({ ...editingDraft, projectTitle: e.target.value })}
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                          />
                        </label>
                        <label className="block text-xs">
                          <span className="font-semibold text-slate-700">Matériaux principaux</span>
                          <input
                            list="materials-list"
                            value={editingDraft.material}
                            onChange={(e) => setEditingDraft({ ...editingDraft, material: e.target.value })}
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                          />
                        </label>
                        <label className="block text-xs">
                          <span className="font-semibold text-slate-700">Conditions de règlement</span>
                          <input
                            value={editingDraft.paymentTerms || ''}
                            onChange={(e) => setEditingDraft({ ...editingDraft, paymentTerms: e.target.value })}
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                          />
                        </label>
                        <label className="block text-xs sm:col-span-2">
                          <span className="font-semibold text-slate-700">Remarques et conditions techniques</span>
                          <textarea
                            rows={3}
                            value={editingDraft.notes}
                            onChange={(e) => setEditingDraft({ ...editingDraft, notes: e.target.value })}
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                          />
                        </label>
                      </div>
                    </section>

                    {/* Lignes */}
                    <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <h2 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                          <Layers className="w-4 h-4 text-blue-600" /> 2. Bordereau des prestations et composants
                        </h2>
                        <div className="flex flex-wrap gap-2">
                          <button
                            onClick={addEmptyLine}
                            className="inline-flex items-center gap-1 text-xs font-semibold rounded-lg bg-slate-900 hover:bg-slate-800 text-white px-3 py-2"
                          >
                            <Plus className="w-3.5 h-3.5" /> Ligne vide
                          </button>
                          <select
                            value=""
                            onChange={(e) => importCatalogItem(e.target.value)}
                            className="text-xs font-semibold rounded-lg bg-blue-50 text-blue-800 border border-blue-200 px-2.5 py-2 max-w-[230px]"
                          >
                            <option value="">+ Catalogue 3SI…</option>
                            {QUOTE_CATALOG.map((c, idx) => (
                              <option key={idx} value={String(idx)}>
                                {c.designation} ({formatMoney(c.unitPrice, 'TND')}/{c.unit})
                              </option>
                            ))}
                          </select>
                          <select
                            value=""
                            onChange={(e) => importProjectBom(e.target.value)}
                            className="text-xs font-semibold rounded-lg bg-indigo-50 text-indigo-800 border border-indigo-200 px-2.5 py-2 max-w-[220px]"
                          >
                            <option value="">+ Importer nomenclature projet…</option>
                            {projects.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.code} — {p.name}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="space-y-3">
                        {editingDraft.lines.map((line, idx) => (
                          <div key={line.id} className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
                            <div className="grid sm:grid-cols-12 gap-2 items-start">
                              <div className="sm:col-span-11 space-y-2">
                                <div className="flex items-center gap-2">
                                  <span className="w-6 h-6 rounded-md bg-slate-200 text-slate-700 text-[11px] font-bold flex items-center justify-center shrink-0">
                                    {idx + 1}
                                  </span>
                                  <input
                                    value={line.designation}
                                    onChange={(e) => updateDraftLine(line.id, { designation: e.target.value })}
                                    placeholder="Désignation de la pièce ou prestation"
                                    className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold bg-white"
                                  />
                                </div>
                                <textarea
                                  rows={2}
                                  value={line.specs}
                                  onChange={(e) => updateDraftLine(line.id, { specs: e.target.value })}
                                  placeholder="Spécifications techniques (matière, dimensions, finition…)"
                                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white text-slate-600"
                                />
                              </div>
                              <div className="sm:col-span-1 flex sm:flex-col justify-between items-center h-full">
                                <button
                                  onClick={() =>
                                    setEditingDraft({
                                      ...editingDraft,
                                      lines: editingDraft.lines.filter((l) => l.id !== line.id),
                                    })
                                  }
                                  className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg"
                                  title="Retirer cette ligne"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>

                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-3 pt-3 border-t border-slate-200/70 items-end">
                              <label className="text-[11px] font-semibold text-slate-600">
                                Quantité
                                <input
                                  type="number"
                                  min={0}
                                  step="any"
                                  value={line.quantity}
                                  onChange={(e) => updateDraftLine(line.id, { quantity: parseFloat(e.target.value) || 0 })}
                                  className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs bg-white"
                                />
                              </label>
                              <label className="text-[11px] font-semibold text-slate-600">
                                Unité
                                <select
                                  value={line.unit}
                                  onChange={(e) => updateDraftLine(line.id, { unit: e.target.value })}
                                  className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs bg-white"
                                >
                                  {UNITS.map((u) => (
                                    <option key={u} value={u}>{u}</option>
                                  ))}
                                </select>
                              </label>
                              <label className="text-[11px] font-semibold text-slate-600">
                                Prix unitaire HT ({editingDraft.currency || 'TND'})
                                <input
                                  type="number"
                                  min={0}
                                  step="any"
                                  value={line.unitPrice}
                                  onChange={(e) => updateDraftLine(line.id, { unitPrice: parseFloat(e.target.value) || 0 })}
                                  className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs bg-white"
                                />
                              </label>
                              <div className="text-right">
                                <div className="text-[10px] text-slate-500 font-semibold">Total ligne HT</div>
                                <div className="font-bold text-slate-900 text-xs mt-2">
                                  {formatMoney(line.quantity * line.unitPrice, editingDraft.currency || 'TND')}
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                        {editingDraft.lines.length === 0 && (
                          <div className="text-center py-8 text-xs text-slate-500 border border-dashed border-slate-300 rounded-xl">
                            Aucune ligne. Ajoutez une ligne vide, choisissez une prestation du catalogue 3SI ou importez une nomenclature de projet.
                          </div>
                        )}
                      </div>

                      {/* Récapitulatif financier */}
                      <div className="bg-slate-900 text-white rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
                        <div className="flex flex-wrap gap-3 items-center">
                          <label className="text-xs text-slate-300 flex items-center gap-1.5">
                            Devise
                            <select
                              value={editingDraft.currency || 'TND'}
                              onChange={(e) => setEditingDraft({ ...editingDraft, currency: e.target.value as 'TND' | 'EUR' })}
                              className="rounded-lg bg-slate-800 text-white border border-slate-700 px-2 py-1 text-xs"
                            >
                              <option value="TND">TND (Dinar tunisien)</option>
                              <option value="EUR">EUR (Euro)</option>
                            </select>
                          </label>
                          <label className="text-xs text-slate-300 flex items-center gap-1.5">
                            TVA (%)
                            <input
                              type="number"
                              value={editingDraft.tvaRate}
                              onChange={(e) => setEditingDraft({ ...editingDraft, tvaRate: parseFloat(e.target.value) || 0 })}
                              className="w-16 rounded-lg bg-slate-800 text-white border border-slate-700 px-2 py-1 text-xs text-center"
                            />
                          </label>
                          <label className="text-xs text-slate-300 flex items-center gap-1.5">
                            Remise (%)
                            <input
                              type="number"
                              value={editingDraft.discountRate || 0}
                              onChange={(e) =>
                                setEditingDraft({ ...editingDraft, discountRate: parseFloat(e.target.value) || 0 })
                              }
                              className="w-16 rounded-lg bg-slate-800 text-white border border-slate-700 px-2 py-1 text-xs text-center"
                            />
                          </label>
                        </div>
                        {(() => {
                          const { ht, tva, ttc } = computeQuoteTotals(editingDraft);
                          const cur = editingDraft.currency || 'TND';
                          return (
                            <div className="flex flex-wrap gap-5 text-xs">
                              <div>
                                <span className="text-slate-400">HT : </span>
                                <strong>{formatMoney(ht, cur)}</strong>
                              </div>
                              <div>
                                <span className="text-slate-400">TVA : </span>
                                <strong>{formatMoney(tva, cur)}</strong>
                              </div>
                              <div className="bg-blue-600 rounded-lg px-3 py-1.5 font-extrabold text-sm">
                                TTC : {formatMoney(ttc, cur)}
                              </div>
                            </div>
                          );
                        })()}
                      </div>
                    </section>
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-dashed border-slate-300 py-20 text-center">
                <FileSpreadsheet className="w-12 h-12 mx-auto text-slate-300 mb-3" />
                <h3 className="font-bold text-slate-700">Aucun devis sélectionné</h3>
                <p className="text-sm text-slate-500 mt-1">Créez votre premier devis en cliquant sur le bouton ci-dessous.</p>
                <button
                  onClick={() => setShowNewModal(true)}
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold px-4 py-2.5 text-sm"
                >
                  <Plus className="w-4 h-4" /> Créer un devis
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal nouveau devis */}
      {showNewModal && (
        <div className="no-print fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-extrabold text-lg text-slate-900 flex items-center gap-2">
                <FolderPlus className="w-5 h-5 text-blue-600" /> Nouveau devis 3SI
              </h3>
              <button onClick={() => setShowNewModal(false)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-sm">
              <label className="block">
                <span className="font-semibold text-slate-700 text-xs">Pré-remplir à partir d’un projet de conception</span>
                <select
                  value={newProjectId}
                  onChange={(e) => setNewProjectId(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                >
                  <option value="">— Sans pré-remplissage (partir d’un bordereau vide) —</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.code} — {p.name}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-slate-500 mt-1">
                  {newProjectId
                    ? 'Les composants (nomenclature) et le matériau du projet seront ajoutés automatiquement au devis.'
                    : 'Vous pourrez ajouter des lignes depuis le catalogue 3SI ou manuellement.'}
                </p>
              </label>

              <label className="block">
                <span className="font-semibold text-slate-700 text-xs">Société cliente (facultatif)</span>
                <input
                  type="text"
                  value={newClientCompany}
                  onChange={(e) => setNewClientCompany(e.target.value)}
                  placeholder="Ex. Société Pâtisserie du Nord"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                />
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  onClick={() => setShowNewModal(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs"
                >
                  Annuler
                </button>
                <button
                  onClick={() => {
                    const q = buildNewQuote(newProjectId || undefined, newClientCompany || undefined);
                    setQuotes((prev) => [q, ...prev]);
                    setSelectedId(q.id);
                    setEditingDraft(q);
                    setSearch('');
                    setStatusFilter('tous');
                    setShowNewModal(false);
                    setNewClientCompany('');
                    notify('Nouveau devis créé — complétez et enregistrez les lignes.');
                  }}
                  className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs"
                >
                  Créer et ouvrir l’éditeur
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Notification toast */}
      {toast && (
        <div className="no-print fixed bottom-6 right-6 z-50 bg-slate-900 text-white text-xs font-semibold px-4 py-3 rounded-xl shadow-xl flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-400" /> {toast}
        </div>
      )}
    </>
  );
};
