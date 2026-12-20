import { describe, expect, it, vi } from 'vitest';
import {
	aliadoSchema,
	cifraSchema,
	miembroSchema,
	novedadSchema,
	pilarSchema,
	sitioSchema,
	testimonioSchema,
} from '../cms/schemas';
import { resolveSanityImage } from './images';
import {
	cleanSanityId,
	mapSanityAliado,
	mapSanityCifra,
	mapSanityMiembro,
	mapSanityNovedad,
	mapSanityPilar,
	mapSanitySitio,
	mapSanityTestimonio,
} from './mappers';
import { renderPortableText } from './portableText';
import type { SanityImageValue, SanityNovedadRaw } from './queries';

const sampleImage: SanityImageValue = {
	_type: 'image',
	alt: 'Estudiantes en el taller',
	asset: {
		_id: 'image-Tb9Ew8CXIwaY6R1kjMvI0uRR-2000x1125-jpg',
		url: 'https://cdn.sanity.io/images/g45rwqx9/production/Tb9Ew8CXIwaY6R1kjMvI0uRR-2000x1125.jpg',
		mimeType: 'image/jpeg',
		metadata: { dimensions: { width: 2000, height: 1125, aspectRatio: 16 / 9 } },
	},
};

const sampleSvg: SanityImageValue = {
	_type: 'image',
	alt: 'Logo aliado',
	asset: {
		_id: 'image-abc123-400x120-svg',
		url: 'https://cdn.sanity.io/images/g45rwqx9/production/abc123-400x120.svg',
		mimeType: 'image/svg+xml',
		metadata: { dimensions: { width: 400, height: 120 } },
	},
};

const ptParagraph = (text: string) => ({
	_type: 'block',
	_key: 'b1',
	style: 'normal',
	markDefs: [],
	children: [{ _type: 'span', _key: 's1', text, marks: [] }],
});

describe('resolveSanityImage', () => {
	it('genera src (960w) y srcset responsivo para imágenes raster con _id válido', () => {
		const ref = resolveSanityImage(sampleImage, 'Fallback', { projectId: 'g45rwqx9', dataset: 'production' });
		expect(ref).not.toBeNull();
		expect(ref!.alt).toBe('Estudiantes en el taller');
		expect(ref!.width).toBe(1600);
		expect(ref!.height).toBe(900);
		expect(ref!.src).toContain('cdn.sanity.io/images/g45rwqx9/production/');
		expect(ref!.src).toContain('w=960');
		expect(ref!.srcset).toContain('480w');
		expect(ref!.srcset).toContain('960w');
		expect(ref!.srcset).toContain('1600w');
	});

	it('respeta SVG sin añadir parámetros de redimensionado', () => {
		const ref = resolveSanityImage(sampleSvg, 'Aliado');
		expect(ref).toEqual({
			src: sampleSvg.asset!.url,
			alt: 'Logo aliado',
			width: 400,
			height: 120,
			srcset: '',
		});
	});

	it('calcula dimensiones recortadas cuando existe crop', () => {
		const cropped: SanityImageValue = {
			...sampleImage,
			crop: { top: 0, bottom: 0.5, left: 0, right: 0 },
		};
		const ref = resolveSanityImage(cropped, 'Recortada');
		expect(ref!.width).toBe(1600);
		expect(ref!.height).toBe(450);
	});
});

describe('renderPortableText', () => {
	it('convierte párrafos, encabezados con id, enlaces seguros y bloquea javascript:', () => {
		const html = renderPortableText([
			{
				_type: 'block',
				_key: 'h',
				style: 'h2',
				markDefs: [],
				children: [{ _type: 'span', _key: 's1', text: '¿Cómo participar?', marks: [] }],
			},
			{
				_type: 'block',
				_key: 'p',
				style: 'normal',
				markDefs: [
					{ _key: 'l1', _type: 'link', href: 'https://leadupntrujillo.com/contacto' },
					{ _key: 'l2', _type: 'link', href: 'javascript:alert(1)' },
				],
				children: [
					{ _type: 'span', _key: 's1', text: 'Escríbenos ', marks: [] },
					{ _type: 'span', _key: 's2', text: 'aquí', marks: ['l1', 'strong'] },
					{ _type: 'span', _key: 's3', text: ' y ', marks: [] },
					{ _type: 'span', _key: 's4', text: 'malicioso', marks: ['l2'] },
				],
			},
		]);
		expect(html).toContain('<h2 id="como-participar">¿Cómo participar?</h2>');
		expect(html).toContain('<a href="https://leadupntrujillo.com/contacto" rel="noopener noreferrer"><strong>aquí</strong></a>');
		expect(html).not.toContain('javascript:');
		expect(html).toContain('malicioso');
	});

	it('renderiza todos los bloques LEGO escapando HTML peligroso', () => {
		const html = renderPortableText([
			{ _type: 'aviso', _key: 'a1', icono: '📌', tono: 'destacado', titulo: 'Ojo <script>', texto: 'Cupos limitados' },
			{ _type: 'citaDestacada', _key: 'c1', texto: 'Liderar es servir', autor: 'Ana', cargo: 'Directora' },
			{
				_type: 'cifraBloque',
				_key: 'cf1',
				items: [
					{ valor: '120+', etiqueta: 'Asistentes' },
					{ valor: '4', etiqueta: 'Pilares' },
				],
			},
			{ _type: 'desplegable', _key: 'd1', titulo: '¿Tiene costo?', contenido: 'Es 100% gratuito.' },
			{ _type: 'botonBloque', _key: 'bt1', texto: 'Inscribirme', url: 'https://forms.gle/abc', estilo: 'primario' },
			{ _type: 'preguntaRespuesta', _key: 'pr1', pregunta: '¿Cómo empezaste?', respuesta: 'En 2024.' },
			{ _type: 'separador', _key: 'sp1' },
			{ _type: 'codigo', _key: 'cd1', lenguaje: 'ts', codigo: 'const x = 1 < 2;' },
			{
				_type: 'tablaSimple',
				_key: 'tb1',
				tieneEncabezado: true,
				filas: [{ celdas: ['Hora', 'Actividad'] }, { celdas: ['6pm', 'Bienvenida'] }],
			},
		]);

		expect(html).toContain('callout--destacado');
		expect(html).toContain('Ojo &lt;script&gt;');
		expect(html).toContain('cita-lego');
		expect(html).toContain('— Ana<span>, Directora</span>');
		expect(html).toContain('cifras-lego');
		expect(html).toContain('<strong>120+</strong><span>Asistentes</span>');
		expect(html).toContain('<details><summary>¿Tiene costo?</summary><p>Es 100% gratuito.</p></details>');
		expect(html).toContain('href="https://forms.gle/abc"');
		expect(html).toContain('<h4 id="como-empezaste">¿Cómo empezaste?</h4><p>En 2024.</p>');
		expect(html).toContain('<hr>');
		expect(html).toContain('<code class="language-ts">const x = 1 &lt; 2;</code>');
		expect(html).toContain('<th>Hora</th><th>Actividad</th>');
		expect(html).toContain('<td>6pm</td><td>Bienvenida</td>');
	});
});

describe('mappers de Sanity', () => {
	const baseDeps = () => ({
		imageOpts: { projectId: 'g45rwqx9', dataset: 'production' },
		warn: vi.fn(),
	});

	it('mapea una novedad completa con slug único, cifrasDestacadas y slugsAnteriores', () => {
		const warn = vi.fn();
		const usedSlugs = new Set<string>(['taller-ia']);
		const raw: SanityNovedadRaw = {
			_id: 'nov-1',
			_updatedAt: '2026-12-15T12:00:00Z',
			titulo: 'Taller IA',
			slug: 'taller-ia',
			formato: 'logros',
			resumen: 'Resultados del primer taller de inteligencia artificial.',
			imagen: sampleImage,
			creditos: 'Foto: Prensa LEAD',
			fechaPublicacion: '2026-12-10',
			etiquetas: ['IA', 'Tecnología'],
			destacado: 'portada',
			pilarId: 'pilar-learn',
			autorId: 'miembro-ana',
			slugsAnteriores: ['viejo-taller', '/novedades/taller-ia-2'],
			cifrasDestacadas: [{ valor: '150+', etiqueta: 'estudiantes' }],
			cuerpo: [ptParagraph('Gran jornada con estudiantes de Trujillo.')],
		};

		const mapped = mapSanityNovedad(raw, {
			preview: false,
			hoyLima: '2026-12-19',
			pilarIds: new Set(['pilar-learn']),
			miembroIds: new Set(['miembro-ana']),
			usedSlugs,
			warn,
		});

		expect(mapped).not.toBeNull();
		const parsed = novedadSchema.parse(mapped!.data);
		expect(parsed.slug).toBe('taller-ia-2');
		expect(parsed.estado).toBe('publicado');
		expect(parsed.cifrasDestacadas).toEqual([{ valor: '150+', etiqueta: 'estudiantes' }]);
		expect(parsed.slugsAnteriores).toEqual(['viejo-taller']);
		expect(parsed.pilar).toBe('pilar-learn');
		expect(parsed.autor).toBe('miembro-ana');
		expect(mapped!.html).toContain('Gran jornada');
	});

	it('oculta novedades programadas a fecha futura en producción, pero las incluye en preview', () => {
		const raw: SanityNovedadRaw = {
			_id: 'drafts.nov-futura',
			titulo: 'Lanzamiento 2027',
			formato: 'anuncio',
			estadoEditorial: 'en-revision',
			resumen: 'Muy pronto anunciaremos novedades.',
			fechaPublicacion: '2027-01-10',
			pilarId: 'p1',
			cuerpo: [ptParagraph('Detalles próximamente.')],
		};
		const common = {
			hoyLima: '2026-12-19',
			pilarIds: new Set(['p1']),
			miembroIds: new Set<string>(),
			warn: vi.fn(),
		};

		expect(mapSanityNovedad(raw, { ...common, preview: false, usedSlugs: new Set() })).toBeNull();

		const inPreview = mapSanityNovedad(raw, { ...common, preview: true, usedSlugs: new Set() });
		expect(inPreview).not.toBeNull();
		expect(inPreview!.data.estado).toBe('en-revision');
		expect(inPreview!.data.notionId).toBe('nov-futura');
	});

	it('aplica reglas de privacidad en Miembros y Testimonios', () => {
		const deps = baseDeps();
		const pilares = new Set(['p1']);

		const miembroSinPermiso = mapSanityMiembro(
			{ _id: 'm1', nombre: 'Carlos', autorizaUsoImagen: false, foto: sampleImage, pilarIds: ['p1'], mostrarEnWeb: true },
			pilares,
			deps,
		);
		expect(miembroSchema.parse(miembroSinPermiso!.data).foto).toBeNull();

		const miembroConPermiso = mapSanityMiembro(
			{ _id: 'm2', nombre: 'Ana', autorizaUsoImagen: true, foto: sampleImage, pilarIds: ['p1'], mostrarEnWeb: true },
			pilares,
			deps,
		);
		expect(miembroSchema.parse(miembroConPermiso!.data).foto).not.toBeNull();

		expect(
			mapSanityTestimonio(
				{ _id: 't1', nombre: 'Luis', testimonio: 'Gran comunidad', publicarEnWeb: true, autorizaUsoImagen: false },
				pilares,
				deps,
			),
		).toBeNull();

		const testOk = mapSanityTestimonio(
			{
				_id: 't2',
				nombre: 'Lucía',
				testimonio: 'Aprendí muchísimo',
				publicarEnWeb: true,
				autorizaUsoImagen: true,
				instagram: '@lucia.dev',
				pilarId: 'p1',
			},
			pilares,
			deps,
		);
		expect(testimonioSchema.parse(testOk!.data).instagram).toBe('lucia.dev');
	});

	it('mapea Pilares, Aliados, Cifras y Sitio', () => {
		const deps = baseDeps();
		const pilares = new Set(['p1']);

		const pilar = mapSanityPilar({ _id: 'p1', nombre: 'Learn', color: 'Morado', orden: 1, activo: true }, deps);
		expect(pilarSchema.parse(pilar!.data)).toMatchObject({ slug: 'learn', color: 'morado', orden: 1 });

		const aliado = mapSanityAliado(
			{ _id: 'a1', nombre: 'UPN', logo: sampleSvg, sitioWeb: 'https://www.upn.edu.pe', mostrarEnWeb: true, pilarId: 'p1' },
			pilares,
			deps,
		);
		expect(aliadoSchema.parse(aliado!.data)).toMatchObject({ nombre: 'UPN', pilar: 'p1' });

		const cifra = mapSanityCifra(
			{ _id: 'c1', nombre: 'Estudiantes', valor: 350, prefijo: '+', sufijo: '', mostrarEnWeb: true, orden: 1 },
			deps,
		);
		expect(cifraSchema.parse(cifra!.data)).toMatchObject({ valor: 350, prefijo: '+' });

		const sitio = mapSanitySitio(
			{
				_id: 'sitio',
				nombre: 'LEAD UPN Trujillo',
				mision: 'Formar líderes',
				vision: 'Transformar Trujillo',
				descripcion: 'Comunidad estudiantil',
				redes: { instagram: 'https://instagram.com/leadupn_trujillo' },
				historia: [ptParagraph('Nacimos en Trujillo.')],
			},
			deps,
		);
		expect(sitioSchema.parse(sitio.data).nombre).toBe('LEAD UPN Trujillo');
		expect(sitio.html).toContain('Nacimos en Trujillo.');
		expect(cleanSanityId('drafts.abc')).toBe('abc');
	});
});
