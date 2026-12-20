![LEAD UPN Trujillo](./docs/portada.webp)

# LEAD UPN Trujillo — Web Oficial

**LEAD** = **L**earn, **E**xplore, **A**spire, **D**iscover. Organización estudiantil de liderazgo con propósito de la Universidad Privada del Norte (UPN), sede Trujillo, Perú. Capítulo local de LEAD Americas.

Sitio en producción: **[leadupntrujillo.com](https://leadupntrujillo.com)** · Panel editorial: **[leadupn.sanity.studio](https://leadupn.sanity.studio)**.

## Stack

| Tecnología | Rol |
|---|---|
| Astro 7 | Framework estático (SSG) + `prefetch` al pasar el cursor |
| Sanity CMS (`studio/`) | CMS editorial activo en `main` (respaldo compatible con Notion vía `CMS_SOURCE=notion`) |
| Three.js (`0.187.0`) | Auki 3D en el hero (carga en diferido tras `load`) |
| Cloudflare Workers Static Assets | Hosting estático (`wrangler.jsonc` con soporte para `previews`) |
| GitHub Actions + Lighthouse CI | Tests, tipos, build, enlaces internos y auditoría móvil |
| pnpm (`10.22.0`) + Node.js `>=22.12.0` | Gestor de paquetes y runtime |

> Guías detalladas: [`docs/arquitectura.md`](./docs/arquitectura.md) · [`docs/sanity-cms.md`](./docs/sanity-cms.md).

## Empezar

```bash
pnpm install
pnpm dev               # http://localhost:4321 (usa Sanity por defecto)
```

Otros comandos:
- **Web:** `pnpm build`, `pnpm preview`, `pnpm check` (tipos), `pnpm test` (Vitest), `pnpm sync` (re-sincroniza colecciones), `pnpm iconos` (regenera favicon e íconos desde `public/brand/lead-mark.svg`).
- **Sanity Studio:** `pnpm studio:dev`, `pnpm --dir studio typecheck`, `pnpm studio:build`, `pnpm studio:deploy`.

## Variables de entorno

Crea un archivo `.env` en la raíz (está en `.gitignore`: nunca se sube):

```env
# CMS principal (activo por defecto en main)
CMS_SOURCE=sanity
SANITY_PROJECT_ID=g45rwqx9
SANITY_DATASET=production

# Opcional (solo local): muestra borradores en `pnpm dev` (se ignora en build/producción)
# SANITY_PREVIEW=true
# SANITY_API_READ_TOKEN=
```

*(Si necesitas volver temporalmente a Notion, define `CMS_SOURCE=notion` junto con `NOTION_TOKEN` y los 7 `NOTION_*_ID` en `.env` o en Cloudflare).*

## Cómo funciona la arquitectura

```text
Sanity Studio (studio/ → leadupn.sanity.studio)  [o Notion si CMS_SOURCE=notion]
  → loaders de Content Layer  (src/lib/sanity/ y respaldo src/lib/notion/)
  → tipos y formatos comunes  (src/lib/cms/)
  → colecciones tipadas       (src/content.config.ts)
  → consultas unificadas      (src/lib/queries.ts)
  → páginas Astro + SEO/IA    (src/pages/) → dist/ → Cloudflare
```

- **7 colecciones tipadas:** `novedades`, `pilares`, `miembros`, `testimonios`, `aliados`, `cifras` y `sitio` (singleton con misión, visión, descripción, redes, correo, "Únete" e historia de "Nosotros").
- **Reglas de publicación:** novedades `Publicado` con fecha ≤ hoy (hora de Lima); testimonios con `Publicar en la web` y `Autoriza uso de imagen`; miembros con `Mostrar en la web` (sin foto si no autorizan imagen; nunca se publican correos privados); aliados y cifras con `Mostrar en la web`; pilares `Activo`.
- **Los 9 formatos de novedad** (`src/lib/cms/formatos.ts`): Periódico, Anuncio, Post IG, Evento, Convocatoria, Galería, Logros, Entrevista y Breve, cada uno con plantilla propia (`src/components/formatos/`).
- **Slugs anteriores:** redirigen automáticamente (`301`) al slug vigente sin romper enlaces compartidos.

## SEO y legibilidad para buscadores e IAs

- **Metadatos y datos estructurados (`src/components/Seo.astro`, `src/lib/seo.ts`):** título, descripción, URL canónica sin `.html`, `meta robots` (`index, follow, max-image-preview:large, max-snippet:-1`), Open Graph, tarjeta de X, imágenes OG dinámicas (`1200×630` en `/og/`) y JSON-LD de `schema.org`:
  - `Organization` (LEAD UPN Trujillo, `parentOrganization: LEAD Americas`, `memberOf: UPN`, `areaServed: Trujillo`) + `WebSite`.
  - `NewsArticle` (con `articleSection` y `keywords`) o `Event` por novedad.
  - `AboutPage`, `ContactPage`, `CollectionPage`, `BreadcrumbList` y vínculo bidireccional `Organization.member` ↔ `Person` (con anclas `#slug`, foto autorizada y `sameAs`) en `/equipo`.
- **Rastreo automático (`robots.txt` y `sitemap-index.xml`):**
  - `src/pages/robots.txt.ts` permite explícitamente buscadores tradicionales (`*`) y rastreadores/asistentes de IA (`OAI-SearchBot`, `ChatGPT-User`, `GPTBot`, `Claude-SearchBot`, `Claude-User`, `ClaudeBot`, `PerplexityBot`, `Perplexity-User`, `Google-Extended`, `Applebot-Extended`).
  - `astro.config.mjs` genera `sitemap-index.xml` con `<lastmod>` actualizado en cada compilación para que Google detecte cambios automáticamente.
- **Endpoints para IA (`llmstxt.org`):**
  - `/llms.txt` (`src/pages/llms.txt.ts`): resumen estructurado en Markdown con enlaces y metadatos principales.
  - `/llms-full.txt` (`src/pages/llms-full.txt.ts`): base de conocimiento pública completa en Markdown (misión, visión, historia, pilares, cifras, aliados, equipo público, testimonios y cuerpo de novedades).
  - `/rss.xml`: feed RSS de las últimas 30 novedades.

## Estructura

```text
public/                 Logos, Auki 3D, íconos y _headers (CSP + caché + UTF-8)
studio/                 Sanity Studio editorial en español (mobile/iOS + preview 1120px/390px)
src/content.config.ts   Colecciones tipadas (Sanity por defecto + respaldo Notion)
src/lib/cms/            Esquemas, formatos y tipos comunes agnósticos al CMS
src/lib/sanity/         Loaders de Sanity, Portable Text LEGO e imágenes CDN
src/lib/notion/         Loaders de respaldo para Notion
src/lib/seo.ts          URLs canónicas y generadores JSON-LD (schema.org)
src/lib/llms.ts         Generadores puros de /llms.txt y /llms-full.txt
src/lib/og/             Generador de tarjetas Open Graph 1200×630 (satori + resvg)
src/layouts/            Layout base (cabecera, pie, fuentes @fontsource)
src/components/         UI, Auki 3D, tarjetas y plantillas por formato (formatos/)
src/styles/             Tokens de marca, movimiento GPU y estilos de lectura
src/pages/              Inicio, /nosotros, /equipo, /contacto, /novedades, /pilares,
                        /etiquetas, /og/*, robots.txt, rss.xml, llms.txt y llms-full.txt
wrangler.jsonc          Configuración de Cloudflare Workers Static Assets + previews
lighthouserc.json       Umbrales de Lighthouse móvil en CI
```

## Manual de operación

### Publicar contenido y despliegues
1. **Contenido editorial:** los editores publican en `https://leadupn.sanity.studio`; el webhook dispara el Deploy Hook de Cloudflare (~1–2 min). Las novedades programadas a futuro se publican solas a las **6:00 a. m. (Lima)** vía `.github/workflows/deploy-diario.yml`.
2. **Cambios de código en la web:** `git push` a `main` despliega automáticamente la web en Cloudflare y ejecuta `.github/workflows/ci.yml` (tests, tipos, build, enlaces internos y Lighthouse móvil: Performance ≥ 90; Accesibilidad, SEO y Buenas Prácticas ≥ 95).
3. **Cambios en `studio/`:** el Studio se despliega por separado ejecutando `pnpm studio:deploy`.

### Indexación automática en Google
Registra **una sola vez** el dominio en Google Search Console y envía `https://leadupntrujillo.com/sitemap-index.xml`. A partir de ahí, cada deploy actualiza `<lastmod>` y Google reindexa los cambios automáticamente sin enviar páginas una por una.

### Lanzar la política de privacidad
`src/pages/privacidad.astro` es un borrador con `[corchetes]` y `noindex`. Cuando el equipo lo valide: completa los datos, cambia `pendiente = false` y quita `privacidad` del filtro del sitemap en `astro.config.mjs`.
