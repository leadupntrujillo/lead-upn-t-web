import { defineField, defineType } from 'sanity';

export const cifraType = defineType({
	name: 'cifra',
	title: 'Cifra de impacto',
	type: 'document',
	fields: [
		defineField({
			name: 'nombre',
			title: 'Nombre de la métrica',
			type: 'string',
			description: 'Ej. Estudiantes impactados, Eventos realizados, Proyectos activos',
			validation: (Rule) => Rule.required().error('Escribe qué mide esta cifra.'),
		}),
		defineField({
			name: 'valor',
			title: 'Valor numérico',
			type: 'number',
			description: 'Solo el número (la web anima el contador de 0 hasta este valor).',
			validation: (Rule) => Rule.required().error('Ingresa un número válido.'),
		}),
		defineField({
			name: 'prefijo',
			title: 'Prefijo (opcional)',
			type: 'string',
			description: 'Texto antes del número, ej. "+"',
		}),
		defineField({
			name: 'sufijo',
			title: 'Sufijo (opcional)',
			type: 'string',
			description: 'Texto después del número, ej. "+", "%", "K"',
		}),
		defineField({
			name: 'descripcion',
			title: 'Descripción corta (opcional)',
			type: 'string',
			description: 'Aclaración breve debajo del nombre.',
		}),
		defineField({
			name: 'actualizadoAl',
			title: 'Actualizado al (opcional)',
			type: 'date',
		}),
		defineField({
			name: 'mostrarEnWeb',
			title: 'Mostrar en la portada',
			type: 'boolean',
			initialValue: true,
		}),
		defineField({
			name: 'orden',
			title: 'Orden',
			type: 'number',
			initialValue: 1,
		}),
	],
	orderings: [{ title: 'Orden', name: 'ordenAsc', by: [{ field: 'orden', direction: 'asc' }] }],
	preview: {
		select: {
			nombre: 'nombre',
			valor: 'valor',
			prefijo: 'prefijo',
			sufijo: 'sufijo',
			mostrar: 'mostrarEnWeb',
		},
		prepare({ nombre, valor, prefijo, sufijo, mostrar }) {
			const num = valor !== undefined && valor !== null ? `${prefijo || ''}${valor}${sufijo || ''}` : '—';
			return {
				title: `${num} · ${nombre || 'Sin nombre'}`,
				subtitle: mostrar ? '🟢 Visible en portada' : '⏸️ Oculta',
			};
		},
	},
});
