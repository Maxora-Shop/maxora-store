/**
 * Unified API base resolver for Maxora Admin Panel.
 * - Uses VITE_API_URL when explicitly configured.
 * - Uses relative '' on local dev / preview hosts (localhost, 127.0.0.1, run.app).
 * - Automatically defaults to https://api.maxorabd.com on production domains so
 *   admin login, R2 uploads, About editor, and courier dispatch work out-of-the-box.
 */
export function resolveAdminApiBase(): string {
  try {
    const configured = String((import.meta as any).env?.VITE_API_URL || '').trim();
    if (configured) {
      return configured.replace(/\/+$/, '');
    }
  } catch {}

  if (typeof window !== 'undefined') {
    const host = (window.location?.hostname || '').toLowerCase();
    if (host === 'localhost' || host === '127.0.0.1' || host.includes('run.app')) {
      return '';
    }
  }

  return 'https://api.maxorabd.com';
}

export const STOREFRONT_PUBLIC_URL = 'https://maxorabd.com';
