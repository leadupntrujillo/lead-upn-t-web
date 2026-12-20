# Arquitectura: Sanity CMS → Astro SSG → Cloudflare → Visitantes e IAs

La web es **100% estática (SSG)**: no hay servidor consultando el CMS cuando alguien entra. Todo se lee de **Sanity** (o de Notion si `CMS_SOURCE=notion`) **una vez al compilar** (`pnpm build`) y se publica como HTML, CSS, JS, imágenes y archivos de metadatos (`sitemap-index.xml`, `robots.txt`, `rss.xml`, `llms.txt`, `llms-full.txt`) en Cloudflare.

```mermaid
flowchart TD
    subgraph CMS["① Sanity Studio (studio/ → leadupn.sanity.studio)"]
        NOV["Novedades (9 formatos + bloques LEGO)"]
        PIL["Pilares"]
        MIE["Miembros (Mostrar en la web + permiso de foto)"]
        TES["Testimonios (Publicar + permiso de foto)"]
        ALI["Aliados"]
        CIF["Cifras"]
        SIT["Sitio (singleton: misión, visión, redes, Únete, historia)"]
    end

    subgraph T["② Disparadores de compilación"]
        T1["git push a main (código)"]
        T2["Webhook de Sanity al pulsar Publicar"]
        T3["Cron diario 6:00 a. m. Lima (deploy-diario.yml)"]
    end

    subgraph B["③ Build en Cloudflare / CI: pnpm build = astro build"]
        L["Loaders · src/lib/sanity/ (y respaldo src/lib/notion/)"]
        Z["Esquemas comunes · src/lib/cms/schemas.ts"]
        S["Astro Content Layer · src/content.config.ts"]
        Q["Consultas · src/lib/queries.ts"]
        P["Páginas · src/pages/ (/, /nosotros, /equipo, /novedades, /pilares, /contacto, /etiquetas)"]
        SEO["Seo.astro + seo.ts (canónicas, OG, JSON-LD: Organization, Person, NewsArticle, Event)"]
        AI["llms.ts → /llms.txt y /llms-full.txt + robots.txt + rss.xml + sitemap-index.xml (lastmod)"]
        OG["og/ · satori + resvg (PNG 1200×630 por novedad)"]
        D["dist/ (sitio estático completo)"]
    end

    subgraph V["④ Cloudflare Workers Static Assets (wrangler.jsonc)"]
        VJ["public/_headers (CSP, HSTS, UTF-8 en .txt, caché) + previews en PRs"]
    end

    subgraph U["⑤ Consumo"]
        BR["Visitantes · Google / Bing · Asistentes de IA (ChatGPT, Claude, Perplexity, Gemini)"]
    end

    CMS --> T
    T1 & T2 & T3 --> L
    L --> Z --> S --> Q --> P
    Q --> AI
    P --> SEO
    P --> OG
    SEO & OG & AI --> D --> VJ --> BR
```

## Las capas en una frase

| Capa | Dónde | Qué hace |
|---|---|---|
| Contenido | `studio/` (`leadupn.sanity.studio`) | El equipo edita contenido con vista previa en vivo (Escritorio 1120px / Celular 390px / Tarjeta / Redes). |
| Loaders (en build) | `src/lib/sanity/`, `src/lib/notion/`, `src/lib/cms/` | Lee el CMS, valida esquemas, aplica reglas de publicación y convierte bloques a HTML seguro. |
| Datos | `src/content.config.ts`, `src/lib/queries.ts` | Colecciones tipadas; las páginas nunca llaman directamente a APIs externas. |
| Frontend y SEO/IA | `src/pages/`, `src/components/`, `src/lib/seo.ts`, `src/lib/llms.ts` | Renderiza HTML semántico, datos estructurados `schema.org` y archivos `/llms.txt` + `/llms-full.txt`. |
| Hosting y calidad | `wrangler.jsonc`, `public/_headers`, `.github/workflows/ci.yml`, `lighthouserc.json` | Sirve `dist/` desde Cloudflare con CSP estricta, previews por rama y CI con Lighthouse móvil. |

## Qué pasa cuando alguien publica contenido

1. En `leadupn.sanity.studio` el editor completa los campos y pulsa **Publicar**.
2. El webhook de Sanity llama al Deploy Hook de Cloudflare (o, si es una publicación programada a futuro, espera al build diario de las 6:00 a. m. Lima).
3. `astro build` regenera las páginas HTML, tarjetas OG, `sitemap-index.xml` (con nuevo `<lastmod>`), `rss.xml`, `llms.txt` y `llms-full.txt`.
4. Cloudflare publica la versión nueva en ~1–2 minutos; si algo falla en el build, mantiene activa la versión anterior.
