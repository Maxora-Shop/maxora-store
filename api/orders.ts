import type { IncomingMessage, ServerResponse } from 'http';
import { proxyToCloudflareWorker } from './_workerProxy';

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  const urlObj = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const isAdmin = urlObj.pathname.includes('/admin/') || req.method === 'GET';
  const targetPath = isAdmin
    ? `/api/admin/orders${urlObj.search}`
    : `/api/orders${urlObj.search}`;
  return proxyToCloudflareWorker(req, res, targetPath);
}
