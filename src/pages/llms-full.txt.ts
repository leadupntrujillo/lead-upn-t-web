import type { APIRoute } from 'astro';
import { getEntry } from 'astro:content';
import { generarLlmsFullTxt } from '../lib/llms';
import { getAliados, getCifras, getEquipo, getNovedades, getPilares, getPilaresPorId, getSitio, getTestimonios } from '../lib/queries';
import { SITIO_URL } from '../lib/seo';

/** Base de conocimiento completa en Markdown para asistentes y buscadores de IA. */
export const GET: APIRoute = async ({ site }) => {
	const [sitio, pilares, pilaresPorId, novedades, equipo, cifras, aliados, testimonios] = await Promise.all([
		getSitio(),
		getPilares(),
		getPilaresPorId(),
		getNovedades(),
		getEquipo(),
		getCifras(),
		getAliados(),
		getTestimonios(),
	]);

	const novedadesConAutor = await Promise.all(
		novedades.map(async (n) => {
			const autor = n.data.autor ? await getEntry(n.data.autor) : undefined;
			return {
				slug: n.id,
				titulo: n.data.titulo,
				formato: n.data.formato,
				resumen: n.data.resumen,
				pilar: n.data.pilar ? (pilaresPorId.get(n.data.pilar.id)?.data.nombre ?? null) : null,
				autor: autor?.data.nombre ?? null,
				fechaPublicacion: n.data.fechaPublicacion,
				fechaEvento: n.data.fechaEvento,
				modalidad: n.data.modalidad,
				lugar: n.data.lugar ? { nombre: n.data.lugar.nombre, direccion: n.data.lugar.direccion } : null,
				boton: n.data.boton,
				etiquetas: n.data.etiquetas,
				html: n.rendered?.html ?? '',
			};
		}),
	);

	const base = site?.toString() ?? SITIO_URL;
	const cuerpo = generarLlmsFullTxt(
		{
			sitio,
			pilares: pilares.map((p) => ({ slug: p.data.slug, nombre: p.data.nombre, descripcion: p.data.descripcion })),
			novedades: novedadesConAutor,
			equipo: equipo.map((m) => ({
				nombre: m.data.nombre,
				cargo: m.data.cargo,
				rol: m.data.rol,
				bio: m.data.bio,
				pilares: m.data.pilares.map((p) => pilaresPorId.get(p.id)?.data.nombre).filter((x): x is string => Boolean(x)),
				instagram: m.data.instagram,
				linkedin: m.data.linkedin,
				web: m.data.web,
				esLegado: m.data.esLegado,
				periodo: m.data.periodo,
			})),
			cifras: cifras.map((c) => ({
				nombre: c.data.nombre,
				valor: c.data.valor,
				prefijo: c.data.prefijo,
				sufijo: c.data.sufijo,
				descripcion: c.data.descripcion,
			})),
			aliados: aliados.map((a) => ({
				nombre: a.data.nombre,
				tipo: a.data.tipo,
				descripcion: a.data.descripcion,
				sitioWeb: a.data.sitioWeb,
			})),
			testimonios: testimonios.map((t) => ({
				nombre: t.data.nombre,
				rol: t.data.rol,
				carrera: t.data.carrera,
				ciclo: t.data.ciclo,
				frase: t.data.frase,
				testimonio: t.data.testimonio,
				habilidades: t.data.habilidades,
				pilar: t.data.pilar ? (pilaresPorId.get(t.data.pilar.id)?.data.nombre ?? null) : null,
			})),
		},
		base,
	);

	return new Response(cuerpo, {
		headers: { 'Content-Type': 'text/plain; charset=utf-8' },
	});
};
