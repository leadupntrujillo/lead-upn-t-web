import { esESLocale } from '@sanity/locale-es-es';
import { visionTool } from '@sanity/vision';
import { defineConfig } from 'sanity';
import { structureTool } from 'sanity/structure';
import { LeadStudioIcon } from './components/LeadStudioIcon';
import { LeadStudioNavbar } from './components/LeadStudioNavbar';
import { schemaTypes } from './schemaTypes';
import { defaultDocumentNode, structure } from './structure';
import { leadStudioTheme } from './theme';

const SINGLETON_TYPES = new Set(['sitio']);
const SINGLETON_ACTIONS = new Set(['publish', 'discardChanges', 'restore']);

export default defineConfig({
	name: 'lead-upn-trujillo',
	title: 'LEAD UPN Trujillo',
	subtitle: 'Redacción',
	icon: LeadStudioIcon,
	theme: leadStudioTheme,

	projectId: process.env.SANITY_STUDIO_PROJECT_ID || 'g45rwqx9',
	dataset: process.env.SANITY_STUDIO_DATASET || 'production',

	studio: {
		components: {
			navbar: LeadStudioNavbar,
		},
	},

	plugins: [
		structureTool({
			title: 'Redacción',
			structure,
			defaultDocumentNode,
		}),
		esESLocale({ title: 'Español' }),
		visionTool({ title: 'GROQ (técnico)' }),
	],

	schema: {
		types: schemaTypes,
		// Impide crear documentos duplicados del singleton "Configuración del Sitio".
		templates: (templates) => templates.filter(({ schemaType }) => !SINGLETON_TYPES.has(schemaType)),
	},

	document: {
		actions: (input, context) =>
			SINGLETON_TYPES.has(context.schemaType)
				? input.filter(({ action }) => action && SINGLETON_ACTIONS.has(action))
				: input,
	},
});
