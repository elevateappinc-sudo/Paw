"use client";
import { useState } from "react";
import { PetSilhouette } from "@/components/ui/PetSilhouette";
import { cn, formatCurrency } from "@/lib/utils";
import { compactCurrency, longMonth, monthSegments, shortMonth, type ConceptTotal, type MonthTotal } from "./stats";

interface GastosChartProps {
  months: MonthTotal[];
  /** Series por concepto (orden y color fijos) */
  series: ConceptTotal[];
  perMonth: Record<string, Record<string, number>>;
  selectedMonth: string | null;
  onMonthClick: (month: string) => void;
}

/**
 * Evolución mensual con huesos: cada mes es un hueso "llenándose" en
 * proporción al mes más alto (llena = el mes más caro de la ventana). Todas
 * comparten tamaño y base, así que la altura del llenado se compara de un
 * vistazo.
 * Dentro de cada hueso, el gasto se apila por concepto con el mismo color
 * de "En qué se va". Cada mes muestra su total; el activo va resaltado.
 */
export function GastosChart({ months, series, perMonth, selectedMonth, onMonthClick }: GastosChartProps) {
  const [hover, setHover] = useState<string | null>(null);
  const last = months[months.length - 1]?.month;
  const active = hover ?? selectedMonth ?? last;
  const max = Math.max(...months.map((m) => m.total), 1);
  // Hasta 6 por fila: con 12 meses quedan dos filas y los totales siguen legibles
  const cols = Math.min(months.length, 6);

  const summary = `Gasto mensual de ${longMonth(months[0].month)} a ${longMonth(last)}. ${months
    .map((m) => `${shortMonth(m.month)}: ${formatCurrency(m.total)}`)
    .join(", ")}.`;

  return (
    <figure className="m-0">
      <p className="sr-only">{summary}</p>
      <div className="grid gap-x-1 gap-y-3" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
          {months.map((m, i) => {
            const isActive = m.month === active;
            return (
              <button
                key={m.month}
                type="button"
                aria-label={`${longMonth(m.month)}: ${formatCurrency(m.total)}. Ver detalle`}
                aria-pressed={selectedMonth === m.month}
                onClick={() => onMonthClick(m.month)}
                onPointerEnter={(e) => e.pointerType === "mouse" && setHover(m.month)}
                onPointerLeave={() => setHover(null)}
                className={cn(
                  "flex min-h-11 flex-col items-center rounded-md px-0.5 pt-1 pb-1.5 outline-none transition-colors focus-visible:outline-2 focus-visible:outline-primary",
                  isActive && "bg-surface-elevated",
                )}
              >
                <span className={cn("h-5 whitespace-nowrap text-small tabular-nums", isActive ? "font-semibold text-text" : "text-text-secondary")} aria-hidden="true">
                  {compactCurrency(m.total)}
                </span>
                <span className="relative block aspect-square w-full max-w-[72px]">
                  <PetSilhouette species="hueso" segments={monthSegments(series, perMonth, m.month, max)} delay={i * 0.06} />
                </span>
                <span className={cn("mt-1 text-small", isActive ? "font-semibold text-text" : "text-text-secondary")} aria-hidden="true">
                  {shortMonth(m.month)}
                </span>
              </button>
            );
          })}
      </div>
      <figcaption className="mt-1 text-center text-small text-text-secondary">Toca un mes para ver el detalle</figcaption>
    </figure>
  );
}
