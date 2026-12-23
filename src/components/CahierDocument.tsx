import React from 'react';
import { CahierCharge, CompanyProfile } from '../types';
import { formatDateFr } from '../utils/format';

interface Props {
  cahier: CahierCharge;
  company: CompanyProfile;
}

export const CahierDocument: React.FC<Props> = ({ cahier, company }) => {
  return (
    <div className="bg-white text-slate-900 rounded-2xl shadow-md ring-1 ring-slate-200 p-6 sm:p-10 print-sheet-reset">
      {/* En-tête officiel */}
      <div className="border-b-2 border-slate-900 pb-5 flex flex-col sm:flex-row justify-between gap-4 items-start">
        <div>
          <div className="text-xs font-bold uppercase tracking-widest text-blue-700">Cahier des charges technique</div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-1 leading-snug">{cahier.title}</h1>
          <div className="font-mono text-xs font-bold text-slate-500 mt-1.5">Référence : {cahier.code}</div>
        </div>
        <div className="sm:text-right text-xs text-slate-600 shrink-0">
          <div className="font-extrabold text-slate-900 text-sm">3SI — Sghaeir Service Industriel</div>
          <div className="text-slate-500">{company.tagline}</div>
          <div className="mt-2">Dernière mise à jour : <strong>{formatDateFr(cahier.updatedAt)}</strong></div>
          <div>Statut : <strong className="uppercase">{cahier.status}</strong></div>
        </div>
      </div>

      {/* Fiche signalétique */}
      <div className="mt-6 rounded-xl border border-slate-200 overflow-hidden">
        <div className="bg-slate-900 text-white px-4 py-2 text-xs font-bold uppercase tracking-wider">
          Fiche signalétique du dossier
        </div>
        <div className="grid sm:grid-cols-2 text-xs">
          <div className="grid grid-cols-3 border-b border-slate-100">
            <div className="bg-slate-50 px-3 py-2.5 font-semibold text-slate-600">Client / Porteur</div>
            <div className="col-span-2 px-3 py-2.5 text-slate-900">{cahier.client || '—'}</div>
          </div>
          <div className="grid grid-cols-3 border-b border-slate-100 sm:border-l">
            <div className="bg-slate-50 px-3 py-2.5 font-semibold text-slate-600">Domaine</div>
            <div className="col-span-2 px-3 py-2.5 text-slate-900">{cahier.domain || '—'}</div>
          </div>
          <div className="grid grid-cols-3 border-b border-slate-100">
            <div className="bg-slate-50 px-3 py-2.5 font-semibold text-slate-600">Matière</div>
            <div className="col-span-2 px-3 py-2.5 text-slate-900">{cahier.material || '—'}</div>
          </div>
          <div className="grid grid-cols-3 border-b border-slate-100 sm:border-l">
            <div className="bg-slate-50 px-3 py-2.5 font-semibold text-slate-600">Modèle 3D</div>
            <div className="col-span-2 px-3 py-2.5 text-slate-700 font-mono text-[10px]">
              {cahier.linkedModel ? cahier.linkedModel.split('/').pop() : 'Aucun modèle GLB lié'}
            </div>
          </div>
        </div>
      </div>

      {/* Résumé */}
      {cahier.summary && (
        <div className="mt-6">
          <div className="font-bold text-sm text-slate-900 mb-1.5">Résumé et objectifs</div>
          <p className="text-xs text-slate-700 leading-relaxed bg-blue-50/50 border-l-4 border-blue-600 p-3.5 rounded-r-lg whitespace-pre-line">
            {cahier.summary}
          </p>
        </div>
      )}

      {/* Normes */}
      {cahier.norms.length > 0 && (
        <div className="mt-4">
          <div className="text-xs font-bold text-slate-800 mb-2">Références normatives et réglementaires</div>
          <div className="flex flex-wrap gap-1.5">
            {cahier.norms.map((n, i) => (
              <span key={i} className="text-[11px] bg-slate-100 text-slate-700 border border-slate-200 rounded-full px-2.5 py-1 font-medium">
                {n}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Chapitres */}
      <div className="mt-7 space-y-6">
        {cahier.chapters.map((ch) => (
          <section key={ch.id} className="break-inside-avoid">
            <h2 className="text-sm font-extrabold text-slate-900 border-b border-slate-300 pb-1.5 mb-2.5">{ch.title}</h2>
            <div className="text-xs text-slate-700 leading-relaxed whitespace-pre-line">{ch.content}</div>
          </section>
        ))}
      </div>

      {/* Pied / Visa */}
      <div className="mt-10 pt-4 border-t border-slate-200 grid sm:grid-cols-3 gap-4 text-[10px] text-slate-500">
        <div>Établi par : <strong className="text-slate-700">Bureau d’études 3SI</strong></div>
        <div>Validation technique : <strong className="text-slate-700">{cahier.status === 'validé' ? 'Validé' : 'En cours de validation'}</strong></div>
        <div className="sm:text-right">Document réf. {cahier.code} • Sghaeir Service Industriel</div>
      </div>
    </div>
  );
};
