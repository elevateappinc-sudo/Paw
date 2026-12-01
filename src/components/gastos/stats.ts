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
  concepto: string;
  total: number;
  count: number;
  share: number;
}

/** Total por concepto, de mayor a menor; a partir de `max` se agrupan en "Otros". */
export function byConcept(gastos: Gasto[], max = 6): ConceptTotal[] {
  const map = new Map<string, { total: number; count: number }>();
  for (const g of gastos) {
    const cur = map.get(g.concepto) ?? { total: 0, count: 0 };
    map.set(g.concepto, { total: cur.total + g.monto, count: cur.count + 1 });
  }
  const grand = [...map.values()].reduce((s, v) => s + v.total, 0) || 1;
  const rows = [...map.entries()]
    .map(([concepto, v]) => ({ concepto, ...v, share: v.total / grand }))
    .sort((a, b) => b.total - a.total);
  if (rows.length <= max) return rows;
  const rest = rows.slice(max - 1);
  const otros = rest.reduce((acc, r) => ({ ...acc, total: acc.total + r.total, count: acc.count + r.count }), { concepto: "Otros", total: 0, count: 0, share: 0 });
  return [...rows.slice(0, max - 1), { ...otros, share: otros.total / grand }];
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
