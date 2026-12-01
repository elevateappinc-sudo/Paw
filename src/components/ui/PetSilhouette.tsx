"use client";
import { useEffect, useId } from "react";
import { animate, motion, useMotionValue, useReducedMotion, useTransform, type MotionValue } from "motion/react";
import type { Species } from "@/types/db";

/**
 * Silueta de la mascota (sentada, mirando a la derecha) en un cuadro de 100 × 100.
 * Mismo lenguaje geométrico que `PetSilhouetteLoader`: elipses y trazos redondeados.
 * Todas las formas se pintan con `fill` del grupo padre.
 */
/** Formas disponibles: la de cada especie y el hueso (medidor neutro) */
export type SilhouetteShape = Species | "hueso";

function Shape({ species }: { species: SilhouetteShape }) {
  switch (species) {
    case "hueso":
      // Hueso vertical: dos nudos arriba y dos abajo unidos por la caña
      return <path d="M39 5.5a10.5 10.5 0 0 1 11 6.4 10.5 10.5 0 0 1 11-6.4 10.5 10.5 0 0 1 4 19.6V75a10.5 10.5 0 0 1-4 19.6 10.5 10.5 0 0 1-11-6.4 10.5 10.5 0 0 1-11 6.4A10.5 10.5 0 0 1 35 75V25.1A10.5 10.5 0 0 1 39 5.5Z" />;
    case "perro":
      // Golden retriever sentado: cabeza ancha con stop marcado, hocico cuadrado,
      // oreja caída, collar de pelo en el pecho y cola emplumada en el suelo
      return (
        <>
          <ellipse cx="43" cy="70" rx="22" ry="20" />
          <path d="M29 60C33 50 41 42 49 37L63 31C71 41 75 51 73 62L56 74Z" />
          <ellipse cx="59" cy="22.5" rx="13.5" ry="11.5" />
          <rect x="64" y="20" width="21" height="14.5" rx="6.5" />
          <ellipse cx="84.5" cy="24" rx="3.8" ry="3.3" />
          <ellipse cx="50.5" cy="30.5" rx="6.5" ry="11.5" transform="rotate(20 50.5 30.5)" />
          <path d="M66 33c4 1 7.4 3 8 6.2-.6 1.4 1.6 2.4 1.2 4.4-.4 1.5 1.6 2.6 1 4.6-.4 1.5 1.3 2.8.4 4.6-.8 1.6-.4 3.2-1.6 4.4L63 60Z" />
          <rect x="63.5" y="56" width="10" height="36" rx="5" />
          <ellipse cx="72" cy="91.5" rx="7.5" ry="3.6" />
          <path d="M64 66c-1.8 1.6-2.4 3.6-1.4 5.4-1.6 1.6-1.8 3.6-.6 5.4-1.2 1.8-1 3.8.4 5.2L66 82Z" />
          <ellipse cx="43" cy="91" rx="15" ry="4" />
          <path d="M26 80C19 82 11 86 5 92c4.5 1.6 8.5.6 11-.8 2.6 1.2 6 .8 8-1 2.6.6 5.4-.2 7-2Z" />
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

/** Alto real de cada silueta dentro del cuadro de 100 (arriba, abajo): 100 % de llenado = la parte más alta */
const EXTENT: Record<SilhouetteShape, [number, number]> = {
  hueso: [5.5, 94.6],
  perro: [11, 95],
  gato: [7, 94],
  ave: [21, 90],
  conejo: [3, 93],
  otro: [19, 84],
};

/** Coordenada Y (0..100 del cuadro) que corresponde a una fracción de llenado */
export function silhouetteLevelY(species: SilhouetteShape, fraction: number) {
  const [top, bottom] = EXTENT[species] ?? EXTENT.otro;
  return bottom - Math.max(0, Math.min(1, fraction)) * (bottom - top);
}

/** Banda entre `top` y `bottom` (0 = arriba, 100 = abajo); la de arriba lleva onda */
function bandPath(top: number, bottom: number, wave: boolean) {
  const a = wave ? 2.2 : 0;
  return `M0 ${top} C 16 ${top - a}, 34 ${top + a}, 50 ${top} S 84 ${top - a}, 100 ${top} V ${bottom} H 0 Z`;
}

export interface SilhouetteSegment {
  /** Fracción del alto total (0..1) */
  value: number;
  /** Color CSS (token), p. ej. "var(--color-chart-1)" */
  color: string;
}

/** Capa de color de una categoría, recortada a su franja y animada con el llenado */
function Band({ species, from, to, color, wave, progress, id }: {
  species: SilhouetteShape;
  from: number;
  to: number;
  color: string;
  wave: boolean;
  progress: MotionValue<number>;
  id: string;
}) {
  // Separación de 1,2 unidades entre capas (deja ver el fondo como divisor)
  const d = useTransform(progress, (p) => {
    const top = silhouetteLevelY(species, to * p);
    // la franja de abajo llega hasta el borde del cuadro
    const bottom = from > 0 ? silhouetteLevelY(species, from * p) - 1.2 : 100;
    return bandPath(top, bottom, wave);
  });
  return (
    <>
      <clipPath id={id}>
        <motion.path d={d} />
      </clipPath>
      <g fill={color} clipPath={`url(#${id})`}>
        <Shape species={species} />
      </g>
    </>
  );
}

export interface PetSilhouetteProps {
  species: SilhouetteShape;
  /** Nivel de llenado 0..1 (se recorta a ese rango). Se ignora si hay `segments` */
  value?: number;
  /** Llenado por capas (de abajo hacia arriba); su suma es el nivel total */
  segments?: SilhouetteSegment[];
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
export function PetSilhouette({ species, value = 0, segments, size, tone = "accent", delay = 0, className }: PetSilhouetteProps) {
  const reduce = useReducedMotion();
  const id = useId().replace(/:/g, "");
  // Progreso 0 → 1 de la animación de llenado; cada capa escala con él
  const progress = useMotionValue(reduce ? 1 : 0);

  useEffect(() => {
    if (reduce) {
      progress.set(1);
      return;
    }
    progress.set(0);
    const controls = animate(progress, 1, { duration: 1.1, delay, ease: [0.3, 0, 0, 1] });
    return () => controls.stop();
  }, [reduce, progress, delay, value, segments?.length]);

  const fillColor = tone === "primary" ? "var(--color-primary)" : "var(--color-accent)";
  const layers: SilhouetteSegment[] = segments?.length ? segments : [{ value, color: fillColor }];
  const total = Math.min(1, layers.reduce((s, l) => s + Math.max(0, l.value), 0));
  const scale = total > 0 ? total / layers.reduce((s, l) => s + Math.max(0, l.value), 0) : 0;
  let acc = 0;
  const bands = layers
    .filter((l) => l.value > 0)
    .map((l) => {
      const from = acc;
      acc += l.value * scale;
      return { from, to: acc, color: l.color };
    });

  return (
    <svg width={size ?? "100%"} height={size ?? "100%"} viewBox="0 0 100 100" className={className} aria-hidden="true">
      <g fill="var(--color-primary-soft)">
        <Shape species={species} />
      </g>
      {bands.map((b, i) => (
        <Band key={i} id={`b${i}-${id}`} species={species} from={b.from} to={b.to} color={b.color} wave={i === bands.length - 1} progress={progress} />
      ))}
    </svg>
  );
}
