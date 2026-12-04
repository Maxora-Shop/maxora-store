import type { IncomingMessage, ServerResponse } from 'http';
import fs from 'fs';
import path from 'path';
import { getWorkerApiBase } from './_workerProxy';

const BASE_URL = 'https://maxorabd.com';

function escapeXml(unsafe: string): string {
  if (!unsafe) return '';
  return String(unsafe)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function cleanSlug(text: string): string {
  if (!text) return '';
  return String(text)
    .toLowerCase()
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\u0980-\u09ff\s-]/g, '')
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function isPublicItem(data: any): boolean {
  if (!data) return false;
  if (data.active === 0 || data.active === false || data.active === '0' || data.active === 'false') return false;
  if (data.deleted === true || data.deleted === 1 || data.is_deleted === true) return false;
  if (data.status && ['draft', 'inactive', 'archived', 'deleted', 'unpublished', 'hidden'].includes(String(data.status).trim().toLowerCase())) {
    return false;
  }
  return Boolean(data.name || data.title || data.slug || data.id);
}

function buildFallbackSitemapXml(): string {
  const today = new Date().toISOString().split('T')[0];
  let products: any[] = [];
  let categories: any[] = [];
  let subcategories: any[] = [];

  try {
    const dbPath = path.join(process.cwd(), 'maxora_db.json');
    if (fs.existsSync(dbPath)) {
      const dbData = JSON.parse(fs.readFileSync(dbPath, 'utf8'));
      if (Array.isArray(dbData.products)) products = dbData.products.filter(isPublicItem);
      if (Array.isArray(dbData.categories)) categories = dbData.categories.filter(isPublicItem);
      if (Array.isArray(dbData.subcategories)) subcategories = dbData.subcategories.filter(isPublicItem);
    }
  } catch {
    // Emergency minimal sitemap
  }

  const productUrls = products
    .map((p) => {
      const slug = cleanSlug(p.slug || p.name || String(p.id));
      if (!slug) return '';
      const rawDate = String(p.updated_at || p.created_at || today);
      const lastMod = rawDate.includes('T') ? rawDate.split('T')[0] : rawDate;
      const validDate = /^\d{4}-\d{2}-\d{2}$/.test(lastMod) ? lastMod : today;
      return `  <url>\n    <loc>${escapeXml(`${BASE_URL}/product/${slug}`)}</loc>\n    <lastmod>${escapeXml(validDate)}</lastmod>\n    <changefreq>daily</changefreq>\n    <priority>0.9</priority>\n  </url>`;
    })
    .filter(Boolean)
    .join('\n');

  const categoryUrls = categories
    .map((c) => {
      const slug = cleanSlug(c.slug || c.name || c.id);
      if (!slug) return '';
      return `  <url>\n    <loc>${escapeXml(`${BASE_URL}/category/${slug}`)}</loc>\n    <lastmod>${escapeXml(today)}</lastmod>\n    <changefreq>daily</changefreq>\n    <priority>0.8</priority>\n  </url>`;
    })
    .filter(Boolean)
    .join('\n');

  const subcategoryUrls = subcategories
    .map((s) => {
      const cat = categories.find((c) => String(c.id) === String(s.category_id) || c.slug === s.category_slug);
      const catSlug = cleanSlug(cat?.slug || cat?.name || s.category_slug || s.category_id || '');
      const subSlug = cleanSlug(s.slug || s.name || s.id);
      if (!subSlug) return '';
      const loc = catSlug ? `${BASE_URL}/category/${catSlug}/${subSlug}` : `${BASE_URL}/category/${subSlug}`;
      return `  <url>\n    <loc>${escapeXml(loc)}</loc>\n    <lastmod>${escapeXml(today)}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.7</priority>\n  </url>`;
    })
    .filter(Boolean)
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${escapeXml(`${BASE_URL}/`)}</loc>
    <lastmod>${escapeXml(today)}</lastmod>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>${escapeXml(`${BASE_URL}/track`)}</loc>
    <lastmod>${escapeXml(today)}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.5</priority>
  </url>
${categoryUrls ? `${categoryUrls}\n` : ''}${subcategoryUrls ? `${subcategoryUrls}\n` : ''}${productUrls}
</urlset>`;
}

let cachedSitemapXml: string | null = null;
let cacheTimestamp = 0;
const CACHE_TTL_MS = 5 * 60 * 1000;

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  try {
    const now = Date.now();
    const reqUrl = req.url || '';
    const isForceRefresh =
      reqUrl.includes('refresh=1') ||
      reqUrl.includes('refresh=true') ||
      req.headers['cache-control'] === 'no-cache';

    if (!isForceRefresh && cachedSitemapXml && now - cacheTimestamp < CACHE_TTL_MS) {
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/xml; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=300, s-maxage=600, stale-while-revalidate=86400');
      res.setHeader('X-Sitemap-Source', 'memory-cache');
      res.end(cachedSitemapXml);
      return;
    }

    const workerBase = getWorkerApiBase();
    let sitemapXml = '';
    let source = 'maxora-db-fallback';

    try {
      const upstream = await fetch(`${workerBase}/api/sitemap`, {
        method: 'GET',
        headers: { Accept: 'application/xml, text/xml' },
        signal: AbortSignal.timeout(5000),
      });
      const text = await upstream.text();
      if (upstream.ok && text.trim().startsWith('<?xml') && text.includes('<urlset')) {
        sitemapXml = text;
        source = 'cloudflare-d1';
      }
    } catch {
      // Fallback gracefully below
    }

    if (!sitemapXml) {
      sitemapXml = cachedSitemapXml || buildFallbackSitemapXml();
    }

    cachedSitemapXml = sitemapXml;
    cacheTimestamp = Date.now();

    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=300, s-maxage=600, stale-while-revalidate=86400');
    res.setHeader('X-Sitemap-Source', source);
    res.end(sitemapXml);
  } catch {
    const today = new Date().toISOString().split('T')[0];
    const emergencyXml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url>\n    <loc>${BASE_URL}/</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>daily</changefreq>\n    <priority>1.0</priority>\n  </url>\n</urlset>`;
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=60');
    res.end(emergencyXml);
  }
}
