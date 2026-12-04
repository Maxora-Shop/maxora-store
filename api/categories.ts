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
      ? `/api/admin/categories/${encodeURIComponent(id)}`
      : `/api/categories/${encodeURIComponent(id)}`;
    return proxyToCloudflareWorker(req, res, basePath);
  }

  const targetPath = isAdmin
    ? `/api/admin/categories${urlObj.search}`
    : `/api/categories${urlObj.search}`;
  return proxyToCloudflareWorker(req, res, targetPath);
}
