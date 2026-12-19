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
 */
export const structure: StructureResolver = (S) => {
	const hoy = todayInLima();

	return S.list()
		.title('Redacción LEAD UPN')
		.items([
			// ---------- REDACCIÓN (NOVEDADES) ----------
			S.listItem()
				.title('📰 Novedades')
				.icon(DocumentTextIcon)
				.child(
					S.list()
						.title('Novedades')
						.items([
							S.listItem()
								.title('📋 Todas las novedades')
								.schemaType('novedad')
								.child(
									S.documentTypeList('novedad')
										.title('Todas las novedades')
										.defaultOrdering([{ field: 'fechaPublicacion', direction: 'desc' }]),
								),
							S.listItem()
								.title('✏️ Borradores sin publicar')
								.icon(EditIcon)
								.child(
									S.documentList()
										.title('Borradores sin publicar')
										.schemaType('novedad')
										.filter('_type == "novedad" && _id in path("drafts.**") && archivada != true'),
								),
							S.listItem()
								.title('👀 Listas para revisión')
								.icon(EyeOpenIcon)
								.child(
									S.documentList()
										.title('Listas para revisión')
										.schemaType('novedad')
										.filter('_type == "novedad" && estadoEditorial == "en-revision" && archivada != true'),
								),
							S.listItem()
								.title('⏰ Programadas (fecha futura)')
								.icon(ClockIcon)
								.child(
									S.documentList()
										.title('Novedades programadas')
										.schemaType('novedad')
										.filter('_type == "novedad" && !(_id in path("drafts.**")) && archivada != true && fechaPublicacion > $hoy')
										.params({ hoy }),
								),
							S.listItem()
								.title('🟢 Publicadas en la web')
								.icon(CheckmarkCircleIcon)
								.child(
									S.documentList()
										.title('Publicadas en la web')
										.schemaType('novedad')
										.filter('_type == "novedad" && !(_id in path("drafts.**")) && archivada != true && fechaPublicacion <= $hoy')
										.params({ hoy }),
								),
							S.listItem()
								.title('⭐ Portada y destacadas')
								.icon(StarIcon)
								.child(
									S.documentList()
										.title('Portada y destacadas')
										.schemaType('novedad')
										.filter('_type == "novedad" && destacado in ["portada", "destacada"] && archivada != true'),
								),
							S.divider(),
							S.listItem()
								.title('🗂️ Filtrar por formato')
								.child(
									S.list()
										.title('Por formato')
										.items(
											FORMATOS_MENU.map((f) =>
												S.listItem()
													.title(f.label)
													.child(
														S.documentList()
															.title(f.label)
															.schemaType('novedad')
															.filter('_type == "novedad" && formato == $formato && archivada != true')
															.params({ formato: f.id }),
													),
											),
										),
								),
							S.listItem()
								.title('🗄️ Archivadas')
								.child(
									S.documentList()
										.title('Novedades archivadas')
										.schemaType('novedad')
										.filter('_type == "novedad" && archivada == true'),
								),
						]),
				),

			S.divider(),

			// ---------- OTRAS COLECCIONES ----------
			S.documentTypeListItem('pilar').title('🏛️ Pilares'),
			S.documentTypeListItem('miembro').title('👥 Equipo y Autores').icon(UsersIcon),
			S.documentTypeListItem('testimonio').title('💬 Testimonios').icon(SparklesIcon),
			S.documentTypeListItem('aliado').title('🤝 Aliados'),
			S.documentTypeListItem('cifra').title('📊 Cifras de impacto'),

			S.divider(),

			// ---------- SINGLETON: CONFIGURACIÓN DEL SITIO ----------
			S.listItem()
				.title('⚙️ Configuración del Sitio')
				.id('sitio')
				.icon(CogIcon)
				.child(S.document().schemaType('sitio').documentId('sitio').title('Configuración del Sitio')),
		]);
};

/**
 * Vistas del documento:
 * En `novedad`, agrega la pestaña "👁️ Vista previa" (Escritorio + Celular + Tarjeta + Redes)
 * al lado del editor, con actualización en vivo mientras el redactor escribe.
 */
export const defaultDocumentNode: DefaultDocumentNodeResolver = (S, { schemaType }) => {
	if (schemaType === 'novedad') {
		return S.document().views([
			S.view.form().title('✍️ Editor').icon(EditIcon),
			S.view.component(NovedadPreview).title('👁️ Vista previa').icon(EyeOpenIcon),
		]);
	}
	return S.document().views([S.view.form().title('✍️ Editor')]);
};
