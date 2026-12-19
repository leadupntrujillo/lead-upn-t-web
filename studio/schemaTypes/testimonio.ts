import { defineField, defineType } from 'sanity';

export const testimonioType = defineType({
	name: 'testimonio',
	title: 'Testimonio',
	type: 'document',
	fields: [
		defineField({
			name: 'nombre',
			title: 'Nombre de la persona',
			type: 'string',
			validation: (Rule) => Rule.required().error('Escribe el nombre.'),
		}),
		defineField({
			name: 'rol',
			title: 'Rol en LEAD (opcional)',
			type: 'string',
			description: 'Ej. Excoordinadora, Miembro activo, Alumni',
		}),
		defineField({
			name: 'carrera',
			title: 'Carrera',
			type: 'string',
			description: 'Ej. Ingeniería de Sistemas Computacionales',
		}),
		defineField({
			name: 'ciclo',
			title: 'Ciclo o promoción',
			type: 'string',
			description: 'Ej. 8.° ciclo, Egresada 2025',
		}),
		defineField({
			name: 'frase',
			title: 'Frase destacada (resumen de impacto)',
			type: 'string',
			description: 'Una frase corta que resuma el testimonio.',
		}),
		defineField({
			name: 'testimonio',
			title: 'Testimonio completo',
			type: 'text',
			rows: 4,
			validation: (Rule) => Rule.required().error('Escribe el testimonio.'),
		}),
		defineField({
			name: 'habilidades',
			title: 'Habilidades desarrolladas',
			type: 'array',
			of: [{ type: 'string' }],
			options: { layout: 'tags' },
			description: 'Escribe una habilidad y presiona Enter (ej. Liderazgo, Oratoria, Trabajo en equipo).',
		}),
		defineField({
			name: 'pilar',
			title: 'Pilar relacionado (opcional)',
			type: 'reference',
			to: [{ type: 'pilar' }],
			options: { filter: 'activo == true' },
		}),
		defineField({
			name: 'instagram',
			title: 'Instagram (usuario o URL, opcional)',
			type: 'string',
			description: 'Puedes escribir @usuario o la URL completa.',
		}),
		defineField({
			name: 'autorizaUsoImagen',
			title: '✅ ¿Autoriza uso de su imagen?',
			type: 'boolean',
			description:
				'DOBLE SEGURO DE PRIVACIDAD: Sin permiso explícito, deja este documento en Borrador (no pulses Publicar) y no subas su foto.',
			initialValue: false,
		}),
		defineField({
			name: 'publicarEnWeb',
			title: '🌐 Publicar en la web',
			type: 'boolean',
			description: 'Solo se muestra en la portada si tanto "Autoriza uso de imagen" como "Publicar en la web" están activos.',
			initialValue: false,
		}),
		defineField({
			name: 'foto',
			title: 'Foto',
			type: 'image',
			options: { hotspot: true },
			hidden: ({ document }) => document?.autorizaUsoImagen !== true,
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
			carrera: 'carrera',
			publicar: 'publicarEnWeb',
			autoriza: 'autorizaUsoImagen',
			media: 'foto',
		},
		prepare({ title, carrera, publicar, autoriza, media }) {
			const visible = publicar && autoriza;
			return {
				title: title || 'Testimonio sin nombre',
				subtitle: `${visible ? '🟢 Visible' : '🔒 Oculto (falta permiso o activar)'}${carrera ? ` · ${carrera}` : ''}`,
				media: autoriza ? media : undefined,
			};
		},
	},
});
