import { CheckmarkCircleIcon } from '@sanity/icons/CheckmarkCircle';
import { ClockIcon } from '@sanity/icons/Clock';
import { CogIcon } from '@sanity/icons/Cog';
import { DocumentTextIcon } from '@sanity/icons/DocumentText';
import { EditIcon } from '@sanity/icons/Edit';
import { EyeOpenIcon } from '@sanity/icons/EyeOpen';
import { SparklesIcon } from '@sanity/icons/Sparkles';
import { StarIcon } from '@sanity/icons/Star';
import { UsersIcon } from '@sanity/icons/Users';
import type { DefaultDocumentNodeResolver, StructureResolver } from 'sanity/structure';
import { NovedadPreview } from './components/NovedadPreview';

const FORMATOS_MENU = [
	{ id: 'periodico', label: '📰 Periódico' },
	{ id: 'evento', label: '📅 Evento' },
	{ id: 'convocatoria', label: '🎯 Convocatoria' },
	{ id: 'entrevista', label: '🎙️ Entrevista' },
	{ id: 'logros', label: '🏆 Logros' },
	{ id: 'galeria', label: '🖼️ Galería' },
	{ id: 'post-ig', label: '📱 Post IG' },
	{ id: 'anuncio', label: '📢 Anuncio' },
	{ id: 'breve', label: '⚡ Breve' },
];

function todayInLima(): string {
	return new Date().toLocaleDateString('en-CA', { timeZone: 'America/Lima' });
}

/**
 * Menú editorial organizado como una sala de redacción real,
 * en español, con accesos rápidos por estado y por formato.
 * Cada nodo define un `.id()` ASCII explícito para evitar errores de Sanity con emojis en los IDs.
 */
export const structure: StructureResolver = (S) => {
	const hoy = todayInLima();

	return S.list()
		.id('redaccion-raiz')
		.title('Redacción LEAD UPN')
		.items([
			// ---------- REDACCIÓN (NOVEDADES) ----------
			S.listItem()
				.id('novedades')
				.title('📰 Novedades')
				.icon(DocumentTextIcon)
				.child(
					S.list()
						.id('novedades-menu')
						.title('Novedades')
						.items([
							S.listItem()
								.id('todas-las-novedades')
								.title('📋 Todas las novedades')
								.schemaType('novedad')
								.child(
									S.documentTypeList('novedad')
										.id('lista-todas-novedades')
										.title('Todas las novedades')
										.defaultOrdering([{ field: 'fechaPublicacion', direction: 'desc' }]),
								),
							S.listItem()
								.id('borradores')
								.title('✏️ Borradores sin publicar')
								.icon(EditIcon)
								.child(
									S.documentList()
										.id('lista-borradores')
										.title('Borradores sin publicar')
										.schemaType('novedad')
										.filter('_type == "novedad" && _id in path("drafts.**") && archivada != true'),
								),
							S.listItem()
								.id('en-revision')
								.title('👀 Listas para revisión')
								.icon(EyeOpenIcon)
								.child(
									S.documentList()
										.id('lista-en-revision')
										.title('Listas para revisión')
										.schemaType('novedad')
										.filter('_type == "novedad" && estadoEditorial == "en-revision" && archivada != true'),
								),
							S.listItem()
								.id('programadas')
								.title('⏰ Programadas (fecha futura)')
								.icon(ClockIcon)
								.child(
									S.documentList()
										.id('lista-programadas')
										.title('Novedades programadas')
										.schemaType('novedad')
										.filter('_type == "novedad" && !(_id in path("drafts.**")) && archivada != true && fechaPublicacion > $hoy')
										.params({ hoy }),
								),
							S.listItem()
								.id('publicadas')
								.title('🟢 Publicadas en la web')
								.icon(CheckmarkCircleIcon)
								.child(
									S.documentList()
										.id('lista-publicadas')
										.title('Publicadas en la web')
										.schemaType('novedad')
										.filter('_type == "novedad" && !(_id in path("drafts.**")) && archivada != true && fechaPublicacion <= $hoy')
										.params({ hoy }),
								),
							S.listItem()
								.id('destacadas')
								.title('⭐ Portada y destacadas')
								.icon(StarIcon)
								.child(
									S.documentList()
										.id('lista-destacadas')
										.title('Portada y destacadas')
										.schemaType('novedad')
										.filter('_type == "novedad" && destacado in ["portada", "destacada"] && archivada != true'),
								),
							S.divider(),
							S.listItem()
								.id('por-formato')
								.title('🗂️ Filtrar por formato')
								.child(
									S.list()
										.id('menu-por-formato')
										.title('Por formato')
										.items(
											FORMATOS_MENU.map((f) =>
												S.listItem()
													.id(`formato-${f.id}`)
													.title(f.label)
													.child(
														S.documentList()
															.id(`lista-formato-${f.id}`)
															.title(f.label)
															.schemaType('novedad')
															.filter('_type == "novedad" && formato == $formato && archivada != true')
															.params({ formato: f.id }),
													),
											),
										),
								),
							S.listItem()
								.id('archivadas')
								.title('🗄️ Archivadas')
								.child(
									S.documentList()
										.id('lista-archivadas')
										.title('Novedades archivadas')
										.schemaType('novedad')
										.filter('_type == "novedad" && archivada == true'),
								),
						]),
				),

			S.divider(),

			// ---------- OTRAS COLECCIONES ----------
			S.documentTypeListItem('pilar').id('pilares').title('🏛️ Pilares'),
			S.documentTypeListItem('miembro').id('miembros').title('👥 Equipo y Autores').icon(UsersIcon),
			S.documentTypeListItem('testimonio').id('testimonios').title('💬 Testimonios').icon(SparklesIcon),
			S.documentTypeListItem('aliado').id('aliados').title('🤝 Aliados'),
			S.documentTypeListItem('cifra').id('cifras').title('📊 Cifras de impacto'),

			S.divider(),

			// ---------- SINGLETON: CONFIGURACIÓN DEL SITIO ----------
			S.listItem()
				.id('sitio')
				.title('⚙️ Configuración del Sitio')
				.icon(CogIcon)
				.child(S.document().id('doc-sitio').schemaType('sitio').documentId('sitio').title('Configuración del Sitio')),
		]);
};

/**
 * Vistas del documento:
 * En `novedad`, agrega la pestaña "Vista previa" (Escritorio + Celular + Tarjeta + Redes)
 * al lado del editor, con actualización en vivo mientras el redactor escribe.
 */
export const defaultDocumentNode: DefaultDocumentNodeResolver = (S, { schemaType }) => {
	if (schemaType === 'novedad') {
		return S.document().views([
			S.view.form().id('editor').title('Editor').icon(EditIcon),
			S.view.component(NovedadPreview).id('vista-previa').title('Vista previa').icon(EyeOpenIcon),
		]);
	}
	return S.document().views([S.view.form().id('editor').title('Editor')]);
};
