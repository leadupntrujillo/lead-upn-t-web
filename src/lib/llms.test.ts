import { describe, expect, it } from 'vitest';
import { generarLlmsFullTxt, generarLlmsTxt, htmlAMarkdown, type LlmsInput } from './llms';

const muestra: LlmsInput = {
	sitio: {
		nombre: 'LEAD UPN Trujillo',
		mision: 'Formar estudiantes líderes con propósito.',
		vision: 'Ser la comunidad estudiantil referente del norte del Perú.',
		descripcion: 'Organización estudiantil en tecnología y emprendimiento.',
		correo: 'leadupntrujillo@gmail.com',
		redes: {
			instagram: 'https://www.instagram.com/leadupn_trujillo/',
			linkedin: 'https://www.linkedin.com/company/lead-upn-trujillo/',
			tiktok: null,
		},
		unete: { url: 'https://chat.whatsapp.com/ejemplo', texto: 'Únete a nuestra comunidad.' },
		historia: '<h2>Origen</h2><p>Nacimos en <strong>Trujillo</strong> con apoyo de <a href="https://leadamericas.org">LEAD Americas</a>.</p>',
	},
	pilares: [{ slug: 'lead-academia', nombre: 'LEAD Academia', descripcion: 'Formación técnica y liderazgo.' }],
	novedades: [
		{
			slug: 'agrotech-2026',
			titulo: 'AgroTech Challenge 2026',
			formato: 'evento',
			resumen: 'Reto de innovación agrícola en Trujillo.',
			pilar: 'LEAD Academia',
			autor: 'Axel Castro',
			fechaPublicacion: new Date('2026-06-01'),
			fechaEvento: { inicio: new Date('2026-06-20T23:00:00Z'), fin: null, conHora: true },
			modalidad: 'presencial',
			lugar: { nombre: 'UPN San Isidro', direccion: 'Trujillo' },
			boton: { texto: 'Inscríbete', url: 'https://forms.gle/demo' },
			etiquetas: ['STEM', 'Innovación'],
			html: '<p>Participa en el reto.</p><ul><li>Premios</li><li>Mentorías</li></ul>',
		},
	],
	equipo: [
		{
			nombre: 'Axel Castro',
			cargo: 'Presidente',
			rol: 'Coordinación',
			bio: 'Estudiante de Ingeniería.',
			pilares: ['LEAD Academia'],
			instagram: null,
			linkedin: 'https://www.linkedin.com/in/axel/',
			web: null,
		},
		{
			nombre: 'Valeria Paredes',
			cargo: 'Expresidenta',
			rol: null,
			bio: 'Impulsó los primeros proyectos de LEAD en Trujillo.',
			pilares: [],
			instagram: null,
			linkedin: 'https://www.linkedin.com/in/valeria/',
			web: null,
			esLegado: true,
			periodo: '2024–2025',
		},
	],
	cifras: [{ nombre: 'miembros', valor: 120, prefijo: '+', sufijo: '', descripcion: 'Estudiantes activos' }],
	aliados: [{ nombre: 'UPN', tipo: 'Universidad', descripcion: 'Sede Trujillo', sitioWeb: 'https://www.upn.edu.pe' }],
	testimonios: [
		{
			nombre: 'Lucía',
			rol: 'Miembro',
			carrera: 'Ingeniería de Sistemas',
			ciclo: '7.º ciclo',
			frase: 'LEAD cambió mi forma de liderar.',
			testimonio: 'Encontré proyectos reales y comunidad.',
			habilidades: ['Liderazgo', 'Oratoria'],
			pilar: 'LEAD Academia',
		},
	],
};

describe('llms', () => {
	it('convierte HTML a Markdown limpio preservando enlaces, listas y encabezados', () => {
		const md = htmlAMarkdown('<h2>Título</h2><p>Hola <strong>LEAD</strong> &amp; <a href="https://a.pe">web</a>.</p><ul><li>Uno</li></ul>');
		expect(md).toContain('#### Título');
		expect(md).toContain('Hola **LEAD** & [web](https://a.pe).');
		expect(md).toContain('- Uno');
	});

	it('genera llms.txt con encabezado, misión, pilares y enlaces absolutos', () => {
		const txt = generarLlmsTxt(muestra);
		expect(txt).toContain('# LEAD UPN Trujillo');
		expect(txt).toContain('https://leadupntrujillo.com/pilares/lead-academia');
		expect(txt).toContain('https://leadupntrujillo.com/novedades/agrotech-2026');
		expect(txt).toContain('https://leadupntrujillo.com/llms-full.txt');
		expect(txt).toContain('+120 miembros');
	});

	it('genera llms-full.txt con historia, equipo, testimonios y cuerpo completo de novedades', () => {
		const txt = generarLlmsFullTxt(muestra);
		expect(txt).toContain('## Nuestra historia');
		expect(txt).toContain('[LEAD Americas](https://leadamericas.org)');
		expect(txt).toContain('## Equipo público');
		expect(txt).toContain('**Axel Castro**');
		expect(txt).toContain('## Exdirectiva y legado');
		expect(txt).toContain('**Valeria Paredes** (Expresidenta · 2024–2025)');
		expect(txt).toContain('## Testimonios de la comunidad');
		expect(txt).toContain('### AgroTech Challenge 2026');
		expect(txt).toContain('2026-06-20T18:00:00-05:00');
		expect(txt).toContain('- Premios');
	});
});
