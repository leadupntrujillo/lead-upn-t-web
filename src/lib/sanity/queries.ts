/**
 * Tipos crudos que devuelven las consultas GROQ de Sanity y las propias consultas.
 * Reglas de privacidad y publicación reflejan exactamente lo definido en CLAUDE.md.
 */

export interface SanityImageDimensions {
	width: number;
	height: number;
	aspectRatio?: number;
}

export interface SanityImageAsset {
	_id?: string;
	url: string;
	mimeType?: string;
	metadata?: {
		dimensions?: SanityImageDimensions;
	};
}

export interface SanityImageValue {
	_type?: 'image';
	asset?: SanityImageAsset | null;
	alt?: string | null;
	pie?: string | null;
	crop?: {
		top?: number;
		bottom?: number;
		left?: number;
		right?: number;
	};
	hotspot?: {
		x?: number;
		y?: number;
		height?: number;
		width?: number;
	};
}

export interface SanityNovedadRaw {
	_id: string;
	_updatedAt?: string;
	titulo?: string | null;
	slug?: string | null;
	formato?: string | null;
	estadoEditorial?: string | null;
	archivada?: boolean | null;
	resumen?: string | null;
	imagen?: SanityImageValue | null;
	creditos?: string | null;
	galeria?: SanityImageValue[] | null;
	fechaPublicacion?: string | null;
	fechaEvento?: {
		inicio?: string | null;
		fin?: string | null;
		conHora?: boolean | null;
	} | null;
	modalidad?: string | null;
	lugar?: {
		nombre?: string | null;
		direccion?: string | null;
		lat?: number | null;
		lng?: number | null;
	} | null;
	boton?: {
		texto?: string | null;
		url?: string | null;
	} | null;
	etiquetas?: string[] | null;
	destacado?: string | null;
	pilarId?: string | null;
	autorId?: string | null;
	tiempoLectura?: number | null;
	seoDescripcion?: string | null;
	slugsAnteriores?: string[] | null;
	cifrasDestacadas?: Array<{ valor?: string | null; etiqueta?: string | null }> | null;
	fraseDestacada?: string | null;
	cuerpo?: unknown[] | null;
}

export interface SanityPilarRaw {
	_id: string;
	nombre?: string | null;
	slug?: string | null;
	descripcion?: string | null;
	imagen?: SanityImageValue | null;
	color?: string | null;
	orden?: number | null;
	correo?: string | null;
	activo?: boolean | null;
}

export interface SanityMiembroRaw {
	_id: string;
	nombre?: string | null;
	cargo?: string | null;
	rol?: string | null;
	bio?: string | null;
	autorizaUsoImagen?: boolean | null;
	foto?: SanityImageValue | null;
	instagram?: string | null;
	linkedin?: string | null;
	web?: string | null;
	pilarIds?: string[] | null;
	mostrarEnWeb?: boolean | null;
	esLegado?: boolean | null;
	periodo?: string | null;
	orden?: number | null;
}

export interface SanityTestimonioRaw {
	_id: string;
	nombre?: string | null;
	rol?: string | null;
	carrera?: string | null;
	ciclo?: string | null;
	frase?: string | null;
	testimonio?: string | null;
	habilidades?: string[] | null;
	foto?: SanityImageValue | null;
	instagram?: string | null;
	pilarId?: string | null;
	orden?: number | null;
	publicarEnWeb?: boolean | null;
	autorizaUsoImagen?: boolean | null;
}

export interface SanityAliadoRaw {
	_id: string;
	nombre?: string | null;
	logo?: SanityImageValue | null;
	sitioWeb?: string | null;
	tipo?: string | null;
	descripcion?: string | null;
	pilarId?: string | null;
	mostrarEnWeb?: boolean | null;
	orden?: number | null;
}

export interface SanityCifraRaw {
	_id: string;
	nombre?: string | null;
	valor?: number | null;
	prefijo?: string | null;
	sufijo?: string | null;
	descripcion?: string | null;
	mostrarEnWeb?: boolean | null;
	orden?: number | null;
	actualizadoAl?: string | null;
}

export interface SanitySitioRaw {
	_id: string;
	_updatedAt?: string;
	nombre?: string | null;
	mision?: string | null;
	vision?: string | null;
	descripcion?: string | null;
	redes?: {
		instagram?: string | null;
		linkedin?: string | null;
		tiktok?: string | null;
		facebook?: string | null;
		whatsapp?: string | null;
	} | null;
	correo?: string | null;
	unete?: {
		url?: string | null;
		texto?: string | null;
	} | null;
	historia?: unknown[] | null;
}

// ---------- Proyecciones reutilizables GROQ ----------

const IMAGE_PROJECTION = `{
	_type,
	alt,
	pie,
	crop,
	hotspot,
	asset->{
		_id,
		url,
		mimeType,
		metadata { dimensions { width, height, aspectRatio } }
	}
}`;

const BODY_PROJECTION = `[]{
	...,
	_type == "imagenBloque" => {
		...,
		imagen ${IMAGE_PROJECTION}
	},
	_type == "image" => ${IMAGE_PROJECTION}
}`;

export const QUERIES = {
	/**
	 * Novedades visibles:
	 * - Producción: solo publicadas (perspective='published'), no archivadas y fechaPublicacion <= $hoyLima.
	 * - Vista previa local ($preview == true): incluye borradores y fechas futuras, excluyendo archivadas.
	 */
	novedades: `*[_type == "novedad" && archivada != true && ($preview == true || fechaPublicacion <= $hoyLima)] | order(fechaPublicacion desc, _updatedAt desc) {
		_id,
		_updatedAt,
		titulo,
		"slug": slug.current,
		formato,
		estadoEditorial,
		archivada,
		resumen,
		imagen ${IMAGE_PROJECTION},
		creditos,
		galeria[] ${IMAGE_PROJECTION},
		fechaPublicacion,
		fechaEvento,
		modalidad,
		lugar,
		boton,
		etiquetas,
		destacado,
		"pilarId": pilar->_id,
		"autorId": autor->_id,
		tiempoLectura,
		seoDescripcion,
		slugsAnteriores,
		cifrasDestacadas,
		fraseDestacada,
		"cuerpo": cuerpo ${BODY_PROJECTION}
	}`,

	pilares: `*[_type == "pilar" && activo == true] | order(coalesce(orden, 999) asc, nombre asc) {
		_id,
		nombre,
		"slug": slug.current,
		descripcion,
		imagen ${IMAGE_PROJECTION},
		color,
		orden,
		correo,
		activo
	}`,

	miembros: `*[_type == "miembro"] | order(coalesce(orden, 999) asc, nombre asc) {
		_id,
		nombre,
		cargo,
		rol,
		bio,
		autorizaUsoImagen,
		foto ${IMAGE_PROJECTION},
		instagram,
		linkedin,
		web,
		"pilarIds": pilares[]->_id,
		mostrarEnWeb,
		esLegado,
		periodo,
		orden
	}`,

	testimonios: `*[_type == "testimonio" && publicarEnWeb == true && autorizaUsoImagen == true] | order(coalesce(orden, 999) asc, nombre asc) {
		_id,
		nombre,
		rol,
		carrera,
		ciclo,
		frase,
		testimonio,
		habilidades,
		foto ${IMAGE_PROJECTION},
		instagram,
		"pilarId": pilar->_id,
		orden,
		publicarEnWeb,
		autorizaUsoImagen
	}`,

	aliados: `*[_type == "aliado" && mostrarEnWeb == true] | order(coalesce(orden, 999) asc, nombre asc) {
		_id,
		nombre,
		logo ${IMAGE_PROJECTION},
		sitioWeb,
		tipo,
		descripcion,
		"pilarId": pilar->_id,
		mostrarEnWeb,
		orden
	}`,

	cifras: `*[_type == "cifra" && mostrarEnWeb == true] | order(coalesce(orden, 999) asc, nombre asc) {
		_id,
		nombre,
		valor,
		prefijo,
		sufijo,
		descripcion,
		mostrarEnWeb,
		orden,
		actualizadoAl
	}`,

	sitio: `*[_type == "sitio"] | order(_createdAt asc)[0] {
		_id,
		_updatedAt,
		nombre,
		mision,
		vision,
		descripcion,
		redes,
		correo,
		unete,
		"historia": historia ${BODY_PROJECTION}
	}`,
} as const;
