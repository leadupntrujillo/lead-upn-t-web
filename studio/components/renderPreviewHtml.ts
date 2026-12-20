/**
 * Generador puro de HTML aislado (`iframe srcDoc`) para la Vista Previa en vivo de Sanity Studio.
 * Replica fielmente los tokens de marca (`src/styles/global.css`, `prose.css`) y los 9 formatos
 * de `src/components/formatos/`, además de las vistas de Tarjeta y Google/Redes (OG).
 */

export type PreviewMode = 'pagina' | 'tarjeta' | 'redes';

export interface PreviewImage {
	src: string;
	alt: string;
}

export interface PreviewPilar {
	nombre: string;
	color?: string | null;
}

export interface PreviewAutor {
	nombre: string;
	cargo?: string | null;
	bio?: string | null;
	fotoUrl?: string | null;
}

export interface PreviewDocInput {
	isDraft: boolean;
	estadoEditorial?: string;
	formato: string;
	titulo: string;
	slug: string;
	resumen: string;
	seoDescripcion: string;
	fechaPublicacion: string;
	tiempoLectura?: number | null;
	imagen: PreviewImage | null;
	creditos: string;
	galeria: PreviewImage[];
	fechaEvento?: { inicio?: string; fin?: string; conHora?: boolean } | null;
	modalidad?: string | null;
	lugar?: { nombre?: string; direccion?: string; lat?: number; lng?: number } | null;
	boton?: { texto?: string; url?: string } | null;
	etiquetas: string[];
	cifrasDestacadas: Array<{ valor: string; etiqueta: string }>;
	fraseDestacada: string;
	cuerpo: unknown[];
	pilar?: PreviewPilar | null;
	autor?: PreviewAutor | null;
	resolveImageUrl: (image: unknown, width?: number) => string | null;
}

const COLORES_PILAR: Record<string, string> = {
	azul: '#3E7BFA',
	naranja: '#F7941D',
	verde: '#3E8E1F',
	morado: '#8C3FD1',
	rosado: '#E85BA6',
	rojo: '#E5484D',
	amarillo: '#F9C21A',
	marron: '#8B5E3C',
	gris: '#7A7F9A',
};

const FORMATO_NOMBRE: Record<string, string> = {
	periodico: 'Periódico',
	anuncio: 'Anuncio',
	'post-ig': 'Post IG',
	evento: 'Evento',
	convocatoria: 'Convocatoria',
	galeria: 'Galería',
	logros: 'Logros',
	entrevista: 'Entrevista',
	breve: 'Breve',
};

const MODALIDADES: Record<string, string> = {
	presencial: 'Presencial',
	virtual: 'Virtual',
	hibrido: 'Híbrido',
};

const MESES_CORTOS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const MESES_LARGOS = [
	'enero',
	'febrero',
	'marzo',
	'abril',
	'mayo',
	'junio',
	'julio',
	'agosto',
	'septiembre',
	'octubre',
	'noviembre',
	'diciembre',
];

function esc(s: string): string {
	return s
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&#39;');
}

function safeHref(raw: string | undefined | null): string | null {
	if (!raw) return null;
	try {
		const u = new URL(raw.trim());
		return ['http:', 'https:', 'mailto:', 'tel:'].includes(u.protocol) ? u.toString() : null;
	} catch {
		return null;
	}
}

function parseDateSafe(raw: string | undefined): Date | null {
	if (!raw) return null;
	const d = new Date(raw.length === 10 ? `${raw}T12:00:00Z` : raw);
	return Number.isNaN(d.getTime()) ? null : d;
}

function fechaLarga(raw: string | undefined): string {
	const d = parseDateSafe(raw);
	if (!d) return 'Sin fecha';
	return `${d.getUTCDate()} de ${MESES_LARGOS[d.getUTCMonth()]} de ${d.getUTCFullYear()}`;
}

function fechaCorta(raw: string | undefined): string {
	const d = parseDateSafe(raw);
	if (!d) return 'Sin fecha';
	return `${d.getUTCDate()} ${MESES_CORTOS[d.getUTCMonth()]}`;
}

function partesFecha(raw: string | undefined, conHora = false): { dia: string; mes: string; anio: string } | null {
	const d = parseDateSafe(raw);
	if (!d) return null;
	if (conHora) {
		const fmt = new Intl.DateTimeFormat('es-PE', {
			timeZone: 'America/Lima',
			day: 'numeric',
			month: 'short',
			year: 'numeric',
		}).formatToParts(d);
		return {
			dia: fmt.find((p) => p.type === 'day')?.value ?? '1',
			mes: (fmt.find((p) => p.type === 'month')?.value ?? 'ene').replace(/\.$/, ''),
			anio: fmt.find((p) => p.type === 'year')?.value ?? '',
		};
	}
	return {
		dia: String(d.getUTCDate()),
		mes: MESES_CORTOS[d.getUTCMonth()] ?? 'ene',
		anio: String(d.getUTCFullYear()),
	};
}

function horaLima(raw: string | undefined): string | null {
	const d = parseDateSafe(raw);
	if (!d) return null;
	return new Intl.DateTimeFormat('es-PE', {
		timeZone: 'America/Lima',
		hour: 'numeric',
		minute: '2-digit',
		hour12: true,
	}).format(d);
}

function diasRestantes(raw: string | undefined): number | null {
	const d = parseDateSafe(raw);
	if (!d) return null;
	const hoy = Date.parse(new Date().toLocaleDateString('en-CA', { timeZone: 'America/Lima' }));
	const fin = Date.parse(d.toISOString().slice(0, 10));
	return Math.round((fin - hoy) / 86_400_000);
}

function iniciales(nombre: string): string {
	return nombre
		.split(/\s+/)
		.slice(0, 2)
		.map((p) => p[0]?.toUpperCase() ?? '')
		.join('');
}

function renderParrafosPlanos(raw: string): string {
	return raw
		.trim()
		.split(/\n{2,}/)
		.map((p) => p.trim())
		.filter(Boolean)
		.map((p) => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`)
		.join('');
}

// ---------- Conversor ligero de Portable Text para el Studio ----------

interface PtSpan {
	_type?: string;
	text?: string;
	marks?: string[];
}

interface PtMarkDef {
	_key?: string;
	_type?: string;
	href?: string;
}

function renderSpans(children: PtSpan[] = [], markDefs: PtMarkDef[] = []): string {
	const defs = new Map(markDefs.map((m) => [m._key ?? '', m]));
	return children
		.map((child) => {
			if (child._type !== 'span') return '';
			let out = esc(child.text ?? '').replace(/\n/g, '<br>');
			for (const mark of child.marks ?? []) {
				if (mark === 'strong') out = `<strong>${out}</strong>`;
				else if (mark === 'em') out = `<em>${out}</em>`;
				else if (mark === 'underline') out = `<u>${out}</u>`;
				else if (mark === 'strike-through') out = `<s>${out}</s>`;
				else if (mark === 'code') out = `<code>${out}</code>`;
				else if (mark === 'resaltado') out = `<mark class="resaltado">${out}</mark>`;
				else {
					const def = defs.get(mark);
					if (def?._type === 'link') {
						const href = safeHref(def.href);
						if (href) out = `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${out}</a>`;
					}
				}
			}
			return out;
		})
		.join('');
}

function renderPortableTextPreview(blocks: unknown[], resolveImageUrl: PreviewDocInput['resolveImageUrl']): string {
	if (!Array.isArray(blocks) || blocks.length === 0) return '';
	let html = '';
	let i = 0;

	while (i < blocks.length) {
		const b = blocks[i] as Record<string, unknown> | undefined;
		if (!b || typeof b !== 'object') {
			i++;
			continue;
		}

		// Listas consecutivas
		if (b._type === 'block' && (b.listItem === 'bullet' || b.listItem === 'number')) {
			const listType = b.listItem;
			const tag = listType === 'number' ? 'ol' : 'ul';
			let items = '';
			while (
				i < blocks.length &&
				(blocks[i] as Record<string, unknown>)?._type === 'block' &&
				(blocks[i] as Record<string, unknown>)?.listItem === listType
			) {
				const curr = blocks[i] as Record<string, unknown>;
				items += `<li>${renderSpans(curr.children as PtSpan[], curr.markDefs as PtMarkDef[])}</li>`;
				i++;
			}
			html += `<${tag}>${items}</${tag}>`;
			continue;
		}

		if (b._type === 'block') {
			const inner = renderSpans(b.children as PtSpan[], b.markDefs as PtMarkDef[]);
			if (inner) {
				const style = String(b.style ?? 'normal');
				if (style === 'h1' || style === 'h2') html += `<h2>${inner}</h2>`;
				else if (style === 'h3') html += `<h3>${inner}</h3>`;
				else if (style === 'h4') html += `<h4>${inner}</h4>`;
				else if (style === 'blockquote') html += `<blockquote>${inner}</blockquote>`;
				else html += `<p>${inner}</p>`;
			}
		} else if (b._type === 'imagenBloque' || b._type === 'image') {
			const imgObj = b._type === 'imagenBloque' ? b.imagen : b;
			const src = resolveImageUrl(imgObj, 960);
			if (src) {
				const alt = String(b.alt ?? (imgObj as Record<string, unknown>)?.alt ?? '');
				const pie = String(b.pie ?? '');
				const cls = b.ancho === 'amplio' ? ' class="imagen-amplia"' : '';
				html += `<figure${cls}><img src="${esc(src)}" alt="${esc(alt)}">${pie ? `<figcaption>${esc(pie)}</figcaption>` : ''}</figure>`;
			}
		} else if (b._type === 'preguntaRespuesta') {
			const p = String(b.pregunta ?? '').trim();
			const r = String(b.respuesta ?? '').trim();
			if (p) html += `<h4>${esc(p)}</h4>`;
			if (r) html += renderParrafosPlanos(r);
		} else if (b._type === 'citaDestacada') {
			const t = String(b.texto ?? '').trim();
			const a = String(b.autor ?? '').trim();
			const c = String(b.cargo ?? '').trim();
			if (t) {
				html += `<figure class="cita-lego"><blockquote>${esc(t).replace(/\n/g, '<br>')}</blockquote>${
					a ? `<figcaption>— ${esc(a)}${c ? `<span>, ${esc(c)}</span>` : ''}</figcaption>` : ''
				}</figure>`;
			}
		} else if (b._type === 'cifraBloque') {
			const items = Array.isArray(b.items) ? (b.items as Array<{ valor?: string; etiqueta?: string }>) : [];
			const valid = items.filter((it) => it.valor?.trim() || it.etiqueta?.trim()).slice(0, 4);
			if (valid.length) {
				html += `<ul class="cifras-lego">${valid
					.map((it) => `<li><strong>${esc(it.valor ?? '')}</strong><span>${esc(it.etiqueta ?? '')}</span></li>`)
					.join('')}</ul>`;
			}
		} else if (b._type === 'aviso') {
			const t = String(b.titulo ?? '').trim();
			const txt = String(b.texto ?? '').trim();
			const tono = String(b.tono ?? 'info');
			const ico = String(b.icono ?? '').trim();
			if (t || txt) {
				html += `<aside class="callout callout--${esc(tono)}">${ico ? `<span class="callout-icon">${esc(ico)}</span>` : ''}<div class="callout-body">${t ? `<p><strong>${esc(t)}</strong></p>` : ''}${txt ? renderParrafosPlanos(txt) : ''}</div></aside>`;
			}
		} else if (b._type === 'desplegable') {
			const t = String(b.titulo ?? '').trim();
			const c = String(b.contenido ?? '').trim();
			if (t) html += `<details open><summary>${esc(t)}</summary>${c ? renderParrafosPlanos(c) : ''}</details>`;
		} else if (b._type === 'botonBloque') {
			const href = safeHref(String(b.url ?? ''));
			const txt = String(b.texto ?? '').trim();
			if (href && txt) {
				const cls = b.estilo === 'borde' ? 'btn btn--borde-oscuro' : 'btn btn--primario';
				html += `<p class="cta-lego"><a class="${cls}" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(txt)}</a></p>`;
			}
		} else if (b._type === 'tablaSimple') {
			const filas = Array.isArray(b.filas) ? (b.filas as Array<{ celdas?: string[] }>) : [];
			if (filas.length) {
				const rows = filas
					.map((f, idx) => {
						const tag = b.tieneEncabezado !== false && idx === 0 ? 'th' : 'td';
						return `<tr>${(f.celdas ?? []).map((c) => `<${tag}>${esc(c ?? '')}</${tag}>`).join('')}</tr>`;
					})
					.join('');
				html += `<div class="table-wrap"><table>${rows}</table></div>`;
			}
		} else if (b._type === 'separador') {
			html += '<hr>';
		} else if (b._type === 'codigo') {
			const code = String(b.codigo ?? '');
			if (code) html += `<pre><code>${esc(code)}</code></pre>`;
		}

		i++;
	}

	return html;
}

function pilarChipHtml(pilar: PreviewPilar | null | undefined, oscuro = false): string {
	if (!pilar?.nombre) return '';
	const hex = COLORES_PILAR[(pilar.color ?? '').toLowerCase()] ?? '#7A7F9A';
	return `<span class="chip${oscuro ? ' chip--oscuro' : ''}"><span class="chip__punto" style="background:${hex}"></span>${esc(pilar.nombre)}</span>`;
}

function coverHtml(img: PreviewImage | null, ratio = '16 / 9'): string {
	if (img?.src) {
		return `<img class="cover" style="aspect-ratio:${ratio}" src="${esc(img.src)}" alt="${esc(img.alt)}">`;
	}
	return `<div class="cover cover--vacia" style="aspect-ratio:${ratio}"><span class="cover__marca">LEAD</span></div>`;
}

function pieHtml(doc: PreviewDocInput, opts: { sinAutor?: boolean; sinBoton?: boolean } = {}): string {
	const boton =
		doc.boton?.url && !opts.sinBoton
			? `<p><a class="btn btn--primario" href="${esc(doc.boton.url)}" target="_blank" rel="noopener noreferrer">${esc(doc.boton.texto || 'Más información')}</a></p>`
			: '';
	const tags = doc.etiquetas.length
		? `<ul class="etiquetas">${doc.etiquetas.map((t) => `<li><span class="pill">${esc(t)}</span></li>`).join('')}</ul>`
		: '';
	const autor =
		doc.autor && !opts.sinAutor
			? `<aside class="autor">
				${
					doc.autor.fotoUrl
						? `<img class="autor__foto" src="${esc(doc.autor.fotoUrl)}" alt="">`
						: `<span class="autor__foto autor__foto--ini">${esc(iniciales(doc.autor.nombre))}</span>`
				}
				<div>
					<p class="autor__nombre">${esc(doc.autor.nombre)}</p>
					${doc.autor.cargo ? `<p class="autor__cargo">${esc(doc.autor.cargo)}</p>` : ''}
					${doc.autor.bio ? `<p class="autor__bio">${esc(doc.autor.bio)}</p>` : ''}
				</div>
			</aside>`
			: '';
	if (!boton && !tags && !autor) return '';
	return `<div class="pie-novedad">${boton}${tags}${autor}</div>`;
}

function renderPaginaBody(doc: PreviewDocInput, bodyHtml: string, lecturaMin: number): string {
	const titulo = esc(doc.titulo || 'Título de tu publicación');
	const resumen = esc(doc.resumen || 'Aquí aparecerá el resumen o entradilla de la noticia.');
	const fecha = fechaLarga(doc.fechaPublicacion);
	const cuerpo = bodyHtml || '<p class="placeholder">Empieza a escribir en el campo "Cuerpo de la publicación" para verlo aquí…</p>';

	switch (doc.formato) {
		case 'anuncio':
			return `
				<article>
					<header class="aviso">
						<div class="contenedor aviso__fila">
							<span class="caja aviso__caja titulo">Anuncio</span>
							<h1 class="titulo">${titulo}</h1>
							<p class="aviso__resumen">${resumen}</p>
							<p class="aviso__meta">
								<span class="pill pill--oscuro">${esc(fecha)}</span>
								${pilarChipHtml(doc.pilar, true)}
							</p>
						</div>
					</header>
					<div class="contenedor carta-env">
						<div class="carta">
							<div class="prose">${cuerpo}</div>
							<p class="firma">${esc(doc.autor?.nombre || 'Equipo LEAD UPN Trujillo')}</p>
						</div>
					</div>
				</article>
				${pieHtml(doc, { sinAutor: true })}`;

		case 'breve':
			return `
				<article class="lectura breve">
					<p class="breve__cabeza">
						<span class="pill pill--borde">Breve</span>
						<span>${esc(fecha)}</span>
						${pilarChipHtml(doc.pilar)}
					</p>
					<h1 class="titulo">${titulo}</h1>
					<div class="prose">${cuerpo}</div>
				</article>
				${pieHtml(doc, { sinAutor: true })}`;

		case 'logros': {
			const cifras = doc.cifrasDestacadas.filter((c) => c.valor.trim() && c.etiqueta.trim());
			return `
				<article>
					<header class="logros-cab">
						<div class="contenedor logros-cab__fila">
							${pilarChipHtml(doc.pilar, true)}
							<h1 class="titulo">${titulo}</h1>
							<p class="logros-cab__resumen">${resumen}</p>
							<span class="pill pill--oscuro">${esc(fecha)}</span>
						</div>
						${
							cifras.length
								? `<div class="contenedor"><ul class="logros-cifras">${cifras
										.map((c) => `<li><span class="cifra__valor">${esc(c.valor)}</span><span class="cifra__texto">${esc(c.etiqueta)}</span></li>`)
										.join('')}</ul></div>`
								: ''
						}
					</header>
					<div class="lectura sec-cuerpo"><div class="prose">${cuerpo}</div></div>
				</article>
				${pieHtml(doc)}`;
		}

		case 'entrevista': {
			const quoteMatch = !doc.fraseDestacada ? /<blockquote>(.*?)<\/blockquote>/s.exec(bodyHtml) : null;
			const cita = doc.fraseDestacada || (quoteMatch ? quoteMatch[1]!.replace(/<[^>]+>/g, '').trim() : '');
			const textoFinal = quoteMatch ? bodyHtml.replace(quoteMatch[0], '') : cuerpo;
			return `
				<article>
					<header class="ent-cab">
						<div class="contenedor ent-cab__grid">
							<div class="ent-cab__texto">
								${pilarChipHtml(doc.pilar, true)}
								<h1 class="titulo">${titulo}</h1>
								${cita ? `<blockquote class="ent-frase">${esc(cita)}</blockquote>` : ''}
								<span class="pill pill--oscuro">${esc(fecha)}</span>
							</div>
							<div class="retrato">
								${coverHtml(doc.imagen, '4 / 5')}
								${doc.creditos ? `<p class="creditos">${esc(doc.creditos)}</p>` : ''}
							</div>
						</div>
					</header>
					<div class="lectura sec-cuerpo">
						<p class="ent-resumen">${resumen}</p>
						<div class="prose dialogo">${textoFinal || '<p class="placeholder">Agrega bloques "🎙️ Pregunta y Respuesta" en el cuerpo…</p>'}</div>
					</div>
				</article>
				${pieHtml(doc, { sinAutor: true })}`;
		}

		case 'evento': {
			const ev = doc.fechaEvento;
			const partes = partesFecha(ev?.inicio, Boolean(ev?.conHora));
			const cuando = ev?.inicio
				? [
						fechaLarga(ev.inicio),
						ev.conHora ? [horaLima(ev.inicio), ev.fin ? horaLima(ev.fin) : null].filter(Boolean).join(' a ') : null,
					]
						.filter(Boolean)
						.join(' · ')
				: null;
			return `
				<article>
					<header class="contenedor per-cab">
						${pilarChipHtml(doc.pilar)}
						<h1 class="titulo">${titulo}</h1>
						<p class="entradilla">${resumen}</p>
					</header>
					<div class="contenedor ev-grilla">
						<div class="ev-principal">
							${coverHtml(doc.imagen, '16 / 9')}
							${doc.creditos ? `<p class="creditos">${esc(doc.creditos)}</p>` : ''}
							<div class="prose">${cuerpo}</div>
						</div>
						<aside class="ficha">
							${
								partes
									? `<div class="ficha__fecha"><span class="ficha__dia">${esc(partes.dia)}</span><span class="ficha__resto"><span class="ficha__mes">${esc(partes.mes)}</span><span>${esc(partes.anio)}</span></span></div>`
									: `<p class="ficha__pend">Fecha por confirmar</p>`
							}
							<dl class="ficha__datos">
								${cuando ? `<div><dt>Cuándo</dt><dd>${esc(cuando)}</dd></div>` : ''}
								${doc.modalidad ? `<div><dt>Modalidad</dt><dd>${esc(MODALIDADES[doc.modalidad] ?? doc.modalidad)}</dd></div>` : ''}
								${
									doc.lugar?.nombre || doc.lugar?.direccion
										? `<div><dt>Dónde</dt><dd>${esc(doc.lugar.nombre ?? '')}${doc.lugar.direccion ? `<span class="ficha__dir">${esc(doc.lugar.direccion)}</span>` : ''}</dd></div>`
										: ''
								}
							</dl>
							${
								doc.boton?.url
									? `<a class="btn btn--primario ficha__btn" href="${esc(doc.boton.url)}" target="_blank" rel="noopener noreferrer">${esc(doc.boton.texto || 'Inscribirme')}</a>`
									: ''
							}
						</aside>
					</div>
				</article>
				${pieHtml(doc, { sinBoton: true })}`;
		}

		case 'convocatoria': {
			const dias = diasRestantes(doc.fechaEvento?.inicio);
			const cerrada = dias !== null && dias < 0;
			const textoDias =
				dias === null
					? null
					: dias < 0
						? 'Convocatoria cerrada'
						: dias === 0
							? 'Cierra hoy'
							: dias === 1
								? 'Cierra mañana'
								: `Faltan ${dias} días`;
			return `
				<article>
					<header class="conv-cab">
						<div class="contenedor conv-cab__fila">
							${pilarChipHtml(doc.pilar, true)}
							<h1 class="titulo">${titulo}</h1>
							<p class="conv-cab__res">${resumen}</p>
							<div class="cierre">
								${
									textoDias
										? `<span class="pill ${cerrada ? 'pill--oscuro' : 'caja-estado'}"><span class="cierre__punto"></span>${esc(textoDias)}</span>
										   <p class="cierre__fecha">Fecha límite: <strong>${esc(fechaLarga(doc.fechaEvento?.inicio))}</strong></p>`
										: `<span class="pill pill--oscuro">Fecha límite por confirmar</span>`
								}
								${
									doc.boton?.url && !cerrada
										? `<a class="btn btn--primario" href="${esc(doc.boton.url)}" target="_blank" rel="noopener noreferrer">${esc(doc.boton.texto || 'Postular')}</a>`
										: ''
								}
							</div>
						</div>
					</header>
					<div class="lectura sec-cuerpo"><div class="prose">${cuerpo}</div></div>
				</article>
				${pieHtml(doc, { sinBoton: !cerrada })}
				${
					doc.boton?.url && !cerrada
						? `<div class="barra-fija"><a class="btn btn--primario" href="${esc(doc.boton.url)}" target="_blank" rel="noopener noreferrer">${esc(doc.boton.texto || 'Postular')}</a></div>`
						: ''
				}`;
		}

		case 'galeria': {
			const fotos = [...doc.galeria];
			if (doc.imagen && !fotos.some((f) => f.src === doc.imagen!.src)) fotos.unshift(doc.imagen);
			return `
				<article>
					<header class="contenedor per-cab">
						${pilarChipHtml(doc.pilar)}
						<h1 class="titulo">${titulo}</h1>
						<p class="gal-meta"><span>${esc(fecha)}</span>${fotos.length ? `<span class="pill">${fotos.length} fotos</span>` : ''}</p>
					</header>
					<div class="lectura gal-intro"><div class="prose">${cuerpo}</div></div>
					<section class="contenedor">
						${
							fotos.length
								? `<ul class="mosaico">${fotos.map((f) => `<li><img src="${esc(f.src)}" alt="${esc(f.alt)}"></li>`).join('')}</ul>`
								: `<div class="mosaico-vacio"><p>Sube 4 o más fotos en el campo <strong>Galería de fotos</strong> para ver el mosaico aquí.</p></div>`
						}
					</section>
				</article>
				${pieHtml(doc)}`;
		}

		case 'post-ig': {
			const fotos = [doc.imagen, ...doc.galeria].filter((f): f is PreviewImage => Boolean(f));
			return `
				<article class="post-ig">
					<h1 class="titulo">${titulo}</h1>
					<div class="marco">
						<header class="marco__cab">
							<span class="marco__av">L</span>
							<div>
								<p class="marco__user">leadupn_trujillo</p>
								${doc.pilar ? `<p class="marco__pilar">${esc(doc.pilar.nombre)}</p>` : ''}
							</div>
						</header>
						<div class="carrusel">
							${
								fotos.length
									? fotos.map((f) => `<figure class="carrusel__foto"><img src="${esc(f.src)}" alt="${esc(f.alt)}"></figure>`).join('')
									: `<figure class="carrusel__foto">${coverHtml(null, '1 / 1')}</figure>`
							}
						</div>
						${fotos.length > 1 ? `<p class="marco__deslizar">${fotos.length} fotos, desliza &gt;&gt;&gt;</p>` : ''}
						<div class="marco__texto">
							<div class="prose">${cuerpo}</div>
							<p class="marco__fecha">${esc(fecha)}</p>
							${
								doc.boton?.url
									? `<a class="btn btn--primario btn--chico" href="${esc(doc.boton.url)}" target="_blank" rel="noopener noreferrer">${esc(doc.boton.texto || 'Ver más')}</a>`
									: ''
							}
						</div>
					</div>
				</article>
				${pieHtml(doc, { sinBoton: true })}`;
		}

		case 'periodico':
		default:
			return `
				<article>
					<header class="contenedor per-cab">
						${pilarChipHtml(doc.pilar)}
						<h1 class="titulo">${titulo}</h1>
						<p class="entradilla">${resumen}</p>
					</header>
					<figure class="contenedor portada">
						${coverHtml(doc.imagen, '16 / 9')}
						${doc.creditos ? `<figcaption class="creditos">${esc(doc.creditos)}</figcaption>` : ''}
					</figure>
					<div class="contenedor per-cuerpo">
						<dl class="datos">
							<div><dt>Publicado</dt><dd>${esc(fecha)}</dd></div>
							${doc.autor ? `<div><dt>Por</dt><dd>${esc(doc.autor.nombre)}</dd></div>` : ''}
							<div><dt>Lectura</dt><dd>${lecturaMin} min de lectura</dd></div>
						</dl>
						<div class="prose">${cuerpo}</div>
					</div>
				</article>
				${pieHtml(doc)}`;
	}
}

function renderTarjetaMode(doc: PreviewDocInput, lecturaMin: number): string {
	const f = doc.formato;
	const fmtNombre = FORMATO_NOMBRE[f] ?? 'Periódico';
	const titulo = esc(doc.titulo || 'Título de tu publicación');
	const resumen = esc(doc.resumen || 'Resumen corto de la novedad…');
	const foto = doc.imagen ?? doc.galeria[0] ?? null;
	const conPortada = !['anuncio', 'breve', 'logros', 'entrevista'].includes(f);
	const ratio = f === 'post-ig' ? '1 / 1' : '16 / 9';
	const partes = (f === 'evento' || f === 'convocatoria') ? partesFecha(doc.fechaEvento?.inicio, Boolean(doc.fechaEvento?.conHora)) : null;
	const primeraCifra = f === 'logros' ? doc.cifrasDestacadas[0] : null;
	const oscuro = f === 'anuncio' || f === 'logros';

	return `
		<div class="preview-stage">
			<p class="stage-label">1. Tarjeta en listado (/novedades y portada)</p>
			<div class="card-grid-demo">
				<article class="tarjeta tarjeta--${esc(f)}${partes ? ' tarjeta--hojita' : ''}">
					${
						conPortada
							? `<div class="tarjeta__media">
								${
									f === 'convocatoria' && !foto
										? `<div class="tarjeta__convoca" style="aspect-ratio:${ratio}"><p class="titulo">Súmate a <span class="caja">LEAD</span></p></div>`
										: coverHtml(foto, ratio)
								}
								${partes ? `<span class="hojita"><span class="hojita__dia">${esc(partes.dia.padStart(2, '0'))}</span><span class="hojita__mes">${esc(partes.mes)}</span></span>` : ''}
								${f === 'galeria' ? `<span class="pill pill--oscuro tarjeta__badge">Galería</span>` : ''}
							</div>`
							: ''
					}
					<div class="tarjeta__cuerpo">
						<div class="tarjeta__fila">
							${pilarChipHtml(doc.pilar, oscuro)}
							${doc.isDraft ? `<span class="pill tarjeta__aviso">${doc.estadoEditorial === 'en-revision' ? 'En revisión' : 'Borrador'}</span>` : ''}
							<span class="tarjeta__formato">${esc(fmtNombre)}</span>
						</div>
						${
							primeraCifra
								? `<p class="tarjeta__cifra"><strong>${esc(primeraCifra.valor)}</strong><span>${esc(primeraCifra.etiqueta)}</span></p>`
								: ''
						}
						<h3 class="tarjeta__titulo titulo">${titulo}</h3>
						${!['breve', 'logros', 'post-ig'].includes(f) ? `<p class="tarjeta__resumen">${resumen}</p>` : ''}
						${f === 'entrevista' && doc.fraseDestacada ? `<blockquote class="tarjeta__cita">${esc(doc.fraseDestacada)}</blockquote>` : ''}
						<p class="tarjeta__meta">
							<span>${esc(fechaCorta(doc.fechaPublicacion))}</span>
							${f === 'periodico' ? `<span>${lecturaMin} min</span>` : ''}
							${f === 'evento' && doc.modalidad ? `<span class="pill">${esc(MODALIDADES[doc.modalidad] ?? doc.modalidad)}</span>` : ''}
						</p>
					</div>
				</article>
				<div class="card-ghost" aria-hidden="true"><span>Otra novedad</span></div>
				<div class="card-ghost" aria-hidden="true"><span>Otra novedad</span></div>
			</div>
		</div>`;
}

function renderRedesMode(doc: PreviewDocInput): string {
	const titulo = doc.titulo || 'Título de tu publicación';
	const seoDesc = (doc.seoDescripcion || doc.resumen || 'Descripción para Google y redes sociales.').trim();
	const slug = doc.slug || 'tu-noticia';
	const foto = doc.imagen ?? doc.galeria[0] ?? null;
	const fmt = FORMATO_NOMBRE[doc.formato] ?? 'Periódico';
	const etiqueta = [fmt, doc.fechaEvento?.inicio ? fechaCorta(doc.fechaEvento.inicio) : null].filter(Boolean).join(' · ');

	return `
		<div class="preview-stage">
			<p class="stage-label">1. Tarjeta al compartir en WhatsApp, LinkedIn y X (1200×630)</p>
			<div class="og-card">
				<div class="og-card__left">
					<div class="og-card__brand"><span>LEAD</span><i class="og-bar"></i><strong>UPN TRUJILLO</strong></div>
					<div class="og-card__main">
						<span class="og-pill">${esc(etiqueta)}</span>
						<h2 class="titulo">${esc(titulo)}</h2>
					</div>
				</div>
				${foto ? `<div class="og-card__photo"><img src="${esc(foto.src)}" alt=""></div>` : ''}
				<div class="og-card__strip"></div>
			</div>

			<p class="stage-label" style="margin-top:2rem">2. Resultado en Google (${seoDesc.length}/160 caracteres)</p>
			<div class="google-box">
				<p class="google-url">https://leadupntrujillo.com › novedades › ${esc(slug)}</p>
				<h3 class="google-title">${esc(titulo)} · LEAD UPN Trujillo</h3>
				<p class="google-desc">${esc(seoDesc.slice(0, 160))}${seoDesc.length > 160 ? '…' : ''}</p>
			</div>
		</div>`;
}

const LEAD_MARK_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 20 720 430" width="44" height="26" aria-hidden="true" style="display:block;flex:none"><defs><linearGradient id="lm" x1="0" y1="35" x2="0" y2="405" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#f0606a"/><stop offset="0.55" stop-color="#d6297a"/><stop offset="1" stop-color="#8c3fd1"/></linearGradient></defs><g transform="translate(0,720) scale(0.1,-0.1)" fill="url(#lm)"><path d="M3610 6821 c-43 -10 -110 -60 -182 -134 -63 -65 -138 -163 -138 -182 0 -4 -13 -27 -30 -51 -88 -131 -170 -427 -170 -613 0 -66 22 -237 44 -338 18 -83 87 -268 116 -313 6 -8 16 -26 23 -40 72 -145 363 -451 554 -583 45 -31 85 -57 88 -57 4 0 19 -8 33 -18 49 -34 199 -92 319 -123 104 -27 139 -32 294 -36 186 -5 244 1 394 41 209 56 411 170 582 328 171 159 864 852 878 878 59 112 4 197 -251 386 -205 152 -438 244 -712 280 -332 45 -721 -59 -1017 -271 -83 -59 -182 -150 -400 -367 -160 -158 -298 -288 -306 -288 -35 0 -82 71 -132 200 -42 107 -50 164 -45 321 4 128 8 154 35 229 38 107 110 237 170 308 95 112 113 158 99 256 -6 36 -18 58 -58 101 -27 30 -56 55 -64 55 -7 0 -17 6 -21 14 -10 16 -68 26 -103 17z m1888 -1041 c109 -23 231 -65 275 -94 21 -14 33 -31 35 -50 3 -26 -27 -59 -305 -336 -312 -312 -367 -357 -511 -430 -124 -63 -208 -80 -392 -80 -87 0 -181 4 -209 10 -67 12 -179 61 -258 112 -66 42 -79 60 -63 86 21 39 560 562 620 603 113 78 171 110 239 134 178 64 398 81 569 45z"/><path d="M2979 4553 c-143 -142 -268 -262 -279 -267 -15 -7 -29 -1 -62 26 -112 91 -294 192 -444 246 -137 50 -262 67 -489 67 -210 0 -277 -8 -420 -51 -260 -77 -448 -201 -736 -485 -233 -229 -259 -279 -202 -377 40 -67 270 -296 390 -385 111 -84 256 -164 312 -172 20 -3 59 -16 86 -30 78 -38 158 -54 315 -66 288 -22 437 6 690 127 112 54 186 103 295 195 107 90 840 825 876 879 56 84 74 145 73 255 0 91 -3 106 -33 170 -33 73 -75 125 -99 125 -7 0 -130 -116 -273 -257z m-984 -402 c114 -33 345 -160 359 -198 5 -12 -19 -43 -86 -110 -220 -223 -348 -296 -578 -336 -128 -21 -240 -12 -410 35 -114 32 -331 174 -359 235 -12 26 -10 29 70 105 136 129 286 217 445 262 127 35 122 34 309 32 143 -2 183 -6 250 -25z"/><path d="M6568 4342 c-26 -15 -67 -45 -90 -68 -486 -460 -924 -703 -1479 -820 -114 -24 -148 -27 -409 -30 -267 -4 -294 -2 -422 21 -147 26 -231 46 -312 74 -28 10 -76 26 -106 36 -60 19 -190 72 -285 114 -33 15 -100 54 -150 86 -124 80 -149 90 -171 68 -9 -10 -29 -42 -43 -73 -23 -48 -26 -68 -26 -155 0 -89 3 -106 26 -150 31 -58 123 -149 190 -188 49 -29 219 -101 279 -119 19 -5 40 -13 45 -17 28 -20 334 -99 480 -125 262 -47 651 -47 915 -1 212 37 331 71 635 182 22 8 99 43 170 78 318 155 667 400 923 649 134 131 168 188 157 263 -7 52 -40 116 -77 150 -63 59 -173 70 -250 25z"/></g></svg>`;

export function buildPreviewHtml(doc: PreviewDocInput, mode: PreviewMode): string {
	const bodyHtml = renderPortableTextPreview(doc.cuerpo, doc.resolveImageUrl);
	const words = (bodyHtml.replace(/<[^>]+>/g, ' ').match(/\S+/g) ?? []).length;
	const lecturaMin = doc.tiempoLectura && doc.tiempoLectura >= 1 ? Math.round(doc.tiempoLectura) : Math.max(1, Math.ceil(words / 200));

	const banner = doc.isDraft
		? `<div class="vista-previa">Vista previa en vivo: ${
				doc.estadoEditorial === 'en-revision' ? 'En revisión' : 'Borrador'
			}. Aún no es pública hasta pulsar "Publicar".</div>`
		: '';

	const navbar =
		mode === 'pagina'
			? `<header class="sitio"><div class="contenedor sitio__fila"><span class="logo">${LEAD_MARK_SVG}<span class="logo__texto"><span class="logo__linea"><span class="logo__lead">LEAD</span><span class="logo__barra"></span><span class="logo__upn">UPN</span></span><span class="logo__sede">Trujillo</span></span></span><nav class="sitio__nav"><ul><li><span>Nosotros</span></li><li><span>Equipo</span></li><li class="activo"><span>Novedades</span></li><li><span>Pilares</span></li><li><span>Contacto</span></li></ul><span class="btn btn--primario btn--chico">Únete</span></nav><span class="sitio__burger" aria-hidden="true"><span></span></span></div></header>`
			: '';

	const footer =
		mode === 'pagina'
			? `<footer class="pie"><div class="contenedor pie__in"><div class="pie__brand">${LEAD_MARK_SVG}<p class="titulo pie__lema">Learn, Explore, Aspire, Discover.</p></div><p class="pie__copy">© ${new Date().getFullYear()} LEAD UPN Trujillo · leadupntrujillo.com</p></div></footer>`
			: '';

	const content =
		mode === 'pagina'
			? renderPaginaBody(doc, bodyHtml, lecturaMin)
			: mode === 'tarjeta'
				? renderTarjetaMode(doc, lecturaMin)
				: renderRedesMode(doc);

	return `<!doctype html>
<html lang="es-PE">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Anton&family=Poppins:wght@400;600;700&display=swap" rel="stylesheet">
<style>
:root{
	--marino:#161a4e;--noche:#0b0e33;--coral:#f0606a;--magenta:#d6297a;--morado:#8c3fd1;
	--coral-claro:#f0606a;--magenta-claro:#e86bb0;--morado-claro:#b394f4;
	--papel:#f6f5fb;--blanco:#fff;--tinta:#161a4e;--tinta-suave:#555a88;--linea:#dcdbec;--lavanda:#eceaf8;
	--degradado:linear-gradient(100deg,var(--coral),var(--magenta) 55%,var(--morado));
	--degradado-vertical:linear-gradient(180deg,var(--coral),var(--magenta) 55%,var(--morado));
	--degradado-boton:linear-gradient(100deg,#d6297a,#8c3fd1);
	--f-display:'Anton','Impact',sans-serif;
	--f-texto:'Poppins',system-ui,-apple-system,sans-serif;
	--ancho:75rem;--lectura:42rem;--gutter:clamp(1rem,4vw,2rem);
	--sombra:0 1px 2px rgb(22 26 78/.08),0 12px 28px -14px rgb(22 26 78/.3);
}
*,*::before,*::after{box-sizing:border-box}
html{-webkit-tap-highlight-color:transparent;-webkit-text-size-adjust:100%;overscroll-behavior:contain}
body{margin:0;font-family:var(--f-texto);font-size:1rem;line-height:1.65;color:var(--tinta);background:var(--papel);min-height:100dvh;display:flex;flex-direction:column}
main{flex:1}
a,button{touch-action:manipulation}
img{display:block;max-width:100%}
figure{margin:0}
h1,h2,h3,h4,p{margin:0;text-wrap:balance}
p{text-wrap:pretty}
a{color:inherit}
.contenedor{width:min(100% - 2*var(--gutter),var(--ancho));margin-inline:auto}
.lectura{width:min(100% - 2*var(--gutter),var(--lectura));margin-inline:auto}
.titulo{font-family:var(--f-display);font-weight:400;text-transform:uppercase;line-height:1.08;letter-spacing:.005em}
.vista-previa{background:#fdf3cc;color:#5c4300;text-align:center;font-size:.82rem;font-weight:600;padding:.45rem var(--gutter)}

/* Header real (Header.astro + Logo.astro) */
.sitio{position:sticky;top:0;z-index:50;background:rgb(22 26 78/.96);color:var(--blanco);border-bottom:1px solid rgb(255 255 255/.1)}
.sitio__fila{display:flex;align-items:center;justify-content:space-between;gap:1rem;min-height:4.25rem}
@media(min-width:52.01rem){.sitio__fila{min-height:5.25rem}}
.logo{display:inline-flex;align-items:center;gap:.65rem;color:var(--blanco)}
.logo__texto{display:grid;gap:.1rem;line-height:1}
.logo__linea{display:inline-flex;align-items:center;gap:.38rem}
.logo__lead{font-weight:600;font-size:1rem;letter-spacing:.28em}
.logo__barra{width:2px;height:1.05em;background:var(--magenta)}
.logo__upn{font-family:var(--f-display);font-size:1.15rem;letter-spacing:.04em}
.logo__sede{font-size:.56rem;font-weight:400;letter-spacing:.52em;text-transform:uppercase;opacity:.85}
.sitio__nav,.sitio__nav ul{display:flex;align-items:center;gap:1.65rem}
.sitio__nav ul{list-style:none;margin:0;padding:0;font-size:.94rem}
.sitio__nav li.activo span{padding-bottom:.35rem;border-bottom:2px solid var(--magenta-claro)}
.sitio__burger{display:none;width:2.5rem;height:2.5rem;border-radius:.6rem;background:rgb(255 255 255/.1);place-items:center}
.sitio__burger span{display:block;width:1.15rem;height:2px;background:#fff;box-shadow:0 -5px 0 #fff,0 5px 0 #fff;border-radius:2px}
@media(max-width:52rem){.sitio__nav{display:none}.sitio__burger{display:grid}}

/* Footer real simplificado */
.pie{background:var(--marino);color:var(--blanco);padding-block:2.5rem calc(2rem + env(safe-area-inset-bottom,0px));margin-top:auto}
.pie__in{display:flex;align-items:center;justify-content:space-between;gap:1.25rem;flex-wrap:wrap}
.pie__brand{display:flex;align-items:center;gap:1rem;flex-wrap:wrap}
.pie__lema{font-size:1.45rem;letter-spacing:.02em}
.pie__copy{font-size:.82rem;color:var(--morado-claro)}

.pill{display:inline-flex;align-items:center;gap:.4rem;padding:.25rem .8rem;border-radius:999px;font-size:.8125rem;font-weight:600;line-height:1.5;background:var(--lavanda);color:var(--marino);white-space:nowrap}
.pill--oscuro{background:rgb(255 255 255/.14);color:var(--blanco)}
.pill--borde{background:transparent;box-shadow:inset 0 0 0 2px currentColor}
.caja{display:inline-block;padding:0 .18em;background:var(--blanco);color:var(--marino);line-height:1.02}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:.5rem;padding:.8rem 1.5rem;border:0;border-radius:999px;font:inherit;font-size:.95rem;font-weight:600;line-height:1.2;min-height:2.9rem;text-decoration:none}
.btn--primario{background:var(--degradado-boton);color:var(--blanco)}
.btn--borde-oscuro{background:transparent;color:var(--marino);box-shadow:inset 0 0 0 2px var(--marino)}
.btn--chico{min-height:2.3rem;padding:.45rem 1rem;font-size:.85rem}
.creditos{margin:.4rem 0 0;font-size:.75rem;color:var(--tinta-suave);text-align:right}
.placeholder{padding:1.2rem;border:2px dashed var(--linea);border-radius:.75rem;color:var(--tinta-suave);font-style:italic}

.chip{display:inline-flex;align-items:center;gap:.45rem;font-size:.78rem;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--marino)}
.chip--oscuro{color:var(--blanco)}
.chip__punto{width:.62rem;height:.62rem;border-radius:50%;flex:none}

.cover{width:100%;height:auto;object-fit:cover;background:var(--lavanda);border-radius:.4rem}
.cover--vacia{display:grid;place-items:center;background:radial-gradient(120% 90% at 85% 0%,rgb(140 63 209/.45),transparent 60%),radial-gradient(90% 80% at 0% 100%,rgb(240 96 106/.28),transparent 60%),var(--marino)}
.cover__marca{font-family:var(--f-display);font-size:2.4rem;letter-spacing:.12em;background:var(--degradado);-webkit-background-clip:text;background-clip:text;color:transparent}

/* Prose + Bloques LEGO */
.prose{max-width:var(--lectura);font-size:1.05rem;line-height:1.8;color:var(--tinta)}
.prose>*+*{margin-top:1.05em}
.prose h2{font-family:var(--f-display);font-weight:400;text-transform:uppercase;font-size:clamp(1.65rem,3.6vw,2.2rem);line-height:1.12;margin-top:1.9em}
.prose h3{font-size:1.25rem;line-height:1.35;font-weight:700;margin-top:1.6em}
.prose h4{font-size:1.1rem;line-height:1.4;font-weight:700;margin-top:1.5em}
.prose a{color:var(--magenta);text-underline-offset:.2em}
.prose ul,.prose ol{padding-left:1.4em}
.prose ul li::marker{color:var(--magenta)}
.prose blockquote{margin-inline:0;padding:.15rem 0 .15rem 1.25rem;border-left:4px solid;border-image:var(--degradado-vertical) 1;font-size:1.15rem;line-height:1.6}
.prose figure{margin-inline:0}
.prose img{width:100%;height:auto;border-radius:.5rem}
.prose figcaption{margin-top:.45rem;font-size:.84rem;color:var(--tinta-suave)}
.prose hr{border:0;border-top:1px solid var(--linea);margin-block:2rem}
.prose pre{overflow-x:auto;padding:1rem 1.15rem;border-radius:.6rem;background:var(--marino);color:var(--blanco);font-size:.88rem}
.prose :not(pre)>code{padding:.1em .35em;border-radius:.3rem;background:var(--lavanda);font-size:.9em}
.prose details{padding:.75rem 1rem;border:1px solid var(--linea);border-radius:.6rem}
.prose summary{cursor:pointer;font-weight:600}
.prose .table-wrap{overflow-x:auto}
.prose table{width:100%;border-collapse:collapse;font-size:.92rem}
.prose th,.prose td{padding:.6rem .8rem;border-bottom:1px solid var(--linea);text-align:left}
.prose th{background:var(--lavanda);font-weight:700}
.prose .callout{display:flex;gap:.8rem;padding:1rem 1.15rem;border-radius:.8rem;background:var(--lavanda);font-size:.98rem}
.prose .callout--destacado{background:var(--marino);color:var(--blanco)}
.prose .callout--alerta{background:#fdf3cc;color:#5c4300}
.prose .callout--tip{background:#def3e4;color:#164e2a}
.prose .callout-icon{font-size:1.2rem}
.prose .cita-lego{margin:1.5rem 0;padding:1.3rem 1.5rem;border-radius:1rem;background:var(--blanco);border-left:5px solid transparent;border-image:var(--degradado-vertical) 1;box-shadow:var(--sombra)}
.prose .cita-lego blockquote{padding:0;border:0;font-weight:600;color:var(--marino)}
.prose .cita-lego figcaption{margin-top:.65rem;font-size:.85rem;font-weight:600;color:var(--tinta-suave)}
.prose .cifras-lego{display:grid;gap:1rem;grid-template-columns:repeat(auto-fit,minmax(8.5rem,1fr));margin-block:1.5rem;padding:1.25rem;border-radius:1rem;background:var(--marino);color:var(--blanco);list-style:none}
.prose .cifras-lego li{margin:0;padding-top:.55rem;border-top:3px solid transparent;border-image:var(--degradado) 1;display:grid;gap:.2rem}
.prose .cifras-lego strong{font-family:var(--f-display);font-weight:400;font-size:2.4rem;line-height:1;background:var(--degradado);-webkit-background-clip:text;background-clip:text;color:transparent}
.prose .cifras-lego span{font-size:.82rem;color:rgb(255 255 255/.85)}
.prose .resaltado{padding:.05em .3em;border-radius:.25rem;background:#fbe0ee;color:var(--marino)}

/* Periódico */
.per-cab{display:grid;gap:1rem;padding-top:clamp(2rem,5vw,3.5rem);padding-bottom:1.75rem;justify-items:start}
.per-cab h1{max-width:60rem;font-size:clamp(2.5rem,7vw,5rem);line-height:1.05}
.entradilla{max-width:44rem;font-size:clamp(1.1rem,2vw,1.35rem);line-height:1.55;color:var(--tinta-suave)}
.portada{margin-block:0 2.5rem}
.per-cuerpo{display:grid;gap:1.5rem 3rem}
@media(min-width:64rem){.per-cuerpo{grid-template-columns:13rem minmax(0,1fr)}.datos{position:sticky;top:6.5rem}}
.datos{display:grid;gap:.9rem;margin:0;padding-top:.9rem;border-top:3px solid var(--marino);font-size:.9rem;align-self:start}
.datos dt{font-size:.75rem;font-weight:600;color:var(--tinta-suave)}
.datos dd{margin:0;font-weight:600}

/* Anuncio */
.aviso{background:radial-gradient(70% 120% at 100% 0%,rgb(140 63 209/.4),transparent 65%),var(--marino);color:var(--blanco);padding-block:clamp(2rem,6vw,4rem) clamp(3.5rem,8vw,5rem)}
.aviso__fila{display:grid;gap:1.1rem;justify-items:start}
.aviso__caja{font-size:1.1rem;padding:.1em .4em}
.aviso h1{font-size:clamp(2.4rem,8vw,4.8rem);max-width:20ch}
.aviso__resumen{max-width:40rem;font-size:1.12rem;color:rgb(255 255 255/.88)}
.aviso__meta{display:flex;align-items:center;gap:1rem;flex-wrap:wrap}
.carta-env{margin-top:-2.2rem}
.carta{max-width:46rem;padding:clamp(1.3rem,4vw,2.5rem);background:var(--blanco);border-top:6px solid transparent;border-image:var(--degradado) 1;box-shadow:var(--sombra)}
.firma{margin-top:1.75rem;padding-top:1rem;border-top:1px solid var(--linea);font-weight:700}

/* Breve */
.breve{padding-top:clamp(1.75rem,5vw,3rem);display:grid;gap:1.15rem}
.breve__cabeza{display:flex;align-items:center;gap:.8rem;flex-wrap:wrap;font-size:.85rem;color:var(--tinta-suave)}
.breve h1{font-size:clamp(2rem,6vw,3.2rem)}

/* Logros */
.logros-cab{background:radial-gradient(60% 100% at 100% 0%,rgb(140 63 209/.4),transparent 65%),var(--marino);color:var(--blanco);padding-block:clamp(2rem,6vw,4rem);display:grid;gap:2.2rem}
.logros-cab__fila{display:grid;gap:1.1rem;justify-items:start}
.logros-cab h1{font-size:clamp(2.3rem,7vw,4.4rem);max-width:20ch}
.logros-cab__resumen{max-width:40rem;color:rgb(255 255 255/.88)}
.logros-cifras{display:grid;gap:1.5rem;margin:0;padding:0;list-style:none;grid-template-columns:repeat(auto-fit,minmax(9.5rem,1fr))}
.logros-cifras li{display:grid;gap:.4rem;padding-top:.9rem;border-top:4px solid transparent;border-image:var(--degradado) 1}
.cifra__valor{font-family:var(--f-display);font-size:clamp(3rem,8vw,5rem);line-height:1}
.cifra__texto{font-size:.95rem;color:rgb(255 255 255/.85)}
.sec-cuerpo{padding-top:clamp(1.75rem,5vw,3rem)}

/* Entrevista */
.ent-cab{background:radial-gradient(70% 120% at 0% 0%,rgb(214 41 122/.32),transparent 60%),radial-gradient(60% 100% at 100% 100%,rgb(140 63 209/.42),transparent 65%),var(--marino);color:var(--blanco);padding-block:clamp(2rem,6vw,4rem)}
.ent-cab__grid{display:grid;gap:2rem;align-items:center}
@media(min-width:50rem){.ent-cab__grid{grid-template-columns:minmax(0,1fr) 17rem;gap:3rem}}
.ent-cab__texto{display:grid;gap:1.25rem;justify-items:start}
.ent-cab h1{font-size:clamp(1.9rem,5vw,3.1rem)}
.ent-frase{margin:0;font-size:clamp(1.3rem,3vw,1.95rem);font-weight:700;line-height:1.35}
.ent-frase::before{content:'“';display:block;height:2.8rem;font-family:var(--f-display);font-size:5.2rem;line-height:1;background:var(--degradado);-webkit-background-clip:text;background-clip:text;color:transparent}
.retrato{padding:.65rem .65rem 1.8rem;background:var(--blanco);box-shadow:0 18px 40px -16px rgb(0 0 0/.6);transform:rotate(2deg);max-width:17rem;justify-self:center;width:100%;color:var(--tinta)}
.ent-resumen{margin-bottom:1.75rem;font-size:1.1rem;color:var(--tinta-suave)}
.dialogo h4{position:relative;margin-top:2em;padding-left:2.8rem;font-size:1.15rem}
.dialogo h4::before{content:'P';position:absolute;left:0;top:0;display:grid;place-items:center;width:2rem;height:2rem;border-radius:50%;background:var(--degradado-boton);color:var(--blanco);font-size:.88rem;font-weight:700}
.dialogo h4~:not(h4){margin-left:2.8rem}

/* Evento */
.ev-grilla{display:grid;gap:2rem;align-items:start}
@media(min-width:56rem){.ev-grilla{grid-template-columns:minmax(0,1fr) 20rem;gap:2.5rem}}
.ev-principal{display:grid;gap:1.5rem}
.ficha{display:grid;gap:1.2rem;padding:1.4rem;border-radius:1rem;background:var(--marino);color:var(--blanco);box-shadow:var(--sombra)}
.ficha__fecha{display:flex;align-items:center;gap:.85rem;line-height:1}
.ficha__dia{font-family:var(--f-display);font-size:4.2rem}
.ficha__resto{display:grid;gap:.15rem;font-weight:600}
.ficha__mes{font-size:1.2rem;font-weight:700;text-transform:uppercase;color:var(--coral-claro)}
.ficha__pend{font-family:var(--f-display);font-size:1.6rem;text-transform:uppercase}
.ficha__datos{display:grid;gap:.9rem;margin:0;padding-top:1rem;border-top:1px solid rgb(255 255 255/.18)}
.ficha dt{font-size:.75rem;color:rgb(255 255 255/.7)}
.ficha dd{margin:0;font-weight:600}
.ficha__dir{display:block;font-weight:400;font-size:.88rem;color:rgb(255 255 255/.8)}
.ficha__btn{width:100%}

/* Convocatoria */
.conv-cab{background:radial-gradient(60% 110% at 0% 0%,rgb(214 41 122/.35),transparent 60%),radial-gradient(70% 120% at 100% 100%,rgb(140 63 209/.4),transparent 60%),var(--marino);color:var(--blanco);padding-block:clamp(2rem,6vw,4rem)}
.conv-cab__fila{display:grid;gap:1.15rem;justify-items:start}
.conv-cab h1{font-size:clamp(2.3rem,7vw,4.4rem);max-width:22ch}
.conv-cab__res{max-width:40rem;color:rgb(255 255 255/.88)}
.cierre{display:flex;align-items:center;gap:1rem 1.4rem;flex-wrap:wrap;margin-top:.4rem}
.caja-estado{background:var(--blanco);color:var(--marino)}
.cierre__punto{width:.55rem;height:.55rem;border-radius:50%;background:var(--magenta)}
.barra-fija{position:sticky;bottom:0;padding:.75rem var(--gutter);background:rgb(246 245 251/.94);border-top:1px solid var(--linea)}
.barra-fija .btn{width:100%}
@media(min-width:48rem){.barra-fija{display:none}}

/* Galería */
.gal-meta{display:flex;align-items:center;gap:.75rem;font-size:.9rem;color:var(--tinta-suave)}
.gal-intro{margin-bottom:1.5rem}
.mosaico{list-style:none;margin:0;padding:0;columns:3 12rem;column-gap:.75rem}
.mosaico li{break-inside:avoid;margin-bottom:.75rem}
.mosaico img{width:100%;border-radius:.4rem}
.mosaico-vacio{padding:2rem;border:2px dashed var(--linea);border-radius:1rem;text-align:center;color:var(--tinta-suave)}

/* Post IG */
.post-ig{width:min(100% - 2*var(--gutter),29rem);margin-inline:auto;padding-top:2rem;display:grid;gap:1.25rem}
.post-ig h1{font-size:clamp(1.8rem,6vw,2.6rem);text-align:center}
.marco{background:var(--blanco);border-radius:.6rem;box-shadow:var(--sombra);overflow:hidden}
.marco__cab{display:flex;align-items:center;gap:.7rem;padding:.75rem 1rem}
.marco__av{width:2.2rem;height:2.2rem;border-radius:50%;background:var(--marino);color:var(--blanco);display:grid;place-items:center;font-family:var(--f-display)}
.marco__user{font-weight:700;font-size:.88rem;line-height:1.25}
.marco__pilar{font-size:.75rem;color:var(--tinta-suave)}
.carrusel{display:flex;overflow-x:auto;scroll-snap-type:x mandatory}
.carrusel__foto{flex:0 0 100%;margin:0;scroll-snap-align:center}
.carrusel__foto img{width:100%;aspect-ratio:1/1;object-fit:cover}
.marco__deslizar{padding:.5rem 1rem 0;font-size:.78rem;font-weight:600;color:var(--magenta)}
.marco__texto{display:grid;gap:.8rem;padding:1rem 1.1rem 1.25rem}
.marco__fecha{font-size:.78rem;color:var(--tinta-suave)}

/* Pie */
.pie-novedad{width:min(100% - 2*var(--gutter),var(--ancho));margin-inline:auto;padding-block:2.5rem 3.5rem;display:grid;gap:1.75rem}
.etiquetas{display:flex;flex-wrap:wrap;gap:.5rem;list-style:none;margin:0;padding:0}
.autor{display:flex;gap:1rem;align-items:flex-start;max-width:var(--lectura);padding:1.15rem;border-radius:1rem;background:var(--blanco);box-shadow:var(--sombra)}
.autor__foto{width:3.25rem;height:3.25rem;border-radius:50%;object-fit:cover;flex:none}
.autor__foto--ini{display:grid;place-items:center;background:var(--degradado-boton);color:var(--blanco);font-weight:700}
.autor__nombre{font-weight:700}
.autor__cargo{font-size:.85rem;color:var(--tinta-suave)}
.autor__bio{margin-top:.3rem;font-size:.88rem}

/* Modo Tarjeta & Modo Redes */
.preview-stage{padding:clamp(1.25rem,4vw,2.5rem);max-width:72rem;margin-inline:auto}
.stage-label{font-size:.78rem;font-weight:700;text-transform:uppercase;letter-spacing:.1em;color:var(--tinta-suave);margin-bottom:.85rem}
.card-grid-demo{display:grid;gap:1.5rem;grid-template-columns:1fr;align-items:start}
.card-ghost{display:none;min-height:18rem;border:2px dashed var(--linea);border-radius:1.25rem;place-items:center;color:var(--tinta-suave);font-size:.85rem;font-weight:600;opacity:.6}
@media(min-width:52rem){.card-grid-demo{grid-template-columns:repeat(3,minmax(0,1fr))}.card-ghost{display:grid}}
.tarjeta{position:relative;display:flex;flex-direction:column;background:var(--blanco);border-radius:1.25rem;overflow:hidden;box-shadow:var(--sombra)}
.tarjeta__media{position:relative}
.tarjeta__cuerpo{display:flex;flex-direction:column;gap:.55rem;padding:1.15rem}
.tarjeta__fila{display:flex;align-items:center;gap:.5rem;flex-wrap:wrap}
.tarjeta__formato{margin-left:auto;font-size:.66rem;font-weight:600;letter-spacing:.12em;text-transform:uppercase;color:var(--tinta-suave)}
.tarjeta__titulo{font-size:1.55rem;line-height:1.05}
.tarjeta__resumen{font-size:.92rem;color:var(--tinta-suave);display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.tarjeta__meta{display:flex;align-items:center;gap:.8rem;font-size:.8rem;color:var(--tinta-suave);margin-top:.25rem}
.tarjeta__aviso{background:#fdf3cc;color:#5c4300}
.tarjeta__badge{position:absolute;right:.7rem;top:.7rem;background:rgb(22 26 78/.78)}
.tarjeta__convoca{display:grid;align-content:end;padding:1.1rem;background:var(--degradado-boton);color:var(--blanco)}
.tarjeta__convoca p{font-size:2.4rem;line-height:.92}
.hojita{position:absolute;left:.85rem;bottom:-1.25rem;display:grid;justify-items:center;min-width:3.4rem;padding:.4rem;border-radius:.7rem;background:var(--blanco);color:var(--marino);line-height:1;box-shadow:0 8px 18px rgb(22 26 78/.2)}
.tarjeta--hojita .tarjeta__cuerpo{padding-top:2rem}
.hojita__dia{font-family:var(--f-display);font-size:1.55rem}
.hojita__mes{font-size:.6rem;font-weight:700;text-transform:uppercase;color:var(--magenta)}
.tarjeta--anuncio{background:var(--marino);color:var(--blanco);border-top:6px solid transparent;border-image:var(--degradado) 1;border-radius:0}
.tarjeta--anuncio .tarjeta__resumen,.tarjeta--anuncio .tarjeta__meta,.tarjeta--anuncio .tarjeta__formato{color:rgb(255 255 255/.8)}
.tarjeta--logros{background:var(--marino);color:var(--blanco)}
.tarjeta--logros .tarjeta__meta,.tarjeta--logros .tarjeta__formato{color:var(--morado-claro)}
.tarjeta__cifra{display:grid;line-height:1}
.tarjeta__cifra strong{font-family:var(--f-display);font-weight:400;font-size:4.4rem;background:var(--degradado);-webkit-background-clip:text;background-clip:text;color:transparent}
.tarjeta__cifra span{font-size:.85rem;color:var(--morado-claro)}
.tarjeta--entrevista .tarjeta__cita{margin:0;padding-left:.85rem;border-left:4px solid var(--magenta);font-weight:600;font-size:.98rem}
.tarjeta--breve{background:transparent;box-shadow:none;border-radius:0;border-left:4px solid var(--magenta)}
.tarjeta--post-ig{padding:.65rem}

.og-card{position:relative;display:flex;aspect-ratio:1200/630;border-radius:.85rem;overflow:hidden;background:radial-gradient(circle at 100% 0%,rgba(140,63,209,.45),transparent 55%),radial-gradient(circle at 0% 100%,rgba(214,41,122,.3),transparent 55%),var(--noche);color:var(--blanco);box-shadow:var(--sombra)}
.og-card__left{flex:1;display:flex;flex-direction:column;justify-content:space-between;padding:clamp(1rem,3vw,2.2rem);min-width:0}
.og-card__brand{display:flex;align-items:center;gap:.6rem;font-size:clamp(.7rem,1.4vw,1rem);letter-spacing:.18em}
.og-card__brand strong{font-family:var(--f-display);font-weight:400;letter-spacing:.05em}
.og-bar{width:2px;height:1.1em;background:var(--magenta)}
.og-card__main{display:grid;gap:.65rem;justify-items:start}
.og-pill{padding:.25rem .75rem;border-radius:999px;background:rgb(255 255 255/.14);font-size:clamp(.62rem,1.1vw,.85rem);text-transform:uppercase;letter-spacing:.1em;font-weight:600}
.og-card__main h2{font-size:clamp(1.2rem,3.4vw,2.6rem);line-height:1.05}
.og-card__photo{position:relative;width:39%;flex:none}
.og-card__photo img{width:100%;height:100%;object-fit:cover}
.og-card__photo::before{content:'';position:absolute;inset:0 auto 0 0;width:35%;background:linear-gradient(90deg,var(--noche),transparent)}
.og-card__strip{position:absolute;left:0;right:0;bottom:0;height:6px;background:var(--degradado)}

.google-box{background:var(--blanco);padding:1.25rem;border-radius:.85rem;box-shadow:var(--sombra);display:grid;gap:.3rem}
.google-url{font-size:.82rem;color:#202124}
.google-title{font-size:1.15rem;color:#1a0dab;font-weight:400}
.google-desc{font-size:.88rem;color:#4d5156;line-height:1.5}
</style>
</head>
<body>
${banner}
${navbar}
<main>${content}</main>
${footer}
</body>
</html>`;
}
