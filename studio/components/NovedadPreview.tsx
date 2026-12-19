import { DesktopIcon } from '@sanity/icons/Desktop';
import { EyeOpenIcon } from '@sanity/icons/EyeOpen';
import { MobileDeviceIcon } from '@sanity/icons/MobileDevice';
import { SearchIcon } from '@sanity/icons/Search';
import { ThListIcon } from '@sanity/icons/ThList';
import { createImageUrlBuilder, type SanityImageSource } from '@sanity/image-url';
import { Badge, Box, Button, Card, Flex, Stack, Text } from '@sanity/ui';
import { useEffect, useMemo, useState } from 'react';
import { useClient } from 'sanity';
import {
	buildPreviewHtml,
	type PreviewAutor,
	type PreviewImage,
	type PreviewMode,
	type PreviewPilar,
} from './renderPreviewHtml';

type Viewport = 'desktop' | 'mobile';

interface DisplayedNovedad {
	_id?: string;
	formato?: string;
	titulo?: string;
	slug?: { current?: string };
	resumen?: string;
	seoDescripcion?: string;
	estadoEditorial?: string;
	fechaPublicacion?: string;
	tiempoLectura?: number;
	imagen?: { asset?: { _ref?: string }; alt?: string };
	creditos?: string;
	galeria?: Array<{ asset?: { _ref?: string }; alt?: string }>;
	fechaEvento?: { inicio?: string; fin?: string; conHora?: boolean };
	modalidad?: string;
	lugar?: { nombre?: string; direccion?: string; lat?: number; lng?: number };
	boton?: { texto?: string; url?: string };
	etiquetas?: string[];
	cifrasDestacadas?: Array<{ valor?: string; etiqueta?: string }>;
	fraseDestacada?: string;
	cuerpo?: unknown[];
	pilar?: { _ref?: string };
	autor?: { _ref?: string };
}

interface NovedadPreviewProps {
	document: {
		displayed: DisplayedNovedad;
		draft?: DisplayedNovedad | null;
		published?: DisplayedNovedad | null;
	};
}

/**
 * Panel de Vista Previa en vivo (Escritorio y Celular 390px) integrado en Sanity Studio.
 * Permite revisar borradores tecla a tecla sin esperar builds ni exponer tokens públicos.
 */
export function NovedadPreview({ document }: NovedadPreviewProps) {
	const client = useClient({ apiVersion: '2025-02-19' });
	const builder = useMemo(() => createImageUrlBuilder(client), [client]);

	const [viewport, setViewport] = useState<Viewport>('desktop');
	const [mode, setMode] = useState<PreviewMode>('pagina');
	const [pilar, setPilar] = useState<PreviewPilar | null>(null);
	const [autor, setAutor] = useState<PreviewAutor | null>(null);

	const doc = document.displayed ?? {};
	const pilarRef = doc.pilar?._ref;
	const autorRef = doc.autor?._ref;

	// Resuelve referencias de Pilar y Autor en vivo para mostrar chip de color y firma real.
	useEffect(() => {
		let cancelled = false;
		if (!pilarRef) {
			setPilar(null);
			return;
		}
		client
			.fetch<PreviewPilar | null>(`*[_id == $id][0]{nombre, color}`, { id: pilarRef })
			.then((res) => {
				if (!cancelled) setPilar(res);
			})
			.catch(() => {
				if (!cancelled) setPilar(null);
			});
		return () => {
			cancelled = true;
		};
	}, [client, pilarRef]);

	useEffect(() => {
		let cancelled = false;
		if (!autorRef) {
			setAutor(null);
			return;
		}
		client
			.fetch<{ nombre: string; cargo?: string; bio?: string; autorizaUsoImagen?: boolean; foto?: SanityImageSource } | null>(
				`*[_id == $id][0]{nombre, cargo, bio, autorizaUsoImagen, foto}`,
				{ id: autorRef },
			)
			.then((res) => {
				if (cancelled) return;
				if (!res) {
					setAutor(null);
					return;
				}
				let fotoUrl: string | null = null;
				if (res.autorizaUsoImagen && res.foto) {
					try {
						fotoUrl = builder.image(res.foto).width(200).auto('format').url();
					} catch {
						fotoUrl = null;
					}
				}
				setAutor({ nombre: res.nombre, cargo: res.cargo, bio: res.bio, fotoUrl });
			})
			.catch(() => {
				if (!cancelled) setAutor(null);
			});
		return () => {
			cancelled = true;
		};
	}, [client, builder, autorRef]);

	const resolveImageUrl = useMemo(
		() => (image: unknown, width = 960): string | null => {
			if (!image || typeof image !== 'object') return null;
			const asset = (image as { asset?: { _ref?: string } }).asset;
			if (!asset?._ref) return null;
			try {
				return builder.image(image as SanityImageSource).width(width).auto('format').fit('max').quality(80).url();
			} catch {
				return null;
			}
		},
		[builder],
	);

	// Debounce suave para evitar parpadeo del iframe mientras el redactor escribe rápido.
	const [srcDoc, setSrcDoc] = useState('');
	const isDraft = Boolean(document.draft) || String(doc._id ?? '').startsWith('drafts.');

	useEffect(() => {
		const timer = setTimeout(() => {
			const mainUrl = resolveImageUrl(doc.imagen, 1200);
			const imagen: PreviewImage | null = mainUrl
				? { src: mainUrl, alt: doc.imagen?.alt || doc.titulo || '' }
				: null;

			const galeria: PreviewImage[] = (doc.galeria ?? [])
				.map((g, i) => {
					const src = resolveImageUrl(g, 900);
					return src ? { src, alt: g.alt || `Foto ${i + 1}` } : null;
				})
				.filter((x): x is PreviewImage => x !== null);

			const html = buildPreviewHtml(
				{
					isDraft,
					estadoEditorial: doc.estadoEditorial,
					formato: doc.formato || 'periodico',
					titulo: doc.titulo || '',
					slug: doc.slug?.current || '',
					resumen: doc.resumen || '',
					seoDescripcion: doc.seoDescripcion || '',
					fechaPublicacion: doc.fechaPublicacion || new Date().toLocaleDateString('en-CA', { timeZone: 'America/Lima' }),
					tiempoLectura: doc.tiempoLectura ?? null,
					imagen,
					creditos: doc.creditos || '',
					galeria,
					fechaEvento: doc.fechaEvento ?? null,
					modalidad: doc.modalidad ?? null,
					lugar: doc.lugar ?? null,
					boton: doc.boton ?? null,
					etiquetas: (doc.etiquetas ?? []).filter(Boolean),
					cifrasDestacadas: (doc.cifrasDestacadas ?? []).map((c) => ({
						valor: c.valor ?? '',
						etiqueta: c.etiqueta ?? '',
					})),
					fraseDestacada: doc.fraseDestacada || '',
					cuerpo: doc.cuerpo ?? [],
					pilar,
					autor,
					resolveImageUrl,
				},
				mode,
			);
			setSrcDoc(html);
		}, 200);

		return () => clearTimeout(timer);
	}, [doc, isDraft, mode, pilar, autor, resolveImageUrl]);

	return (
		<Flex direction="column" style={{ height: '100%', width: '100%', background: '#e9e8f2' }}>
			{/* Barra de controles */}
			<Card padding={3} borderBottom tone="default">
				<Flex align="center" justify="space-between" gap={3} wrap="wrap">
					<Flex align="center" gap={2} wrap="wrap">
						<Button
							fontSize={1}
							padding={2}
							icon={DesktopIcon}
							text="Escritorio"
							mode={viewport === 'desktop' ? 'default' : 'ghost'}
							tone={viewport === 'desktop' ? 'primary' : 'default'}
							onClick={() => setViewport('desktop')}
						/>
						<Button
							fontSize={1}
							padding={2}
							icon={MobileDeviceIcon}
							text="Celular (390px)"
							mode={viewport === 'mobile' ? 'default' : 'ghost'}
							tone={viewport === 'mobile' ? 'primary' : 'default'}
							onClick={() => setViewport('mobile')}
						/>
					</Flex>

					<Flex align="center" gap={2} wrap="wrap">
						<Button
							fontSize={1}
							padding={2}
							icon={EyeOpenIcon}
							text="Página"
							mode={mode === 'pagina' ? 'default' : 'ghost'}
							tone={mode === 'pagina' ? 'primary' : 'default'}
							onClick={() => setMode('pagina')}
						/>
						<Button
							fontSize={1}
							padding={2}
							icon={ThListIcon}
							text="Tarjeta"
							mode={mode === 'tarjeta' ? 'default' : 'ghost'}
							tone={mode === 'tarjeta' ? 'primary' : 'default'}
							onClick={() => setMode('tarjeta')}
						/>
						<Button
							fontSize={1}
							padding={2}
							icon={SearchIcon}
							text="Google / Redes"
							mode={mode === 'redes' ? 'default' : 'ghost'}
							tone={mode === 'redes' ? 'primary' : 'default'}
							onClick={() => setMode('redes')}
						/>
						<Badge tone={isDraft ? 'caution' : 'positive'} fontSize={0}>
							{isDraft ? 'Borrador en vivo' : 'Publicado'}
						</Badge>
					</Flex>
				</Flex>
			</Card>

			{/* Área de previsualización */}
			<Box
				flex={1}
				style={{
					overflow: 'auto',
					display: 'flex',
					justifyContent: 'center',
					alignItems: viewport === 'mobile' ? 'flex-start' : 'stretch',
					padding: viewport === 'mobile' ? '20px 12px' : 0,
				}}
			>
				{viewport === 'mobile' ? (
					<Stack gap={2} style={{ alignItems: 'center' }}>
						<div
							style={{
								width: 390 + 24,
								padding: 12,
								borderRadius: 36,
								background: '#161a4e',
								boxShadow: '0 24px 60px rgba(11, 14, 51, 0.35)',
							}}
						>
							<div
								style={{
									width: 96,
									height: 5,
									borderRadius: 99,
									background: 'rgba(255,255,255,0.25)',
									margin: '0 auto 10px',
								}}
							/>
							<iframe
								title="Vista previa móvil"
								srcDoc={srcDoc}
								sandbox="allow-popups allow-popups-to-escape-sandbox"
								style={{
									width: 390,
									height: 760,
									border: 'none',
									borderRadius: 24,
									background: '#f6f5fb',
									display: 'block',
								}}
							/>
						</div>
						<Text size={0} muted>
							Ancho real de celular: 390 px (iPhone / Android estándar)
						</Text>
					</Stack>
				) : (
					<iframe
						title="Vista previa escritorio"
						srcDoc={srcDoc}
						sandbox="allow-popups allow-popups-to-escape-sandbox"
						style={{
							width: '100%',
							height: '100%',
							minHeight: 680,
							border: 'none',
							background: '#f6f5fb',
						}}
					/>
				)}
			</Box>
		</Flex>
	);
}
