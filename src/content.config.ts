import { defineCollection, reference } from 'astro:content';
import { z } from 'astro/zod';
import {
	aliadoSchema,
	cifraSchema,
	miembroSchema,
	novedadSchema,
	pilarSchema,
	sitioSchema,
	testimonioSchema,
} from './lib/cms/schemas';
import {
	aliadosLoader as notionAliadosLoader,
	cifrasLoader as notionCifrasLoader,
	miembrosLoader as notionMiembrosLoader,
	novedadesLoader as notionNovedadesLoader,
	pilaresLoader as notionPilaresLoader,
	sitioLoader as notionSitioLoader,
	testimoniosLoader as notionTestimoniosLoader,
} from './lib/notion/collections';
import {
	aliadosSanityLoader,
	cifrasSanityLoader,
	miembrosSanityLoader,
	novedadesSanityLoader,
	pilaresSanityLoader,
	sitioSanityLoader,
	testimoniosSanityLoader,
} from './lib/sanity/collections';
import { getCmsSource } from './lib/sanity/env';

/**
 * Colecciones de contenido del sitio.
 * En esta rama (`feat/sanity-cms`) se usa Sanity por defecto (`projectId: g45rwqx9`).
 * Si se define `CMS_SOURCE=notion` en `.env`, vuelve a leer de Notion sin tocar código.
 */
const useNotion = getCmsSource() === 'notion';

export const collections = {
	novedades: defineCollection({
		loader: useNotion ? notionNovedadesLoader() : novedadesSanityLoader(),
		schema: novedadSchema.extend({
			pilar: reference('pilares').nullable(),
			autor: reference('miembros').nullable(),
		}),
	}),
	pilares: defineCollection({
		loader: useNotion ? notionPilaresLoader() : pilaresSanityLoader(),
		schema: pilarSchema,
	}),
	miembros: defineCollection({
		loader: useNotion ? notionMiembrosLoader() : miembrosSanityLoader(),
		schema: miembroSchema.extend({ pilares: z.array(reference('pilares')) }),
	}),
	testimonios: defineCollection({
		loader: useNotion ? notionTestimoniosLoader() : testimoniosSanityLoader(),
		schema: testimonioSchema.extend({ pilar: reference('pilares').nullable() }),
	}),
	aliados: defineCollection({
		loader: useNotion ? notionAliadosLoader() : aliadosSanityLoader(),
		schema: aliadoSchema.extend({ pilar: reference('pilares').nullable() }),
	}),
	cifras: defineCollection({
		loader: useNotion ? notionCifrasLoader() : cifrasSanityLoader(),
		schema: cifraSchema,
	}),
	sitio: defineCollection({
		loader: useNotion ? notionSitioLoader() : sitioSanityLoader(),
		schema: sitioSchema,
	}),
};
