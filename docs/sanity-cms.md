# Sanity CMS + Studio Editorial — LEAD UPN Trujillo

**Sanity** (plan Free, `projectId: g45rwqx9`) es el CMS editorial activo en `main`, manteniendo el sitio público 100% estático en Astro + Cloudflare y compatibilidad de respaldo con Notion vía `CMS_SOURCE=notion`.

## Arquitectura

```text
Editores (5–15, login con Google)
        │
        ▼
Sanity Studio (`studio/`, alojado gratis en https://leadupn.sanity.studio)
  • UI 100% en español (@sanity/locale-es-es) adaptada a móvil e iOS Safari
  • 7 colecciones + Singleton "Configuración del Sitio"
  • Guía interactiva por formato + bloques "LEGO"
  • Vista previa en vivo: Escritorio (1120px escalado + Abrir 100%) / Celular (390px) / Tarjeta / Redes
        │
        ├─ Al pulsar "Publicar" ──► Webhook → Cloudflare Deploy Hook (~1 min)
        └─ Todos los días 6:00 a.m. Lima ──► deploy-diario.yml (publica programadas)
        │
        ▼
Astro SSG (`src/lib/sanity/` → `src/content.config.ts`)
  • Lee Sanity CDN en build (0 llamadas en visitas del público)
  • Imágenes optimizadas desde cdn.sanity.io (`auto=format`, 480/960/1600w)
  • Tarjetas OG (`/og/novedades/<slug>.png`) + `sitemap-index.xml` (`lastmod`) + `/llms.txt` y `/llms-full.txt`
```

## Variables de entorno

```env
# Activa Sanity (por defecto en esta rama). Usa "notion" para volver temporalmente a Notion.
CMS_SOURCE=sanity
SANITY_PROJECT_ID=g45rwqx9
SANITY_DATASET=production

# OPCIONAL (solo local): para ver borradores (`drafts.*`) en `pnpm dev`.
# Nunca se aplica en `pnpm build` ni en Cloudflare.
# SANITY_PREVIEW=true
# SANITY_API_READ_TOKEN=
```

## Comandos locales

- **Web Astro:** `pnpm dev`, `pnpm build`, `pnpm check`, `pnpm test`
- **Sanity Studio (panel de editores):**
  - Instalar una vez: `pnpm --dir studio install`
  - Abrir local: `pnpm studio:dev` (`http://localhost:3333`)
  - Validar tipos: `pnpm --dir studio typecheck`
  - Compilar: `pnpm studio:build`
  - Publicar en `leadupn.sanity.studio`: `pnpm studio:deploy`
  - Re-ejecutar migración desde Notion (opcional, idempotente):
    `cd studio && .\node_modules\.bin\sanity.cmd exec scripts\migrar-notion-a-sanity.mjs --with-user-token` (agrega `-- --limpiar` para vaciar antes o `-- --dry-run` para simular).

## Checklist de configuración en `sanity.io/manage` (Proyecto `g45rwqx9`)

1. **Desplegar el panel visual (`leadupn.sanity.studio`):**
   - Ejecuta `pnpm --dir studio exec sanity login` (inicia sesión con tu cuenta) y luego `pnpm studio:deploy`.
   - Si prefieres otro subdominio, cámbialo en `studio/sanity.cli.ts` (`studioHost`).
2. **CORS Origins (`API → CORS origins`):**
   - Agrega `http://localhost:3333` (con *Allow credentials* activado) para desarrollo local.
   - Agrega `https://leadupn.sanity.studio` (con *Allow credentials* activado).
   - Agrega `https://leadupntrujillo.com` (sin credenciales).
3. **Invitar editores (`Members → Invite members`):**
   - Invita a los 5–15 editores por correo. Entran en `https://leadupn.sanity.studio` con **Continue with Google**.
4. **Webhook de publicación instantánea (`API → Webhooks → Create webhook`):**
   - **URL:** tu `CLOUDFLARE_DEPLOY_HOOK` (mismo que ya tienes en `.env` / GitHub Secrets).
   - **Dataset:** `production`
   - **Trigger on:** `Create`, `Update`, `Delete`
   - **Filter:** `_type in ["novedad", "pilar", "miembro", "testimonio", "aliado", "cifra", "sitio"]`
   - **HTTP method:** `POST`
   - **Importante:** mantén activo `.github/workflows/deploy-diario.yml` para que las novedades programadas a fecha futura y los cierres de convocatorias se actualicen solos a las 6:00 a. m. (Lima).
5. **Privacidad (dataset público en plan Free):**
   - Los **Borradores (*Drafts*)** son privados (requieren login).
   - Los documentos **Publicados** son consultables públicamente en el dataset `production`.
   - Por eso: **nunca** guardar correos/teléfonos personales de miembros, **no subir foto** si `autorizaUsoImagen` es falso, y dejar testimonios sin permiso en **Borrador** (sin pulsar *Publicar*).

## Guía rápida para editores

1. Entra a `https://leadupn.sanity.studio` con tu cuenta de Google.
2. En el menú izquierdo abre **📰 Novedades → Todas las novedades** y pulsa **+ Crear**.
3. Elige el **Formato** (Periódico, Evento, Convocatoria, Entrevista, Logros, Galería, Post IG, Anuncio o Breve):
   - Verás aparecer solo los campos necesarios y una **Guía rápida** que marca lo que falta.
4. Escribe el contenido y usa **`+ Insertar`** en el cuerpo para agregar bloques especiales (Pregunta/Respuesta, Cita destacada, Cifras, Aviso, Desplegable, Botón, Imagen, Tabla).
5. Haz clic en la pestaña **👁️ Vista previa** arriba para revisar cómo se ve en **Escritorio**, **Celular (390px)**, **Tarjeta** y **Google / Redes** en tiempo real.
6. En **🏷️ Publicación**:
   - Si quieres que el editor jefe lo revise primero, marca **👀 Listo para revisión** y **NO** pulses *Publicar*.
   - Si eliges una **Fecha de publicación futura** y pulsas **Publicar**, saldrá al aire automáticamente ese día a las 6:00 a. m. (hora de Lima).
7. En **🔍 URL y SEO**, presiona **Generar** en el campo **Slug**.
8. Cuando todo esté listo, pulsa el botón verde **Publicar**: en ~1–2 minutos aparecerá en `leadupntrujillo.com`.
