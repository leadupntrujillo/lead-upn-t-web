import { buildLegacyTheme } from 'sanity';

/**
 * Paleta oficial de LEAD UPN Trujillo aplicada a Sanity Studio:
 * - Marino institucional: #161A4E / Noche: #0B0E33
 * - Acento degradado: Coral #F0606A → Magenta #D6297A → Morado #8C3FD1
 * - Papel y tinta: #F6F5FB / #161A4E
 */
const props = {
	'--my-white': '#ffffff',
	'--my-paper': '#f6f5fb',
	'--my-navy': '#161a4e',
	'--my-night': '#0b0e33',
	'--my-muted': '#555a88',
	'--my-magenta': '#d6297a',
	'--my-purple': '#8c3fd1',
	'--my-coral': '#f0606a',
	'--my-green': '#1f7a3d',
	'--my-amber': '#d97706',
	'--my-red': '#e5484d',
};

export const leadStudioTheme = buildLegacyTheme({
	/* Colores base */
	'--black': props['--my-navy'],
	'--white': props['--my-white'],
	'--gray': props['--my-muted'],
	'--gray-base': props['--my-muted'],

	/* Superficie y texto */
	'--component-bg': props['--my-white'],
	'--component-text-color': props['--my-navy'],

	/* Marca LEAD */
	'--brand-primary': props['--my-magenta'],
	'--focus-color': props['--my-magenta'],

	/* Botones */
	'--default-button-color': props['--my-muted'],
	'--default-button-primary-color': props['--my-purple'],
	'--default-button-success-color': props['--my-green'],
	'--default-button-warning-color': props['--my-amber'],
	'--default-button-danger-color': props['--my-red'],

	/* Estados */
	'--state-info-color': props['--my-purple'],
	'--state-success-color': props['--my-green'],
	'--state-warning-color': props['--my-amber'],
	'--state-danger-color': props['--my-red'],

	/* Navegación superior */
	'--main-navigation-color': props['--my-navy'],
	'--main-navigation-color--inverted': props['--my-white'],
});
