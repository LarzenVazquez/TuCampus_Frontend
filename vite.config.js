import { defineConfig } from "vite";
import { fileURLToPath } from "url";
import { dirname, resolve } from "path";
import { readdirSync, statSync } from "fs";

const __dirname = dirname(fileURLToPath(import.meta.url));

/**
 * Este es un sitio multi-página (cada carpeta es una sección con sus
 * propios .html, no una SPA). Vite, por defecto, SOLO toma index.html
 * en la raíz como entry point del build — cualquier otra página queda
 * fuera de dist/ y da 404 en producción (aunque en local con
 * `vite dev` sí se vea, porque el modo dev sirve cualquier archivo sin
 * exigir que esté declarado como entrada).
 *
 * Esta función recorre las carpetas de páginas reales del sitio y arma
 * el mapa { admin/kds: "ruta/admin/kds.html", ... } que Vite necesita
 * en build.rollupOptions.input. Así, cualquier .html nuevo que agregues
 * dentro de estas carpetas se incluye solo, sin tener que tocar este
 * archivo cada vez.
 */
const PAGE_DIRS = [
  ".", // index.html en la raíz
  "admin",
  "auth",
  "ia",
  "marketplace",
  "perfil",
  "store",
];

function findHtmlEntries() {
  const input = {};

  for (const sub of PAGE_DIRS) {
    const dirPath = resolve(__dirname, sub);
    let entries;
    try {
      entries = readdirSync(dirPath);
    } catch {
      continue; // carpeta no existe, la saltamos
    }

    for (const entry of entries) {
      if (!entry.endsWith(".html")) continue;

      const filePath = resolve(dirPath, entry);
      // Ignora archivos vacíos/placeholder (ej. market-review.html sin
      // contenido) — Rollup no puede procesarlos como entry point.
      if (statSync(filePath).size === 0) continue;

      const nombreSinExt = entry.replace(/\.html$/, "");
      const key = sub === "." ? nombreSinExt : `${sub}/${nombreSinExt}`;
      input[key] = filePath;
    }
  }

  return input;
}

export default defineConfig({
  build: {
    rollupOptions: {
      input: findHtmlEntries(),
    },
  },
});
