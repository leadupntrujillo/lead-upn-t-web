import { Badge, Box, Card, Flex, Stack, Text } from '@sanity/ui';
import { type FieldProps, useFormValue } from 'sanity';

type FormatoKey =
	| 'periodico'
	| 'anuncio'
	| 'post-ig'
	| 'evento'
	| 'convocatoria'
	| 'galeria'
	| 'logros'
	| 'entrevista'
	| 'breve';

interface NovedadDoc {
	formato?: FormatoKey;
	titulo?: string;
	resumen?: string;
	imagen?: { asset?: { _ref?: string } };
	galeria?: unknown[];
	fechaEvento?: { inicio?: string };
	modalidad?: string;
	lugar?: { nombre?: string; direccion?: string };
	boton?: { url?: string };
	cifrasDestacadas?: Array<{ valor?: string; etiqueta?: string }>;
	fraseDestacada?: string;
	cuerpo?: unknown[];
}

interface CheckItem {
	label: string;
	done: boolean;
}

const CONSEJOS: Record<FormatoKey, string> = {
	periodico: 'Noticia completa: agrega portada en 16:9, subtítulos H2/H3 y bloques como citas o avisos para darle ritmo.',
	anuncio: 'Aviso breve en bloque marino + carta blanca. No necesita foto de portada; ve directo al mensaje.',
	'post-ig': 'Formato carrusel tipo Instagram (fotos 1:1). Sube 1 foto principal y el resto en Galería.',
	evento: 'Muestra ficha lateral con fecha, Google Maps y botones para Google/Apple Calendar.',
	convocatoria: 'Calcula automáticamente cuántos días faltan para el cierre y muestra botón fijo en celular.',
	galeria: 'Fotorreportaje en mosaico con visor ampliable. Sube 4 o más fotos en el campo Galería.',
	logros: 'Agrega de 1 a 4 números en "Cifras del logro" arriba para que destaquen en grande sobre fondo marino.',
	entrevista: 'Llena "Frase destacada" arriba (va junto a la foto polaroid) e inserta bloques "🎙️ Pregunta y Respuesta" en el cuerpo.',
	breve: 'Nota exprés de 1 o 2 párrafos sin portada. Ideal para recordatorios o actualizaciones rápidas.',
};

function hasText(cuerpo: unknown[] | undefined): boolean {
	if (!Array.isArray(cuerpo) || cuerpo.length === 0) return false;
	return cuerpo.some((block) => {
		if (!block || typeof block !== 'object') return false;
		const b = block as Record<string, unknown>;
		if (b._type === 'block' && Array.isArray(b.children)) {
			return b.children.some((c) => Boolean((c as { text?: string })?.text?.trim()));
		}
		return Boolean(b._type && b._type !== 'separador');
	});
}

function getChecks(formato: FormatoKey, doc: NovedadDoc): CheckItem[] {
	const conFoto = Boolean(doc.imagen?.asset?._ref);
	const fotosGaleria = Array.isArray(doc.galeria) ? doc.galeria.length : 0;
	const conTexto = hasText(doc.cuerpo);
	const conFechaEv = Boolean(doc.fechaEvento?.inicio);
	const conModalidad = Boolean(doc.modalidad);
	const conLugarOBoton = Boolean(doc.lugar?.nombre || doc.lugar?.direccion || doc.boton?.url);
	const conBoton = Boolean(doc.boton?.url);

	const checks: CheckItem[] = [
		{ label: 'Título', done: Boolean(doc.titulo?.trim()) },
		{ label: 'Resumen', done: Boolean(doc.resumen?.trim()) },
	];

	switch (formato) {
		case 'periodico':
			checks.push({ label: 'Imagen principal', done: conFoto }, { label: 'Texto del cuerpo', done: conTexto });
			break;
		case 'anuncio':
		case 'breve':
			checks.push({ label: 'Texto del cuerpo', done: conTexto });
			break;
		case 'logros':
			checks.push(
				{ label: 'Cifras del logro (recomendado)', done: (doc.cifrasDestacadas?.length ?? 0) > 0 },
				{ label: 'Texto del cuerpo', done: conTexto },
			);
			break;
		case 'post-ig':
			checks.push({ label: 'Al menos 1 foto (portada o galería)', done: conFoto || fotosGaleria > 0 });
			break;
		case 'galeria':
			checks.push({ label: `4+ fotos en Galería (${fotosGaleria}/4)`, done: fotosGaleria >= 4 });
			break;
		case 'evento':
			checks.push(
				{ label: 'Fecha del evento (pestaña Evento)', done: conFechaEv },
				{ label: 'Modalidad', done: conModalidad },
				{ label: 'Lugar o Link de registro', done: conLugarOBoton },
				{ label: 'Texto del cuerpo', done: conTexto },
			);
			break;
		case 'convocatoria':
			checks.push(
				{ label: 'Fecha límite (pestaña Evento)', done: conFechaEv },
				{ label: 'Link para postular (Botón)', done: conBoton },
				{ label: 'Texto del cuerpo', done: conTexto },
			);
			break;
		case 'entrevista':
			checks.push(
				{ label: 'Foto de la persona (Imagen principal)', done: conFoto },
				{ label: 'Frase destacada (recomendado)', done: Boolean(doc.fraseDestacada?.trim()) },
				{ label: 'Texto / Preguntas y respuestas', done: conTexto },
			);
			break;
	}

	return checks;
}

/**
 * Envuelve el campo `formato` para mostrar al editor, en tiempo real,
 * consejos del formato elegido y una lista interactiva de verificación.
 */
export function FormatoGuiaField(props: FieldProps) {
	const doc = (useFormValue([]) ?? {}) as NovedadDoc;
	const formato: FormatoKey = doc.formato && doc.formato in CONSEJOS ? doc.formato : 'periodico';
	const checks = getChecks(formato, doc);
	const completos = checks.filter((c) => c.done).length;
	const todoListo = completos === checks.length;

	return (
		<Stack gap={3}>
			{props.renderDefault(props)}
			<Card padding={3} radius={2} border tone={todoListo ? 'positive' : 'primary'}>
				<Stack gap={3}>
					<Flex align="center" justify="space-between" gap={2} wrap="wrap">
						<Text size={1} weight="semibold">
							Guía rápida del formato
						</Text>
						<Badge tone={todoListo ? 'positive' : 'caution'} fontSize={1}>
							{todoListo ? '✅ Lista para publicar' : `${completos}/${checks.length} completados`}
						</Badge>
					</Flex>
					<Text size={1} muted>
						{CONSEJOS[formato]}
					</Text>
					<Flex gap={2} wrap="wrap">
						{checks.map((item) => (
							<Box key={item.label}>
								<Badge tone={item.done ? 'positive' : 'default'} fontSize={0}>
									{item.done ? '✓ ' : '○ '}
									{item.label}
								</Badge>
							</Box>
						))}
					</Flex>
					<Text size={0} muted>
						💡 Consejo: abre la pestaña <strong>👁️ Vista previa</strong> arriba para ver cómo se ve en computadora y celular mientras escribes.
					</Text>
				</Stack>
			</Card>
		</Stack>
	);
}
