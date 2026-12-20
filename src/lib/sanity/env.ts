import { existsSync } from 'node:fs';

let dotenvLoaded = false;

/** Carga `.env` (si existe) en process.env sin pisar variables ya definidas (Cloudflare / CI). */
function loadDotEnv(): void {
	if (dotenvLoaded) return;
	dotenvLoaded = true;
	if (!existsSync('.env')) return;
	try {
		process.loadEnvFile('.env');
	} catch {
		// Un .env mal formado se reporta al validar variables.
	}
}

export const DEFAULT_SANITY_PROJECT_ID = 'g45rwqx9';
export const DEFAULT_SANITY_DATASET = 'production';
export const SANITY_API_VERSION = '2025-02-19';

export type CmsSource = 'sanity' | 'notion';

/**
 * Define qué CMS alimenta el sitio.
 * - `CMS_SOURCE=notion` → usa Notion (respaldo hasta completar el cutover).
 * - `CMS_SOURCE=sanity` (o por defecto en esta rama) → usa Sanity.
 */
export function getCmsSource(): CmsSource {
	loadDotEnv();
	const raw = process.env.CMS_SOURCE?.trim().toLowerCase();
	if (raw === 'notion') return 'notion';
	return 'sanity';
}

export interface SanityConfig {
	projectId: string;
	dataset: string;
	apiVersion: string;
	token?: string;
	preview: boolean;
}

/**
 * Modo vista previa local de Sanity: incluye borradores (`drafts.*`) y novedades futuras.
 * Solo funciona con `SANITY_PREVIEW=true` + `SANITY_API_READ_TOKEN`, y NUNCA en builds de
 * producción ni en Cloudflare Pages/Workers.
 */
export function isSanityPreview(): boolean {
	loadDotEnv();
	return (
		process.env.SANITY_PREVIEW === 'true' &&
		process.env.NODE_ENV !== 'production' &&
		!process.env.CF_PAGES &&
		Boolean(process.env.SANITY_API_READ_TOKEN?.trim())
	);
}

export function getSanityConfig(): SanityConfig {
	loadDotEnv();
	const projectId = process.env.SANITY_PROJECT_ID?.trim() || DEFAULT_SANITY_PROJECT_ID;
	const dataset = process.env.SANITY_DATASET?.trim() || DEFAULT_SANITY_DATASET;
	const token = process.env.SANITY_API_READ_TOKEN?.trim() || undefined;
	const preview = isSanityPreview();
	return {
		projectId,
		dataset,
		apiVersion: SANITY_API_VERSION,
		token: preview ? token : undefined,
		preview,
	};
}
