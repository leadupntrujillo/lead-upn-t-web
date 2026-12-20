// @ts-check
import { existsSync, readFileSync } from 'node:fs';
import sitemap from '@astrojs/sitemap';
import { defineConfig } from 'astro/config';

/**
 * true si la página ya generada en dist/ es una redirección (p. ej. un slug anterior de una novedad).
 * @param {string} url
 */
function esRedireccion(url) {
	const ruta = new URL(url).pathname.replace(/\/$/, '') || '/index';
	const archivo = `dist${ruta}.html`;
	return existsSync(archivo) && readFileSync(archivo, 'utf8').includes('http-equiv="refresh"');
}

// https://astro.build/config
export default defineConfig({
	// Dominio oficial: lo usan el sitemap, las URL canónicas y las imágenes al compartir.
	site: 'https://leadupntrujillo.com',
	trailingSlash: 'never',
	prefetch: { defaultStrategy: 'hover' },
	build: { format: 'file' },
	// Los scripts siempre como archivos (nunca en línea): así la CSP no necesita 'unsafe-inline' para scripts.
	vite: { build: { assetsInlineLimit: 0 } },
	integrations: [
		sitemap({
			// Fecha de compilación como <lastmod> para que Google detecte actualizaciones automáticamente.
			lastmod: new Date(),
			// Ni la 404, ni la política (hasta validarla; quita 'privacidad' de aquí al publicarla), ni las redirecciones.
			filter: (page) => !/\/(404|privacidad)$/.test(page.replace(/\/$/, '')) && !esRedireccion(page),
		}),
	],
});
