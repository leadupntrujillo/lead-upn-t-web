/**
 * Referencia de imagen compartida entre todos los backends CMS (Sanity, Notion)
 * y los componentes Astro (`Cover`, `NovedadCard`, formatos).
 */
export interface ImageRef {
	src: string;
	alt: string;
	width: number | null;
	height: number | null;
	/** "url 480w, url 960w, ..." (vacío si la imagen no tiene variantes). */
	srcset: string;
}

export const ANCHOS = [480, 960, 1600] as const;
/** El `src` por defecto (navegadores sin srcset y la imagen para compartir). */
export const ANCHO_BASE = 960;

/** Anchos a generar para una imagen de `original` px: nunca se agranda. */
export function anchosPara(original: number): number[] {
	const out = new Set<number>();
	for (const w of ANCHOS) out.add(Math.min(w, original));
	return [...out].sort((a, b) => a - b);
}

/** Ancho que va en `src`: el de 960 o el mayor disponible por debajo. */
export function anchoBase(anchos: number[]): number {
	return anchos.filter((w) => w <= ANCHO_BASE).at(-1) ?? anchos[0]!;
}
