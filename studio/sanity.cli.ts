import { defineCliConfig } from 'sanity/cli';

export default defineCliConfig({
	api: {
		projectId: process.env.SANITY_STUDIO_PROJECT_ID || 'g45rwqx9',
		dataset: process.env.SANITY_STUDIO_DATASET || 'production',
	},
	/**
	 * Subdominio público donde vive el panel de editores: https://leadupn.sanity.studio
	 * Si deseas otro subdominio al ejecutar `pnpm studio:deploy`, cámbialo aquí.
	 */
	studioHost: 'leadupn',
	deployment: {
		appId: 'se3hl686baz3i12kdyj6ciz2',
		autoUpdates: false,
	},
});
