import type { IncomingMessage, ServerResponse } from 'http';

export function getWorkerApiBase(): string {
  return (
    process.env.CLOUDFLARE_API_URL ||
    process.env.VITE_API_URL ||
    'https://api.maxorabd.com'
  ).replace(/\/+$/, '');
}

async function readRequestBody(req: IncomingMessage): Promise<Buffer | undefined> {
  if (!req.method || ['GET', 'HEAD', 'OPTIONS'].includes(req.method.toUpperCase())) {
    return undefined;
  }
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk) => chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)));
    req.on('end', () => resolve(chunks.length > 0 ? Buffer.concat(chunks) : undefined));
    req.on('error', reject);
  });
}

/**
 * Proxies an incoming Vercel serverless API request directly to the authoritative
 * Cloudflare Worker D1/R2 backend without any Firestore fallback or auth bypass.
 */
export async function proxyToCloudflareWorker(
  req: IncomingMessage,
  res: ServerResponse,
  overridePath?: string
): Promise<void> {
  const workerBase = getWorkerApiBase();
  const parsedUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const targetPath = overridePath || `${parsedUrl.pathname}${parsedUrl.search}`;
  const targetUrl = `${workerBase}${targetPath.startsWith('/') ? '' : '/'}${targetPath}`;

  try {
    const body = await readRequestBody(req);
    const forwardHeaders: Record<string, string> = {};

    const passHeaders = [
      'content-type',
      'accept',
      'cookie',
      'origin',
      'referer',
      'idempotency-key',
      'x-idempotency-key',
      'user-agent',
    ];
    for (const h of passHeaders) {
      const val = req.headers[h];
      if (typeof val === 'string' && val.trim()) {
        forwardHeaders[h] = val;
      }
    }

    const upstream = await fetch(targetUrl, {
      method: req.method || 'GET',
      headers: forwardHeaders,
      body: body && body.length > 0 ? new Uint8Array(body) : undefined,
      redirect: 'manual',
      signal: AbortSignal.timeout(15000),
    });

    res.statusCode = upstream.status;

    const responseHeadersToCopy = [
      'content-type',
      'cache-control',
      'etag',
      'location',
      'access-control-allow-origin',
      'access-control-allow-credentials',
      'access-control-allow-methods',
      'access-control-allow-headers',
      'vary',
      'x-content-type-options',
    ];
    for (const h of responseHeadersToCopy) {
      const val = upstream.headers.get(h);
      if (val) res.setHeader(h, val);
    }

    const getSetCookie = (upstream.headers as any).getSetCookie;
    if (typeof getSetCookie === 'function') {
      const cookies = getSetCookie.call(upstream.headers);
      if (Array.isArray(cookies) && cookies.length > 0) {
        res.setHeader('Set-Cookie', cookies);
      }
    } else {
      const singleCookie = upstream.headers.get('set-cookie');
      if (singleCookie) res.setHeader('Set-Cookie', singleCookie);
    }

    const buf = Buffer.from(await upstream.arrayBuffer());
    res.end(buf);
  } catch (err: any) {
    res.statusCode = 502;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.end(
      JSON.stringify({
        success: false,
        error: 'Cloudflare Worker API is temporarily unreachable',
        detail: err?.message || 'Upstream fetch failed',
      })
    );
  }
}
