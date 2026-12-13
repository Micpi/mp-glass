import { tr } from './i18n';
import type { accessSummary, tally } from '../shared/readings';

export const missingText = (n: number) => tr('{n} inconnu|{n} inconnus', { n });

export function accessText(report: ReturnType<typeof accessSummary>, includeOpen = true) {
  if (!report.total) return tr('Aucun accès surveillé');
  return [
    includeOpen && report.open.length && tr('{n} ouvert|{n} ouverts', { n: report.open.length }),
    report.locks.length && tr('{n} serrure à vérifier|{n} serrures à vérifier', { n: report.locks.length }),
    report.unknown.length && missingText(report.unknown.length),
  ].filter(Boolean).join(' · ') || tr('Tout est fermé');
}

export function countText({ active: n, total, unknown }: ReturnType<typeof tally>, family: 'lights' | 'covers' | 'climate') {
  if (!total) return tr('Indisponible');
  if (unknown === total) return missingText(unknown);
  if (!unknown) {
    if (family === 'lights') return tr('{n} allumée sur {total}|{n} allumées sur {total}', { n, total });
    if (family === 'covers') return tr('{n} ouvert sur {total}|{n} ouverts sur {total}', { n, total });
    return tr('{n} sur {total}', { n, total });
  }
  const active = family === 'lights' ? tr('{n} lumière allumée|{n} lumières allumées', { n })
    : family === 'covers' ? tr('{n} ouvert|{n} ouverts', { n }) : tr('{n} actif|{n} actifs', { n });
  return [active, missingText(unknown)].join(' · ');
}
