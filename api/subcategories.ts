import type { IncomingMessage, ServerResponse } from 'http';
import { proxyToCloudflareWorker } from './_workerProxy';

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  const urlObj = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const isAdmin =
    urlObj.pathname.includes('/admin/') ||
    urlObj.searchParams.get('admin') === 'true' ||
    (req.method !== 'GET' && req.method !== 'HEAD');
  const id = (urlObj.searchParams.get('id') || '').trim();

  if (id) {
    const basePath = isAdmin
      ? `/api/admin/subcategories/${encodeURIComponent(id)}`
      : `/api/subcategories/${encodeURIComponent(id)}`;
    return proxyToCloudflareWorker(req, res, basePath);
  }

  const targetPath = isAdmin
    ? `/api/admin/subcategories${urlObj.search}`
    : `/api/subcategories${urlObj.search}`;
  return proxyToCloudflareWorker(req, res, targetPath);
}
