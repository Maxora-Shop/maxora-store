import type { IncomingMessage, ServerResponse } from 'http';

/**
 * Legacy Vercel Admin Login endpoint — retired.
 * Admin and Employee authentication is exclusively handled by the Cloudflare Worker
 * (`POST /api/admin/login`) using PBKDF2-SHA256 password hashes and HttpOnly session cookies.
 */
export default async function handler(req: IncomingMessage, res: ServerResponse) {
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.setHeader('Content-Type', 'application/json');

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  res.statusCode = 410;
  res.end(
    JSON.stringify({
      success: false,
      error:
        'Legacy login endpoint has been retired. Authenticate via the Cloudflare Worker /api/admin/login endpoint.',
    })
  );
}
