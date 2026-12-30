"use client";
import { useEffect } from "react";
import { Capacitor } from "@capacitor/core";

/**
 * Bloquea el zoom por gesto solo dentro de la app nativa.
 *
 * iOS amplía la vista al enfocar un campo de menos de 16 px, y al ampliarla
 * desplaza el viewport: aparece scroll horizontal y la barra de pestañas
 * (position: fixed) se sale de la pantalla. El tamaño de los campos ya está
 * forzado a 16 px en globals.css; esto es la segunda línea de defensa, por si
 * algún control futuro se escapa de esa regla.
 *
 * Se aplica únicamente en nativo: en la web el zoom del navegador es una
 * función de accesibilidad y no se debe desactivar.
 */
export function NativeViewportInit() {
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    const meta = document.querySelector('meta[name="viewport"]');
    if (!meta) return;
    const previo = meta.getAttribute("content") ?? "";
    meta.setAttribute(
      "content",
      "width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover",
    );
    return () => meta.setAttribute("content", previo);
  }, []);

  return null;
}
