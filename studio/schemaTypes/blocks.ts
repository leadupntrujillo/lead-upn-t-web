import { defineArrayMember, defineField } from 'sanity';

/**
 * Bloques de Portable Text reutilizados en el cuerpo de Novedades y en la Historia del Sitio.
 * Incluye bloques editoriales "LEGO" para dar personalidad a cada publicación sin romper la marca.
 */

const richBlockMember = defineArrayMember({
	type: 'block',
	styles: [
		{ title: 'Párrafo normal', value: 'normal' },
		{ title: 'Subtítulo grande (H2)', value: 'h2' },
		{ title: 'Subtítulo medio (H3)', value: 'h3' },
		{ title: 'Pregunta / Sección menor (H4)', value: 'h4' },
		{ title: 'Cita simple', value: 'blockquote' },
	],
	lists: [
		{ title: 'Lista con viñetas', value: 'bullet' },
		{ title: 'Lista numerada', value: 'number' },
	],
	marks: {
		decorators: [
			{ title: 'Negrita', value: 'strong' },
			{ title: 'Cursiva', value: 'em' },
			{ title: 'Subrayado', value: 'underline' },
			{ title: 'Tachado', value: 'strike-through' },
			{ title: 'Resaltado', value: 'resaltado' },
			{ title: 'Código', value: 'code' },
		],
		annotations: [
			{
				name: 'link',
				type: 'object',
				title: 'Enlace',
				fields: [
					defineField({
						name: 'href',
						type: 'url',
						title: 'URL de destino',
						description: 'Acepta https://, http://, mailto: o tel:.',
						validation: (Rule) =>
							Rule.required().uri({
								scheme: ['http', 'https', 'mailto', 'tel'],
							}),
					}),
				],
			},
		],
	},
});

const imagenBloqueMember = defineArrayMember({
	name: 'imagenBloque',
	type: 'object',
	title: '🖼️ Imagen con pie de foto',
	fields: [
		defineField({
			name: 'imagen',
			type: 'image',
			title: 'Foto',
			options: { hotspot: true },
			validation: (Rule) => Rule.required().error('Sube una foto para este bloque.'),
		}),
		defineField({
			name: 'alt',
			type: 'string',
			title: 'Descripción de la foto (texto alternativo)',
			description: 'Describe brevemente qué se ve en la foto para accesibilidad y Google.',
			validation: (Rule) => Rule.warning('Recomendado: agrega una descripción corta de la foto.'),
		}),
		defineField({
			name: 'pie',
			type: 'string',
			title: 'Pie de foto (opcional)',
			description: 'Texto pequeño visible debajo de la imagen (p. ej. créditos o contexto).',
		}),
		defineField({
			name: 'ancho',
			type: 'string',
			title: 'Ancho en pantalla',
			initialValue: 'normal',
			options: {
				layout: 'radio',
				direction: 'horizontal',
				list: [
					{ title: 'Normal (columna de lectura)', value: 'normal' },
					{ title: 'Amplio (destacada)', value: 'amplio' },
				],
			},
		}),
	],
	preview: {
		select: { media: 'imagen', pie: 'pie', alt: 'alt' },
		prepare({ media, pie, alt }) {
			return {
				title: pie || alt || 'Imagen sin descripción',
				subtitle: '🖼️ Imagen en el cuerpo',
				media,
			};
		},
	},
});

const preguntaRespuestaMember = defineArrayMember({
	name: 'preguntaRespuesta',
	type: 'object',
	title: '🎙️ Pregunta y Respuesta (Entrevista)',
	description: 'Ideal para formato Entrevista: muestra automáticamente el círculo "P" y sangra la respuesta.',
	fields: [
		defineField({
			name: 'pregunta',
			type: 'string',
			title: 'Pregunta',
			validation: (Rule) => Rule.required().error('Escribe la pregunta.'),
		}),
		defineField({
			name: 'respuesta',
			type: 'text',
			title: 'Respuesta',
			rows: 4,
			description: 'Puedes separar párrafos con una línea en blanco.',
			validation: (Rule) => Rule.required().error('Escribe la respuesta.'),
		}),
	],
	preview: {
		select: { title: 'pregunta', subtitle: 'respuesta' },
		prepare({ title, subtitle }) {
			return {
				title: title ? `P: ${title}` : 'Pregunta sin escribir',
				subtitle: subtitle || '🎙️ Bloque de entrevista',
			};
		},
	},
});

const citaDestacadaMember = defineArrayMember({
	name: 'citaDestacada',
	type: 'object',
	title: '💬 Cita destacada',
	fields: [
		defineField({
			name: 'texto',
			type: 'text',
			title: 'Frase / Cita',
			rows: 3,
			validation: (Rule) => Rule.required().error('Escribe el texto de la cita.'),
		}),
		defineField({
			name: 'autor',
			type: 'string',
			title: 'Quién lo dijo (opcional)',
		}),
		defineField({
			name: 'cargo',
			type: 'string',
			title: 'Cargo o rol (opcional)',
			description: 'Ej. Directora de LEAD UPN Trujillo',
		}),
	],
	preview: {
		select: { title: 'texto', autor: 'autor' },
		prepare({ title, autor }) {
			return {
				title: title ? `“${title}”` : 'Cita vacía',
				subtitle: autor ? `💬 — ${autor}` : '💬 Cita destacada',
			};
		},
	},
});

const avisoMember = defineArrayMember({
	name: 'aviso',
	type: 'object',
	title: '📌 Aviso / Recuadro destacado',
	fields: [
		defineField({
			name: 'tono',
			type: 'string',
			title: 'Estilo visual',
			initialValue: 'info',
			options: {
				layout: 'radio',
				list: [
					{ title: 'Lavanda (informativo)', value: 'info' },
					{ title: 'Marino LEAD (muy destacado)', value: 'destacado' },
					{ title: 'Amarillo (alerta / fecha importante)', value: 'alerta' },
					{ title: 'Verde (tip / recomendación)', value: 'tip' },
				],
			},
		}),
		defineField({
			name: 'icono',
			type: 'string',
			title: 'Emoji (opcional)',
			initialValue: '📌',
		}),
		defineField({
			name: 'titulo',
			type: 'string',
			title: 'Título breve (opcional)',
		}),
		defineField({
			name: 'texto',
			type: 'text',
			title: 'Mensaje',
			rows: 3,
			validation: (Rule) => Rule.required().error('Escribe el contenido del aviso.'),
		}),
	],
	preview: {
		select: { icono: 'icono', titulo: 'titulo', texto: 'texto' },
		prepare({ icono, titulo, texto }) {
			return {
				title: `${icono ? `${icono} ` : ''}${titulo || texto || 'Aviso'}`,
				subtitle: titulo ? texto : '📌 Aviso destacado',
			};
		},
	},
});

const cifraBloqueMember = defineArrayMember({
	name: 'cifraBloque',
	type: 'object',
	title: '📊 Bloque de cifras',
	description: 'Destaca de 1 a 4 datos impactantes dentro de cualquier noticia.',
	fields: [
		defineField({
			name: 'items',
			type: 'array',
			title: 'Cifras',
			validation: (Rule) => Rule.min(1).max(4).error('Agrega entre 1 y 4 cifras.'),
			of: [
				defineArrayMember({
					type: 'object',
					fields: [
						defineField({
							name: 'valor',
							type: 'string',
							title: 'Número / dato',
							description: 'Ej. 350+, 1er lugar, 98%',
							validation: (Rule) => Rule.required(),
						}),
						defineField({
							name: 'etiqueta',
							type: 'string',
							title: 'Qué representa',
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
	],
	preview: {
		select: { items: 'items' },
		prepare({ items }: { items?: Array<{ valor?: string; etiqueta?: string }> }) {
			const resumen = (items ?? []).map((i) => `${i.valor ?? ''} ${i.etiqueta ?? ''}`.trim()).join(' · ');
			return {
				title: resumen || 'Bloque de cifras vacío',
				subtitle: '📊 Cifras destacadas',
			};
		},
	},
});

const desplegableMember = defineArrayMember({
	name: 'desplegable',
	type: 'object',
	title: '📂 Desplegable / Pregunta frecuente',
	fields: [
		defineField({
			name: 'titulo',
			type: 'string',
			title: 'Título visible (el lector hace clic aquí)',
			validation: (Rule) => Rule.required(),
		}),
		defineField({
			name: 'contenido',
			type: 'text',
			title: 'Contenido oculto al abrir',
			rows: 4,
			validation: (Rule) => Rule.required(),
		}),
	],
	preview: {
		select: { title: 'titulo', subtitle: 'contenido' },
		prepare({ title, subtitle }) {
			return {
				title: `📂 ${title || 'Desplegable'}`,
				subtitle,
			};
		},
	},
});

const botonBloqueMember = defineArrayMember({
	name: 'botonBloque',
	type: 'object',
	title: '🔗 Botón / Enlace destacado',
	fields: [
		defineField({
			name: 'texto',
			type: 'string',
			title: 'Texto del botón',
			description: 'Ej. Descargar bases, Ver fotos en Drive, Inscribirme',
			validation: (Rule) => Rule.required(),
		}),
		defineField({
			name: 'url',
			type: 'url',
			title: 'Enlace (URL)',
			validation: (Rule) => Rule.required().uri({ scheme: ['http', 'https'] }),
		}),
		defineField({
			name: 'estilo',
			type: 'string',
			title: 'Estilo',
			initialValue: 'primario',
			options: {
				layout: 'radio',
				direction: 'horizontal',
				list: [
					{ title: 'Degradado LEAD (principal)', value: 'primario' },
					{ title: 'Borde marino (secundario)', value: 'borde' },
				],
			},
		}),
	],
	preview: {
		select: { title: 'texto', subtitle: 'url' },
		prepare({ title, subtitle }) {
			return { title: `🔗 ${title || 'Botón'}`, subtitle };
		},
	},
});

const tablaSimpleMember = defineArrayMember({
	name: 'tablaSimple',
	type: 'object',
	title: '📋 Tabla simple',
	fields: [
		defineField({
			name: 'tieneEncabezado',
			type: 'boolean',
			title: 'La primera fila es encabezado',
			initialValue: true,
		}),
		defineField({
			name: 'filas',
			type: 'array',
			title: 'Filas',
			of: [
				defineArrayMember({
					type: 'object',
					name: 'fila',
					title: 'Fila',
					fields: [
						defineField({
							name: 'celdas',
							type: 'array',
							title: 'Celdas (columnas de esta fila)',
							of: [{ type: 'string' }],
						}),
					],
					preview: {
						select: { celdas: 'celdas' },
						prepare({ celdas }: { celdas?: string[] }) {
							return { title: (celdas ?? []).join(' | ') || 'Fila vacía' };
						},
					},
				}),
			],
		}),
	],
	preview: {
		select: { filas: 'filas' },
		prepare({ filas }: { filas?: unknown[] }) {
			return {
				title: `📋 Tabla (${filas?.length ?? 0} filas)`,
			};
		},
	},
});

const separadorMember = defineArrayMember({
	name: 'separador',
	type: 'object',
	title: '➖ Línea separadora',
	fields: [
		defineField({
			name: 'estilo',
			type: 'string',
			title: 'Tipo',
			initialValue: 'linea',
			readOnly: true,
			hidden: true,
		}),
	],
	preview: {
		prepare() {
			return { title: '────────── Separador ──────────' };
		},
	},
});

const codigoMember = defineArrayMember({
	name: 'codigo',
	type: 'object',
	title: '💻 Bloque de código',
	fields: [
		defineField({
			name: 'lenguaje',
			type: 'string',
			title: 'Lenguaje',
			initialValue: 'text',
			options: {
				list: [
					{ title: 'Texto plano', value: 'text' },
					{ title: 'JavaScript / TypeScript', value: 'ts' },
					{ title: 'Python', value: 'python' },
					{ title: 'HTML', value: 'html' },
					{ title: 'CSS', value: 'css' },
					{ title: 'Bash / Terminal', value: 'bash' },
					{ title: 'JSON', value: 'json' },
				],
			},
		}),
		defineField({
			name: 'codigo',
			type: 'text',
			title: 'Código',
			rows: 6,
			validation: (Rule) => Rule.required(),
		}),
	],
	preview: {
		select: { lenguaje: 'lenguaje', codigo: 'codigo' },
		prepare({ lenguaje, codigo }) {
			return {
				title: `💻 Código (${lenguaje || 'text'})`,
				subtitle: String(codigo ?? '').slice(0, 60),
			};
		},
	},
});

export const editorialBodyMembers = [
	richBlockMember,
	imagenBloqueMember,
	preguntaRespuestaMember,
	citaDestacadaMember,
	cifraBloqueMember,
	avisoMember,
	desplegableMember,
	botonBloqueMember,
	tablaSimpleMember,
	separadorMember,
	codigoMember,
];

export const simpleBodyMembers = [
	richBlockMember,
	imagenBloqueMember,
	citaDestacadaMember,
	avisoMember,
	desplegableMember,
	separadorMember,
];
