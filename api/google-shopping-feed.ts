import type { IncomingMessage, ServerResponse } from 'http';
import { getWorkerApiBase } from './_workerProxy';

let cachedXml = '';
let cacheTime = 0;
const CACHE_TTL_MS = 6 * 60 * 60 * 1000;

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=21600, stale-while-revalidate=86400');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.statusCode = 405;
    res.setHeader('Allow', 'GET, HEAD');
    res.end('Method Not Allowed');
    return;
  }

  const now = Date.now();
  const isForceRefresh = (req.url || '').includes('refresh=1');
  if (!isForceRefresh && cachedXml && now - cacheTime < CACHE_TTL_MS) {
    res.statusCode = 200;
    res.setHeader('X-Feed-Source', 'memory-cache');
    res.end(req.method === 'HEAD' ? '' : cachedXml);
    return;
  }

  try {
    const workerBase = getWorkerApiBase();
    const upstream = await fetch(`${workerBase}/api/google-shopping-feed`, {
      method: 'GET',
      headers: { Accept: 'application/xml, text/xml' },
      signal: AbortSignal.timeout(10000),
    });
    const xml = await upstream.text();

    if (!upstream.ok || !xml.trim().startsWith('<?xml') || !xml.includes('<rss')) {
      throw new Error(`Invalid feed response from Cloudflare Worker (HTTP ${upstream.status})`);
    }

    cachedXml = xml;
    cacheTime = Date.now();
    res.statusCode = 200;
    res.setHeader('X-Feed-Source', 'cloudflare-d1');
    res.end(req.method === 'HEAD' ? '' : xml);
  } catch (error: any) {
    console.error('[Google Shopping Feed] Cloudflare Worker fetch failed:', error?.message || error);
    // Serve last known good feed if cached; otherwise return 503 so Merchant Center never wipes listings
    if (cachedXml) {
      res.statusCode = 200;
      res.setHeader('X-Feed-Source', 'stale-cache');
      res.end(req.method === 'HEAD' ? '' : cachedXml);
      return;
    }
    res.statusCode = 503;
    res.setHeader('Cache-Control', 'no-store');
    res.end('Google Shopping feed temporarily unavailable. Please retry later.');
  }
}
