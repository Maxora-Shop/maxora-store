import type { IncomingMessage, ServerResponse } from 'http';
import fs from 'fs';
import path from 'path';

const WORKER_API_BASE = (
  process.env.CLOUDFLARE_API_URL ||
  process.env.VITE_API_URL ||
  'https://api.maxorabd.com'
).replace(/\/+$/, '');

function isSafeImageIdentifier(val: string): boolean {
  return (
    val.length > 0 &&
    val.length <= 220 &&
    !val.includes('..') &&
    !val.includes('\\') &&
    !/[\u0000-\u001F\u007F]/.test(val)
  );
}

function isBrandedRootFile(val: string): boolean {
  return /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,120}\.(?:webp|png|jpe?g|gif|svg|avif|ico)$/i.test(val);
}

function slugifyName(input: string): string {
  return String(input || '')
    .normalize('NFKD')
    .toLowerCase()
    .replace(/['’"`]+/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
    .replace(/-+$/g, '');
}

async function tryProxyFromWorker(
  id: string,
  res: ServerResponse
): Promise<boolean> {
  const candidateUrls = isBrandedRootFile(id)
    ? [
        `${WORKER_API_BASE}/${encodeURIComponent(id)}`,
        `${WORKER_API_BASE}/api/product-image/${encodeURIComponent(id)}`,
      ]
    : [`${WORKER_API_BASE}/api/product-image/${encodeURIComponent(id)}`];

  for (const upstreamUrl of candidateUrls) {
    try {
      const upstream = await fetch(upstreamUrl, {
        method: 'GET',
        redirect: 'manual',
        signal: AbortSignal.timeout(8000),
      });

      if (upstream.status === 200) {
        const contentType = upstream.headers.get('content-type') || 'application/octet-stream';
        if (contentType.includes('text/html') || contentType.includes('application/json')) {
          continue;
        }
        const arrayBuf = await upstream.arrayBuffer();
        const buf = Buffer.from(arrayBuf);
        res.statusCode = 200;
        res.setHeader('Content-Type', contentType);
        res.setHeader('Content-Length', buf.length.toString());
        res.setHeader(
          'Cache-Control',
          upstream.headers.get('cache-control') || 'public, max-age=31536000, immutable'
        );
        res.setHeader('X-Content-Type-Options', 'nosniff');
        const etag = upstream.headers.get('etag');
        if (etag) res.setHeader('ETag', etag);
        res.end(buf);
        return true;
      }

      if (upstream.status === 301 || upstream.status === 302 || upstream.status === 307) {
        const location = upstream.headers.get('location') || '';
        if (location.startsWith('https://')) {
          res.statusCode = 302;
          res.setHeader('Location', location);
          res.setHeader('Cache-Control', 'public, max-age=3600');
          res.end();
          return true;
        }
      }
    } catch {
      // Try next upstream URL or local fallback
    }
  }

  return false;
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  try {
    const parsedUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    let imageId = parsedUrl.searchParams.get('id') || parsedUrl.searchParams.get('productId') || '';

    if (!imageId) {
      const apiMatch = parsedUrl.pathname.match(/\/api\/product-image\/(.+)$/i);
      if (apiMatch) {
        imageId = decodeURIComponent(apiMatch[1]);
      } else {
        const rootMatch = parsedUrl.pathname.match(
          /^\/([a-zA-Z0-9][a-zA-Z0-9_-]{0,120}\.(?:webp|png|jpe?g|gif|svg|avif|ico))$/i
        );
        if (rootMatch) imageId = decodeURIComponent(rootMatch[1]);
      }
    }

    imageId = imageId.replace(/^\/+/, '').trim();

    if (!isSafeImageIdentifier(imageId)) {
      res.statusCode = 400;
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.end('Valid product image identifier is required');
      return;
    }

    // 1. Primary source: Cloudflare Worker R2 & D1 image resolution
    const servedFromWorker = await tryProxyFromWorker(imageId, res);
    if (servedFromWorker) return;

    // 2. Read-only local fallback from maxora_db.json (for offline/local preview)
    let productData: any = null;
    let galleryIndex = 0;

    try {
      const dbPath = path.join(process.cwd(), 'maxora_db.json');
      if (fs.existsSync(dbPath)) {
        const localDb = JSON.parse(fs.readFileSync(dbPath, 'utf8'));
        const products: any[] = Array.isArray(localDb.products) ? localDb.products : [];
        const withoutExt = imageId.replace(/\.[^.]+$/, '');
        const galleryMatch = withoutExt.match(/^(.+)-([2-9]|[1-9][0-9])$/);
        const lookupSlugs = galleryMatch ? [withoutExt, galleryMatch[1]] : [withoutExt];

        for (const candidate of lookupSlugs) {
          const lower = candidate.toLowerCase();
          const found = products.find(
            (p) =>
              String(p.id || '').toLowerCase() === lower ||
              String(p.slug || '').toLowerCase() === lower ||
              slugifyName(p.name || '') === lower
          );
          if (found) {
            productData = found;
            galleryIndex = galleryMatch && candidate === galleryMatch[1]
              ? Math.max(0, Number(galleryMatch[2]) - 1)
              : 0;
            break;
          }
        }
      }
    } catch {
      // Ignore fallback read errors
    }

    if (!productData) {
      res.statusCode = 404;
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.end('Product image not found');
      return;
    }

    const images: string[] = Array.isArray(productData.images)
      ? productData.images
      : productData.image_url
        ? [productData.image_url]
        : [];
    const rawImage = String(images[galleryIndex] || images[0] || productData.image_url || '').trim();

    if (!rawImage) {
      res.statusCode = 404;
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.end('Product image not found');
      return;
    }

    if (rawImage.startsWith('data:')) {
      const match = rawImage.match(/^data:([^;]+);base64,(.+)$/s);
      if (match) {
        const contentType = match[1] || 'image/webp';
        const buffer = Buffer.from(match[2], 'base64');
        res.statusCode = 200;
        res.setHeader('Content-Type', contentType);
        res.setHeader('Content-Length', buffer.length.toString());
        res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400');
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.end(buffer);
        return;
      }
    }

    if (rawImage.startsWith('https://')) {
      res.statusCode = 302;
      res.setHeader('Location', rawImage);
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.end();
      return;
    }

    res.statusCode = 404;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.end('Unsupported image format');
  } catch (err: any) {
    console.error('Error serving product image:', err);
    res.statusCode = 500;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.end('Internal Server Error');
  }
}
