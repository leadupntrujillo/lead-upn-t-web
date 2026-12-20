import type { NavbarProps } from 'sanity';
import { LeadMarkSvg } from './LeadStudioIcon';

/**
 * Cabecera institucional de LEAD UPN Trujillo encima de la barra nativa de Sanity Studio.
 * Responsive (ver `studio/styles/mobile-ios.css`): se compacta en móvil/iPhone para nunca
 * desbordar horizontalmente ni robar espacio innecesario.
 */
export function LeadStudioNavbar(props: NavbarProps) {
	return (
		<div className="lead-navbar">
			<div className="lead-navbar__bar">
				<div className="lead-navbar__left">
					<LeadMarkSvg size={24} />
					<span className="lead-navbar__brand">
						<span>LEAD</span>
						<span className="lead-navbar__sep" aria-hidden="true" />
						<span className="lead-navbar__campus">UPN TRUJILLO</span>
					</span>
					<span className="lead-navbar__badge">Sala de Redacción</span>
				</div>

				<a
					className="lead-navbar__cta"
					href="https://leadupntrujillo.com"
					target="_blank"
					rel="noopener noreferrer"
				>
					<span className="lead-navbar__cta-full">Ver web pública ↗</span>
					<span className="lead-navbar__cta-short">Web ↗</span>
				</a>
			</div>

			<div className="lead-navbar__stripe" aria-hidden="true" />

			{props.renderDefault(props)}
		</div>
	);
}
