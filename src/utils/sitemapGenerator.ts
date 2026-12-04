import { CANONICAL_PRODUCTS, CANONICAL_CATEGORIES, CANONICAL_SUBCATEGORIES } from '../data/canonicalCatalog';

export const SITEMAP_BASE_URL = 'https://maxorabd.com';

const WORKER_API_BASE = (
  process.env.CLOUDFLARE_API_URL ||
  process.env.VITE_API_URL ||
  'https://api.maxorabd.com'
).replace(/\/+$/, '');

function escapeXml(unsafe: string): string {
  if (!unsafe) return '';
  return String(unsafe)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function cleanSlug(text: string): string {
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

export function isPublicIndexableProduct(data: any): boolean {
  if (!data) return false;

  if (data.active === 0 || data.active === false || data.active === '0' || data.active === 'false') {
    return false;
  }

  if (data.status) {
    const statusStr = String(data.status).trim().toLowerCase();
    if (['draft', 'inactive', 'archived', 'deleted', 'unpublished', 'hidden'].includes(statusStr)) {
      return false;
    }
  }

  if (data.deleted === true || data.deleted === 1 || data.deleted === '1' || data.is_deleted === true) {
    return false;
  }

  if (data.published === false || data.published === 'false' || data.published === 0 || data.published === '0') {
    return false;
  }

  if (!data.name && !data.title && !data.slug && !data.id) {
    return false;
  }

  return true;
}

export function isPublicIndexableCategory(data: any): boolean {
  if (!data) return false;
  if (data.active === 0 || data.active === false || data.active === '0' || data.active === 'false') {
    return false;
  }
  if (data.status && ['inactive', 'archived', 'deleted', 'hidden'].includes(String(data.status).trim().toLowerCase())) {
    return false;
  }
  if (!data.name && !data.title && !data.slug && !data.id) {
    return false;
  }
  return true;
}

export function buildSitemapXmlDocument(params: {
  baseUrl: string;
  products: readonly any[] | any[];
  categories: readonly any[] | any[];
  subcategories: readonly any[] | any[];
}): string {
  const { baseUrl, products, categories, subcategories } = params;
  const today = new Date().toISOString().split('T')[0];

  const productUrls = (products || [])
    .filter(isPublicIndexableProduct)
    .map((p: any) => {
      const slug = cleanSlug(p.slug || p.name || String(p.id));
      if (!slug) return '';
      const rawDate = p.updated_at || p.created_at || today;
      const lastMod = rawDate.includes('T') ? rawDate.split('T')[0] : rawDate;
      const validDate = /^\d{4}-\d{2}-\d{2}$/.test(lastMod) ? lastMod : today;
      return `  <url>
    <loc>${escapeXml(`${baseUrl}/product/${slug}`)}</loc>
    <lastmod>${escapeXml(validDate)}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.9</priority>
  </url>`;
    })
    .filter(Boolean)
    .join('\n');

  const categoryUrls = (categories || [])
    .filter(isPublicIndexableCategory)
    .map((c) => {
      const slug = cleanSlug(c.slug || c.name || c.id);
      if (!slug) return '';
      const rawDate = c.updated_at || c.created_at || today;
      const lastMod = rawDate.includes('T') ? rawDate.split('T')[0] : rawDate;
      const validDate = /^\d{4}-\d{2}-\d{2}$/.test(lastMod) ? lastMod : today;
      return `  <url>
    <loc>${escapeXml(`${baseUrl}/category/${slug}`)}</loc>
    <lastmod>${escapeXml(validDate)}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.8</priority>
  </url>`;
    })
    .filter(Boolean)
    .join('\n');

  const subcategoryUrls = (subcategories || [])
    .filter(isPublicIndexableCategory)
    .map((s) => {
      const cat = (categories || []).find((c) => String(c.id) === String(s.category_id) || c.slug === s.category_slug);
      const catSlug = cleanSlug(cat?.slug || cat?.name || s.category_slug || s.category_name || s.category_id || '');
      const subSlug = cleanSlug(s.slug || s.name || s.id);
      if (!subSlug) return '';
      const loc = catSlug
        ? `${baseUrl}/category/${catSlug}/${subSlug}`
        : `${baseUrl}/category/${subSlug}`;
      const rawDate = s.updated_at || s.created_at || today;
      const lastMod = rawDate.includes('T') ? rawDate.split('T')[0] : rawDate;
      const validDate = /^\d{4}-\d{2}-\d{2}$/.test(lastMod) ? lastMod : today;
      return `  <url>
    <loc>${escapeXml(loc)}</loc>
    <lastmod>${escapeXml(validDate)}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.7</priority>
  </url>`;
    })
    .filter(Boolean)
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${escapeXml(`${baseUrl}/`)}</loc>
    <lastmod>${escapeXml(today)}</lastmod>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>${escapeXml(`${baseUrl}/about`)}</loc>
    <lastmod>${escapeXml(today)}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.7</priority>
  </url>
  <url>
    <loc>${escapeXml(`${baseUrl}/track`)}</loc>
    <lastmod>${escapeXml(today)}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.5</priority>
  </url>
${categoryUrls ? `${categoryUrls}\n` : ''}${subcategoryUrls ? `${subcategoryUrls}\n` : ''}${productUrls}
</urlset>`;
}

const STATIC_CANONICAL_XML = buildSitemapXmlDocument({
  baseUrl: SITEMAP_BASE_URL,
  products: CANONICAL_PRODUCTS,
  categories: CANONICAL_CATEGORIES,
  subcategories: CANONICAL_SUBCATEGORIES,
});

let cachedXml: string = STATIC_CANONICAL_XML;
let lastSuccessfulLiveXml: string | null = null;
let lastCacheTime = 0;
const CACHE_LIFETIME = 5 * 60 * 1000; // 5 min

export function invalidateSitemapCache(): void {
  lastCacheTime = 0;
}

/**
 * Fetches live XML Sitemap from Cloudflare Worker D1 (/api/sitemap).
 * Falls back cleanly to last known live XML or bundled canonical snapshot if offline.
 */
export async function generateDynamicSitemapXml(
  baseUrl = SITEMAP_BASE_URL,
  forceRefresh = false
): Promise<string> {
  const now = Date.now();
  if (!forceRefresh && cachedXml && now - lastCacheTime < CACHE_LIFETIME) {
    return cachedXml;
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const res = await fetch(`${WORKER_API_BASE}/api/sitemap`, {
        headers: { Accept: 'application/xml, text/xml;q=0.9' },
        signal: controller.signal,
      });
      if (res.ok) {
        const xml = await res.text();
        if (xml && xml.includes('<urlset')) {
          lastSuccessfulLiveXml = xml;
          cachedXml = xml;
          lastCacheTime = Date.now();
          return xml;
        }
      }
    } finally {
      clearTimeout(timer);
    }
  } catch {
    // Fall back to last known live XML or canonical catalog
  }

  const generated =
    lastSuccessfulLiveXml ||
    buildSitemapXmlDocument({
      baseUrl,
      products: (CANONICAL_PRODUCTS as readonly any[]).filter(isPublicIndexableProduct),
      categories: (CANONICAL_CATEGORIES as readonly any[]).filter(isPublicIndexableCategory),
      subcategories: (CANONICAL_SUBCATEGORIES as readonly any[]).filter(isPublicIndexableCategory),
    });

  cachedXml = generated;
  lastCacheTime = Date.now();
  return generated;
}
