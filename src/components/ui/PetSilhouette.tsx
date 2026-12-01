"use client";
import { useEffect, useId } from "react";
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import type { Species } from "@/types/db";

/**
 * Silueta de la mascota (sentada, mirando a la derecha) en un cuadro de 100 × 100.
 * Mismo lenguaje geométrico que `PetSilhouetteLoader`: elipses y trazos redondeados.
 * Todas las formas se pintan con `fill` del grupo padre.
 */
function Shape({ species }: { species: Species }) {
  switch (species) {
    case "perro":
      return (
        <>
          <ellipse cx="42" cy="70" rx="24" ry="21" />
          <ellipse cx="57" cy="54" rx="13" ry="22" transform="rotate(14 57 54)" />
          <circle cx="64" cy="28" r="13" />
          <ellipse cx="78" cy="33" rx="10" ry="6.5" />
          <circle cx="87" cy="31" r="2.6" />
          <ellipse cx="56" cy="31" rx="5.5" ry="11.5" transform="rotate(18 56 31)" />
          <rect x="58" y="58" width="9" height="33" rx="4.5" />
          <ellipse cx="38" cy="89" rx="14" ry="4.5" />
          <ellipse cx="66" cy="90.5" rx="7" ry="3.5" />
          <path d="M20 80c-8-2-11-12-8-20 1.6 6 5 10 11 12Z" />
        </>
      );
    case "gato":
      return (
        <>
          <ellipse cx="44" cy="70" rx="22" ry="22" />
          <ellipse cx="55" cy="53" rx="12" ry="20" transform="rotate(10 55 53)" />
          <circle cx="60" cy="30" r="13" />
          <path d="M48.5 25 50 7l11 11Z" />
          <path d="M62 18 72 7l1.5 18Z" />
          <rect x="54" y="58" width="9" height="33" rx="4.5" />
          <ellipse cx="58.5" cy="90.5" rx="6.5" ry="3.5" />
          <ellipse cx="40" cy="89" rx="13" ry="4.5" />
          <path d="M24 84c-9 1-15 6-13 11 1 2 4 1 5-1 2-4 6-5 11-4Z" />
        </>
      );
    case "ave":
      return (
        <>
          <ellipse cx="50" cy="56" rx="22" ry="17" transform="rotate(-24 50 56)" />
          <circle cx="66" cy="33" r="12" />
          <path d="M76 29 89 35l-13 4Z" />
          <path d="M34 66 12 86l6 3 24-14Z" />
          <rect x="44" y="70" width="3.5" height="16" rx="1.75" />
          <rect x="53" y="68" width="3.5" height="18" rx="1.75" />
          <rect x="22" y="85" width="56" height="5" rx="2.5" />
        </>
      );
    case "conejo":
      return (
        <>
          <ellipse cx="44" cy="70" rx="25" ry="21" />
          <ellipse cx="66" cy="45" rx="13" ry="12" />
          <ellipse cx="58" cy="20" rx="5" ry="17" transform="rotate(-12 58 20)" />
          <ellipse cx="69" cy="20" rx="5" ry="17" transform="rotate(12 69 20)" />
          <circle cx="20" cy="70" r="7.5" />
          <ellipse cx="44" cy="89" rx="17" ry="4.5" />
          <ellipse cx="68" cy="89" rx="8" ry="3.8" />
        </>
      );
    default:
      // "otro": huella grande
      return (
        <g transform="translate(6 6) scale(3.65)">
          <path d="M12 13.2c-2.9 0-6 3.1-6 5.6 0 1.6 1.2 2.4 2.7 2.4 1.3 0 2.2-.7 3.3-.7s2 .7 3.3.7c1.5 0 2.7-.8 2.7-2.4 0-2.5-3.1-5.6-6-5.6z" />
          <ellipse cx="5" cy="10.4" rx="2" ry="2.5" />
          <ellipse cx="9.2" cy="6.4" rx="2.1" ry="2.7" />
          <ellipse cx="14.8" cy="6.4" rx="2.1" ry="2.7" />
          <ellipse cx="19" cy="10.4" rx="2" ry="2.5" />
        </g>
      );
  }
}

/** Superficie del "líquido": borde ondulado suave a la altura `top` (0 = arriba, 100 = abajo) */
function wavePath(top: number) {
  const a = top <= 0.5 || top >= 99.5 ? 0 : 2.2;
  return `M0 ${top} C 16 ${top - a}, 34 ${top + a}, 50 ${top} S 84 ${top - a}, 100 ${top} V 100 H 0 Z`;
}

export interface PetSilhouetteProps {
  species: Species;
  /** Nivel de llenado 0..1 (se recorta a ese rango) */
  value: number;
  /** Lado en px; sin valor ocupa el ancho del contenedor */
  size?: number;
  /** Color del llenado: `accent` (por defecto) o `primary` (dato destacado) */
  tone?: "accent" | "primary";
  /** Retardo de la animación de llenado, en segundos */
  delay?: number;
  className?: string;
}

/**
 * Medidor con forma de mascota: la silueta se llena de abajo hacia arriba según `value`.
 * Es decorativo (aria-hidden): quien lo use debe dar el valor también en texto.
 */
export function PetSilhouette({ species, value, size, tone = "accent", delay = 0, className }: PetSilhouetteProps) {
  const reduce = useReducedMotion();
  const id = useId().replace(/:/g, "");
  const target = 100 - Math.max(0, Math.min(1, value)) * 100;
  const level = useMotionValue(reduce ? target : 100);
  const d = useTransform(level, wavePath);

  useEffect(() => {
    if (reduce) {
      level.set(target);
      return;
    }
    const controls = animate(level, target, { duration: 1.1, delay, ease: [0.3, 0, 0, 1] });
    return () => controls.stop();
  }, [target, reduce, level, delay]);

  return (
    <svg width={size ?? "100%"} height={size ?? "100%"} viewBox="0 0 100 100" className={className} aria-hidden="true">
      <defs>
        <clipPath id={`lvl-${id}`}>
          <motion.path d={d} />
        </clipPath>
      </defs>
      <g fill="var(--color-primary-soft)">
        <Shape species={species} />
      </g>
      <g fill={tone === "primary" ? "var(--color-primary)" : "var(--color-accent)"} clipPath={`url(#lvl-${id})`} className="transition-[fill] duration-200">
        <Shape species={species} />
      </g>
    </svg>
  );
}
