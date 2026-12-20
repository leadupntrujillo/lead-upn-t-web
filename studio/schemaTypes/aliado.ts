import { defineField, defineType } from 'sanity';

export const aliadoType = defineType({
	name: 'aliado',
	title: 'Aliado',
	type: 'document',
	fields: [
		defineField({
			name: 'nombre',
			title: 'Nombre de la organización',
			type: 'string',
			validation: (Rule) => Rule.required().error('Escribe el nombre del aliado.'),
		}),
		defineField({
			name: 'logo',
			title: 'Logo',
			type: 'image',
			description: 'Idealmente PNG o SVG con fondo transparente.',
			options: { hotspot: false },
			validation: (Rule) => Rule.warning('Recomendado: sube el logo (si no tiene, se mostrarán sus iniciales).'),
		}),
		defineField({
			name: 'tipo',
			title: 'Tipo de aliado',
			type: 'string',
			description: 'Ej. Empresa, Universidad, Comunidad, ONG, Auspiciador',
		}),
		defineField({
			name: 'sitioWeb',
			title: 'Sitio web o red oficial (opcional)',
			type: 'url',
			validation: (Rule) => Rule.uri({ scheme: ['http', 'https'] }),
		}),
		defineField({
			name: 'descripcion',
			title: 'Descripción breve (opcional)',
			type: 'text',
			rows: 2,
		}),
		defineField({
			name: 'pilar',
			title: 'Pilar con el que colabora (opcional)',
			type: 'reference',
			to: [{ type: 'pilar' }],
			options: { filter: 'activo == true' },
		}),
		defineField({
			name: 'mostrarEnWeb',
			title: 'Mostrar en la web',
			type: 'boolean',
			initialValue: true,
		}),
		defineField({
			name: 'orden',
			title: 'Orden',
			type: 'number',
			initialValue: 10,
		}),
	],
	orderings: [{ title: 'Orden', name: 'ordenAsc', by: [{ field: 'orden', direction: 'asc' }] }],
	preview: {
		select: {
			title: 'nombre',
			tipo: 'tipo',
			mostrar: 'mostrarEnWeb',
			media: 'logo',
		},
		prepare({ title, tipo, mostrar, media }) {
			return {
				title: title || 'Aliado sin nombre',
				subtitle: `${mostrar ? '🟢 Visible' : '⏸️ Oculto'}${tipo ? ` · ${tipo}` : ''}`,
				media,
			};
		},
	},
});
