"use client";
import { Minus, TrendingDown, TrendingUp } from "lucide-react";
import { Card } from "@/components/ui";
import { PetSilhouette } from "@/components/ui/PetSilhouette";
import { formatCurrency } from "@/lib/utils";
import type { Species } from "@/types/db";
import { longMonth, monthSegments, type ConceptTotal, type MonthTotal } from "./stats";

interface GastosHeroProps {
  species: Species;
  petName: string;
  /** Mes en curso */
  current: MonthTotal;
  /** Mes más alto de la ventana (define "silueta llena") */
  peak: MonthTotal;
  /** Promedio de los meses anteriores con gasto (0 si no hay) */
  average: number;
  series: ConceptTotal[];
  perMonth: Record<string, Record<string, number>>;
}

function Comparison({ total, average }: { total: number; average: number }) {
  if (average <= 0) {
    return <span className="text-small text-text-secondary">Aún no hay meses anteriores para comparar</span>;
  }
  const diff = (total - average) / average;
  const pct = Math.round(Math.abs(diff) * 100);
  const [Icon, text] =
    pct < 3 ? [Minus, "Igual a tu promedio"] : diff > 0 ? [TrendingUp, `${pct} % más que tu promedio`] : [TrendingDown, `${pct} % menos que tu promedio`];
  return (
    <span className="inline-flex items-center gap-1.5 text-small font-semibold text-primary-text">
      <Icon size={16} aria-hidden="true" />
      {text}
    </span>
  );
}

/**
 * Cifra del mes con la silueta de la mascota como medidor: se llena en
 * proporción al mes más caro de los últimos meses (llena = el mes más alto).
 */
export function GastosHero({ species, petName, current, peak, average, series, perMonth }: GastosHeroProps) {
  const fill = peak.total > 0 ? current.total / peak.total : 0;
  const pct = Math.round(fill * 100);
  const isPeak = current.total > 0 && current.month === peak.month;

  return (
    <Card className="flex items-center gap-4" aria-label="Gasto de este mes">
      <div className="flex shrink-0 flex-col items-center">
        <PetSilhouette species={species} segments={monthSegments(series, perMonth, current.month, peak.total)} size={104} />
        <span className="mt-1 text-small tabular-nums text-text-secondary">
          {isPeak ? "Tu mes más alto" : `${pct} % del mes más alto`}
        </span>
      </div>
      <div className="min-w-0 flex-1">
        <p className="eyebrow first-letter:uppercase">{longMonth(current.month)}</p>
        <p className="mt-1 text-display font-semibold leading-none tabular-nums text-text">{formatCurrency(current.total)}</p>
        <p className="mt-1 text-small text-text-secondary">Gastado en {petName}</p>
        <div className="mt-3">
          <Comparison total={current.total} average={average} />
        </div>
      </div>
    </Card>
  );
}
