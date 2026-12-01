"use client";
import { motion, useReducedMotion } from "motion/react";
import { formatCurrency } from "@/lib/utils";
import { ConceptIcon } from "./conceptIcon";
import type { ConceptTotal } from "./stats";

/**
 * En qué se va el dinero: un renglón por concepto con su ícono de mascota,
 * el monto y una barra de proporción (un solo tono; el orden ya dice cuál pesa más).
 */
export function ConceptBreakdown({ rows }: { rows: ConceptTotal[] }) {
  const reduce = useReducedMotion();
  const top = rows[0]?.total || 1;

  return (
    <ul className="flex flex-col gap-4" aria-label="Gasto por concepto">
      {rows.map((r, i) => {
        const pct = Math.round(r.share * 100);
        return (
          <li key={r.concepto} className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-primary-soft text-primary-text">
              <ConceptIcon concepto={r.concepto} size={20} />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <span className="truncate text-body font-semibold text-text">{r.concepto}</span>
                <span className="shrink-0 text-body font-semibold tabular-nums text-text">{formatCurrency(r.total)}</span>
              </div>
              <div className="mt-1.5 flex items-center gap-2">
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-primary-soft" aria-hidden="true">
                  <motion.div
                    className="h-full rounded-full bg-accent"
                    initial={reduce ? false : { width: 0 }}
                    animate={{ width: `${Math.max(2, (r.total / top) * 100)}%` }}
                    transition={{ duration: 0.6, delay: 0.1 + i * 0.05, ease: [0.3, 0, 0, 1] }}
                  />
                </div>
                <span className="w-10 shrink-0 text-right text-small tabular-nums text-text-secondary">{pct} %</span>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
