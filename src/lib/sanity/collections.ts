import type { Loader, LoaderContext } from 'astro/loaders';
import type { MappedEntry } from '../cms/schemas';
import { memoTtl, todayInLima } from '../cms/util';
import { getSanityClient } from './client';
import { getSanityConfig } from './env';
import {
	cleanSanityId,
	mapSanityAliado,
	mapSanityCifra,
	mapSanityMiembro,
	mapSanityNovedad,
	mapSanityPilar,
	mapSanitySitio,
	mapSanityTestimonio,
} from './mappers';
import {
	QUERIES,
	type SanityAliadoRaw,
	type SanityCifraRaw,
	type SanityMiembroRaw,
	type SanityNovedadRaw,
	type SanityPilarRaw,
	type SanitySitioRaw,
	type SanityTestimonioRaw,
} from './queries';

/**
 * Loaders de Content Layer para Sanity (las 7 colecciones).
 * Si el dataset aún está vacío (inicio desde cero), las colecciones quedan vacías sin romper el build.
 */

const activePilarIds = memoTtl(async () => {
	const ids = await getSanityClient().fetch<string[]>(`*[_type == "pilar" && activo == true]._id`);
	return new Set(ids.map(cleanSanityId));
}, 20_000);

const allMiembroIds = memoTtl(async () => {
	const ids = await getSanityClient().fetch<string[]>(`*[_type == "miembro"]._id`);
	return new Set(ids.map(cleanSanityId));
}, 20_000);

function createSanityLoader<T>(
	name: string,
	loadItems: (ctx: LoaderContext) => Promise<Array<MappedEntry<T>>>,
): Loader {
	return {
		name: `sanity-${name}`,
		async load(ctx) {
			const items = await loadItems(ctx);
			ctx.store.clear();
			for (const entry of items) {
				const data = await ctx.parseData({ id: entry.id, data: entry.data as Record<string, unknown> });
				const digest = ctx.generateDigest({ data, html: entry.html });
				ctx.store.set({
					id: entry.id,
					data,
					digest,
					...(entry.html !== undefined ? { rendered: { html: entry.html } } : {}),
				});
			}
			ctx.logger.info(`${name} (Sanity): ${items.length} registros cargados.`);
		},
	};
}

export const novedadesSanityLoader = (): Loader =>
	createSanityLoader('novedades', async (ctx) => {
		const cfg = getSanityConfig();
		const hoyLima = todayInLima();
		if (cfg.preview) {
			ctx.logger.warn('MODO VISTA PREVIA (Sanity): se incluyen borradores y fechas futuras. No se aplica a producción.');
		}
		const [rows, pilarIds, miembroIds] = await Promise.all([
			getSanityClient().fetch<SanityNovedadRaw[]>(QUERIES.novedades, { preview: cfg.preview, hoyLima }),
			activePilarIds(),
			allMiembroIds(),
		]);
		const usedSlugs = new Set<string>();
		const out: Array<MappedEntry<unknown>> = [];
		for (const row of rows) {
			const mapped = mapSanityNovedad(row, {
				preview: cfg.preview,
				hoyLima,
				pilarIds,
				miembroIds,
				usedSlugs,
				imageOpts: { projectId: cfg.projectId, dataset: cfg.dataset },
				warn: (m) => ctx.logger.warn(m),
			});
			if (mapped) out.push(mapped);
		}
		return out;
	});

export const pilaresSanityLoader = (): Loader =>
	createSanityLoader('pilares', async (ctx) => {
		const cfg = getSanityConfig();
		const rows = await getSanityClient().fetch<SanityPilarRaw[]>(QUERIES.pilares);
		return rows
			.map((r) =>
				mapSanityPilar(r, {
					imageOpts: { projectId: cfg.projectId, dataset: cfg.dataset },
					warn: (m) => ctx.logger.warn(m),
				}),
			)
			.filter((x): x is NonNullable<typeof x> => x !== null);
	});

export const miembrosSanityLoader = (): Loader =>
	createSanityLoader('miembros', async (ctx) => {
		const cfg = getSanityConfig();
		const [rows, pilarIds] = await Promise.all([
			getSanityClient().fetch<SanityMiembroRaw[]>(QUERIES.miembros),
			activePilarIds(),
		]);
		return rows
			.map((r) =>
				mapSanityMiembro(r, pilarIds, {
					imageOpts: { projectId: cfg.projectId, dataset: cfg.dataset },
					warn: (m) => ctx.logger.warn(m),
				}),
			)
			.filter((x): x is NonNullable<typeof x> => x !== null);
	});

export const testimoniosSanityLoader = (): Loader =>
	createSanityLoader('testimonios', async (ctx) => {
		const cfg = getSanityConfig();
		const [rows, pilarIds] = await Promise.all([
			getSanityClient().fetch<SanityTestimonioRaw[]>(QUERIES.testimonios),
			activePilarIds(),
		]);
		return rows
			.map((r) =>
				mapSanityTestimonio(r, pilarIds, {
					imageOpts: { projectId: cfg.projectId, dataset: cfg.dataset },
					warn: (m) => ctx.logger.warn(m),
				}),
			)
			.filter((x): x is NonNullable<typeof x> => x !== null);
	});

export const aliadosSanityLoader = (): Loader =>
	createSanityLoader('aliados', async (ctx) => {
		const cfg = getSanityConfig();
		const [rows, pilarIds] = await Promise.all([
			getSanityClient().fetch<SanityAliadoRaw[]>(QUERIES.aliados),
			activePilarIds(),
		]);
		return rows
			.map((r) =>
				mapSanityAliado(r, pilarIds, {
					imageOpts: { projectId: cfg.projectId, dataset: cfg.dataset },
					warn: (m) => ctx.logger.warn(m),
				}),
			)
			.filter((x): x is NonNullable<typeof x> => x !== null);
	});

export const cifrasSanityLoader = (): Loader =>
	createSanityLoader('cifras', async (ctx) => {
		const cfg = getSanityConfig();
		const rows = await getSanityClient().fetch<SanityCifraRaw[]>(QUERIES.cifras);
		return rows
			.map((r) =>
				mapSanityCifra(r, {
					imageOpts: { projectId: cfg.projectId, dataset: cfg.dataset },
					warn: (m) => ctx.logger.warn(m),
				}),
			)
			.filter((x): x is NonNullable<typeof x> => x !== null);
	});

export const sitioSanityLoader = (): Loader =>
	createSanityLoader('sitio', async (ctx) => {
		const cfg = getSanityConfig();
		const row = await getSanityClient().fetch<SanitySitioRaw | null>(QUERIES.sitio);
		if (!row) {
			ctx.logger.warn('Sanity: todavía no existe el documento "Sitio". Se usan los valores por defecto.');
			return [];
		}
		return [
			mapSanitySitio(row, {
				imageOpts: { projectId: cfg.projectId, dataset: cfg.dataset },
				warn: (m) => ctx.logger.warn(m),
			}),
		];
	});
