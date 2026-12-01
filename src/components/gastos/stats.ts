import type { Gasto } from "@/types";
import { getMonthKey } from "@/lib/utils";

export interface MonthTotal {
  /** YYYY-MM */
  month: string;
  total: number;
}

function shiftMonth(key: string, delta: number): string {
  const [y, m] = key.split("-").map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function currentMonthKey(now = new Date()): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

/** Totales de `count` meses seguidos que terminan en `end` (incluye meses en cero). */
export function monthWindow(gastos: Gasto[], end: string, count = 6): MonthTotal[] {
  const map: Record<string, number> = {};
  for (const g of gastos) {
    const k = getMonthKey(g.fecha);
    map[k] = (map[k] ?? 0) + g.monto;
  }
  return Array.from({ length: count }, (_, i) => {
    const month = shiftMonth(end, i - count + 1);
    return { month, total: map[month] ?? 0 };
  });
}

/**
 * Ventana del gráfico: los últimos 6 meses hasta hoy. Si no tienen gastos
 * (todo es más antiguo), se ancla en el último mes con datos para no mostrar
 * un gráfico vacío.
 */
export function chartWindow(gastos: Gasto[], count = 6): MonthTotal[] {
  const now = monthWindow(gastos, currentMonthKey(), count);
  if (now.some((m) => m.total > 0) || gastos.length === 0) return now;
  const latest = gastos.reduce((max, g) => (getMonthKey(g.fecha) > max ? getMonthKey(g.fecha) : max), "0000-00");
  return monthWindow(gastos, latest, count);
}

/** Promedio de los meses con gasto (excluye `exclude`, normalmente el mes en curso). */
export function monthlyAverage(months: MonthTotal[], exclude?: string): number {
  const withData = months.filter((m) => m.total > 0 && m.month !== exclude);
  if (withData.length === 0) return 0;
  return withData.reduce((s, m) => s + m.total, 0) / withData.length;
}

export interface ConceptTotal {
  /** Clave de la serie: el concepto, o "Otros" para el grupo */
  concepto: string;
  total: number;
  count: number;
  share: number;
  /** Color de la serie (token `--color-chart-N`), fijo por posición */
  color: string;
}

const OTROS = "Otros";
export const SERIES_MAX = 6;

/**
 * Series por concepto, de mayor a menor. Un concepto llamado "Otros" y los que
 * pasan de `max` se agrupan siempre al final en "Otros", así el color de cada
 * concepto queda fijo (no cambia al seleccionar un mes).
 */
export function conceptSeries(gastos: Gasto[], max = SERIES_MAX): { rows: ConceptTotal[]; keyOf: (concepto: string) => string } {
  const map = new Map<string, { total: number; count: number }>();
  for (const g of gastos) {
    const cur = map.get(g.concepto) ?? { total: 0, count: 0 };
    map.set(g.concepto, { total: cur.total + g.monto, count: cur.count + 1 });
  }
  const grand = [...map.values()].reduce((s, v) => s + v.total, 0) || 1;
  const ranked = [...map.entries()].filter(([c]) => c !== OTROS).sort((a, b) => b[1].total - a[1].total);
  const hasOtros = map.has(OTROS);
  const keepCount = ranked.length + (hasOtros ? 1 : 0) <= max ? ranked.length : max - 1;
  const kept = ranked.slice(0, keepCount);
  const folded = [...ranked.slice(keepCount), ...(hasOtros ? [[OTROS, map.get(OTROS)!] as const] : [])];
  const keptSet = new Set(kept.map(([c]) => c));

  const rows: ConceptTotal[] = kept.map(([concepto, v]) => ({ concepto, ...v, share: v.total / grand, color: "" }));
  if (folded.length) {
    const total = folded.reduce((s, [, v]) => s + v.total, 0);
    const count = folded.reduce((s, [, v]) => s + v.count, 0);
    rows.push({ concepto: OTROS, total, count, share: total / grand, color: "" });
  }
  rows.forEach((r, i) => (r.color = `var(--color-chart-${i + 1})`));
  return { rows, keyOf: (c) => (keptSet.has(c) ? c : OTROS) };
}

/** Total por mes y serie (para apilar dentro de la silueta) */
export function monthByConcept(gastos: Gasto[], keyOf: (c: string) => string): Record<string, Record<string, number>> {
  const out: Record<string, Record<string, number>> = {};
  for (const g of gastos) {
    const m = getMonthKey(g.fecha);
    const k = keyOf(g.concepto);
    out[m] ??= {};
    out[m][k] = (out[m][k] ?? 0) + g.monto;
  }
  return out;
}

/** Mes corto en español sin punto ("nov"). */
export function shortMonth(key: string): string {
  const [y, m] = key.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString("es-CO", { month: "short" }).replace(".", "");
}

export function longMonth(key: string): string {
  const [y, m] = key.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString("es-CO", { month: "long", year: "numeric" });
}

/** "$1,2 M", "$450 mil", "$80 mil": para etiquetas dentro del gráfico. */
export function compactCurrency(v: number): string {
  if (v >= 1_000_000) return `$${(v / 1_000_000).toLocaleString("es-CO", { maximumFractionDigits: 1 })} M`;
  if (v >= 1_000) return `$${Math.round(v / 1_000).toLocaleString("es-CO")} mil`;
  return `$${Math.round(v).toLocaleString("es-CO")}`;
}

/** Capas de la silueta de un mes: cada serie como fracción de `max`, en el orden fijo de las series */
export function monthSegments(series: ConceptTotal[], perMonth: Record<string, Record<string, number>>, month: string, max: number) {
  const m = perMonth[month] ?? {};
  return series.map((s) => ({ value: max > 0 ? (m[s.concepto] ?? 0) / max : 0, color: s.color }));
}
