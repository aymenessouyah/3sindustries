import React from 'react';
import { CompanyProfile, Quote, QuoteCurrency } from '../types';
import { computeQuoteTotals, formatDateFr, formatMoney } from '../utils/format';

interface Props {
  quote: Quote;
  company: CompanyProfile;
}

export const QuoteDocument: React.FC<Props> = ({ quote, company }) => {
  const currency: QuoteCurrency = quote.currency || 'TND';
  const { brut, discountAmount, ht, tva, ttc } = computeQuoteTotals(quote);

  return (
    <div className="quote-sheet bg-white text-slate-900 rounded-2xl shadow-md ring-1 ring-slate-200 p-6 sm:p-10 print-sheet-reset">
      {/* En-tête */}
      <div className="flex flex-col sm:flex-row justify-between gap-6 pb-6 border-b-2 border-slate-900">
        <div className="flex items-start gap-4">
          <svg width="62" height="62" viewBox="0 0 64 64" className="shrink-0">
            <defs>
              <linearGradient id="qLogoBg" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#0b172a" />
                <stop offset="100%" stopColor="#1e4b84" />
              </linearGradient>
            </defs>
            <rect width="64" height="64" rx="12" fill="url(#qLogoBg)" />
            <rect x="12" y="15" width="7" height="32" rx="2" fill="#f8fafc" />
            <rect x="22.5" y="15" width="7" height="32" rx="2" fill="#cbd5e1" />
            <rect x="33" y="15" width="7" height="32" rx="2" fill="#94a3b8" />
            <rect x="45" y="15" width="6" height="32" rx="2" fill="#60a5fa" />
          </svg>
          <div className="text-xs text-slate-600 leading-relaxed">
            <div className="font-extrabold text-base text-slate-900">3SI — Sghaeir Service Industriel</div>
            <div className="text-slate-500">{company.tagline}</div>
            <div className="mt-1">{company.address}</div>
            {company.phone && <div>Tél. : {company.phone}</div>}
            {company.email && <div>{company.email}</div>}
            {company.mf && <div>Matricule fiscal : {company.mf}</div>}
          </div>
        </div>

        <div className="sm:text-right">
          <div className="text-3xl font-black tracking-tight text-blue-700">DEVIS</div>
          <div className="mt-2 font-mono text-base font-bold text-slate-900">{quote.number}</div>
          <div className="mt-2 text-xs text-slate-600 space-y-0.5">
            <div>Date d’émission : <strong>{formatDateFr(quote.date)}</strong></div>
            <div>Valable jusqu’au : <strong>{formatDateFr(quote.validUntil)}</strong></div>
          </div>
        </div>
      </div>

      {/* Client & Projet */}
      <div className="grid sm:grid-cols-2 gap-5 mt-6">
        <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Devis adressé à</div>
          <div className="mt-1.5 font-bold text-slate-900">{quote.clientCompany || quote.clientName || 'Client (à compléter)'}</div>
          {quote.clientCompany && quote.clientName && <div className="text-xs text-slate-700 mt-0.5">À l’attention de : {quote.clientName}</div>}
          <div className="mt-2 space-y-0.5 text-xs text-slate-600">
            {quote.clientPhone && <div>Tél. : {quote.clientPhone}</div>}
            {quote.clientEmail && <div>{quote.clientEmail}</div>}
            {quote.clientMf && <div>MF : {quote.clientMf}</div>}
          </div>
        </div>
        <div className="rounded-xl bg-blue-50/60 border border-blue-100 p-4">
          <div className="text-[10px] font-bold uppercase tracking-wider text-blue-700">Objet du devis</div>
          <div className="mt-1.5 font-semibold text-sm text-slate-900 leading-snug">{quote.projectTitle || 'Projet industriel'}</div>
          <div className="mt-2 text-xs text-slate-600">
            <span className="font-semibold text-slate-700">Matériaux :</span> {quote.material || 'Inox brossé'}
          </div>
        </div>
      </div>

      {/* Tableau des lignes */}
      <div className="mt-6 overflow-x-auto">
        <table className="w-full text-xs border-collapse">
          <thead>
            <tr className="bg-slate-900 text-white">
              <th className="text-left font-semibold px-2.5 py-2.5 w-9">N°</th>
              <th className="text-left font-semibold px-3 py-2.5">Désignation et spécifications techniques</th>
              <th className="text-right font-semibold px-2.5 py-2.5 w-14">Qté</th>
              <th className="text-left font-semibold px-2.5 py-2.5 w-16">Unité</th>
              <th className="text-right font-semibold px-2.5 py-2.5 w-28">P.U. HT</th>
              <th className="text-right font-semibold px-2.5 py-2.5 w-32">Total HT</th>
            </tr>
          </thead>
          <tbody>
            {quote.lines.map((line, idx) => (
              <tr key={line.id || idx} className={idx % 2 === 1 ? 'bg-slate-50/80' : 'bg-white'}>
                <td className="px-2.5 py-3 text-slate-500 font-medium align-top">{idx + 1}</td>
                <td className="px-3 py-3 align-top border-b border-slate-100">
                  <div className="font-semibold text-slate-900">{line.designation}</div>
                  {line.specs && <div className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">{line.specs}</div>}
                </td>
                <td className="px-2.5 py-3 text-right font-semibold text-slate-800 align-top whitespace-nowrap">
                  {new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 }).format(line.quantity)}
                </td>
                <td className="px-2.5 py-3 text-slate-600 align-top">{line.unit}</td>
                <td className="px-2.5 py-3 text-right text-slate-800 align-top whitespace-nowrap">
                  {formatMoney(line.unitPrice, currency)}
                </td>
                <td className="px-2.5 py-3 text-right font-semibold text-slate-900 align-top whitespace-nowrap">
                  {formatMoney(line.quantity * line.unitPrice, currency)}
                </td>
              </tr>
            ))}
            {quote.lines.length === 0 && (
              <tr>
                <td colSpan={6} className="py-6 text-center text-slate-400 italic border-b border-slate-200">
                  Aucune ligne dans ce devis pour le moment.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Totaux & conditions */}
      <div className="mt-5 grid sm:grid-cols-12 gap-6 items-start">
        <div className="sm:col-span-7 space-y-3 text-xs">
          {quote.notes && (
            <div>
              <div className="font-bold text-slate-800 mb-1">Remarques et hypothèses techniques</div>
              <p className="text-slate-600 whitespace-pre-line leading-relaxed">{quote.notes}</p>
            </div>
          )}
          <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
            <div className="font-bold text-slate-800 text-[11px] mb-1">Conditions de règlement</div>
            <p className="text-slate-600 leading-relaxed">
              {quote.paymentTerms || 'Modalités de règlement à définir d’un commun accord à la commande.'}
            </p>
          </div>
        </div>

        <div className="sm:col-span-5 ml-auto w-full max-w-xs">
          <div className="rounded-xl border border-slate-200 overflow-hidden text-xs">
            {quote.discountRate && quote.discountRate > 0 ? (
              <>
                <div className="flex justify-between px-4 py-2 text-slate-600 bg-white border-b border-slate-100">
                  <span>Montant brut HT</span>
                  <span>{formatMoney(brut, currency)}</span>
                </div>
                <div className="flex justify-between px-4 py-2 text-amber-700 bg-amber-50/40 border-b border-slate-100">
                  <span>Remise commerciale ({quote.discountRate} %)</span>
                  <span>- {formatMoney(discountAmount, currency)}</span>
                </div>
              </>
            ) : null}
            <div className="flex justify-between px-4 py-2.5 text-slate-800 font-semibold bg-white border-b border-slate-100">
              <span>Total HT</span>
              <span>{formatMoney(ht, currency)}</span>
            </div>
            <div className="flex justify-between px-4 py-2.5 text-slate-600 bg-white border-b border-slate-200">
              <span>TVA ({quote.tvaRate} %)</span>
              <span>{formatMoney(tva, currency)}</span>
            </div>
            <div className="flex justify-between px-4 py-3 bg-slate-900 text-white font-bold text-sm">
              <span>Total TTC</span>
              <span>{formatMoney(ttc, currency)}</span>
            </div>
          </div>
          <div className="text-[10px] text-slate-500 mt-2 text-right">
            Devise : {currency === 'TND' ? 'Dinar tunisien (TND)' : 'Euro (EUR)'}
          </div>
        </div>
      </div>

      {/* Bon pour accord */}
      <div className="mt-8 pt-5 border-t border-slate-200">
        <p className="text-[10px] text-slate-500 leading-relaxed">
          Le présent devis est valable jusqu’à la date indiquée ci-dessus. Il engage les parties après acceptation expresse, signature et cachet du client mentionnant « Bon pour accord » et retour à 3SI — Sghaeir Service Industriel. Les cours, cotes et interfaces techniques restant à valider sur site le seront avant lancement définitif de fabrication.
        </p>
        <div className="grid grid-cols-2 gap-6 mt-5">
          <div className="rounded-xl border border-dashed border-slate-300 p-3 h-24 text-[10px] text-slate-400 font-medium">
            Pour 3SI — Sghaeir Service Industriel (cachet et signature)
          </div>
          <div className="rounded-xl border border-dashed border-slate-300 p-3 h-24 text-[10px] text-slate-500 font-medium">
            Bon pour accord — Le client (cachet et signature) :
          </div>
        </div>
      </div>
    </div>
  );
};
