import { defineField, defineType } from 'sanity';

const COLORES_PILAR = [
	{ title: '🔵 Azul', value: 'azul' },
	{ title: '🟠 Naranja', value: 'naranja' },
	{ title: '🟢 Verde', value: 'verde' },
	{ title: '🟣 Morado', value: 'morado' },
	{ title: '🩷 Rosado', value: 'rosado' },
	{ title: '🔴 Rojo', value: 'rojo' },
	{ title: '🟡 Amarillo', value: 'amarillo' },
	{ title: '🟤 Marrón', value: 'marron' },
	{ title: '⚪ Gris', value: 'gris' },
];

function slugifyEs(input: string): string {
	return input
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '')
		.slice(0, 60);
}

export const pilarType = defineType({
	name: 'pilar',
	title: 'Pilar',
	type: 'document',
	fields: [
		defineField({
			name: 'nombre',
			title: 'Nombre del pilar',
			type: 'string',
			validation: (Rule) => Rule.required().error('El pilar necesita un nombre.'),
		}),
		defineField({
			name: 'slug',
			title: 'URL (slug)',
			type: 'slug',
			description: 'Se usa en /pilares/<slug>. Haz clic en "Generar" tras escribir el nombre.',
			options: {
				source: 'nombre',
				slugify: slugifyEs,
			},
			validation: (Rule) => Rule.required().error('Genera la URL del pilar.'),
		}),
		defineField({
			name: 'descripcion',
			title: 'Descripción',
			type: 'text',
			rows: 3,
			description: 'Explica brevemente la misión de este pilar.',
		}),
		defineField({
			name: 'imagen',
			title: 'Imagen del pilar',
			type: 'image',
			options: { hotspot: true },
			fields: [
				defineField({
					name: 'alt',
					type: 'string',
					title: 'Texto alternativo',
				}),
			],
		}),
		defineField({
			name: 'color',
			title: 'Color identificador',
			type: 'string',
			description: 'Se muestra solo como un punto pequeño junto al nombre del pilar.',
			options: { list: COLORES_PILAR },
			initialValue: 'morado',
		}),
		defineField({
			name: 'orden',
			title: 'Orden en la web',
			type: 'number',
			description: 'Número menor aparece primero (ej. 1, 2, 3, 4).',
			initialValue: 1,
		}),
		defineField({
			name: 'correo',
			title: 'Correo público del pilar (opcional)',
			type: 'string',
			description: 'Solo correo institucional/público (visible en la web).',
			validation: (Rule) => Rule.email().warning('Parece que no es un correo válido.'),
		}),
		defineField({
			name: 'activo',
			title: 'Pilar activo',
			type: 'boolean',
			description: 'Desactiva para ocultar este pilar en la web sin borrarlo.',
			initialValue: true,
		}),
	],
	orderings: [
		{ title: 'Orden en la web', name: 'ordenAsc', by: [{ field: 'orden', direction: 'asc' }] },
		{ title: 'Nombre (A–Z)', name: 'nombreAsc', by: [{ field: 'nombre', direction: 'asc' }] },
	],
	preview: {
		select: {
			title: 'nombre',
			orden: 'orden',
			activo: 'activo',
			media: 'imagen',
		},
		prepare({ title, orden, activo, media }) {
			return {
				title: title || 'Pilar sin nombre',
				subtitle: `${activo === false ? '⏸️ Inactivo' : '🟢 Activo'} · Orden ${orden ?? '—'}`,
				media,
			};
		},
	},
});
