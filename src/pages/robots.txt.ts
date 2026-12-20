import type { APIRoute } from 'astro';

const BOTS_IA = [
	'OAI-SearchBot',
	'ChatGPT-User',
	'GPTBot',
	'Claude-SearchBot',
	'Claude-User',
	'ClaudeBot',
	'PerplexityBot',
	'Perplexity-User',
	'Google-Extended',
	'Applebot-Extended',
];

/**
 * robots.txt: permite la indexación en Google, Bing y buscadores/asistentes de IA.
 * Solo excluye /404 (las páginas en borrador como /privacidad usan meta noindex para que
 * los rastreadores puedan leer la directiva). Referencia al sitemap y a llms.txt.
 */
export const GET: APIRoute = ({ site }) => {
	const base = site ?? 'https://leadupntrujillo.com';
	const sitemap = new URL('/sitemap-index.xml', base).toString();
	const llms = new URL('/llms.txt', base).toString();
	const llmsFull = new URL('/llms-full.txt', base).toString();

	const bloquesIa = BOTS_IA.map((bot) => `User-agent: ${bot}\nAllow: /\nDisallow: /404`).join('\n\n');

	const cuerpo = [
		'# LEAD UPN Trujillo — Buscadores y asistentes de IA bienvenidos',
		`# Resumen para LLMs: ${llms}`,
		`# Contenido completo para LLMs: ${llmsFull}`,
		'',
		'User-agent: *',
		'Allow: /',
		'Disallow: /404',
		'',
		bloquesIa,
		'',
		`Sitemap: ${sitemap}`,
		'',
	].join('\n');

	return new Response(cuerpo, {
		headers: { 'Content-Type': 'text/plain; charset=utf-8' },
	});
};
