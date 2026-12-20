import { defineArrayMember, defineField, defineType } from 'sanity';
import { FormatoGuiaField } from '../components/FormatoGuiaField';
import { editorialBodyMembers } from './blocks';

const FORMATOS_LIST = [
	{ title: '📰 Periódico — Noticia completa con portada y columnas', value: 'periodico' },
	{ title: '📅 Evento — Invitación con fecha, mapa y calendario', value: 'evento' },
	{ title: '🎯 Convocatoria — Búsqueda de postulantes con cuenta regresiva', value: 'convocatoria' },
	{ title: '🎙️ Entrevista — Retrato polaroid, frase y diálogo P/R', value: 'entrevista' },
	{ title: '🏆 Logros — Resultados, premios y cifras gigantes', value: 'logros' },
	{ title: '🖼️ Galería — Fotorreportaje en mosaico (4+ fotos)', value: 'galeria' },
	{ title: '📱 Post IG — Carrusel cuadrado tipo Instagram', value: 'post-ig' },
	{ title: '📢 Anuncio — Aviso importante en bloque marino y carta', value: 'anuncio' },
	{ title: '⚡ Breve — Nota corta de 1 o 2 párrafos sin portada', value: 'breve' },
];

const FORMATO_EMOJI: Record<string, string> = {
	periodico: '📰 Periódico',
	anuncio: '📢 Anuncio',
	'post-ig': '📱 Post IG',
	evento: '📅 Evento',
	convocatoria: '🎯 Convocatoria',
	galeria: '🖼️ Galería',
	logros: '🏆 Logros',
	entrevista: '🎙️ Entrevista',
	breve: '⚡ Breve',
};

function todayInLima(): string {
	return new Date().toLocaleDateString('en-CA', { timeZone: 'America/Lima' });
}

function slugifyEs(input: string): string {
	return input
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '')
		.slice(0, 70);
}

export const novedadType = defineType({
	name: 'novedad',
	title: 'Novedad',
	type: 'document',
	groups: [
		{ name: 'contenido', title: '✍️ Escribir', default: true },
		{ name: 'evento', title: '📅 Evento / Botón' },
		{ name: 'clasificacion', title: '🏷️ Publicación' },
		{ name: 'seo', title: '🔍 URL y SEO' },
	],
	fields: [
		// ---------- ✍️ ESCRIBIR ----------
		defineField({
			name: 'formato',
			title: 'Tipo / Formato de publicación',
			type: 'string',
			group: 'contenido',
			initialValue: 'periodico',
			options: { list: FORMATOS_LIST },
			components: { field: FormatoGuiaField },
			validation: (Rule) => Rule.required().error('Elige el formato de la novedad.'),
		}),
		defineField({
			name: 'titulo',
			title: 'Título',
			type: 'string',
			group: 'contenido',
			description: 'Claro y directo (ideal: menos de 80 caracteres). En la web se muestra en mayúsculas Anton.',
			validation: (Rule) => [
				Rule.required().error('Toda novedad necesita un título.'),
				Rule.max(100).warning('Un título muy largo puede ocupar demasiadas líneas en celular.'),
			],
		}),
		defineField({
			name: 'resumen',
			title: 'Resumen / Bajada',
			type: 'text',
			rows: 3,
			group: 'contenido',
			description: '1 o 2 oraciones que explican de qué trata la nota. Aparece en la portada, tarjetas y Google.',
			validation: (Rule) => [
				Rule.required().error('Escribe un resumen corto de la novedad.'),
				Rule.max(240).warning('Mantén el resumen breve (ideal: 120–180 caracteres).'),
			],
		}),
		defineField({
			name: 'fraseDestacada',
			title: '💬 Frase destacada de la entrevista',
			type: 'text',
			rows: 2,
			group: 'contenido',
			description: 'Aparece en grande junto a la foto polaroid en la cabecera de la entrevista y en la tarjeta de portada.',
			hidden: ({ document }) => document?.formato !== 'entrevista',
		}),
		defineField({
			name: 'cifrasDestacadas',
			title: '🏆 Cifras del logro (cabecera destacada)',
			type: 'array',
			group: 'contenido',
			description: 'Agrega de 1 a 4 números clave (ej. "120+" / "asistentes"). Se muestran en gigante arriba de la nota.',
			hidden: ({ document }) => document?.formato !== 'logros',
			validation: (Rule) => Rule.max(6).warning('Se recomiendan máximo 4 cifras para que se vea equilibrado.'),
			of: [
				defineArrayMember({
					type: 'object',
					name: 'cifraLogro',
					title: 'Cifra',
					fields: [
						defineField({
							name: 'valor',
							title: 'Número / dato',
							type: 'string',
							description: 'Ej. 150+, 1er lugar, 95%',
							validation: (Rule) => Rule.required(),
						}),
						defineField({
							name: 'etiqueta',
							title: 'Descripción corta',
							type: 'string',
							description: 'Ej. estudiantes participantes',
							validation: (Rule) => Rule.required(),
						}),
					],
					preview: {
						select: { title: 'valor', subtitle: 'etiqueta' },
					},
				}),
			],
		}),
		defineField({
			name: 'imagen',
			title: 'Imagen principal (portada)',
			type: 'image',
			group: 'contenido',
			options: { hotspot: true },
			description: 'Sube una foto horizontal (16:9) para noticias/eventos, cuadrada (1:1) para Post IG o retrato (4:5) para Entrevista. Usa el punto focal para elegir qué parte no se recorta.',
			hidden: ({ document }) => document?.formato === 'breve' || document?.formato === 'anuncio',
			fields: [
				defineField({
					name: 'alt',
					title: 'Texto alternativo (accesibilidad)',
					type: 'string',
					description: 'Describe brevemente qué se ve en la foto (ej. "Estudiantes presentando su prototipo en UPN").',
					validation: (Rule) => Rule.warning('Agrega un texto alternativo para accesibilidad y SEO.'),
				}),
			],
		}),
		defineField({
			name: 'creditos',
			title: 'Créditos de foto (opcional)',
			type: 'string',
			group: 'contenido',
			description: 'Ej. Foto: Área de Comunicaciones LEAD',
			hidden: ({ document }) => !document?.imagen,
		}),
		defineField({
			name: 'galeria',
			title: '🖼️ Galería de fotos',
			type: 'array',
			group: 'contenido',
			description: 'Obligatoria (4+ fotos) para formato Galería. En Post IG crea un carrusel deslizable.',
			hidden: ({ document }) =>
				!['galeria', 'post-ig', 'periodico', 'evento'].includes(String(document?.formato ?? 'periodico')),
			of: [
				defineArrayMember({
					type: 'image',
					options: { hotspot: true },
					fields: [
						defineField({
							name: 'alt',
							title: 'Descripción de la foto',
							type: 'string',
						}),
					],
				}),
			],
		}),
		defineField({
			name: 'cuerpo',
			title: 'Cuerpo de la publicación',
			type: 'array',
			group: 'contenido',
			description: 'Escribe aquí el contenido y usa el botón "+ Insertar" para añadir bloques (Citas, Cifras, Avisos, Pregunta/Respuesta, Imágenes, Tablas…).',
			of: editorialBodyMembers,
		}),

		// ---------- 📅 EVENTO / BOTÓN ----------
		defineField({
			name: 'fechaEvento',
			title: 'Fecha del evento o fecha límite',
			type: 'object',
			group: 'evento',
			description: 'En Eventos se usa para el calendario y Google Calendar. En Convocatorias calcula los días restantes.',
			hidden: ({ document }) => !['evento', 'convocatoria'].includes(String(document?.formato ?? '')),
			fields: [
				defineField({
					name: 'inicio',
					title: 'Inicio / Fecha límite',
					type: 'datetime',
					options: { dateFormat: 'YYYY-MM-DD', timeFormat: 'HH:mm' },
					description: 'Selecciona día y hora (hora de Perú). Si es todo el día, desactiva "Incluir hora" abajo.',
				}),
				defineField({
					name: 'fin',
					title: 'Hora / fecha de fin (opcional)',
					type: 'datetime',
					options: { dateFormat: 'YYYY-MM-DD', timeFormat: 'HH:mm' },
				}),
				defineField({
					name: 'conHora',
					title: 'Incluir hora exacta',
					type: 'boolean',
					description: 'Desactívalo si el evento o fecha límite es solo por día sin hora específica.',
					initialValue: true,
				}),
			],
		}),
		defineField({
			name: 'modalidad',
			title: 'Modalidad',
			type: 'string',
			group: 'evento',
			hidden: ({ document }) => document?.formato !== 'evento',
			options: {
				layout: 'radio',
				direction: 'horizontal',
				list: [
					{ title: 'Presencial', value: 'presencial' },
					{ title: 'Virtual', value: 'virtual' },
					{ title: 'Híbrido', value: 'hibrido' },
				],
			},
		}),
		defineField({
			name: 'lugar',
			title: 'Lugar (para eventos presenciales o híbridos)',
			type: 'object',
			group: 'evento',
			hidden: ({ document }) => document?.formato !== 'evento' || document?.modalidad === 'virtual',
			fields: [
				defineField({
					name: 'nombre',
					title: 'Nombre del lugar',
					type: 'string',
					description: 'Ej. Auditorio UPN Campus San Isidro',
				}),
				defineField({
					name: 'direccion',
					title: 'Dirección o referencia',
					type: 'string',
					description: 'Ej. Av. Ejército 920, Trujillo',
				}),
				defineField({
					name: 'lat',
					title: 'Latitud (opcional, para pin exacto en Google Maps)',
					type: 'number',
				}),
				defineField({
					name: 'lng',
					title: 'Longitud (opcional)',
					type: 'number',
				}),
			],
		}),
		defineField({
			name: 'boton',
			title: 'Botón principal de acción (CTA)',
			type: 'object',
			group: 'evento',
			description: 'Úsalo para registro a eventos, formulario de convocatoria o enlace principal.',
			fields: [
				defineField({
					name: 'texto',
					title: 'Texto del botón',
					type: 'string',
					description: 'Ej. Inscribirme ahora, Postular aquí, Ver transmisión',
				}),
				defineField({
					name: 'url',
					title: 'Enlace (URL)',
					type: 'url',
					validation: (Rule) => Rule.uri({ scheme: ['http', 'https'] }),
				}),
			],
		}),

		// ---------- 🏷️ PUBLICACIÓN ----------
		defineField({
			name: 'estadoEditorial',
			title: 'Estado de coordinación interna',
			type: 'string',
			group: 'clasificacion',
			initialValue: 'borrador',
			description:
				'Sirve para coordinar con el editor jefe. Recuerda: nada sale en la web pública hasta presionar el botón verde "Publicar" abajo.',
			options: {
				layout: 'radio',
				direction: 'horizontal',
				list: [
					{ title: '✏️ En borrador', value: 'borrador' },
					{ title: '👀 Listo para revisión', value: 'en-revision' },
				],
			},
		}),
		defineField({
			name: 'fechaPublicacion',
			title: 'Fecha de publicación',
			type: 'date',
			group: 'clasificacion',
			initialValue: todayInLima,
			description: 'Si eliges una fecha futura y pulsas "Publicar", la noticia queda programada y saldrá sola ese día a las 6:00 a. m. (hora de Lima).',
			validation: (Rule) => Rule.required().error('Indica una fecha de publicación.'),
		}),
		defineField({
			name: 'pilar',
			title: 'Pilar',
			type: 'reference',
			group: 'clasificacion',
			to: [{ type: 'pilar' }],
			options: { filter: 'activo == true' },
			validation: (Rule) => Rule.warning('Recomendado: asocia esta novedad a un Pilar activo.'),
		}),
		defineField({
			name: 'autor',
			title: 'Autor / Redactor',
			type: 'reference',
			group: 'clasificacion',
			to: [{ type: 'miembro' }],
		}),
		defineField({
			name: 'responsable',
			title: 'Responsable interno (no aparece en la web)',
			type: 'string',
			group: 'clasificacion',
			description: 'Solo nombre o iniciales de quien da seguimiento (no poner correos ni teléfonos).',
		}),
		defineField({
			name: 'etiquetas',
			title: 'Etiquetas',
			type: 'array',
			group: 'clasificacion',
			of: [{ type: 'string' }],
			options: { layout: 'tags' },
			description: 'Escribe una etiqueta y presiona Enter (ej. STEM, Liderazgo, Trujillo).',
		}),
		defineField({
			name: 'destacado',
			title: 'Ubicación en portada',
			type: 'string',
			group: 'clasificacion',
			description: 'Si marcas varias como "Portada", gana la más reciente.',
			options: {
				layout: 'radio',
				list: [
					{ title: 'Normal', value: '' },
					{ title: '⭐ Destacada (primeros lugares del inicio)', value: 'destacada' },
					{ title: '🏆 Portada principal (noticia protagonista)', value: 'portada' },
				],
			},
		}),
		defineField({
			name: 'archivada',
			title: '🗄️ Archivar (ocultar de la web sin borrar)',
			type: 'boolean',
			group: 'clasificacion',
			initialValue: false,
		}),

		// ---------- 🔍 URL Y SEO ----------
		defineField({
			name: 'slug',
			title: 'URL de la noticia (slug)',
			type: 'slug',
			group: 'seo',
			description: 'La dirección final será leadupntrujillo.com/novedades/<slug>. Usa "Generar" después de escribir el título.',
			options: {
				source: 'titulo',
				slugify: slugifyEs,
			},
			validation: (Rule) => Rule.required().error('Genera la URL (slug) en la pestaña "URL y SEO".'),
		}),
		defineField({
			name: 'seoDescripcion',
			title: 'Descripción para Google (opcional)',
			type: 'text',
			rows: 2,
			group: 'seo',
			description: 'Si queda vacía se usa el Resumen automáticamente. Ideal: 120–160 caracteres.',
			validation: (Rule) => Rule.max(160).warning('Google suele recortar descripciones mayores a 160 caracteres.'),
		}),
		defineField({
			name: 'tiempoLectura',
			title: 'Tiempo de lectura manual en minutos (opcional)',
			type: 'number',
			group: 'seo',
			description: 'Déjalo vacío para que se calcule automáticamente según el largo del texto.',
			validation: (Rule) => Rule.integer().min(1).max(60),
		}),
		defineField({
			name: 'slugsAnteriores',
			title: 'Slugs anteriores (redirecciones 301)',
			type: 'array',
			group: 'seo',
			of: [{ type: 'string' }],
			options: { layout: 'tags' },
			description: 'Si alguna vez cambias la URL de una noticia ya compartida, pega aquí el slug anterior para no romper los enlaces viejos.',
		}),
	],
	orderings: [
		{
			title: 'Fecha de publicación (recientes primero)',
			name: 'fechaDesc',
			by: [{ field: 'fechaPublicacion', direction: 'desc' }],
		},
		{
			title: 'Última edición',
			name: 'updatedDesc',
			by: [{ field: '_updatedAt', direction: 'desc' }],
		},
	],
	preview: {
		select: {
			title: 'titulo',
			formato: 'formato',
			fecha: 'fechaPublicacion',
			pilar: 'pilar.nombre',
			estadoEditorial: 'estadoEditorial',
			destacado: 'destacado',
			archivada: 'archivada',
			media: 'imagen',
		},
		prepare({ title, formato, fecha, pilar, estadoEditorial, destacado, archivada, media }) {
			const fmt = FORMATO_EMOJI[formato] || '📰 Novedad';
			const badges = [
				archivada ? '🗄️ Archivada' : null,
				destacado === 'portada' ? '🏆 Portada' : destacado === 'destacada' ? '⭐ Destacada' : null,
				estadoEditorial === 'en-revision' ? '👀 En revisión' : null,
			]
				.filter(Boolean)
				.join(' · ');
			const sub = [fmt, pilar, fecha, badges].filter(Boolean).join(' · ');
			return {
				title: title || 'Novedad sin título',
				subtitle: sub,
				media,
			};
		},
	},
});
