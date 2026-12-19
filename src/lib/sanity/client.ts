import { createClient, type SanityClient } from '@sanity/client';
import { getSanityConfig } from './env';

let cached: SanityClient | undefined;

/** Cliente de Sanity reutilizable durante el build (CDN en producción; API directa con drafts en preview local). */
export function getSanityClient(): SanityClient {
	if (cached) return cached;
	const cfg = getSanityConfig();
	cached = createClient({
		projectId: cfg.projectId,
		dataset: cfg.dataset,
		apiVersion: cfg.apiVersion,
		useCdn: !cfg.preview,
		perspective: cfg.preview ? 'previewDrafts' : 'published',
		token: cfg.token,
	});
	return cached;
}

/** Limpia el cliente cacheado (útil en pruebas). */
export function resetSanityClient(): void {
	cached = undefined;
}
