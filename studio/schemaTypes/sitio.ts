import { defineField, defineType } from 'sanity';
import { simpleBodyMembers } from './blocks';

export const sitioType = defineType({
	name: 'sitio',
	title: 'Configuración del Sitio',
	type: 'document',
	groups: [
		{ name: 'identidad', title: '🏛️ Identidad', default: true },
		{ name: 'historia', title: '📖 Historia (Nosotros)' },
		{ name: 'contacto', title: '📱 Redes y Contacto' },
		{ name: 'unete', title: '🚀 Botón Únete' },
	],
	fields: [
		defineField({
			name: 'nombre',
			title: 'Nombre de la organización',
			type: 'string',
			group: 'identidad',
			initialValue: 'LEAD UPN Trujillo',
			validation: (Rule) => Rule.required(),
		}),
		defineField({
			name: 'descripcion',
			title: 'Descripción corta (portada y Google)',
			type: 'text',
			rows: 3,
			group: 'identidad',
			description: 'Aparece en el hero de inicio y como descripción en buscadores (ideal 120–160 caracteres).',
		}),
		defineField({
			name: 'mision',
			title: 'Misión',
			type: 'text',
			rows: 4,
			group: 'identidad',
		}),
		defineField({
			name: 'vision',
			title: 'Visión',
			type: 'text',
			rows: 4,
			group: 'identidad',
		}),
		defineField({
			name: 'historia',
			title: 'Nuestra historia (texto de la página /nosotros)',
			type: 'array',
			group: 'historia',
			description: 'Este texto se muestra en la sección "Nuestra historia" de la página Nosotros.',
			of: simpleBodyMembers,
		}),
		defineField({
			name: 'correo',
			title: 'Correo público de contacto',
			type: 'string',
			group: 'contacto',
			validation: (Rule) => Rule.email().warning('Verifica el formato del correo.'),
		}),
		defineField({
			name: 'redes',
			title: 'Redes sociales',
			type: 'object',
			group: 'contacto',
			fields: [
				defineField({ name: 'instagram', title: 'Instagram (URL)', type: 'url' }),
				defineField({ name: 'linkedin', title: 'LinkedIn (URL)', type: 'url' }),
				defineField({ name: 'tiktok', title: 'TikTok (URL)', type: 'url' }),
				defineField({ name: 'facebook', title: 'Facebook (URL)', type: 'url' }),
				defineField({
					name: 'whatsapp',
					title: 'WhatsApp (URL, ej. https://wa.me/51...)',
					type: 'url',
				}),
			],
		}),
		defineField({
			name: 'unete',
			title: 'Llamado a la acción "Únete"',
			type: 'object',
			group: 'unete',
			fields: [
				defineField({
					name: 'url',
					title: 'Link de Únete / Postulación',
					type: 'url',
					description: 'Si queda vacío, el botón lleva automáticamente al Instagram de LEAD.',
				}),
				defineField({
					name: 'texto',
					title: 'Texto motivacional de la sección Únete',
					type: 'text',
					rows: 2,
				}),
			],
		}),
	],
	preview: {
		select: { title: 'nombre' },
		prepare({ title }) {
			return {
				title: title || 'Configuración del Sitio',
				subtitle: '⚙️ Documento único global (misión, visión, redes, historia)',
			};
		},
	},
});
