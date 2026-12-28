import { defineArrayMember, defineField, defineType } from 'sanity';

export const miembroType = defineType({
	name: 'miembro',
	title: 'Miembro',
	type: 'document',
	fields: [
		defineField({
			name: 'nombre',
			title: 'Nombre completo',
			type: 'string',
			validation: (Rule) => Rule.required().error('Escribe el nombre del miembro.'),
		}),
		defineField({
			name: 'cargo',
			title: 'Cargo',
			type: 'string',
			description: 'Ej. Director de Tecnología, Coordinadora de Marketing',
		}),
		defineField({
			name: 'rol',
			title: 'Rol / Especialidad',
			type: 'string',
			description: 'Ej. Presidente, Vicepresidenta, Coordinador, Miembro',
		}),
		defineField({
			name: 'pilares',
			title: 'Pilares a los que pertenece',
			type: 'array',
			description: 'El primer pilar define en qué grupo aparece en la página /equipo.',
			of: [
				defineArrayMember({
					type: 'reference',
					to: [{ type: 'pilar' }],
					options: { filter: 'activo == true' },
				}),
			],
		}),
		defineField({
			name: 'bio',
			title: 'Biografía corta',
			type: 'text',
			rows: 3,
			description: '1 o 2 líneas sobre su aporte en LEAD.',
		}),
		defineField({
			name: 'autorizaUsoImagen',
			title: '✅ ¿Autoriza uso de su imagen?',
			type: 'boolean',
			description:
				'PRIVACIDAD: Si es NO, nunca subas su foto aquí (el dataset gratuito es público). En la web se mostrarán sus iniciales.',
			initialValue: false,
		}),
		defineField({
			name: 'foto',
			title: 'Foto',
			type: 'image',
			options: { hotspot: true },
			hidden: ({ document }) => document?.autorizaUsoImagen !== true,
			description: 'Formato vertical (4:5) recomendado. Solo subir si la persona dio permiso.',
		}),
		defineField({
			name: 'mostrarEnWeb',
			title: 'Mostrar en la página /equipo',
			type: 'boolean',
			description: 'Aunque esté desactivado, esta persona igual puede figurar como autora de una novedad.',
			initialValue: true,
		}),
		defineField({
			name: 'esLegado',
			title: '🏛️ ¿Es exdirectiva / legado?',
			type: 'boolean',
			description:
				'Actívalo para expresidentas, exvicepresidentas, ex-chiefs o fundadoras. Aparecerán en la sección Legado de /nosotros.',
			initialValue: false,
		}),
		defineField({
			name: 'periodo',
			title: 'Gestión / Periodo',
			type: 'string',
			hidden: ({ document }) => document?.esLegado !== true,
			description: 'Opcional. Ej. Gestión 2024–2025 o Fundadora.',
		}),
		defineField({
			name: 'orden',
			title: 'Orden',
			type: 'number',
			description: 'Número menor aparece primero dentro de su pilar.',
			initialValue: 10,
		}),
		defineField({
			name: 'instagram',
			title: 'Instagram (URL completa)',
			type: 'url',
			description: 'Ej. https://www.instagram.com/usuario/',
			validation: (Rule) => Rule.uri({ scheme: ['http', 'https'] }),
		}),
		defineField({
			name: 'linkedin',
			title: 'LinkedIn (URL completa)',
			type: 'url',
			description: 'Ej. https://www.linkedin.com/in/usuario/',
			validation: (Rule) => Rule.uri({ scheme: ['http', 'https'] }),
		}),
		defineField({
			name: 'web',
			title: 'Web personal o portafolio',
			type: 'url',
			validation: (Rule) => Rule.uri({ scheme: ['http', 'https'] }),
		}),
	],
	orderings: [
		{ title: 'Orden', name: 'ordenAsc', by: [{ field: 'orden', direction: 'asc' }] },
		{ title: 'Nombre (A–Z)', name: 'nombreAsc', by: [{ field: 'nombre', direction: 'asc' }] },
	],
	preview: {
		select: {
			title: 'nombre',
			cargo: 'cargo',
			mostrar: 'mostrarEnWeb',
			esLegado: 'esLegado',
			autoriza: 'autorizaUsoImagen',
			media: 'foto',
		},
		prepare({ title, cargo, mostrar, esLegado, autoriza, media }) {
			const estado = !mostrar ? '✍️ Solo autor' : esLegado ? '🏛️ Legado' : '👁️ En /equipo';
			return {
				title: title || 'Miembro sin nombre',
				subtitle: `${cargo || 'Sin cargo'} · ${estado}`,
				media: autoriza ? media : undefined,
			};
		},
	},
});
