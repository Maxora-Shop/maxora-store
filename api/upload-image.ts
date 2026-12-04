import type { IncomingMessage, ServerResponse } from 'http';
import { proxyToCloudflareWorker } from './_workerProxy';

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  return proxyToCloudflareWorker(req, res, '/api/upload-image');
}
