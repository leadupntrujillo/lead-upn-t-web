import { DesktopIcon } from '@sanity/icons/Desktop';
import { EyeOpenIcon } from '@sanity/icons/EyeOpen';
import { LaunchIcon } from '@sanity/icons/Launch';
import { MobileDeviceIcon } from '@sanity/icons/MobileDevice';
import { SearchIcon } from '@sanity/icons/Search';
import { ThListIcon } from '@sanity/icons/ThList';
import { createImageUrlBuilder, type SanityImageSource } from '@sanity/image-url';
import { Badge, Box, Button, Card, Flex, Text } from '@sanity/ui';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useClient } from 'sanity';
import {
	buildPreviewHtml,
	type PreviewAutor,
	type PreviewImage,
	type PreviewMode,
	type PreviewPilar,
} from './renderPreviewHtml';

type Viewport = 'desktop' | 'mobile';

// 1120px dispara todos los breakpoints de escritorio de la web (64rem=1024px, 62rem=992px, 52rem=832px)
// manteniendo la tipografía mucho más legible dentro del panel del Studio que 1280px.
const DESKTOP_WIDTH = 1120;
const MOBILE_WIDTH = 390;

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
 * Panel de Vista Previa en vivo (Escritorio 1120px + Celular 390px + Abrir en pestaña 100%)
 * integrado en Sanity Studio.
 */
export function NovedadPreview({ document }: NovedadPreviewProps) {
	const client = useClient({ apiVersion: '2025-02-19' });
	const builder = useMemo(() => createImageUrlBuilder(client), [client]);

	const [viewport, setViewport] = useState<Viewport>(() =>
		typeof window !== 'undefined' && window.innerWidth <= 520 ? 'mobile' : 'desktop',
	);
	const [mode, setMode] = useState<PreviewMode>('pagina');
	const [pilar, setPilar] = useState<PreviewPilar | null>(null);
	const [autor, setAutor] = useState<PreviewAutor | null>(null);

	// Medimos SOLO el ancho del contenedor (nunca el alto, evitando bucles de ResizeObserver).
	const stageRef = useRef<HTMLDivElement | null>(null);
	const [stageWidth, setStageWidth] = useState<number>(820);
	const [frameHeight, setFrameHeight] = useState<number>(640);

	useEffect(() => {
		const el = stageRef.current;
		if (!el || typeof ResizeObserver === 'undefined') return;
		const update = () => {
			const w = Math.floor(el.clientWidth);
			if (w > 0) setStageWidth(w);
			const h = Math.max(460, Math.floor(window.innerHeight - 210));
			setFrameHeight(h);
		};
		update();
		const obs = new ResizeObserver(update);
		obs.observe(el);
		window.addEventListener('resize', update);
		return () => {
			obs.disconnect();
			window.removeEventListener('resize', update);
		};
	}, []);

	const doc = document.displayed ?? {};
	const pilarRef = doc.pilar?._ref;
	const autorRef = doc.autor?._ref;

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

	// Abrir la vista previa actual a tamaño real 1:1 en una pestaña nueva del navegador
	const openFullTab = () => {
		if (!srcDoc) return;
		const blob = new Blob([srcDoc], { type: 'text/html;charset=utf-8' });
		const url = URL.createObjectURL(blob);
		window.open(url, '_blank', 'noopener,noreferrer');
		setTimeout(() => URL.revokeObjectURL(url), 60_000);
	};

	const desktopAvailW = Math.max(280, stageWidth - 24);
	const desktopScale = Math.min(1, desktopAvailW / DESKTOP_WIDTH);
	const desktopBoxW = Math.round(DESKTOP_WIDTH * desktopScale);
	const desktopBoxH = frameHeight;
	const desktopInnerH = Math.ceil(desktopBoxH / desktopScale);
	const desktopZoomPct = Math.round(desktopScale * 100);

	const isNarrowHost = stageWidth <= 460;

	return (
		<Flex direction="column" className="lead-preview">
			{/* Barra de controles */}
			<Card padding={2} borderBottom tone="default">
				<Flex align="center" justify="space-between" gap={2} wrap="wrap">
					<Flex align="center" gap={1} wrap="wrap">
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
							text="Celular"
							mode={viewport === 'mobile' ? 'default' : 'ghost'}
							tone={viewport === 'mobile' ? 'primary' : 'default'}
							onClick={() => setViewport('mobile')}
						/>
					</Flex>

					<Flex align="center" gap={1} wrap="wrap">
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
							text="Redes"
							mode={mode === 'redes' ? 'default' : 'ghost'}
							tone={mode === 'redes' ? 'primary' : 'default'}
							onClick={() => setMode('redes')}
						/>
						<Button
							fontSize={1}
							padding={2}
							icon={LaunchIcon}
							text="Abrir 100%"
							title="Abrir vista previa en una pestaña nueva a tamaño real (1:1)"
							mode="ghost"
							onClick={openFullTab}
						/>
						<Badge tone={isDraft ? 'caution' : 'positive'} fontSize={0}>
							{isDraft ? 'Borrador' : 'Publicado'}
						</Badge>
					</Flex>
				</Flex>
			</Card>

			{/* Área de previsualización */}
			<Box
				ref={stageRef}
				className={`lead-preview__stage${viewport === 'mobile' ? ' lead-preview__stage--mobile' : ' lead-preview__stage--desktop'}`}
			>
				{viewport === 'mobile' ? (
					<div className="lead-preview__phone-wrap">
						<div className={isNarrowHost ? 'lead-preview__phone lead-preview__phone--flush' : 'lead-preview__phone'}>
							{!isNarrowHost && <div className="lead-preview__notch" aria-hidden="true" />}
							<iframe
								title="Vista previa móvil"
								srcDoc={srcDoc}
								sandbox="allow-popups allow-popups-to-escape-sandbox"
								className="lead-preview__iframe-mobile"
								style={isNarrowHost ? undefined : { width: MOBILE_WIDTH }}
							/>
						</div>
						{!isNarrowHost && (
							<div className="lead-preview__caption">
								<Text size={0} muted>
									Celular: {MOBILE_WIDTH} px (iPhone / Android)
								</Text>
							</div>
						)}
					</div>
				) : (
					<div className="lead-preview__desktop-wrap" style={{ width: desktopBoxW }}>
						<div className="lead-preview__browser-bar">
							<span className="lead-preview__dots" aria-hidden="true">
								<i />
								<i />
								<i />
							</span>
							<span className="lead-preview__url">
								leadupntrujillo.com/novedades/{doc.slug?.current || 'vista-previa'}
							</span>
							<span className="lead-preview__zoom">
								{DESKTOP_WIDTH}px{desktopZoomPct < 100 ? ` · ${desktopZoomPct}%` : ''}
							</span>
						</div>
						<div
							className="lead-preview__desktop-viewport"
							style={{ position: 'relative', width: desktopBoxW, height: desktopBoxH }}
						>
							<iframe
								title="Vista previa escritorio"
								srcDoc={srcDoc}
								sandbox="allow-popups allow-popups-to-escape-sandbox"
								style={{
									position: 'absolute',
									top: 0,
									left: 0,
									width: DESKTOP_WIDTH,
									minWidth: DESKTOP_WIDTH,
									maxWidth: 'none',
									height: desktopInnerH,
									minHeight: desktopInnerH,
									maxHeight: 'none',
									border: 'none',
									background: '#f6f5fb',
									display: 'block',
									transform: `scale(${desktopScale})`,
									transformOrigin: 'top left',
								}}
							/>
						</div>
					</div>
				)}
			</Box>
		</Flex>
	);
}
