import { createImageUrlBuilder, type SanityImageSource } from '@sanity/image-url';
import { anchoBase, anchosPara, type ImageRef } from '../cms/images';
import { DEFAULT_SANITY_DATASET, DEFAULT_SANITY_PROJECT_ID } from './env';
import type { SanityImageValue } from './queries';

const CALIDAD = 80;
const SIN_OPTIMIZAR = new Set(['image/svg+xml', 'image/gif']);

export interface SanityImageOptions {
	projectId?: string;
	dataset?: string;
}

/**
 * Convierte una imagen de Sanity (con hotspot/crop y metadatos de dimensiones)
 * en un `ImageRef` responsivo (`src`, `srcset` 480/960/1600, `width`, `height`)
 * servido directo desde `cdn.sanity.io` con `auto=format` (AVIF/WebP automático).
 */
export function resolveSanityImage(
	image: SanityImageValue | null | undefined,
	fallbackAlt: string,
	opts: SanityImageOptions = {},
): ImageRef | null {
	const url = image?.asset?.url?.trim();
	if (!url) return null;

	const alt = image?.alt?.trim() || fallbackAlt;
	const mime = image?.asset?.mimeType?.toLowerCase() ?? '';
	const dims = image?.asset?.metadata?.dimensions;

	if (SIN_OPTIMIZAR.has(mime)) {
		return {
			src: url,
			alt,
			width: dims?.width ? Math.round(dims.width) : null,
			height: dims?.height ? Math.round(dims.height) : null,
			srcset: '',
		};
	}

	const crop = image?.crop;
	const rawW = dims?.width ?? null;
	const rawH = dims?.height ?? null;
	const croppedW = rawW ? Math.max(1, Math.round(rawW * (1 - (crop?.left ?? 0) - (crop?.right ?? 0)))) : null;
	const croppedH = rawH ? Math.max(1, Math.round(rawH * (1 - (crop?.top ?? 0) - (crop?.bottom ?? 0)))) : null;

	// Si el asset tiene `_id` válido de Sanity (image-<hash>-<w>x<h>-<ext>), usamos el URL builder
	// para respetar crop/hotspot y generar variantes responsivas en la CDN.
	const hasValidAssetId = Boolean(image?.asset?._id && /^image-[a-zA-Z0-9]+-\d+x\d+-[a-z0-9]+$/.test(image.asset._id));
	if (!hasValidAssetId) {
		return {
			src: url,
			alt,
			width: croppedW,
			height: croppedH,
			srcset: '',
		};
	}

	const builder = createImageUrlBuilder({
		projectId: opts.projectId ?? DEFAULT_SANITY_PROJECT_ID,
		dataset: opts.dataset ?? DEFAULT_SANITY_DATASET,
	});

	const source: SanityImageSource = {
		_type: 'image',
		asset: { _ref: image!.asset!._id!, _type: 'reference' },
		...(image?.crop ? { crop: image.crop } : {}),
		...(image?.hotspot ? { hotspot: image.hotspot } : {}),
	};

	const anchos = anchosPara(croppedW ?? 1600);
	const variantes = anchos.map((w) => ({
		w,
		url: builder.image(source).width(w).auto('format').fit('max').quality(CALIDAD).url(),
	}));

	const baseW = anchoBase(anchos);
	const mayor = anchos.at(-1)!;
	const finalH = croppedW && croppedH ? Math.max(1, Math.round((croppedH / croppedW) * mayor)) : null;

	return {
		src: variantes.find((v) => v.w === baseW)!.url,
		alt,
		width: croppedW ? mayor : null,
		height: finalH,
		srcset: variantes.map((v) => `${v.url} ${v.w}w`).join(', '),
	};
}
