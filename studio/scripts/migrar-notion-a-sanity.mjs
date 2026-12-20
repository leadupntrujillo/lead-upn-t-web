/**
 * Migración completa y coherente: Notion → Sanity (`g45rwqx9` / `production`).
 *
 * Uso (desde la carpeta `studio/`, usando tu sesión de `sanity login`):
 *   .\node_modules\.bin\sanity.cmd exec scripts\migrar-notion-a-sanity.mjs --with-user-token -- --limpiar
 *
 * Opciones:
 *   --limpiar   Borra documentos de prueba y assets previos antes de migrar (nunca toca docs `_.` del sistema).
 *   --dry-run   Solo simula y muestra el resumen sin escribir ni borrar nada en Sanity.
 */
import { createHash, randomBytes } from 'node:crypto';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { extname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { getCliClient } from 'sanity/cli';

const __dirname = resolve(fileURLToPath(import.meta.url), '..');
const REPO_ROOT = resolve(__dirname, '..', '..');
const ENV_PATH = resolve(REPO_ROOT, '.env');

if (existsSync(ENV_PATH)) {
	process.loadEnvFile(ENV_PATH);
}

const requireFromRoot = createRequire(resolve(REPO_ROOT, 'package.json'));
const { Client: NotionClient } = requireFromRoot('@notionhq/client');

const ARGS = new Set(process.argv.slice(2));
const LIMPIAR = ARGS.has('--limpiar');
const DRY_RUN = ARGS.has('--dry-run');

const FORMATOS_VALIDOS = new Set([
	'periodico',
	'anuncio',
	'post-ig',
	'evento',
	'convocatoria',
	'galeria',
	'logros',
	'entrevista',
	'breve',
]);

// ---------- Utilidades ----------

const key = () => randomBytes(6).toString('hex');
const normalizeId = (id) => id.replace(/-/g, '').toLowerCase();

function slugify(input, max = 70) {
	const slug = String(input ?? '')
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '');
	if (slug.length <= max) return slug;
	const cut = slug.slice(0, max);
	const lastDash = cut.lastIndexOf('-');
	return (lastDash > max / 2 ? cut.slice(0, lastDash) : cut).replace(/-+$/g, '');
}

function safeHref(raw) {
	if (!raw) return null;
	try {
		const u = new URL(String(raw).trim());
		if (!['http:', 'https:', 'mailto:', 'tel:'].includes(u.protocol)) return null;
		if (/(^|\.)notion\.(so|com)$/i.test(u.hostname)) return null;
		return u.toString();
	} catch {
		return null;
	}
}

function safeWebUrl(raw) {
	const href = safeHref(raw);
	return href && /^https?:/.test(href) ? href : null;
}

function parseSlugsAnteriores(raw, actual) {
	const out = new Set();
	for (const parte of String(raw ?? '').split(/[,\n]+/)) {
		const s = slugify(parte.replace(/^.*\/novedades\//, ''));
		if (s && s !== actual) out.add(s);
	}
	return [...out];
}

function instagramHandle(raw) {
	if (!raw) return undefined;
	const cleaned =
		String(raw)
			.trim()
			.replace(/^https?:\/\/(www\.)?instagram\.com\//i, '')
			.replace(/^@/, '')
			.split(/[/?#]/)[0] ?? '';
	return /^[A-Za-z0-9._]{1,30}$/.test(cleaned) ? cleaned : undefined;
}

function pareceHtml(buf) {
	return /^\s*(<!doctype html|<html|<head|<body)/i.test(buf.subarray(0, 256).toString('utf8'));
}

// ---------- Lectura segura de propiedades de Notion ----------

const plain = (items) => (items ?? []).map((t) => t.plain_text ?? '').join('');

const pTitle = (props, name) => plain(props[name]?.title).trim();
const pText = (props, name) => plain(props[name]?.rich_text).trim();
const pSelect = (props, name) => props[name]?.select?.name ?? null;
const pStatus = (props, name) => props[name]?.status?.name ?? null;
const pMulti = (props, name) => (props[name]?.multi_select ?? []).map((o) => o.name);
const pCheck = (props, name) => Boolean(props[name]?.checkbox);
const pNumber = (props, name) => (typeof props[name]?.number === 'number' ? props[name].number : null);
const pUrl = (props, name) => props[name]?.url ?? null;
const pEmail = (props, name) => props[name]?.email ?? null;
const pDate = (props, name) => props[name]?.date ?? null;
const pRelation = (props, name) => (props[name]?.relation ?? []).map((r) => normalizeId(r.id));

function pFiles(props, name) {
	return (props[name]?.files ?? [])
		.map((f) => {
			if (f.type === 'file' && f.file?.url) return { name: f.name || 'imagen', url: f.file.url, hosted: true };
			if (f.type === 'external' && f.external?.url) return { name: f.name || 'imagen', url: f.external.url, hosted: false };
			return null;
		})
		.filter(Boolean);
}

function pPlace(props, name) {
	const prop = props[name];
	if (!prop) return null;
	if (prop.type === 'rich_text') {
		const nombre = plain(prop.rich_text).trim();
		return nombre ? { nombre, direccion: '' } : null;
	}
	const v = prop.place;
	if (!v) return null;
	const nombre = typeof v.name === 'string' ? v.name.trim() : '';
	const direccion = typeof v.address === 'string' ? v.address.trim() : '';
	if (!nombre && !direccion) return null;
	return {
		nombre,
		direccion,
		...(typeof v.latitude === 'number' ? { lat: v.latitude } : {}),
		...(typeof v.longitude === 'number' ? { lng: v.longitude } : {}),
	};
}

function pResponsable(props, name) {
	const prop = props[name];
	if (!prop) return undefined;
	if (prop.type === 'people') {
		const names = (prop.people ?? []).map((u) => u.name).filter(Boolean);
		return names.length ? names.join(', ') : undefined;
	}
	if (prop.type === 'rich_text') {
		const t = plain(prop.rich_text).trim();
		return t || undefined;
	}
	return undefined;
}

// ---------- Clientes ----------

function requireEnv(name) {
	const v = process.env[name]?.trim();
	if (!v) throw new Error(`Falta la variable ${name} en .env`);
	return v;
}

const notion = new NotionClient({ auth: requireEnv('NOTION_TOKEN') });
const sanity = getCliClient({ apiVersion: '2025-02-19' });

async function queryNotionAll(dataSourceId) {
	const rows = [];
	let cursor;
	do {
		const res = await notion.dataSources.query({ data_source_id: dataSourceId, start_cursor: cursor });
		for (const r of res.results) {
			if (r.object === 'page' && 'properties' in r) rows.push(r);
		}
		cursor = res.has_more ? res.next_cursor : undefined;
	} while (cursor);
	return rows;
}

async function fetchBlockTree(blockId, depth = 0) {
	const nodes = [];
	let cursor;
	do {
		const res = await notion.blocks.children.list({ block_id: blockId, start_cursor: cursor });
		for (const b of res.results) {
			if (!('type' in b)) continue;
			const node = { ...b };
			if (b.has_children && !['child_page', 'child_database'].includes(b.type) && depth < 4) {
				node.children = await fetchBlockTree(b.id, depth + 1);
			}
			nodes.push(node);
		}
		cursor = res.has_more ? res.next_cursor : undefined;
	} while (cursor);
	return nodes;
}

// ---------- Subida de imágenes a Sanity CDN (con deduplicación) ----------

const uploadedAssetByKey = new Map();
let uploadedCount = 0;

async function uploadImageToSanity(file, alt) {
	if (!file?.url) return undefined;
	const parsed = new URL(file.url);
	const cacheKey = file.hosted ? parsed.origin + parsed.pathname : parsed.href;

	if (uploadedAssetByKey.has(cacheKey)) {
		const assetId = uploadedAssetByKey.get(cacheKey);
		return {
			_type: 'image',
			asset: { _type: 'reference', _ref: assetId },
			...(alt ? { alt } : {}),
		};
	}

	if (DRY_RUN) {
		const fakeId = `image-dryrun-${createHash('sha1').update(cacheKey).digest('hex').slice(0, 8)}`;
		uploadedAssetByKey.set(cacheKey, fakeId);
		uploadedCount++;
		return {
			_type: 'image',
			asset: { _type: 'reference', _ref: fakeId },
			...(alt ? { alt } : {}),
		};
	}

	try {
		const res = await fetch(file.url, { signal: AbortSignal.timeout(20_000) });
		if (!res.ok) {
			console.warn(`  [AVISO] No se pudo descargar imagen (${res.status}): ${file.name}`);
			return undefined;
		}
		const contentType = res.headers.get('content-type') || '';
		if (/^text\/html/i.test(contentType)) {
			console.warn(`  [AVISO] El enlace "${file.name}" devolvió HTML (¿Google Drive privado?), se omite.`);
			return undefined;
		}
		const buf = Buffer.from(await res.arrayBuffer());
		if (!buf.length || pareceHtml(buf)) {
			console.warn(`  [AVISO] El archivo "${file.name}" no es una imagen válida, se omite.`);
			return undefined;
		}

		const ext = extname(parsed.pathname).toLowerCase().replace(/[^.a-z0-9]/g, '') || '.jpg';
		const safeName = `${slugify(file.name.replace(/\.[^.]+$/, '') || 'imagen', 40) || 'imagen'}${ext}`;
		const asset = await sanity.assets.upload('image', buf, {
			filename: safeName,
			...(contentType.startsWith('image/') ? { contentType: contentType.split(';')[0] } : {}),
		});
		uploadedAssetByKey.set(cacheKey, asset._id);
		uploadedCount++;
		return {
			_type: 'image',
			asset: { _type: 'reference', _ref: asset._id },
			...(alt ? { alt } : {}),
		};
	} catch (err) {
		console.warn(`  [AVISO] Error subiendo imagen "${file.name}": ${err.message}`);
		return undefined;
	}
}

// ---------- Conversor de bloques Notion → Sanity Portable Text ----------

function richTextToSpans(items) {
	const children = [];
	const markDefs = [];

	for (const item of items ?? []) {
		const text = item.plain_text ?? '';
		if (!text) continue;
		const marks = [];
		const a = item.annotations ?? {};
		if (a.bold) marks.push('strong');
		if (a.italic) marks.push('em');
		if (a.underline) marks.push('underline');
		if (a.strikethrough) marks.push('strike-through');
		if (a.code) marks.push('code');
		if (a.color && a.color.endsWith('_background')) marks.push('resaltado');

		const href = safeHref(item.href);
		if (href) {
			const linkKey = key();
			markDefs.push({ _key: linkKey, _type: 'link', href });
			marks.push(linkKey);
		}
		children.push({ _type: 'span', _key: key(), text, marks });
	}

	if (!children.length) {
		children.push({ _type: 'span', _key: key(), text: '', marks: [] });
	}
	return { children, markDefs };
}

function makeTextBlock(style, richItems, listItem = undefined) {
	const { children, markDefs } = richTextToSpans(richItems);
	const hasContent = children.some((c) => c.text.length > 0);
	if (!hasContent) return null;
	return {
		_type: 'block',
		_key: key(),
		style,
		markDefs,
		children,
		...(listItem ? { listItem, level: 1 } : {}),
	};
}

function calloutColorToTono(color) {
	const c = String(color ?? '');
	if (c.includes('yellow') || c.includes('orange') || c.includes('red')) return 'alerta';
	if (c.includes('green')) return 'tip';
	if (c.includes('purple') || c.includes('pink')) return 'destacado';
	return 'info';
}

function blocksPlainText(nodes) {
	const parts = [];
	for (const n of nodes ?? []) {
		const data = n[n.type];
		if (data?.rich_text) {
			const t = plain(data.rich_text).trim();
			if (t) parts.push(t);
		}
		if (n.children?.length) {
			const sub = blocksPlainText(n.children);
			if (sub) parts.push(sub);
		}
	}
	return parts.join('\n\n');
}

/**
 * Extrae las convenciones especiales de Notion para Logros (lista con cifra en negrita)
 * y Entrevista (primera cita → fraseDestacada; Encabezado 3 + párrafos → Pregunta y Respuesta).
 */
async function convertNotionBlocksToPortableText(nodes, formato = 'periodico') {
	let working = [...nodes];
	const cifrasDestacadas = [];
	let fraseDestacada = '';

	// 1) Formato LOGROS: detectar primera lista de viñetas donde cada ítem inicia con número en negrita.
	if (formato === 'logros') {
		let i = 0;
		while (i < working.length) {
			if (working[i].type === 'bulleted_list_item') {
				let j = i;
				const parsed = [];
				let allMatch = true;
				while (j < working.length && working[j].type === 'bulleted_list_item') {
					const rt = working[j].bulleted_list_item?.rich_text ?? [];
					const first = rt[0];
					const val = first?.annotations?.bold ? first.plain_text.trim() : '';
					const rest = rt
						.slice(1)
						.map((x) => x.plain_text)
						.join('')
						.trim();
					if (val && val.length <= 12 && /\d/.test(val) && rest) {
						parsed.push({ _key: key(), _type: 'cifraLogro', valor: val, etiqueta: rest });
					} else {
						allMatch = false;
					}
					j++;
				}
				if (allMatch && parsed.length > 0 && parsed.length <= 6) {
					cifrasDestacadas.push(...parsed);
					let startRemove = i;
					if (i > 0 && ['heading_1', 'heading_2', 'heading_3'].includes(working[i - 1].type)) {
						const hText = plain(working[i - 1][working[i - 1].type]?.rich_text);
						if (/cifras|n[uú]meros|resultados/i.test(hText)) startRemove = i - 1;
					}
					working.splice(startRemove, j - startRemove);
					break;
				}
				i = j;
			} else {
				i++;
			}
		}
	}

	// 2) Formato ENTREVISTA: primera cita → fraseDestacada
	if (formato === 'entrevista') {
		const quoteIdx = working.findIndex((b) => b.type === 'quote');
		if (quoteIdx !== -1) {
			const qText = plain(working[quoteIdx].quote?.rich_text).trim();
			if (qText) {
				fraseDestacada = qText;
				working.splice(quoteIdx, 1);
			}
		}
	}

	const out = [];
	let idx = 0;

	while (idx < working.length) {
		const node = working[idx];

		// En ENTREVISTA, convertir Encabezado 3 + párrafos de respuesta en bloque LEGO "preguntaRespuesta"
		if (formato === 'entrevista' && node.type === 'heading_3') {
			const pregunta = plain(node.heading_3?.rich_text).trim();
			const respParts = [];
			let next = idx + 1;
			while (next < working.length && working[next].type === 'paragraph') {
				const txt = plain(working[next].paragraph?.rich_text).trim();
				if (txt) respParts.push(txt);
				next++;
			}
			if (pregunta && respParts.length > 0) {
				out.push({
					_type: 'preguntaRespuesta',
					_key: key(),
					pregunta,
					respuesta: respParts.join('\n\n'),
				});
				idx = next;
				continue;
			}
		}

		switch (node.type) {
			case 'paragraph': {
				const blk = makeTextBlock('normal', node.paragraph?.rich_text);
				if (blk) out.push(blk);
				if (node.children?.length) {
					const sub = await convertNotionBlocksToPortableText(node.children, 'periodico');
					out.push(...sub.cuerpo);
				}
				break;
			}
			case 'heading_1': {
				const blk = makeTextBlock('h2', node.heading_1?.rich_text);
				if (blk) out.push(blk);
				break;
			}
			case 'heading_2': {
				const blk = makeTextBlock('h3', node.heading_2?.rich_text);
				if (blk) out.push(blk);
				break;
			}
			case 'heading_3': {
				const blk = makeTextBlock('h4', node.heading_3?.rich_text);
				if (blk) out.push(blk);
				break;
			}
			case 'bulleted_list_item': {
				const blk = makeTextBlock('normal', node.bulleted_list_item?.rich_text, 'bullet');
				if (blk) out.push(blk);
				if (node.children?.length) {
					const sub = await convertNotionBlocksToPortableText(node.children, 'periodico');
					out.push(...sub.cuerpo);
				}
				break;
			}
			case 'numbered_list_item': {
				const blk = makeTextBlock('normal', node.numbered_list_item?.rich_text, 'number');
				if (blk) out.push(blk);
				if (node.children?.length) {
					const sub = await convertNotionBlocksToPortableText(node.children, 'periodico');
					out.push(...sub.cuerpo);
				}
				break;
			}
			case 'to_do': {
				const prefix = node.to_do?.checked ? '✅ ' : '⬜ ';
				const items = [{ plain_text: prefix, annotations: {}, href: null }, ...(node.to_do?.rich_text ?? [])];
				const blk = makeTextBlock('normal', items, 'bullet');
				if (blk) out.push(blk);
				break;
			}
			case 'quote': {
				const blk = makeTextBlock('blockquote', node.quote?.rich_text);
				if (blk) out.push(blk);
				break;
			}
			case 'callout': {
				const icono = node.callout?.icon?.type === 'emoji' ? node.callout.icon.emoji : '📌';
				const textoPrincipal = plain(node.callout?.rich_text).trim();
				const textoHijos = blocksPlainText(node.children);
				const texto = [textoPrincipal, textoHijos].filter(Boolean).join('\n\n');
				if (texto) {
					out.push({
						_type: 'aviso',
						_key: key(),
						icono,
						tono: calloutColorToTono(node.callout?.color),
						texto,
					});
				}
				break;
			}
			case 'toggle': {
				const titulo = plain(node.toggle?.rich_text).trim();
				const contenido = blocksPlainText(node.children);
				if (titulo) {
					out.push({
						_type: 'desplegable',
						_key: key(),
						titulo,
						contenido: contenido || titulo,
					});
				}
				break;
			}
			case 'divider': {
				out.push({ _type: 'separador', _key: key(), estilo: 'linea' });
				break;
			}
			case 'code': {
				const codigo = plain(node.code?.rich_text);
				if (codigo) {
					out.push({
						_type: 'codigo',
						_key: key(),
						lenguaje: node.code?.language || 'text',
						codigo,
					});
				}
				break;
			}
			case 'table': {
				const rows = (node.children ?? []).filter((c) => c.type === 'table_row');
				const filas = rows.map((r) => ({
					_type: 'fila',
					_key: key(),
					celdas: (r.table_row?.cells ?? []).map((cell) => plain(cell).trim()),
				}));
				if (filas.length) {
					out.push({
						_type: 'tablaSimple',
						_key: key(),
						tieneEncabezado: Boolean(node.table?.has_column_header),
						filas,
					});
				}
				break;
			}
			case 'image': {
				const img = node.image;
				const file =
					img?.type === 'file'
						? { name: 'imagen-cuerpo', url: img.file.url, hosted: true }
						: img?.type === 'external'
							? { name: 'imagen-cuerpo', url: img.external.url, hosted: false }
							: null;
				const pie = plain(img?.caption).trim();
				const uploaded = await uploadImageToSanity(file, pie || undefined);
				if (uploaded) {
					out.push({
						_type: 'imagenBloque',
						_key: key(),
						imagen: { _type: 'image', asset: uploaded.asset },
						...(pie ? { alt: pie, pie } : {}),
						ancho: 'normal',
					});
				}
				break;
			}
			case 'bookmark':
			case 'embed':
			case 'link_preview':
			case 'video': {
				const payload = node[node.type];
				const rawUrl = node.type === 'video' ? payload?.external?.url : payload?.url;
				const href = safeWebUrl(rawUrl);
				if (href) {
					const label = plain(payload?.caption).trim() || href;
					out.push({
						_type: 'botonBloque',
						_key: key(),
						texto: label,
						url: href,
						estilo: 'borde',
					});
				}
				break;
			}
			case 'synced_block':
			case 'column_list':
			case 'column': {
				if (node.children?.length) {
					const sub = await convertNotionBlocksToPortableText(node.children, 'periodico');
					out.push(...sub.cuerpo);
				}
				break;
			}
			default:
				break;
		}

		idx++;
	}

	return { cuerpo: out, cifrasDestacadas, fraseDestacada };
}

// ---------- Limpieza previa del dataset de Sanity ----------

async function limpiarSanity() {
	console.log('\n🧹 Limpiando documentos de prueba en Sanity (sin tocar documentos del sistema)...');
	const contentTypes = ['novedad', 'testimonio', 'aliado', 'miembro', 'cifra', 'sitio', 'pilar'];
	let borrados = 0;

	for (const type of contentTypes) {
		const ids = await sanity.fetch(`*[_type == $type]._id`, { type }, { perspective: 'raw' });
		if (!ids.length) continue;
		console.log(`  - Eliminando ${ids.length} doc(s) de tipo "${type}"`);
		if (!DRY_RUN) {
			const tx = sanity.transaction();
			for (const id of ids) tx.delete(id);
			await tx.commit();
		}
		borrados += ids.length;
	}

	const assetIds = await sanity.fetch(
		`*[_type in ["sanity.imageAsset", "sanity.fileAsset"]]._id`,
		{},
		{ perspective: 'raw' },
	);
	if (assetIds.length) {
		console.log(`  - Eliminando ${assetIds.length} asset(s) de prueba previos`);
		if (!DRY_RUN) {
			for (const id of assetIds) {
				try {
					await sanity.delete(id);
					borrados++;
				} catch {
					// Si algún asset aún está referenciado por algo externo, lo omitimos sin fallar.
				}
			}
		} else {
			borrados += assetIds.length;
		}
	}

	console.log(`✔ Limpieza lista (${borrados} registros eliminados).`);
}

// ---------- Migración principal ----------

async function upsert(doc) {
	if (DRY_RUN) return;
	await sanity.createOrReplace(doc);
}

async function migrar() {
	console.log(`🚀 Migración Notion → Sanity${DRY_RUN ? ' (SIMULACIÓN --dry-run)' : ''}`);

	if (LIMPIAR) {
		await limpiarSanity();
	}

	// 1. PILARES
	console.log('\n1/7 🏛️ Migrando Pilares...');
	const pilaresNotion = await queryNotionAll(requireEnv('NOTION_PILARES_ID'));
	const pilarIdMap = new Map();
	let pilaresCount = 0;

	for (const page of pilaresNotion) {
		const pr = page.properties;
		const nid = normalizeId(page.id);
		const sid = `pilar-${nid}`;
		const nombre = pTitle(pr, 'Nombre');
		if (!nombre) continue;
		const activo = pCheck(pr, 'Activo');
		const imagen = await uploadImageToSanity(pFiles(pr, 'Imagen')[0], nombre);
		const colorRaw = pSelect(pr, 'Color');

		await upsert({
			_id: sid,
			_type: 'pilar',
			nombre,
			slug: { _type: 'slug', current: slugify(nombre) || nid.slice(0, 8) },
			descripcion: pText(pr, 'Descripción') || undefined,
			imagen,
			color: colorRaw ? slugify(colorRaw) : 'morado',
			orden: pNumber(pr, 'Orden') ?? 99,
			correo: pEmail(pr, 'Correo del pilar') || undefined,
			activo,
		});
		pilarIdMap.set(nid, sid);
		pilaresCount++;
		console.log(`  ✓ ${nombre} (${activo ? 'activo' : 'inactivo'})`);
	}

	// 2. MIEMBROS
	console.log('\n2/7 👥 Migrando Miembros...');
	const miembrosNotion = await queryNotionAll(requireEnv('NOTION_MIEMBROS_ID'));
	const miembroIdMap = new Map();
	let miembrosCount = 0;

	for (const page of miembrosNotion) {
		const pr = page.properties;
		const nid = normalizeId(page.id);
		const sid = `miembro-${nid}`;
		const nombre = pTitle(pr, 'Nombre');
		if (!nombre) continue;
		const autoriza = pCheck(pr, 'Autoriza uso de imagen');
		const foto = autoriza ? await uploadImageToSanity(pFiles(pr, 'Foto')[0], nombre) : undefined;
		const pilaresRefs = pRelation(pr, 'Pilar')
			.map((pid) => pilarIdMap.get(pid))
			.filter(Boolean)
			.map((_ref) => ({ _type: 'reference', _ref, _key: key() }));

		await upsert({
			_id: sid,
			_type: 'miembro',
			nombre,
			cargo: pText(pr, 'Cargo') || undefined,
			rol: pSelect(pr, 'Rol') || undefined,
			bio: pText(pr, 'Bio') || undefined,
			autorizaUsoImagen: autoriza,
			foto,
			instagram: safeWebUrl(pUrl(pr, 'Instagram')) || undefined,
			linkedin: safeWebUrl(pUrl(pr, 'LinkedIn')) || undefined,
			web: safeWebUrl(pUrl(pr, 'Web personal')) || undefined,
			pilares: pilaresRefs.length ? pilaresRefs : undefined,
			mostrarEnWeb: pCheck(pr, 'Mostrar en la web'),
			orden: pNumber(pr, 'Orden') ?? 10,
		});
		miembroIdMap.set(nid, sid);
		miembrosCount++;
		console.log(`  ✓ ${nombre} (foto=${foto ? 'sí' : 'no'}, mostrar=${pCheck(pr, 'Mostrar en la web')})`);
	}

	// 3. TESTIMONIOS
	console.log('\n3/7 💬 Migrando Testimonios...');
	const testimoniosNotion = await queryNotionAll(requireEnv('NOTION_TESTIMONIOS_ID'));
	let testimoniosPub = 0;
	let testimoniosDraft = 0;

	for (const page of testimoniosNotion) {
		const pr = page.properties;
		const nid = normalizeId(page.id);
		const nombre = pTitle(pr, 'Nombre');
		const testimonio = pText(pr, 'Testimonio');
		if (!nombre || !testimonio) continue;

		const publicar = pCheck(pr, 'Publicar en la web');
		const autoriza = pCheck(pr, 'Autoriza uso de imagen');
		const esPublico = publicar && autoriza;
		const sid = esPublico ? `testimonio-${nid}` : `drafts.testimonio-${nid}`;
		const foto = autoriza ? await uploadImageToSanity(pFiles(pr, 'Foto')[0], nombre) : undefined;
		const pilarRef = pRelation(pr, 'Pilar')[0];
		const pilarSid = pilarRef ? pilarIdMap.get(pilarRef) : undefined;

		await upsert({
			_id: sid,
			_type: 'testimonio',
			nombre,
			rol: pSelect(pr, 'Rol') || undefined,
			carrera: pText(pr, 'Carrera') || undefined,
			ciclo: pText(pr, 'Ciclo') || undefined,
			frase: pText(pr, 'Frase destacada') || undefined,
			testimonio,
			habilidades: pMulti(pr, 'Habilidades'),
			foto,
			instagram: instagramHandle(pText(pr, 'Instagram')),
			...(pilarSid ? { pilar: { _type: 'reference', _ref: pilarSid } } : {}),
			orden: pNumber(pr, 'Orden') ?? 10,
			publicarEnWeb: publicar,
			autorizaUsoImagen: autoriza,
		});
		if (esPublico) testimoniosPub++;
		else testimoniosDraft++;
		console.log(`  ✓ ${nombre} (${esPublico ? '🟢 publicado' : '🔒 borrador privado'})`);
	}

	// 4. ALIADOS
	console.log('\n4/7 🤝 Migrando Aliados...');
	const aliadosNotion = await queryNotionAll(requireEnv('NOTION_ALIADOS_ID'));
	let aliadosCount = 0;

	for (const page of aliadosNotion) {
		const pr = page.properties;
		const nid = normalizeId(page.id);
		const nombre = pTitle(pr, 'Nombre');
		if (!nombre) continue;
		const mostrar = pCheck(pr, 'Mostrar en la web');
		const logo = await uploadImageToSanity(pFiles(pr, 'Logo')[0], nombre);
		const pilarRef = pRelation(pr, 'Pilar')[0];
		const pilarSid = pilarRef ? pilarIdMap.get(pilarRef) : undefined;

		await upsert({
			_id: `aliado-${nid}`,
			_type: 'aliado',
			nombre,
			logo,
			sitioWeb: safeWebUrl(pUrl(pr, 'Sitio web')) || undefined,
			tipo: pSelect(pr, 'Tipo') || undefined,
			descripcion: pText(pr, 'Descripción') || undefined,
			...(pilarSid ? { pilar: { _type: 'reference', _ref: pilarSid } } : {}),
			mostrarEnWeb: mostrar,
			orden: pNumber(pr, 'Orden') ?? 10,
		});
		aliadosCount++;
		console.log(`  ✓ ${nombre} (logo=${logo ? 'sí' : 'no'})`);
	}

	// 5. CIFRAS
	console.log('\n5/7 📊 Migrando Cifras...');
	const cifrasNotion = await queryNotionAll(requireEnv('NOTION_CIFRAS_ID'));
	let cifrasCount = 0;

	for (const page of cifrasNotion) {
		const pr = page.properties;
		const nid = normalizeId(page.id);
		const nombre = pTitle(pr, 'Nombre');
		const valor = pNumber(pr, 'Valor');
		if (!nombre || valor === null) continue;
		const actualizado = pDate(pr, 'Actualizado al')?.start?.slice(0, 10);

		await upsert({
			_id: `cifra-${nid}`,
			_type: 'cifra',
			nombre,
			valor,
			prefijo: pText(pr, 'Prefijo') || undefined,
			sufijo: pText(pr, 'Sufijo') || undefined,
			descripcion: pText(pr, 'Descripción') || undefined,
			mostrarEnWeb: pCheck(pr, 'Mostrar en la web'),
			orden: pNumber(pr, 'Orden') ?? 10,
			...(actualizado ? { actualizadoAl: actualizado } : {}),
		});
		cifrasCount++;
		console.log(`  ✓ ${pText(pr, 'Prefijo')}${valor}${pText(pr, 'Sufijo')} · ${nombre}`);
	}

	// 6. SITIO (Singleton `_id: "sitio"`)
	console.log('\n6/7 ⚙️ Migrando Configuración del Sitio...');
	const sitiosNotion = await queryNotionAll(requireEnv('NOTION_SITIO_ID'));
	if (sitiosNotion.length > 0) {
		const page = sitiosNotion[0];
		const pr = page.properties;
		const blocks = await fetchBlockTree(page.id);
		const { cuerpo: historia } = await convertNotionBlocksToPortableText(blocks, 'periodico');

		await upsert({
			_id: 'sitio',
			_type: 'sitio',
			nombre: pTitle(pr, 'Nombre') || 'LEAD UPN Trujillo',
			mision: pText(pr, 'Misión') || undefined,
			vision: pText(pr, 'Visión') || undefined,
			descripcion: pText(pr, 'Descripción corta') || undefined,
			correo: pEmail(pr, 'Correo público') || undefined,
			redes: {
				instagram: safeWebUrl(pUrl(pr, 'Instagram')) || undefined,
				linkedin: safeWebUrl(pUrl(pr, 'LinkedIn')) || undefined,
				tiktok: safeWebUrl(pUrl(pr, 'TikTok')) || undefined,
				facebook: safeWebUrl(pUrl(pr, 'Facebook')) || undefined,
				whatsapp: safeWebUrl(pUrl(pr, 'WhatsApp')) || undefined,
			},
			unete: {
				url: safeWebUrl(pUrl(pr, 'Link de Únete')) || undefined,
				texto: pText(pr, 'Texto de Únete') || undefined,
			},
			historia: historia.length ? historia : undefined,
		});
		console.log(`  ✓ Sitio actualizado (historia: ${historia.length} bloques)`);
	}

	// 7. NOVEDADES
	console.log('\n7/7 📰 Migrando Novedades...');
	const novedadesNotion = await queryNotionAll(requireEnv('NOTION_NOVEDADES_ID'));
	const usedSlugs = new Set();
	let novPub = 0;
	let novDraft = 0;
	let novArch = 0;

	for (const page of novedadesNotion) {
		const pr = page.properties;
		const nid = normalizeId(page.id);
		const titulo = pTitle(pr, 'Título');
		const resumen = pText(pr, 'Resumen');
		if (!titulo) {
			console.warn(`  [AVISO] Novedad sin título (${nid}), omitida.`);
			continue;
		}

		const estadoSlug = slugify(pStatus(pr, 'Estado') ?? '');
		const esPublicado = estadoSlug === 'publicado';
		const esArchivado = estadoSlug === 'archivado';
		const esRevision = estadoSlug === 'en-revision';

		const sid = esPublicado || esArchivado ? `novedad-${nid}` : `drafts.novedad-${nid}`;

		const formatoRaw = slugify(pSelect(pr, 'Formato') ?? '');
		const formato = FORMATOS_VALIDOS.has(formatoRaw) ? formatoRaw : 'periodico';

		const baseSlug = slugify(pText(pr, 'Slug')) || slugify(titulo) || nid.slice(0, 8);
		let slug = baseSlug;
		for (let n = 2; usedSlugs.has(slug); n++) slug = `${baseSlug}-${n}`;
		usedSlugs.add(slug);

		const textoAlt = pText(pr, 'Texto alternativo');
		const imagen = await uploadImageToSanity(pFiles(pr, 'Imagen principal')[0], textoAlt || titulo);
		const galeriaFiles = pFiles(pr, 'Galería');
		const galeria = [];
		for (const [i, gf] of galeriaFiles.entries()) {
			const up = await uploadImageToSanity(gf, `${titulo} (foto ${i + 1})`);
			if (up) galeria.push({ ...up, _key: key() });
		}

		const blocks = await fetchBlockTree(page.id);
		const { cuerpo, cifrasDestacadas, fraseDestacada } = await convertNotionBlocksToPortableText(blocks, formato);

		const fechaPub = pDate(pr, 'Fecha de publicación')?.start?.slice(0, 10);
		const ev = pDate(pr, 'Fecha del evento');
		const fechaEvento = ev?.start
			? {
					inicio: ev.start.includes('T') ? ev.start : `${ev.start}T12:00:00-05:00`,
					...(ev.end ? { fin: ev.end.includes('T') ? ev.end : `${ev.end}T13:00:00-05:00` } : {}),
					conHora: ev.start.includes('T'),
				}
			: undefined;

		const mod = slugify(pSelect(pr, 'Modalidad') ?? '');
		const modalidad = ['presencial', 'virtual', 'hibrido'].includes(mod) ? mod : undefined;
		const lugar = pPlace(pr, 'Lugar') || undefined;
		const botonUrl = safeWebUrl(pUrl(pr, 'Link del botón'));
		const boton = botonUrl ? { texto: pText(pr, 'Texto del botón') || 'Más información', url: botonUrl } : undefined;
		const dest = slugify(pSelect(pr, 'Destacado') ?? '');
		const destacado = dest === 'portada' || dest === 'destacada' ? dest : '';

		const pilarRef = pRelation(pr, 'Pilar')[0];
		const pilarSid = pilarRef ? pilarIdMap.get(pilarRef) : undefined;
		const autorRef = pRelation(pr, 'Autor')[0];
		const autorSid = autorRef ? miembroIdMap.get(autorRef) : undefined;

		const tiempoManual = pNumber(pr, 'Tiempo de lectura');
		const seo = pText(pr, 'Descripción SEO') || undefined;
		const creditos = pText(pr, 'Créditos de foto') || undefined;
		const slugsAnteriores = parseSlugsAnteriores(pText(pr, 'Slugs anteriores'), slug);
		const etiquetas = pMulti(pr, 'Etiquetas');
		const responsable = pResponsable(pr, 'Responsable');

		await upsert({
			_id: sid,
			_type: 'novedad',
			formato,
			titulo,
			slug: { _type: 'slug', current: slug },
			resumen: resumen || titulo,
			estadoEditorial: esRevision ? 'en-revision' : 'borrador',
			archivada: esArchivado,
			...(fechaPub ? { fechaPublicacion: fechaPub } : {}),
			imagen,
			creditos,
			...(galeria.length ? { galeria } : {}),
			...(fechaEvento ? { fechaEvento } : {}),
			modalidad,
			lugar,
			boton,
			...(etiquetas.length ? { etiquetas } : {}),
			destacado,
			...(pilarSid ? { pilar: { _type: 'reference', _ref: pilarSid } } : {}),
			...(autorSid ? { autor: { _type: 'reference', _ref: autorSid } } : {}),
			responsable,
			...(tiempoManual && tiempoManual >= 1 ? { tiempoLectura: Math.round(tiempoManual) } : {}),
			seoDescripcion: seo,
			...(slugsAnteriores.length ? { slugsAnteriores } : {}),
			...(cifrasDestacadas.length ? { cifrasDestacadas } : {}),
			...(fraseDestacada ? { fraseDestacada } : {}),
			...(cuerpo.length ? { cuerpo } : {}),
		});

		if (esArchivado) novArch++;
		else if (esPublicado) novPub++;
		else novDraft++;

		const etiquetaEstado = esPublicado ? '🟢 publicada' : esArchivado ? '🗄️ archivada' : esRevision ? '👀 en revisión (draft)' : '✏️ borrador (draft)';
		const extra = [
			cifrasDestacadas.length ? `${cifrasDestacadas.length} cifras` : null,
			fraseDestacada ? 'frase destacada' : null,
			imagen ? 'foto' : null,
			galeria.length ? `galería(${galeria.length})` : null,
		]
			.filter(Boolean)
			.join(', ');
		console.log(`  ✓ [${formato}] ${titulo} → ${etiquetaEstado}${extra ? ` (${extra})` : ''}`);
	}

	console.log('\n========================================');
	console.log(`✅ Migración ${DRY_RUN ? '(simulada) ' : ''}completada:`);
	console.log(`   • Pilares:     ${pilaresCount}`);
	console.log(`   • Miembros:    ${miembrosCount}`);
	console.log(`   • Testimonios: ${testimoniosPub} publicados + ${testimoniosDraft} borrador privado`);
	console.log(`   • Aliados:     ${aliadosCount}`);
	console.log(`   • Cifras:      ${cifrasCount}`);
	console.log(`   • Sitio:       ${sitiosNotion.length ? '1 (singleton)' : '0'}`);
	console.log(`   • Novedades:   ${novPub} publicadas + ${novDraft} borradores + ${novArch} archivadas`);
	console.log(`   • Imágenes:    ${uploadedCount} subidas a cdn.sanity.io`);
	console.log('========================================\n');
}

migrar().catch((err) => {
	console.error('\n❌ Error en la migración:', err);
	process.exit(1);
});
