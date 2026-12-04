/**
 * Safe Product Image Migration Tool -> Branded Maxora URLs
 * Converts existing third-party (bbazar, cloudinary, artechbd) and Base64 product images
 * into Cloudflare R2 hosted branded URLs:
 *   https://maxorabd.com/<product-name-slug>.<ext>
 *   https://maxorabd.com/<product-name-slug>-2.<ext> (gallery)
 *
 * SAFETY:
 * - Defaults to DRY-RUN mode (makes ZERO network writes or database mutations).
 * - Only writes when run explicitly with `--apply` AND valid admin credentials.
 *
 * Usage:
 *   # 1. Preview planned URLs (safe dry-run using local catalog or live API):
 *   npx tsx scripts/migrate-product-images-to-maxora-urls.ts
 *
 *   # 2. Apply migration to Cloudflare Worker R2 + D1 (requires deployed Worker & Main Admin login):
 *   API_BASE=https://api.maxorabd.com ADMIN_EMAIL=owner@maxorabd.com ADMIN_PASSWORD=... \
 *     npx tsx scripts/migrate-product-images-to-maxora-urls.ts --apply
 */

import fs from 'fs';
import path from 'path';

const APPLY = process.argv.includes('--apply');
const API_BASE = (process.env.API_BASE || 'https://api.maxorabd.com').replace(/\/+$/, '');
const PUBLIC_BASE = (process.env.PUBLIC_BASE_URL || 'https://maxorabd.com').replace(/\/+$/, '');
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || '';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '';

function slugifyMediaName(input: string, maxLen = 80): string {
  return String(input || '')
    .normalize('NFKD')
    .toLowerCase()
    .replace(/['’"`]+/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, maxLen)
    .replace(/-+$/g, '');
}

function guessExtFromUrlOrMime(src: string, mime?: string): string {
  const m = (mime || '').toLowerCase();
  if (m.includes('webp')) return 'webp';
  if (m.includes('png')) return 'png';
  if (m.includes('jpeg') || m.includes('jpg')) return 'jpg';
  if (m.includes('gif')) return 'gif';
  if (src.startsWith('data:image/')) {
    const match = src.match(/^data:image\/([a-z0-9+.-]+);base64,/i);
    if (match) return match[1].toLowerCase() === 'jpeg' ? 'jpg' : match[1].toLowerCase();
  }
  const urlExt = src.split('?')[0].match(/\.([a-z0-9]{2,5})$/i)?.[1]?.toLowerCase();
  if (urlExt && ['webp', 'png', 'jpg', 'jpeg', 'gif'].includes(urlExt)) {
    return urlExt === 'jpeg' ? 'jpg' : urlExt;
  }
  return 'webp';
}

function isAlreadyMaxoraBranded(url: string): boolean {
  return url.startsWith(`${PUBLIC_BASE}/`) && !url.includes('/api/product-image/');
}

async function fetchImageAsDataUrl(url: string): Promise<string> {
  if (url.startsWith('data:image/')) return url;
  const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(`HTTP ${res.status} downloading ${url}`);
  const contentType = (res.headers.get('content-type') || 'image/webp').split(';')[0].trim();
  const buf = Buffer.from(await res.arrayBuffer());
  return `data:${contentType};base64,${buf.toString('base64')}`;
}

async function main() {
  if (!APPLY) {
    const localPath = path.join(process.cwd(), 'src/data/userProducts.json');
    const raw = JSON.parse(fs.readFileSync(localPath, 'utf8'));
    const products: any[] = Array.isArray(raw) ? raw : raw.products || [];

    console.log(`[DRY-RUN] Inspecting ${products.length} products from src/data/userProducts.json`);
    console.log(`[DRY-RUN] Target branded format: ${PUBLIC_BASE}/<product-slug>.<ext>\n`);

    let toMigrate = 0;
    let emptyCount = 0;
    for (const p of products.slice(0, 15)) {
      const slug = slugifyMediaName(p.slug || p.name || p.id, 80) || p.id;
      const imgs: string[] = Array.isArray(p.images) ? p.images : p.image_url ? [p.image_url] : [];
      if (imgs.length === 0) {
        emptyCount++;
        console.log(`- [${p.id}] (no image)`);
        continue;
      }
      const planned = imgs.map((img, idx) => {
        const ext = guessExtFromUrlOrMime(img);
        return idx === 0 ? `${PUBLIC_BASE}/${slug}.${ext}` : `${PUBLIC_BASE}/${slug}-${idx + 1}.${ext}`;
      });
      console.log(`- [${p.id}] ${String(p.name || '').slice(0, 48)}`);
      console.log(`    -> ${planned.join(', ')}`);
    }

    for (const p of products) {
      const imgs: string[] = Array.isArray(p.images) ? p.images : p.image_url ? [p.image_url] : [];
      if (imgs.length === 0) continue;
      if (imgs.some((u) => !isAlreadyMaxoraBranded(String(u || '')))) toMigrate++;
    }

    console.log(`\n[DRY-RUN SUMMARY] ${toMigrate}/${products.length} products have images ready to migrate to ${PUBLIC_BASE}/<product-slug>.<ext>.`);
    console.log(`No files or databases were modified. Run with --apply when your Cloudflare Worker is deployed.`);
    return;
  }

  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
    throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD environment variables are required for --apply');
  }

  // 1. Authenticate as Main Admin
  const loginRes = await fetch(`${API_BASE}/api/admin/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Origin: 'https://admin.maxorabd.com',
    },
    body: JSON.stringify({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD }),
  });
  if (!loginRes.ok) {
    throw new Error(`Admin login failed (${loginRes.status}): ${await loginRes.text()}`);
  }
  const setCookie = loginRes.headers.get('set-cookie') || '';
  const cookiePair = setCookie.split(';')[0];
  if (!cookiePair) throw new Error('No admin session cookie returned by Worker');

  // 2. Fetch all products from Cloudflare D1
  const listRes = await fetch(`${API_BASE}/api/admin/products?limit=500`, {
    headers: { Cookie: cookiePair, Origin: 'https://admin.maxorabd.com' },
  });
  if (!listRes.ok) throw new Error(`Failed to fetch D1 products (${listRes.status})`);
  const listJson = (await listRes.json()) as { products?: any[] };
  const products = listJson.products || [];

  let updatedCount = 0;
  let skippedCount = 0;
  let failedCount = 0;

  for (const p of products) {
    const imgs: string[] = Array.isArray(p.images) ? p.images : p.image_url ? [p.image_url] : [];
    if (imgs.length === 0 || imgs.every((u) => isAlreadyMaxoraBranded(String(u || '')))) {
      skippedCount++;
      continue;
    }

    try {
      const nextImages: string[] = [];
      for (let i = 0; i < imgs.length; i++) {
        const src = String(imgs[i] || '').trim();
        if (!src) continue;
        if (isAlreadyMaxoraBranded(src)) {
          nextImages.push(src);
          continue;
        }

        const dataUrl = await fetchImageAsDataUrl(src);
        const upRes = await fetch(`${API_BASE}/api/upload-image`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Cookie: cookiePair,
            Origin: 'https://admin.maxorabd.com',
          },
          body: JSON.stringify({
            data_url: dataUrl,
            product_id: p.id,
            product_name: p.name,
            product_slug: p.slug,
            gallery_index: i === 0 ? undefined : i + 1,
          }),
        });
        const upJson = (await upRes.json()) as { success?: boolean; url?: string; error?: string };
        if (!upRes.ok || !upJson.success || !upJson.url) {
          throw new Error(upJson.error || `Upload failed (${upRes.status})`);
        }
        nextImages.push(upJson.url);
      }

      if (nextImages.length > 0) {
        const putRes = await fetch(`${API_BASE}/api/admin/products/${encodeURIComponent(p.id)}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Cookie: cookiePair,
            Origin: 'https://admin.maxorabd.com',
          },
          body: JSON.stringify({
            image_url: nextImages[0],
            images: nextImages,
          }),
        });
        if (!putRes.ok) throw new Error(`Product update failed (${putRes.status})`);
        updatedCount++;
        console.log(`MIGRATED [${p.id}] -> ${nextImages[0]}`);
      }
    } catch (err: any) {
      failedCount++;
      console.error(`FAILED [${p.id}] ${p.name}:`, err?.message || err);
    }
  }

  console.log(`\nDONE | Updated: ${updatedCount} | Skipped: ${skippedCount} | Failed: ${failedCount}`);
}

main().catch((err) => {
  console.error('Migration error:', err);
  process.exit(1);
});
