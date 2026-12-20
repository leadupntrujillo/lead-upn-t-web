import type { NavbarProps } from 'sanity';
import { LeadMarkSvg } from './LeadStudioIcon';

/**
 * Cabecera institucional de LEAD UPN Trujillo encima de la barra nativa de Sanity Studio:
 * fondo marino/noche, símbolo oficial en degradado, enlace rápido a la web pública
 * y filete inferior Coral → Magenta → Morado.
 */
export function LeadStudioNavbar(props: NavbarProps) {
	return (
		<div>
			<div
				style={{
					display: 'flex',
					alignItems: 'center',
					justifyContent: 'space-between',
					gap: 12,
					padding: '7px 16px',
					background:
						'radial-gradient(60% 180% at 100% 0%, rgba(140, 63, 209, 0.35), transparent 60%), radial-gradient(45% 180% at 0% 100%, rgba(214, 41, 122, 0.25), transparent 60%), #0b0e33',
					color: '#ffffff',
					fontFamily: 'system-ui, -apple-system, "Segoe UI", sans-serif',
					fontSize: 12,
				}}
			>
				<div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
					<LeadMarkSvg size={26} />
					<span style={{ display: 'flex', alignItems: 'center', gap: 8, letterSpacing: '0.08em', fontWeight: 700 }}>
						<span>LEAD</span>
						<span style={{ width: 2, height: 14, background: '#d6297a', display: 'inline-block' }} />
						<span style={{ color: '#e8e7f7', fontWeight: 600 }}>UPN TRUJILLO</span>
					</span>
					<span
						style={{
							padding: '2px 8px',
							borderRadius: 999,
							background: 'rgba(255, 255, 255, 0.12)',
							color: '#e86bb0',
							fontWeight: 600,
							fontSize: 11,
						}}
					>
						Sala de Redacción
					</span>
				</div>

				<a
					href="https://leadupntrujillo.com"
					target="_blank"
					rel="noopener noreferrer"
					style={{
						color: '#ffffff',
						textDecoration: 'none',
						fontWeight: 600,
						fontSize: 11,
						padding: '4px 10px',
						borderRadius: 999,
						background: 'linear-gradient(100deg, #d6297a, #8c3fd1)',
						whiteSpace: 'nowrap',
					}}
				>
					Ver web pública ↗
				</a>
			</div>

			{/* Filete degradado oficial LEAD */}
			<div
				style={{
					height: 3,
					background: 'linear-gradient(90deg, #f0606a 0%, #d6297a 55%, #8c3fd1 100%)',
				}}
			/>

			{props.renderDefault(props)}
		</div>
	);
}
