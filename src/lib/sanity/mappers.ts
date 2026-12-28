import { FORMATOS_INFO, faltantes } from '../cms/formatos';
import type { ImageRef } from '../cms/images';
import {
	FORMATOS,
	type AliadoData,
	type CifraData,
	type Estado,
	type Formato,
	type MappedEntry,
	type MiembroData,
	type NovedadData,
	type PilarData,
	type SitioData,
	type TestimonioData,
} from '../cms/schemas';
import {
	countWords,
	instagramHandle,
	parseSlugsAnteriores,
	readingMinutes,
	safeWebUrl,
	slugify,
	stripTags,
	todayInLima,
} from '../cms/util';
import { resolveSanityImage, type SanityImageOptions } from './images';
import { renderPortableText } from './portableText';
import type {
	SanityAliadoRaw,
	SanityCifraRaw,
	SanityMiembroRaw,
	SanityNovedadRaw,
	SanityPilarRaw,
	SanitySitioRaw,
	SanityTestimonioRaw,
} from './queries';

const NO_ORDER = 999;

export interface SanityBaseDeps {
	imageOpts?: SanityImageOptions;
	warn(message: string): void;
}

export interface SanityNovedadDeps extends SanityBaseDeps {
	/** Modo vista previa: acepta borradores (`drafts.*`) y fechas futuras. */
	preview: boolean;
	/** Fecha de hoy (YYYY-MM-DD) en Lima para filtrar programadas en producción. */
	hoyLima?: string;
	pilarIds: ReadonlySet<string>;
	miembroIds: ReadonlySet<string>;
	usedSlugs: Set<string>;
}

/** Quita el prefijo `drafts.` de Sanity para que referencias e IDs sean consistentes. */
export const cleanSanityId = (id: string): string => id.replace(/^drafts\./, '');

/** Resuelve el estado visible para `Layout.astro` ("Vista previa: Borrador / En revisión"). */
function resolveEstado(doc: SanityNovedadRaw, preview: boolean): Estado {
	if (!preview) return 'publicado';
	if (doc.estadoEditorial === 'en-revision') return 'en-revision';
	if (doc._id.startsWith('drafts.')) return 'borrador';
	return 'publicado';
}

// ---------- Novedades ----------

export function mapSanityNovedad(
	doc: SanityNovedadRaw,
	deps: SanityNovedadDeps,
): MappedEntry<NovedadData> | null {
	if (doc.archivada) return null;

	const titulo = doc.titulo?.trim() ?? '';
	const resumen = doc.resumen?.trim() ?? '';
	const hoy = deps.hoyLima ?? todayInLima();

	if (!titulo) return deps.warn(`Novedad sin Título (${doc._id}), se omite.`), null;
	if (!resumen) return deps.warn(`"${titulo}" no tiene Resumen, se omite.`), null;

	const fechaRaw = doc.fechaPublicacion?.trim() || (deps.preview ? hoy : '');
	if (!fechaRaw) return deps.warn(`"${titulo}" no tiene Fecha de publicación, se omite.`), null;
	// En producción, las programadas a fecha futura esperan al siguiente build.
	if (!deps.preview && fechaRaw.slice(0, 10) > hoy) return null;

	// Slug único
	const base = slugify(doc.slug?.trim() ?? '') || slugify(titulo) || cleanSanityId(doc._id).slice(0, 8);
	let slug = base;
	for (let n = 2; deps.usedSlugs.has(slug); n++) slug = `${base}-${n}`;
	if (slug !== base) deps.warn(`El slug "${base}" está repetido; "${titulo}" usará "${slug}".`);
	deps.usedSlugs.add(slug);

	// Formato
	const formatoRaw = slugify(doc.formato ?? '');
	let formato: Formato = 'periodico';
	if ((FORMATOS as readonly string[]).includes(formatoRaw)) {
		formato = formatoRaw as Formato;
	} else {
		deps.warn(`"${titulo}" tiene el Formato "${doc.formato ?? '(vacío)'}"; se usa "periodico".`);
	}

	// Imágenes
	const imagen = resolveSanityImage(doc.imagen, titulo, deps.imageOpts);
	if (!imagen) {
		if (formato === 'periodico' || formato === 'entrevista') {
			deps.warn(`"${titulo}" no tiene Imagen principal.`);
		}
	} else if (!doc.imagen?.alt?.trim()) {
		deps.warn(`"${titulo}" no tiene texto alternativo en la Imagen principal; se usa el título.`);
	}

	const galeria: ImageRef[] = [];
	for (const [i, item] of (doc.galeria ?? []).entries()) {
		const foto = resolveSanityImage(item, `${titulo} (foto ${i + 1})`, deps.imageOpts);
		if (foto) galeria.push(foto);
	}

	// Cuerpo (Portable Text → HTML) y tiempo de lectura
	const html = renderPortableText(doc.cuerpo, {
		...deps.imageOpts,
		warn: (m) => deps.warn(`"${titulo}": ${m}`),
	});
	const tiempoLectura =
		typeof doc.tiempoLectura === 'number' && doc.tiempoLectura >= 1
			? Math.round(doc.tiempoLectura)
			: readingMinutes(countWords(stripTags(html)));

	// Relaciones válidas
	const pilarClean = doc.pilarId ? cleanSanityId(doc.pilarId) : null;
	const pilar = pilarClean && deps.pilarIds.has(pilarClean) ? pilarClean : null;
	if (!pilar) deps.warn(`"${titulo}" no tiene un Pilar activo.`);

	const autorClean = doc.autorId ? cleanSanityId(doc.autorId) : null;
	const autor = autorClean && deps.miembroIds.has(autorClean) ? autorClean : null;

	// Evento / Convocatoria / Lugar / Botón
	const evInicio = doc.fechaEvento?.inicio?.trim() || null;
	const evFin = doc.fechaEvento?.fin?.trim() || null;
	const evConHora = Boolean(doc.fechaEvento?.conHora ?? evInicio?.includes('T'));
	const fechaEvento = evInicio
		? {
				inicio: evConHora ? evInicio : evInicio.slice(0, 10),
				fin: evFin ? (evConHora ? evFin : evFin.slice(0, 10)) : null,
				conHora: evConHora,
			}
		: null;

	const mod = slugify(doc.modalidad ?? '');
	const modalidad = mod === 'presencial' || mod === 'virtual' || mod === 'hibrido' ? mod : null;

	const lugarNombre = doc.lugar?.nombre?.trim() ?? '';
	const lugarDir = doc.lugar?.direccion?.trim() ?? '';
	const lugar =
		lugarNombre || lugarDir
			? {
					nombre: lugarNombre,
					direccion: lugarDir,
					lat: typeof doc.lugar?.lat === 'number' ? doc.lugar.lat : null,
					lng: typeof doc.lugar?.lng === 'number' ? doc.lugar.lng : null,
				}
			: null;

	const botonUrl = safeWebUrl(doc.boton?.url);
	const boton = botonUrl ? { texto: doc.boton?.texto?.trim() || 'Más información', url: botonUrl } : null;

	const dest = slugify(doc.destacado ?? '');
	const destacado = dest === 'portada' || dest === 'destacada' ? dest : null;

	const etiquetas = (doc.etiquetas ?? []).map((e) => e.trim()).filter(Boolean);
	const cifrasDestacadas = (doc.cifrasDestacadas ?? [])
		.filter((c) => c.valor?.trim() && c.etiqueta?.trim())
		.slice(0, 6)
		.map((c) => ({ valor: c.valor!.trim(), etiqueta: c.etiqueta!.trim() }));
	const fraseDestacada = doc.fraseDestacada?.trim() ?? '';

	// Aviso de faltantes por formato (no oculta la novedad)
	const falta = faltantes(formato, {
		imagen,
		galeria,
		fechaEvento,
		modalidad,
		lugar,
		boton,
		textoVacio: countWords(stripTags(html)) === 0,
	});
	if (falta.length) {
		deps.warn(`"${titulo}" (formato ${FORMATOS_INFO[formato].nombre}) está incompleta, le falta: ${falta.join(', ')}.`);
	}

	return {
		id: slug,
		html,
		data: {
			notionId: cleanSanityId(doc._id),
			slug,
			titulo,
			formato,
			estado: resolveEstado(doc, deps.preview),
			resumen,
			imagen,
			creditos: doc.creditos?.trim() ?? '',
			galeria,
			fechaPublicacion: fechaRaw.slice(0, 10),
			fechaEvento,
			modalidad,
			lugar,
			boton,
			etiquetas,
			destacado,
			pilar,
			autor,
			tiempoLectura,
			seoDescripcion: doc.seoDescripcion?.trim() || resumen,
			slugsAnteriores: parseSlugsAnteriores(doc.slugsAnteriores ?? [], slug),
			cifrasDestacadas,
			fraseDestacada,
			actualizado: doc._updatedAt ?? new Date().toISOString(),
		},
	};
}

// ---------- Pilares ----------

export function mapSanityPilar(doc: SanityPilarRaw, deps: SanityBaseDeps): MappedEntry<PilarData> | null {
	if (doc.activo === false) return null;
	const nombre = doc.nombre?.trim() ?? '';
	if (!nombre) return deps.warn(`Pilar sin Nombre (${doc._id}), se omite.`), null;
	const id = cleanSanityId(doc._id);
	return {
		id,
		data: {
			notionId: id,
			slug: slugify(doc.slug?.trim() || nombre) || id.slice(0, 8),
			nombre,
			descripcion: doc.descripcion?.trim() ?? '',
			imagen: resolveSanityImage(doc.imagen, nombre, deps.imageOpts),
			color: doc.color ? slugify(doc.color) : null,
			orden: typeof doc.orden === 'number' ? doc.orden : NO_ORDER,
			correo: doc.correo?.trim() || null,
		},
	};
}

// ---------- Miembros ----------

export function mapSanityMiembro(
	doc: SanityMiembroRaw,
	pilarIds: ReadonlySet<string>,
	deps: SanityBaseDeps,
): MappedEntry<MiembroData> | null {
	const nombre = doc.nombre?.trim() ?? '';
	if (!nombre) return deps.warn(`Miembro sin Nombre (${doc._id}), se omite.`), null;

	const id = cleanSanityId(doc._id);
	// Regla de privacidad: sin autorización explícita de uso de imagen, la foto no se publica.
	const autoriza = doc.autorizaUsoImagen === true;
	const pilares = (doc.pilarIds ?? []).map(cleanSanityId).filter((pid) => pilarIds.has(pid));

	return {
		id,
		data: {
			notionId: id,
			nombre,
			cargo: doc.cargo?.trim() ?? '',
			rol: doc.rol?.trim() || null,
			bio: doc.bio?.trim() ?? '',
			foto: autoriza ? resolveSanityImage(doc.foto, nombre, deps.imageOpts) : null,
			instagram: safeWebUrl(doc.instagram),
			linkedin: safeWebUrl(doc.linkedin),
			web: safeWebUrl(doc.web),
			pilares,
			mostrar: doc.mostrarEnWeb === true,
			esLegado: doc.esLegado === true,
			periodo: doc.periodo?.trim() ?? '',
			orden: typeof doc.orden === 'number' ? doc.orden : NO_ORDER,
		},
	};
}

// ---------- Testimonios ----------

export function mapSanityTestimonio(
	doc: SanityTestimonioRaw,
	pilarIds: ReadonlySet<string>,
	deps: SanityBaseDeps,
): MappedEntry<TestimonioData> | null {
	// Doble seguro de privacidad: sin ambos permisos nunca se publica.
	if (doc.publicarEnWeb !== true || doc.autorizaUsoImagen !== true) return null;
	const nombre = doc.nombre?.trim() ?? '';
	const testimonio = doc.testimonio?.trim() ?? '';
	if (!nombre || !testimonio) return deps.warn(`Testimonio incompleto (${doc._id}), se omite.`), null;

	const id = cleanSanityId(doc._id);
	const pilarClean = doc.pilarId ? cleanSanityId(doc.pilarId) : null;

	return {
		id,
		data: {
			notionId: id,
			nombre,
			rol: doc.rol?.trim() || null,
			carrera: doc.carrera?.trim() ?? '',
			ciclo: doc.ciclo?.trim() ?? '',
			frase: doc.frase?.trim() ?? '',
			testimonio,
			habilidades: (doc.habilidades ?? []).map((h) => h.trim()).filter(Boolean),
			foto: resolveSanityImage(doc.foto, nombre, deps.imageOpts),
			instagram: instagramHandle(doc.instagram),
			pilar: pilarClean && pilarIds.has(pilarClean) ? pilarClean : null,
			orden: typeof doc.orden === 'number' ? doc.orden : NO_ORDER,
		},
	};
}

// ---------- Aliados ----------

export function mapSanityAliado(
	doc: SanityAliadoRaw,
	pilarIds: ReadonlySet<string>,
	deps: SanityBaseDeps,
): MappedEntry<AliadoData> | null {
	if (doc.mostrarEnWeb !== true) return null;
	const nombre = doc.nombre?.trim() ?? '';
	if (!nombre) return deps.warn(`Aliado sin Nombre (${doc._id}), se omite.`), null;

	const id = cleanSanityId(doc._id);
	const logo = resolveSanityImage(doc.logo, nombre, deps.imageOpts);
	if (!logo) deps.warn(`El aliado "${nombre}" no tiene Logo.`);
	const pilarClean = doc.pilarId ? cleanSanityId(doc.pilarId) : null;

	return {
		id,
		data: {
			notionId: id,
			nombre,
			logo,
			sitioWeb: safeWebUrl(doc.sitioWeb),
			tipo: doc.tipo?.trim() || null,
			descripcion: doc.descripcion?.trim() ?? '',
			pilar: pilarClean && pilarIds.has(pilarClean) ? pilarClean : null,
			orden: typeof doc.orden === 'number' ? doc.orden : NO_ORDER,
		},
	};
}

// ---------- Cifras ----------

export function mapSanityCifra(doc: SanityCifraRaw, deps: SanityBaseDeps): MappedEntry<CifraData> | null {
	if (doc.mostrarEnWeb !== true) return null;
	const nombre = doc.nombre?.trim() ?? '';
	if (!nombre || typeof doc.valor !== 'number' || Number.isNaN(doc.valor)) {
		return deps.warn(`Cifra incompleta (${doc._id}), se omite.`), null;
	}
	const id = cleanSanityId(doc._id);
	return {
		id,
		data: {
			notionId: id,
			nombre,
			valor: doc.valor,
			prefijo: doc.prefijo?.trim() ?? '',
			sufijo: doc.sufijo?.trim() ?? '',
			descripcion: doc.descripcion?.trim() ?? '',
			orden: typeof doc.orden === 'number' ? doc.orden : NO_ORDER,
			actualizadoAl: doc.actualizadoAl?.trim() || null,
		},
	};
}

// ---------- Sitio ----------

export function mapSanitySitio(doc: SanitySitioRaw, deps: SanityBaseDeps): MappedEntry<SitioData> {
	const data: SitioData = {
		nombre: doc.nombre?.trim() || 'LEAD UPN Trujillo',
		mision: doc.mision?.trim() ?? '',
		vision: doc.vision?.trim() ?? '',
		descripcion: doc.descripcion?.trim() ?? '',
		redes: {
			instagram: safeWebUrl(doc.redes?.instagram),
			linkedin: safeWebUrl(doc.redes?.linkedin),
			tiktok: safeWebUrl(doc.redes?.tiktok),
			facebook: safeWebUrl(doc.redes?.facebook),
			whatsapp: safeWebUrl(doc.redes?.whatsapp),
		},
		correo: doc.correo?.trim() || null,
		unete: {
			url: safeWebUrl(doc.unete?.url),
			texto: doc.unete?.texto?.trim() ?? '',
		},
		actualizado: doc._updatedAt ?? new Date().toISOString(),
	};

	if (!data.mision || !data.vision) {
		deps.warn('Sitio: falta la Misión o la Visión (la página Nosotros las omite).');
	}
	if (!data.descripcion) {
		deps.warn('Sitio: falta la Descripción corta (se usa un texto por defecto para Google).');
	}

	const html = renderPortableText(doc.historia, {
		...deps.imageOpts,
		warn: (m) => deps.warn(`Sitio: ${m}`),
	});

	return { id: 'sitio', data, html };
}
