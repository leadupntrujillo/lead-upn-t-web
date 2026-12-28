import { FORMATOS_INFO } from './cms/formatos';
import type { Formato } from './cms/schemas';
import { absoluta, isoDia, isoLima, SITIO_URL } from './seo';

/**
 * Generadores puros de `/llms.txt` y `/llms-full.txt` (estándar llmstxt.org)
 * para que asistentes y buscadores de IA (ChatGPT, Claude, Perplexity, Gemini, etc.)
 * lean la información pública de LEAD UPN Trujillo en Markdown estructurado y limpio.
 */

const ENTIDADES: Record<string, string> = {
	'&amp;': '&',
	'&lt;': '<',
	'&gt;': '>',
	'&quot;': '"',
	'&#39;': "'",
	'&nbsp;': ' ',
	'&ndash;': '–',
	'&mdash;': '—',
	'&hellip;': '…',
	'&laquo;': '«',
	'&raquo;': '»',
	'&ldquo;': '“',
	'&rdquo;': '”',
};

function decodificarEntidades(texto: string): string {
	return texto
		.replace(/&(amp|lt|gt|quot|#39|nbsp|ndash|mdash|hellip|laquo|raquo|ldquo|rdquo);/g, (e) => ENTIDADES[e] ?? e)
		.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
		.replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)));
}

/** Convierte HTML del CMS (Sanity/Notion) a Markdown limpio y legible para LLMs. */
export function htmlAMarkdown(html: string): string {
	if (!html.trim()) return '';
	const texto = html
		.replace(/<script[\s\S]*?<\/script>/gi, '')
		.replace(/<style[\s\S]*?<\/style>/gi, '')
		.replace(/<a\s+[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi, (_, href: string, label: string) => {
			const limpio = decodificarEntidades(label.replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();
			return limpio ? `[${limpio}](${href})` : href;
		})
		.replace(/<h2[^>]*>([\s\S]*?)<\/h2>/gi, '\n\n#### $1\n\n')
		.replace(/<h3[^>]*>([\s\S]*?)<\/h3>/gi, '\n\n##### $1\n\n')
		.replace(/<h4[^>]*>([\s\S]*?)<\/h4>/gi, '\n\n###### $1\n\n')
		.replace(/<blockquote[^>]*>([\s\S]*?)<\/blockquote>/gi, (_, cita: string) => {
			const limpia = decodificarEntidades(cita.replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();
			return limpia ? `\n\n> ${limpia}\n\n` : '';
		})
		.replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, (_, item: string) => {
			const limpio = decodificarEntidades(item.replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();
			return limpio ? `\n- ${limpio}` : '';
		})
		.replace(/<strong[^>]*>([\s\S]*?)<\/strong>/gi, '**$1**')
		.replace(/<em[^>]*>([\s\S]*?)<\/em>/gi, '*$1*')
		.replace(/<br\s*\/?>/gi, '\n')
		.replace(/<\/(p|div|figure|figcaption|ul|ol|section|article|tr|table|details|summary)>/gi, '\n\n')
		.replace(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/gi, '$1 | ')
		.replace(/<[^>]+>/g, '');

	return decodificarEntidades(texto)
		.replace(/[ \t]+\n/g, '\n')
		.replace(/\n{3,}/g, '\n\n')
		.trim();
}

export interface LlmsSitio {
	nombre: string;
	mision: string;
	vision: string;
	descripcion: string;
	correo: string | null;
	redes: Record<string, string | null>;
	unete: { url: string; texto: string };
	historia: string;
}

export interface LlmsPilar {
	slug: string;
	nombre: string;
	descripcion: string;
}

export interface LlmsMiembro {
	nombre: string;
	cargo: string;
	rol: string | null;
	bio: string;
	pilares: string[];
	instagram: string | null;
	linkedin: string | null;
	web: string | null;
	esLegado?: boolean;
	periodo?: string;
}

export interface LlmsCifra {
	nombre: string;
	valor: number;
	prefijo: string;
	sufijo: string;
	descripcion: string;
}

export interface LlmsAliado {
	nombre: string;
	tipo: string | null;
	descripcion: string;
	sitioWeb: string | null;
}

export interface LlmsTestimonio {
	nombre: string;
	rol: string | null;
	carrera: string;
	ciclo: string;
	frase: string;
	testimonio: string;
	habilidades: string[];
	pilar: string | null;
}

export interface LlmsNovedad {
	slug: string;
	titulo: string;
	formato: Formato;
	resumen: string;
	pilar: string | null;
	autor: string | null;
	fechaPublicacion: Date;
	fechaEvento: { inicio: Date; fin: Date | null; conHora: boolean } | null;
	modalidad: 'presencial' | 'virtual' | 'hibrido' | null;
	lugar: { nombre: string; direccion: string } | null;
	boton: { texto: string; url: string } | null;
	etiquetas: string[];
	html: string;
}

export interface LlmsInput {
	sitio: LlmsSitio;
	pilares: LlmsPilar[];
	novedades: LlmsNovedad[];
	equipo: LlmsMiembro[];
	cifras: LlmsCifra[];
	aliados: LlmsAliado[];
	testimonios: LlmsTestimonio[];
}

const ETIQUETAS_REDES: Record<string, string> = {
	instagram: 'Instagram',
	linkedin: 'LinkedIn',
	tiktok: 'TikTok',
	facebook: 'Facebook',
	whatsapp: 'WhatsApp',
};

function formatearFechaEvento(ev: NonNullable<LlmsNovedad['fechaEvento']>): string {
	const fmt = (d: Date) => (ev.conHora ? isoLima(d) : isoDia(d));
	return ev.fin ? `${fmt(ev.inicio)} a ${fmt(ev.fin)}` : fmt(ev.inicio);
}

function bloquesComunes(data: LlmsInput, base: string): string[] {
	const { sitio, pilares, cifras, aliados } = data;
	const lineas: string[] = [
		`# ${sitio.nombre}`,
		'',
		`> ${sitio.descripcion} Organización estudiantil de liderazgo con propósito de la Universidad Privada del Norte (UPN), sede Trujillo, La Libertad, Perú. Capítulo local de LEAD Americas.`,
		'',
		'- **Lema:** Learn, Explore, Aspire, Discover.',
		'- **Universidad:** Universidad Privada del Norte (UPN) — Sede Trujillo, Perú.',
		'- **Red:** LEAD Americas.',
	];

	if (sitio.mision) lineas.push(`- **Misión:** ${sitio.mision}`);
	if (sitio.vision) lineas.push(`- **Visión:** ${sitio.vision}`);
	if (sitio.correo) lineas.push(`- **Correo oficial:** ${sitio.correo}`);
	if (sitio.unete.url) lineas.push(`- **Cómo unirse:** ${sitio.unete.url} (${sitio.unete.texto})`);

	const redesActivas = Object.entries(sitio.redes).filter(([, u]) => Boolean(u));
	if (redesActivas.length > 0) {
		const listaRedes = redesActivas.map(([k, u]) => `[${ETIQUETAS_REDES[k] ?? k}](${u})`).join(' · ');
		lineas.push(`- **Redes oficiales:** ${listaRedes}`);
	}

	lineas.push(
		'',
		'## Páginas principales',
		'',
		`- [Inicio](${absoluta('/', base)}): Portada institucional, lema, novedades destacadas, pilares, cifras de impacto, testimonios y aliados.`,
		`- [Nosotros](${absoluta('/nosotros', base)}): Propósito, misión, visión, metodología "Aprender haciendo", historia y pilares.`,
		`- [Equipo](${absoluta('/equipo', base)}): Coordinadores y miembros públicos de LEAD UPN Trujillo organizados por pilar.`,
		`- [Novedades](${absoluta('/novedades', base)}): Noticias, eventos, convocatorias, logros, entrevistas, galerías y anuncios.`,
		`- [Contacto](${absoluta('/contacto', base)}): Canales oficiales para alianzas, prensa y consultas.`,
		`- [Feed RSS](${absoluta('/rss.xml', base)}): Últimas novedades publicadas en formato RSS.`,
		`- [Sitemap XML](${absoluta('/sitemap-index.xml', base)}): Índice completo de URLs públicas para buscadores.`,
		`- [Versión completa para IA](${absoluta('/llms-full.txt', base)}): Documento único con todo el contenido público del sitio en Markdown.`,
	);

	if (pilares.length > 0) {
		lineas.push('', '## Pilares', '');
		for (const p of pilares) {
			const desc = p.descripcion ? `: ${p.descripcion}` : '';
			lineas.push(`- [${p.nombre}](${absoluta(`/pilares/${p.slug}`, base)})${desc}`);
		}
	}

	if (cifras.length > 0) {
		lineas.push('', '## Cifras e impacto', '');
		for (const c of cifras) {
			const valor = `${c.prefijo}${c.valor.toLocaleString('en-US')}${c.sufijo}`;
			const desc = c.descripcion ? ` — ${c.descripcion}` : '';
			lineas.push(`- **${valor} ${c.nombre}**${desc}`);
		}
	}

	if (aliados.length > 0) {
		lineas.push('', '## Aliados', '');
		for (const a of aliados) {
			const nombre = a.sitioWeb ? `[${a.nombre}](${a.sitioWeb})` : a.nombre;
			const extra = [a.tipo, a.descripcion].filter(Boolean).join(' — ');
			lineas.push(`- ${nombre}${extra ? `: ${extra}` : ''}`);
		}
	}

	return lineas;
}

/** Genera `/llms.txt`: índice conciso y estructurado según llmstxt.org. */
export function generarLlmsTxt(data: LlmsInput, base = SITIO_URL): string {
	const lineas = bloquesComunes(data, base);

	if (data.novedades.length > 0) {
		lineas.push('', '## Novedades recientes', '');
		for (const n of data.novedades.slice(0, 20)) {
			const formato = FORMATOS_INFO[n.formato]?.nombre ?? n.formato;
			const fecha = isoDia(n.fechaPublicacion);
			const meta = [formato, n.pilar, fecha].filter(Boolean).join(' · ');
			lineas.push(`- [${n.titulo}](${absoluta(`/novedades/${n.slug}`, base)}) (${meta}): ${n.resumen}`);
		}
	}

	return `${lineas.join('\n')}\n`;
}

/** Genera `/llms-full.txt`: base de conocimiento completa en Markdown para LLMs y agentes. */
export function generarLlmsFullTxt(data: LlmsInput, base = SITIO_URL): string {
	const lineas = bloquesComunes(data, base);

	const historiaMd = htmlAMarkdown(data.sitio.historia);
	if (historiaMd) {
		lineas.push('', '## Nuestra historia', '', historiaMd);
	}

	const activos = data.equipo.filter((m) => !m.esLegado);
	const legado = data.equipo.filter((m) => m.esLegado);

	if (activos.length > 0) {
		lineas.push('', '## Equipo público', '');
		for (const m of activos) {
			const detalles = [m.cargo, m.rol, m.pilares.length ? `Pilares: ${m.pilares.join(', ')}` : ''].filter(Boolean).join(' · ');
			const bio = m.bio ? ` — ${m.bio}` : '';
			lineas.push(`- **${m.nombre}**${detalles ? ` (${detalles})` : ''}${bio}`);
		}
	}

	if (legado.length > 0) {
		lineas.push('', '## Exdirectiva y legado', '');
		for (const m of legado) {
			const detalles = [m.cargo, m.periodo, m.rol].filter(Boolean).join(' · ');
			const bio = m.bio ? ` — ${m.bio}` : '';
			lineas.push(`- **${m.nombre}**${detalles ? ` (${detalles})` : ''}${bio}`);
		}
	}

	if (data.testimonios.length > 0) {
		lineas.push('', '## Testimonios de la comunidad', '');
		for (const t of data.testimonios) {
			const perfil = [t.carrera, t.ciclo, t.rol, t.pilar].filter(Boolean).join(' · ');
			lineas.push(`### ${t.nombre}${perfil ? ` (${perfil})` : ''}`, '');
			if (t.frase) lineas.push(`> ${t.frase}`, '');
			lineas.push(t.testimonio);
			if (t.habilidades.length > 0) lineas.push('', `- **Habilidades destacadas:** ${t.habilidades.join(', ')}`);
			lineas.push('');
		}
	}

	if (data.novedades.length > 0) {
		lineas.push('', '## Novedades publicadas (contenido completo)', '');
		for (const n of data.novedades) {
			const formato = FORMATOS_INFO[n.formato]?.nombre ?? n.formato;
			lineas.push(`### ${n.titulo}`, '');
			lineas.push(`- **URL:** ${absoluta(`/novedades/${n.slug}`, base)}`);
			lineas.push(`- **Formato:** ${formato}`);
			lineas.push(`- **Fecha de publicación:** ${isoDia(n.fechaPublicacion)}`);
			if (n.pilar) lineas.push(`- **Pilar:** ${n.pilar}`);
			if (n.autor) lineas.push(`- **Autor:** ${n.autor}`);
			if (n.fechaEvento) lineas.push(`- **Fecha del evento:** ${formatearFechaEvento(n.fechaEvento)}`);
			if (n.modalidad) lineas.push(`- **Modalidad:** ${n.modalidad}`);
			if (n.lugar) {
				const lugar = [n.lugar.nombre, n.lugar.direccion].filter(Boolean).join(' — ');
				if (lugar) lineas.push(`- **Lugar:** ${lugar}`);
			}
			if (n.boton) lineas.push(`- **Enlace:** [${n.boton.texto}](${n.boton.url})`);
			if (n.etiquetas.length > 0) lineas.push(`- **Etiquetas:** ${n.etiquetas.join(', ')}`);
			lineas.push('', n.resumen);
			const cuerpoMd = htmlAMarkdown(n.html);
			if (cuerpoMd) lineas.push('', cuerpoMd);
			lineas.push('');
		}
	}

	return `${lineas.join('\n').replace(/\n{3,}/g, '\n\n').trim()}\n`;
}
