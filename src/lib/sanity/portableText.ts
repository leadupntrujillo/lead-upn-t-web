import { toHTML, type PortableTextComponents } from '@portabletext/to-html';
import { escapeHtml as esc, safeHref, safeWebUrl, slugify } from '../cms/util';
import { resolveSanityImage, type SanityImageOptions } from './images';
import type { SanityImageValue } from './queries';

export interface PortableTextRenderOpts extends SanityImageOptions {
	warn?(message: string): void;
}

interface AvisoBlock {
	icono?: string;
	tono?: 'info' | 'destacado' | 'alerta' | 'tip';
	titulo?: string;
	texto?: string;
}

interface CitaDestacadaBlock {
	texto?: string;
	autor?: string;
	cargo?: string;
}

interface CifraBloque {
	items?: Array<{ valor?: string; etiqueta?: string }>;
}

interface DesplegableBlock {
	titulo?: string;
	contenido?: string;
}

interface BotonBloque {
	texto?: string;
	url?: string;
	estilo?: 'primario' | 'borde';
}

interface PreguntaRespuestaBlock {
	pregunta?: string;
	respuesta?: string;
}

interface CodigoBlock {
	lenguaje?: string;
	codigo?: string;
}

interface TablaSimpleBlock {
	tieneEncabezado?: boolean;
	filas?: Array<{ celdas?: string[] }>;
}

interface ImagenBloque {
	imagen?: SanityImageValue;
	alt?: string;
	pie?: string;
	ancho?: 'normal' | 'amplio';
}

function renderParrafosPlanos(raw: string): string {
	const bloques = raw
		.trim()
		.split(/\n{2,}/)
		.map((p) => p.trim())
		.filter(Boolean);
	return bloques.map((p) => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('');
}

function renderFigureImage(
	image: SanityImageValue | undefined,
	altOverride: string | undefined,
	pie: string | undefined,
	ancho: 'normal' | 'amplio',
	opts: PortableTextRenderOpts,
): string {
	const alt = altOverride?.trim() || image?.alt?.trim() || pie?.trim() || '';
	if (!alt) {
		opts.warn?.('una imagen del cuerpo no tiene texto alternativo ni pie de foto.');
	}
	const ref = resolveSanityImage(image, alt, opts);
	if (!ref) return '';
	const sizes = ancho === 'amplio' ? '(min-width: 64rem) 56rem, 100vw' : '(min-width: 44rem) 42rem, 100vw';
	const attrs =
		`src="${esc(ref.src)}" alt="${esc(ref.alt)}"` +
		(ref.srcset ? ` srcset="${esc(ref.srcset)}" sizes="${sizes}"` : '') +
		(ref.width && ref.height ? ` width="${ref.width}" height="${ref.height}"` : '');
	const cls = ancho === 'amplio' ? ' class="imagen-amplia"' : '';
	const caption = pie?.trim() ? `<figcaption>${esc(pie.trim())}</figcaption>` : '';
	return `<figure${cls}><img ${attrs} loading="lazy" decoding="async">${caption}</figure>`;
}

function headingHtml(level: 2 | 3 | 4, childrenHtml: string, rawText: string): string {
	const id = slugify(rawText, 60);
	return `<h${level}${id ? ` id="${id}"` : ''}>${childrenHtml}</h${level}>`;
}

function extractBlockText(value: { children?: Array<{ text?: string }> }): string {
	return (value.children ?? []).map((c) => c.text ?? '').join('');
}

/**
 * Convierte Portable Text de Sanity (incluidos los bloques editoriales LEGO)
 * a HTML seguro y listo para `.prose` (`src/styles/prose.css`).
 */
export function renderPortableText(blocks: unknown[] | null | undefined, opts: PortableTextRenderOpts = {}): string {
	if (!blocks?.length) return '';

	const components: PortableTextComponents = {
		block: {
			normal: ({ children }) => (children ? `<p>${children}</p>` : ''),
			h1: ({ children, value }) => headingHtml(2, children ?? '', extractBlockText(value as { children?: Array<{ text?: string }> })),
			h2: ({ children, value }) => headingHtml(2, children ?? '', extractBlockText(value as { children?: Array<{ text?: string }> })),
			h3: ({ children, value }) => headingHtml(3, children ?? '', extractBlockText(value as { children?: Array<{ text?: string }> })),
			h4: ({ children, value }) => headingHtml(4, children ?? '', extractBlockText(value as { children?: Array<{ text?: string }> })),
			blockquote: ({ children }) => `<blockquote>${children ?? ''}</blockquote>`,
		},
		marks: {
			strong: ({ children }) => `<strong>${children}</strong>`,
			em: ({ children }) => `<em>${children}</em>`,
			underline: ({ children }) => `<u>${children}</u>`,
			'strike-through': ({ children }) => `<s>${children}</s>`,
			code: ({ children }) => `<code>${children}</code>`,
			resaltado: ({ children }) => `<mark class="resaltado">${children}</mark>`,
			link: ({ children, value }) => {
				const href = safeHref((value as { href?: string } | undefined)?.href);
				if (!href) return String(children ?? '');
				return `<a href="${esc(href)}" rel="noopener noreferrer">${children}</a>`;
			},
		},
		types: {
			image: ({ value }) => {
				const img = value as SanityImageValue;
				return renderFigureImage(img, img.alt ?? undefined, img.pie ?? undefined, 'normal', opts);
			},
			imagenBloque: ({ value }) => {
				const v = value as ImagenBloque;
				return renderFigureImage(v.imagen, v.alt, v.pie, v.ancho === 'amplio' ? 'amplio' : 'normal', opts);
			},
			aviso: ({ value }) => {
				const v = value as AvisoBlock;
				const texto = v.texto?.trim();
				const titulo = v.titulo?.trim();
				if (!texto && !titulo) return '';
				const tono = v.tono && ['info', 'destacado', 'alerta', 'tip'].includes(v.tono) ? v.tono : 'info';
				const icono = v.icono?.trim();
				const cuerpo =
					(titulo ? `<p><strong>${esc(titulo)}</strong></p>` : '') + (texto ? renderParrafosPlanos(texto) : '');
				return (
					`<aside class="callout callout--${tono}">` +
					(icono ? `<span class="callout-icon" aria-hidden="true">${esc(icono)}</span>` : '') +
					`<div class="callout-body">${cuerpo}</div></aside>`
				);
			},
			citaDestacada: ({ value }) => {
				const v = value as CitaDestacadaBlock;
				const texto = v.texto?.trim();
				if (!texto) return '';
				const autor = v.autor?.trim();
				const cargo = v.cargo?.trim();
				const pie = autor
					? `<figcaption>— ${esc(autor)}${cargo ? `<span>, ${esc(cargo)}</span>` : ''}</figcaption>`
					: '';
				return `<figure class="cita-lego"><blockquote>${esc(texto).replace(/\n/g, '<br>')}</blockquote>${pie}</figure>`;
			},
			cifraBloque: ({ value }) => {
				const v = value as CifraBloque;
				const items = (v.items ?? []).filter((it) => it.valor?.trim() || it.etiqueta?.trim()).slice(0, 4);
				if (!items.length) return '';
				const lis = items
					.map(
						(it) =>
							`<li><strong>${esc(it.valor?.trim() ?? '')}</strong><span>${esc(it.etiqueta?.trim() ?? '')}</span></li>`,
					)
					.join('');
				return `<ul class="cifras-lego">${lis}</ul>`;
			},
			desplegable: ({ value }) => {
				const v = value as DesplegableBlock;
				const titulo = v.titulo?.trim();
				const contenido = v.contenido?.trim();
				if (!titulo) return '';
				return `<details><summary>${esc(titulo)}</summary>${contenido ? renderParrafosPlanos(contenido) : ''}</details>`;
			},
			botonBloque: ({ value }) => {
				const v = value as BotonBloque;
				const href = safeWebUrl(v.url);
				const texto = v.texto?.trim();
				if (!href || !texto) return '';
				const cls = v.estilo === 'borde' ? 'btn btn--borde-oscuro' : 'btn btn--primario';
				return `<p class="cta-lego"><a class="${cls}" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(texto)}</a></p>`;
			},
			preguntaRespuesta: ({ value }) => {
				const v = value as PreguntaRespuestaBlock;
				const pregunta = v.pregunta?.trim();
				const respuesta = v.respuesta?.trim();
				if (!pregunta && !respuesta) return '';
				const id = pregunta ? slugify(pregunta, 60) : '';
				const qHtml = pregunta ? `<h4${id ? ` id="${id}"` : ''}>${esc(pregunta)}</h4>` : '';
				const aHtml = respuesta ? renderParrafosPlanos(respuesta) : '';
				return `${qHtml}${aHtml}`;
			},
			separador: () => '<hr>',
			codigo: ({ value }) => {
				const v = value as CodigoBlock;
				if (!v.codigo) return '';
				const lang = (v.lenguaje ?? 'text').replace(/[^a-z0-9+#-]/gi, '').toLowerCase() || 'text';
				return `<pre><code class="language-${lang}">${esc(v.codigo)}</code></pre>`;
			},
			tablaSimple: ({ value }) => {
				const v = value as TablaSimpleBlock;
				const filas = (v.filas ?? []).filter((f) => f.celdas?.length);
				if (!filas.length) return '';
				const body = filas
					.map((fila, rowIdx) => {
						const tag = v.tieneEncabezado !== false && rowIdx === 0 ? 'th' : 'td';
						const cells = (fila.celdas ?? []).map((c) => `<${tag}>${esc(c ?? '')}</${tag}>`).join('');
						return `<tr>${cells}</tr>`;
					})
					.join('');
				return `<div class="table-wrap"><table>${body}</table></div>`;
			},
		},
	};

	return toHTML(blocks as Parameters<typeof toHTML>[0], {
		components,
		onMissingComponent: false,
	});
}
