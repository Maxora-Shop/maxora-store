interface D1Result<T> {
  results: T[];
  success: boolean;
  meta?: { changes?: number };
}

interface D1Statement {
  bind(...values: unknown[]): D1Statement;
  first<T>(): Promise<T | null>;
  all<T>(): Promise<D1Result<T>>;
  run(): Promise<D1Result<unknown>>;
}

interface D1Database {
  prepare(query: string): D1Statement;
  batch<T = unknown>(statements: D1Statement[]): Promise<D1Result<T>[]>;
}

interface R2HttpMetadata {
  contentType?: string;
  cacheControl?: string;
}

interface R2ObjectBody {
  body: ReadableStream | ArrayBuffer | Uint8Array | null;
  httpMetadata?: R2HttpMetadata;
  httpEtag?: string;
  arrayBuffer(): Promise<ArrayBuffer>;
}

interface R2PutOptions {
  httpMetadata?: R2HttpMetadata;
  customMetadata?: Record<string, string>;
}

interface R2Bucket {
  get(key: string): Promise<R2ObjectBody | null>;
  head?(key: string): Promise<unknown | null>;
  put(
    key: string,
    value: ArrayBuffer | Uint8Array | string | ReadableStream,
    options?: R2PutOptions
  ): Promise<unknown>;
  delete(key: string): Promise<void>;
}

export interface Env {
  DB?: D1Database;
  MEDIA_BUCKET?: R2Bucket;
  ADMIN_EMAIL?: string;
  ADMIN_BACKUP_EMAIL?: string;
  ADMIN_BOOTSTRAP_SECRET?: string;
  APP_ENV?: string;
  PUBLIC_BASE_URL?: string;
  UDDOKTAPAY_API_KEY?: string;
  UDDOKTAPAY_API_URL?: string;
}

interface ProductRow {
  id: string;
  active: number;
  stock?: number;
  updated_at?: string | null;
  data_json: string;
}

interface AdminSessionRow {
  token_hash: string;
  admin_id: string;
  expires_at: string;
  revoked_at: string | null;
  email: string;
  full_name?: string | null;
  is_active: number;
  role: "main_admin" | "employee_admin";
}

type AuthCheckResult =
  | { ok: true; session: AdminSessionRow; status: 200; error: "" }
  | { ok: false; session: null; status: 401 | 403; error: string };

const ALLOWED_ORIGINS = new Set([
  "https://maxorabd.com",
  "https://www.maxorabd.com",
  "https://admin.maxorabd.com",
  "http://127.0.0.1:3000",
  "http://localhost:3000",
  "http://127.0.0.1:3001",
  "http://localhost:3001",
  "http://127.0.0.1:5173",
  "http://localhost:5173"
]);

const CORS_ALLOW_HEADERS =
  "Content-Type, Authorization, Cache-Control, Pragma, Idempotency-Key, X-Requested-With";

const MAIN_ADMIN_PERMISSIONS = [
  "dashboard.read",
  "traffic.read",
  "products.read",
  "products.create",
  "products.update",
  "products.delete",
  "orders.read",
  "orders.update",
  "orders.delete",
  "customers.read",
  "reports.read",
  "taxonomy.manage",
  "settings.manage",
  "employees.manage"
] as const;

// Employees can NEVER be granted "employees.manage" (strictly Main Admin only).
const GRANTABLE_EMPLOYEE_PERMISSIONS = new Set<string>([
  "dashboard.read",
  "traffic.read",
  "products.read",
  "products.create",
  "products.update",
  "products.delete",
  "orders.read",
  "orders.update",
  "orders.delete",
  "customers.read",
  "reports.read",
  "taxonomy.manage",
  "settings.manage"
]);

const PUBLIC_PRODUCT_FIELDS = [
  "name", "description", "category", "category_id", "category_slug",
  "sub_category", "subcategory_id", "subcategory_slug",
  "child_category", "childcategory_id", "child_category_id",
  "childcategory_slug", "child_category_slug",
  "product_type", "product_type_id", "product_type_slug",
  "colors", "sku", "image_url", "images", "product_link",
  "selling_price", "regular_price", "discount", "final_price",
  "stock", "badge", "featured", "active",
  "created_at", "updated_at", "meta_title", "meta_description",
  "meta_keywords", "slug", "brand", "brand_id", "brand_slug",
  "og_image", "is_hot_deal", "is_flash_sale", "is_new_arrival",
  "is_best_seller", "flash_sale_price", "flash_sale_start",
  "flash_sale_end", "sold_count", "video_url", "rating", "rating_count",
  "gtin", "mpn", "status"
] as const;

const ADMIN_EXTRA_PRODUCT_FIELDS = [
  "buying_price",
  "cost_price",
  "supplier",
  "internal_note"
] as const;

// Public settings allowlist: ONLY safe storefront configuration is returned on GET /api/settings.
const PUBLIC_SETTINGS_ALLOWLIST = new Set<string>([
  "store_name",
  "store_tagline",
  "store_description",
  "logo_url",
  "favicon_url",
  "currency",
  "phone",
  "contact_phone",
  "whatsapp_number",
  "email",
  "contact_email",
  "address",
  "facebook_url",
  "instagram_url",
  "youtube_url",
  "tiktok_url",
  "footer_copyright",
  "announcement_text",
  "announcement_enabled",
  "hero_banners",
  "promo_banners",
  "delivery_inside_dhaka",
  "delivery_sub_dhaka",
  "delivery_outside_dhaka",
  "free_delivery_enabled",
  "free_delivery_threshold",
  "cod_enabled",
  "uddoktapay_enabled",
  "manual_bkash_enabled",
  "manual_bkash_number",
  "manual_bkash_instructions",
  "manual_nagad_enabled",
  "manual_nagad_number",
  "manual_nagad_instructions",
  "manual_bank_enabled",
  "manual_bank_name",
  "manual_bank_account_name",
  "manual_bank_account_number",
  "manual_bank_branch",
  "manual_bank_instructions",
  "live_sales_popup_enabled",
  "meta_pixel_id",
  "google_tag_id",
  "google_ads_conversion_id",
  "google_ads_conversion_label",
  "tiktok_pixel_id",
  "seo_title",
  "seo_description",
  "seo_keywords",
  "og_image",
  "updated_at"
]);

const DEFAULT_PUBLIC_SETTINGS: Record<string, unknown> = {
  store_name: "Maxora Shop BD",
  currency: "৳",
  delivery_inside_dhaka: 70,
  delivery_sub_dhaka: 100,
  delivery_outside_dhaka: 130,
  free_delivery_enabled: false,
  free_delivery_threshold: 2500,
  cod_enabled: true,
  uddoktapay_enabled: false,
  live_sales_popup_enabled: false
};

function isPrivateSettingKey(key: string): boolean {
  const lower = key.toLowerCase();
  if (
    lower === "admin_password" ||
    lower === "password" ||
    lower === "password_hash" ||
    lower === "jwt_secret" ||
    lower === "uddoktapay_api_key" ||
    lower === "steadfast_api_key" ||
    lower === "steadfast_secret_key" ||
    lower === "pathao_client_id" ||
    lower === "pathao_client_secret" ||
    lower === "pathao_password" ||
    lower === "smtp_pass" ||
    lower === "smtp_password" ||
    lower === "custom_head_code"
  ) {
    return true;
  }
  return (
    lower.endsWith("_secret") ||
    lower.endsWith("_secret_key") ||
    lower.endsWith("_api_key") ||
    lower.endsWith("_password") ||
    lower.endsWith("_token") ||
    lower.startsWith("private_")
  );
}

function isAllowedOrigin(origin: string | null, env: Env): boolean {
  if (!origin) return false;
  if (ALLOWED_ORIGINS.has(origin)) return true;
  if (env.APP_ENV === "local") {
    return /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
  }
  return false;
}

function json(
  data: unknown,
  status = 200,
  origin: string | null = null,
  env?: Env
): Response {
  const headers = new Headers({
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff"
  });

  if (origin && (ALLOWED_ORIGINS.has(origin) || (env && isAllowedOrigin(origin, env)))) {
    headers.set("Access-Control-Allow-Origin", origin);
    headers.set("Vary", "Origin");
    headers.set("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
    headers.set("Access-Control-Allow-Headers", CORS_ALLOW_HEADERS);
    headers.set("Access-Control-Allow-Credentials", "true");
  }

  return new Response(JSON.stringify(data), { status, headers });
}

function publicJson(
  data: unknown,
  status = 200,
  origin: string | null = null,
  env?: Env,
  cacheControl = "public, max-age=30, s-maxage=120, stale-while-revalidate=600"
): Response {
  const res = json(data, status, origin, env);
  if (status === 200) {
    res.headers.set("Cache-Control", cacheControl);
  }
  return res;
}

const EDGE_CACHEABLE_PUBLIC_PATHS = new Set([
  "/api/products",
  "/api/categories",
  "/api/subcategories",
  "/api/brands",
  "/api/product-types",
  "/api/child-categories",
  "/api/settings",
  "/api/reviews",
  "/api/about",
  "/api/catalog/version",
  "/api/sitemap",
  "/api/google-shopping-feed"
]);

function isEdgeCacheableRequest(request: Request, url: URL): boolean {
  if (request.method !== "GET") return false;
  if (request.headers.get("Authorization")) return false;
  const cc = (request.headers.get("Cache-Control") || "").toLowerCase();
  if (cc.includes("no-cache") || cc.includes("no-store")) return false;

  if (EDGE_CACHEABLE_PUBLIC_PATHS.has(url.pathname)) return true;
  if (/^\/api\/products\/[^/]+$/.test(url.pathname)) return true;
  if (/^\/api\/(?:product-image|media)\/.+$/.test(url.pathname)) return true;
  if (/^\/[a-z0-9][a-z0-9_-]{0,120}\.(?:webp|jpe?g|png|gif|avif|svg)$/i.test(url.pathname)) return true;
  return false;
}

function buildEdgeCacheKey(request: Request, origin: string | null): Request {
  const u = new URL(request.url);
  if (origin) {
    u.searchParams.set("__cors_origin", origin);
  }
  return new Request(u.toString(), { method: "GET" });
}

function getDefaultEdgeCache(): Cache | null {
  try {
    const c = (globalThis as unknown as { caches?: { default?: Cache } }).caches?.default;
    return c || null;
  } catch {
    return null;
  }
}

function assertBatchSucceeded(results: D1Result<unknown>[]): void {
  if (!Array.isArray(results) || results.length === 0) {
    throw new Error("D1_BATCH_EMPTY_RESULT");
  }
  for (const result of results) {
    if (!result || result.success !== true) {
      throw new Error("D1_BATCH_STATEMENT_FAILED");
    }
  }
}

function isSafePublicImageUrl(value: unknown): value is string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > 2048 ||
    /[\u0000-\u001F\u007F\\]/.test(value)
  ) return false;

  if (value.startsWith("/")) return !value.startsWith("//");

  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

function slugifyMediaName(input: string, maxLen = 80): string {
  return String(input || "")
    .normalize("NFKD")
    .toLowerCase()
    .replace(/['’"`]+/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, maxLen)
    .replace(/-+$/g, "");
}

async function serveR2Object(object: R2ObjectBody): Promise<Response> {
  const headers = new Headers({
    "Content-Type": object.httpMetadata?.contentType || "application/octet-stream",
    "Cache-Control": "public, max-age=31536000, immutable",
    "X-Content-Type-Options": "nosniff"
  });
  if (object.httpEtag) headers.set("ETag", object.httpEtag);
  const buffer = await object.arrayBuffer();
  return new Response(buffer, { status: 200, headers });
}

function sanitizePublicImages(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter(isSafePublicImageUrl);
}

function sanitizePublicColors(value: unknown): Record<string, unknown>[] {
  if (!Array.isArray(value)) return [];

  return value
    .filter((item): item is Record<string, unknown> =>
      !!item && typeof item === "object" && !Array.isArray(item)
    )
    .map((item) => {
      const color: Record<string, unknown> = {};

      for (const key of ["name", "code", "stock", "image_url"] as const) {
        const field = item[key];

        if (
          (key === "stock" &&
            typeof field === "number" &&
            Number.isFinite(field)) ||
          (key !== "stock" &&
            typeof field === "string" &&
            field.length <= 2048 &&
            (key !== "image_url" || isSafePublicImageUrl(field)))
        ) {
          color[key] = field;
        }
      }

      return color;
    });
}

function publicProduct(row: ProductRow): Record<string, unknown> {
  let parsed: unknown;

  try {
    parsed = JSON.parse(row.data_json);
  } catch {
    parsed = {};
  }

  const product =
    parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : {};
  const safe: Record<string, unknown> = {};

  for (const key of PUBLIC_PRODUCT_FIELDS) {
    if (key in product) {
      safe[key] = key === "images"
        ? sanitizePublicImages(product[key])
        : key === "colors"
          ? sanitizePublicColors(product[key])
          : product[key];
    }
  }

  // Always overlay authoritative SQL columns over data_json so stock/active never go stale.
  safe.id = row.id;
  safe.active = row.active === 1 ? 1 : 0;
  if (typeof row.stock === "number" && Number.isFinite(row.stock)) {
    safe.stock = row.stock;
  } else {
    safe.stock = Number(safe.stock ?? 0);
  }
  if (row.updated_at) {
    safe.updated_at = row.updated_at;
  }
  const sellingPrice = Math.max(0, Number(safe.selling_price || 0));
  const discount = Math.max(0, Number(safe.discount || 0));
  safe.selling_price = sellingPrice;
  safe.discount = discount;
  safe.final_price = Math.max(0, sellingPrice - discount);

  return safe;
}

function adminProduct(row: ProductRow): Record<string, unknown> {
  const base = publicProduct(row);
  let parsed: Record<string, unknown> = {};
  try {
    const raw = JSON.parse(row.data_json);
    if (raw && typeof raw === "object" && !Array.isArray(raw)) {
      parsed = raw as Record<string, unknown>;
    }
  } catch {
    parsed = {};
  }

  for (const key of ADMIN_EXTRA_PRODUCT_FIELDS) {
    if (key in parsed) {
      base[key] = parsed[key];
    }
  }
  if (base.buying_price === undefined) {
    base.buying_price = 0;
  }
  return base;
}

function base64UrlToBytes(value: string): Uint8Array {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - normalized.length % 4) % 4);
  const binary = atob(padded);
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

function base64ToBytes(value: string): Uint8Array {
  const binary = atob(value);
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

function randomBytes(length: number): Uint8Array {
  return crypto.getRandomValues(new Uint8Array(length));
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

async function sha256Base64Url(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return bytesToBase64Url(new Uint8Array(digest));
}

async function deriveAdminPasswordHash(
  password: string,
  salt: Uint8Array,
  iterations = 310000
): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );

  const saltCopy = new Uint8Array(salt.byteLength);
  saltCopy.set(salt);

  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      hash: "SHA-256",
      salt: saltCopy,
      iterations
    },
    key,
    256
  );

  return bytesToBase64Url(new Uint8Array(bits));
}

function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  let difference = a.length ^ b.length;
  const length = Math.max(a.length, b.length);

  for (let i = 0; i < length; i++) {
    difference |= (a[i] ?? 0) ^ (b[i] ?? 0);
  }

  return difference === 0;
}

async function verifyAdminPassword(
  password: string,
  salt: Uint8Array,
  expectedHash: string,
  iterations: number
): Promise<boolean> {
  if (!Number.isInteger(iterations) || iterations < 100000 || iterations > 1000000) {
    return false;
  }

  const actual = await deriveAdminPasswordHash(password, salt, iterations);
  return constantTimeEqual(
    new TextEncoder().encode(actual),
    new TextEncoder().encode(expectedHash)
  );
}

function adminSessionCookieName(env: Env): string {
  return env.APP_ENV === "local"
    ? "maxora_admin_session"
    : "__Host-maxora_admin_session";
}

function serializeAdminSessionCookie(env: Env, token: string, maxAge: number): string {
  if (env.APP_ENV === "local") {
    return `${adminSessionCookieName(env)}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}`;
  }
  return `${adminSessionCookieName(env)}=${token}; Path=/; Secure; HttpOnly; SameSite=None; Partitioned; Max-Age=${maxAge}`;
}

function getCookieValue(request: Request, name: string): string | null {
  const cookieHeader = request.headers.get("Cookie");
  if (!cookieHeader) return null;

  for (const part of cookieHeader.split(";")) {
    const item = part.trim();
    if (item.startsWith(name + "=")) {
      return item.slice(name.length + 1) || null;
    }
  }

  return null;
}

const adminProfileColumnsCache = new WeakMap<object, boolean>();

async function hasAdminProfileColumns(db: D1Database): Promise<boolean> {
  if (adminProfileColumnsCache.get(db as unknown as object) === true) {
    return true;
  }

  try {
    const info = await db.prepare("PRAGMA table_info(admin_users)").all<{ name: string }>();
    const names = new Set((info.results || []).map((col) => String(col.name || "").toLowerCase()));
    const hasAll = names.has("full_name") && names.has("phone") && names.has("designation");
    if (hasAll) {
      adminProfileColumnsCache.set(db as unknown as object, true);
    }
    return hasAll;
  } catch {
    return false;
  }
}

async function verifyAdminSession(
  request: Request,
  env: Env
): Promise<AdminSessionRow | null> {
  if (!env.DB) return null;

  const token = getCookieValue(request, adminSessionCookieName(env));
  if (!token || !/^[A-Za-z0-9_-]{40,100}$/.test(token)) return null;

  const tokenHash = await sha256Base64Url(token);
  const hasProfile = await hasAdminProfileColumns(env.DB);

  const row = await env.DB.prepare(
    hasProfile
      ? `SELECT s.token_hash, s.admin_id, s.expires_at, s.revoked_at,
                u.email, u.full_name, u.is_active, u.role
         FROM admin_sessions s
         INNER JOIN admin_users u ON u.id = s.admin_id
         WHERE s.token_hash = ?
         LIMIT 1`
      : `SELECT s.token_hash, s.admin_id, s.expires_at, s.revoked_at,
                u.email, u.is_active, u.role
         FROM admin_sessions s
         INNER JOIN admin_users u ON u.id = s.admin_id
         WHERE s.token_hash = ?
         LIMIT 1`
  ).bind(tokenHash).first<AdminSessionRow>();

  if (!row || row.revoked_at !== null || row.is_active !== 1) {
    return null;
  }

  const expiresAt = Date.parse(row.expires_at);
  if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) {
    return null;
  }

  return row;
}

async function requireAdminPermission(
  request: Request,
  env: Env,
  requiredPermission: string | string[]
): Promise<AuthCheckResult> {
  const session = await verifyAdminSession(request, env);
  if (!session) {
    return { ok: false, session: null, status: 401, error: "Authentication required" };
  }

  if (session.role === "main_admin") {
    return { ok: true, session, status: 200, error: "" };
  }

  const needed = Array.isArray(requiredPermission)
    ? requiredPermission
    : [requiredPermission];

  if (needed.includes("main_admin")) {
    return { ok: false, session: null, status: 403, error: "Main Admin access required" };
  }

  if (!env.DB || needed.length === 0) {
    return { ok: false, session: null, status: 403, error: "Permission denied" };
  }

  const placeholders = needed.map(() => "?").join(",");
  const allowed = await env.DB.prepare(
    `SELECT 1 AS allowed
     FROM admin_permissions
     WHERE admin_id = ? AND permission_key IN (${placeholders})
     LIMIT 1`
  ).bind(session.admin_id, ...needed).first<{ allowed: number }>();

  if (!allowed) {
    return { ok: false, session: null, status: 403, error: "Insufficient permissions" };
  }

  return { ok: true, session, status: 200, error: "" };
}

function buildAuditStatement(
  db: D1Database,
  actorAdminId: string | null,
  targetAdminId: string | null,
  action: string,
  details: Record<string, unknown>,
  now = new Date().toISOString()
): D1Statement {
  return db.prepare(
    `INSERT INTO admin_audit_logs
     (id, actor_admin_id, target_admin_id, action, details_json, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`
  ).bind(
    crypto.randomUUID(),
    actorAdminId,
    targetAdminId,
    action,
    JSON.stringify(details),
    now
  );
}

function bumpCatalogMetaStatement(db: D1Database, now = new Date().toISOString()): D1Statement {
  return db.prepare(
    `INSERT INTO catalog_meta (id, version, updated_at)
     VALUES ('catalog', 2, ?)
     ON CONFLICT(id) DO UPDATE SET
       version = catalog_meta.version + 1,
       updated_at = excluded.updated_at`
  ).bind(now);
}

function validNumber(value: unknown, integer = false): boolean {
  return typeof value === "number" &&
    Number.isFinite(value) &&
    value >= 0 &&
    (!integer || Number.isInteger(value));
}

function extractProduct(body: unknown, existingId?: string) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return null;
  }

  const product = body as Record<string, unknown>;
  const rawId = existingId || product.id;
  const id =
    rawId === undefined || rawId === null || (typeof rawId === "string" && !rawId.trim())
      ? `prod-${Date.now()}-${crypto.randomUUID().slice(0, 8)}`
      : rawId;

  if (
    typeof id !== "string" ||
    !/^[a-zA-Z0-9_-]{1,160}$/.test(id) ||
    typeof product.name !== "string" ||
    !product.name.trim() ||
    product.name.length > 500
  ) return null;

  if (
    product.selling_price !== undefined &&
    !validNumber(product.selling_price)
  ) return null;

  if (
    product.buying_price !== undefined &&
    product.buying_price !== null &&
    !validNumber(product.buying_price)
  ) return null;

  if (
    product.regular_price !== undefined &&
    product.regular_price !== null &&
    !validNumber(product.regular_price)
  ) return null;

  if (
    product.stock !== undefined &&
    !validNumber(product.stock, true)
  ) return null;

  const discount = product.discount ?? 0;
  if (!validNumber(discount)) return null;

  if (
    typeof product.selling_price === "number" &&
    typeof discount === "number" &&
    discount > product.selling_price
  ) return null;

  let active: boolean;
  if (product.active === undefined) {
    active = true;
  } else if (
    product.active === true ||
    product.active === 1 ||
    product.active === "1"
  ) {
    active = true;
  } else if (
    product.active === false ||
    product.active === 0 ||
    product.active === "0"
  ) {
    active = false;
  } else {
    return null;
  }

  const now = new Date().toISOString();
  const sellingPrice = typeof product.selling_price === "number" ? product.selling_price : 0;
  const finalPrice = Math.max(0, sellingPrice - Number(discount || 0));
  const rawSlug = typeof product.slug === "string" ? product.slug.trim() : "";
  const autoSlug = rawSlug || product.name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120) || id.toLowerCase();

  const data: Record<string, unknown> = {
    ...product,
    id,
    slug: autoSlug,
    name: product.name.trim(),
    active: active ? 1 : 0,
    discount,
    selling_price: sellingPrice,
    final_price: finalPrice,
    stock: product.stock ?? 0,
    updated_at: now
  };

  if (!data.created_at) data.created_at = now;

  const textOrNull = (value: unknown): string | null =>
    typeof value === "string" ? value : null;

  const numericOrNull = (value: unknown): number | null =>
    typeof value === "number" && Number.isFinite(value) ? value : null;

  return {
    id,
    data,
    sku: textOrNull(data.sku),
    slug: textOrNull(data.slug),
    name: data.name as string,
    categoryId: textOrNull(data.category_id),
    categorySlug: textOrNull(data.category_slug),
    active: active ? 1 : 0,
    status: textOrNull(data.status),
    sellingPrice: numericOrNull(data.selling_price),
    regularPrice: numericOrNull(data.regular_price),
    stock: data.stock as number,
    createdAt: textOrNull(data.created_at),
    updatedAt: now,
    dataJson: JSON.stringify(data)
  };
}

async function loadAllSettings(db: D1Database): Promise<Record<string, unknown>> {
  const rows = await db.prepare(
    "SELECT setting_key, value_json FROM store_settings"
  ).all<{ setting_key: string; value_json: string }>();

  const merged: Record<string, unknown> = { ...DEFAULT_PUBLIC_SETTINGS };
  for (const row of rows.results || []) {
    if (row.setting_key === "admin_password") continue;
    try {
      merged[row.setting_key] = JSON.parse(row.value_json);
    } catch {
      merged[row.setting_key] = row.value_json;
    }
  }
  return merged;
}

function filterPublicSettings(allSettings: Record<string, unknown>): Record<string, unknown> {
  const safe: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(allSettings)) {
    if (PUBLIC_SETTINGS_ALLOWLIST.has(key) && !isPrivateSettingKey(key)) {
      safe[key] = value;
    }
  }
  return safe;
}

function escapeXml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function plainText(value: unknown): string {
  return String(value ?? "")
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\s+/g, " ")
    .trim();
}

function isTerminalOrderStatus(status: unknown): boolean {
  const normalized = String(status || "").trim().toLowerCase();
  return normalized === "cancelled" || normalized === "returned";
}

function resolveAuthoritativeUnitPrice(
  product: Record<string, unknown>,
  productData: Record<string, unknown>,
  nowMs: number
): number {
  const sellingPrice = Math.max(0, Number(product.selling_price ?? productData.selling_price ?? 0));
  const discount = Math.max(0, Number(productData.discount ?? 0));
  const regularFinal = Math.max(0, sellingPrice - discount);

  if (productData.is_flash_sale === true || productData.is_flash_sale === 1) {
    const flashPrice = Number(productData.flash_sale_price);
    const startMs = productData.flash_sale_start ? Date.parse(String(productData.flash_sale_start)) : NaN;
    const endMs = productData.flash_sale_end ? Date.parse(String(productData.flash_sale_end)) : NaN;
    const withinStart = !Number.isFinite(startMs) || nowMs >= startMs;
    const withinEnd = !Number.isFinite(endMs) || nowMs <= endMs;
    if (Number.isFinite(flashPrice) && flashPrice > 0 && flashPrice < regularFinal && withinStart && withinEnd) {
      return flashPrice;
    }
  }
  return regularFinal;
}

export default {
  async fetch(
    request: Request,
    env: Env,
    ctx?: { waitUntil?: (promise: Promise<unknown>) => void }
  ): Promise<Response> {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin");

    if (request.method === "OPTIONS") {
      if (origin && !isAllowedOrigin(origin, env)) {
        return json({ error: "Origin not allowed" }, 403, origin, env);
      }

      return new Response(null, {
        status: 204,
        headers: {
          "Access-Control-Allow-Origin": origin || "null",
          "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
          "Access-Control-Allow-Headers": CORS_ALLOW_HEADERS,
          "Access-Control-Allow-Credentials": "true",
          "Access-Control-Max-Age": "86400",
          "Vary": "Origin"
        }
      });
    }

    if (origin && !isAllowedOrigin(origin, env)) {
      return json({ error: "Origin not allowed" }, 403, null, env);
    }

    // Free-Tier Edge Cache Layer: serves repeat public GET & R2 media requests with 0 D1 reads
    const canEdgeCache = isEdgeCacheableRequest(request, url);
    const edgeCache = canEdgeCache ? getDefaultEdgeCache() : null;
    const edgeCacheKey = edgeCache ? buildEdgeCacheKey(request, origin) : null;

    if (edgeCache && edgeCacheKey) {
      try {
        const cached = await edgeCache.match(edgeCacheKey);
        if (cached) {
          const hit = new Response(cached.body, cached);
          hit.headers.set("X-Maxora-Cache", "HIT");
          return hit;
        }
      } catch {
        // Non-blocking fallback to D1/R2
      }
    }

    const finalizeResponse = (res: Response): Response => {
      if (edgeCache && edgeCacheKey && res.status === 200) {
        const cc = (res.headers.get("Cache-Control") || "").toLowerCase();
        if (cc.includes("public") && !cc.includes("no-store")) {
          const toCache = res.clone();
          if (ctx && typeof ctx.waitUntil === "function") {
            ctx.waitUntil(edgeCache.put(edgeCacheKey, toCache).catch(() => {}));
          } else {
            edgeCache.put(edgeCacheKey, toCache).catch(() => {});
          }
        }
      }
      return res;
    };

    if (url.pathname === "/health" && request.method === "GET") {
      return json({
        ok: true,
        service: "maxora-api",
        backend: "cloudflare-workers",
        databaseConfigured: Boolean(env.DB),
        mediaBucketConfigured: Boolean(env.MEDIA_BUCKET)
      }, 200, origin, env);
    }

    // Serve R2 uploaded media even without hitting D1
    const mediaMatch = url.pathname.match(/^\/api\/(?:product-image|media)\/(.+)$/);
    if (request.method === "GET" && mediaMatch) {
      if (!env.MEDIA_BUCKET) {
        return json({ error: "Media bucket is not configured", code: "R2_NOT_CONFIGURED" }, 503, origin, env);
      }
      const key = decodeURIComponent(mediaMatch[1]).replace(/^\/+/, "");
      if (!key || key.includes("..")) {
        return json({ error: "Invalid media key" }, 400, origin, env);
      }
      const object = await env.MEDIA_BUCKET.get(key);
      if (!object) {
        return json({ error: "Media not found" }, 404, origin, env);
      }
      return finalizeResponse(await serveR2Object(object));
    }

    // Serve branded root-level product image URLs: https://maxorabd.com/<product-name-slug>.<ext>
    const brandedMediaMatch = url.pathname.match(
      /^\/([a-z0-9][a-z0-9_-]{0,120}\.(?:webp|png|jpe?g|gif|svg|avif|ico))$/i
    );
    if (request.method === "GET" && brandedMediaMatch) {
      const requestedFile = brandedMediaMatch[1];
      if (!requestedFile || requestedFile.includes("..")) {
        return json({ error: "Invalid image path" }, 400, origin, env);
      }

      // 1. Direct lookup in Cloudflare R2 bucket by exact branded filename
      if (env.MEDIA_BUCKET) {
        const directObj = await env.MEDIA_BUCKET.get(requestedFile);
        if (directObj) {
          return finalizeResponse(await serveR2Object(directObj));
        }
      }

      // 2. Fallback: resolve product slug (or <slug>-<galleryIndex>) from D1 so existing products work immediately
      if (env.DB) {
        const withoutExt = requestedFile.replace(/\.[^.]+$/, "");
        const gallerySuffixMatch = withoutExt.match(/^(.+)-([2-9]|[1-9][0-9])$/);
        const candidateSlugs = gallerySuffixMatch
          ? [withoutExt, gallerySuffixMatch[1]]
          : [withoutExt];

        for (const candidateSlug of candidateSlugs) {
          const isGalleryLookup = Boolean(gallerySuffixMatch && candidateSlug === gallerySuffixMatch[1]);
          const galleryIndex = isGalleryLookup ? Math.max(0, Number(gallerySuffixMatch![2]) - 1) : 0;

          const row = await env.DB.prepare(
            `SELECT p.id, p.active, p.stock, p.updated_at, p.data_json
             FROM products p
             LEFT JOIN deleted_products d ON d.product_id = p.id
             WHERE (LOWER(p.slug) = LOWER(?) OR LOWER(p.id) = LOWER(?))
               AND p.active = 1
               AND d.product_id IS NULL
             LIMIT 1`
          ).bind(candidateSlug, candidateSlug).first<ProductRow>();

          if (!row) continue;

          const prod = publicProduct(row);
          const imgs = Array.isArray(prod.images) ? prod.images as string[] : [];
          const picked = (imgs[galleryIndex] || (galleryIndex === 0 ? String(prod.image_url || "") : "")).trim();
          if (!picked) continue;

          // If the product image is stored in R2 via /api/product-image/<key>, stream it directly
          const apiKeyMatch = picked.match(/\/api\/(?:product-image|media)\/(.+)$/);
          if (apiKeyMatch && env.MEDIA_BUCKET) {
            const r2Key = decodeURIComponent(apiKeyMatch[1]).replace(/^\/+/, "");
            if (r2Key && !r2Key.includes("..")) {
              const r2Obj = await env.MEDIA_BUCKET.get(r2Key);
              if (r2Obj) return finalizeResponse(await serveR2Object(r2Obj));
            }
          }

          // If it's a safe external HTTPS image URL (and not pointing back to itself), redirect cleanly
          if (picked.startsWith("https://")) {
            try {
              const targetUrl = new URL(picked);
              if (targetUrl.pathname !== url.pathname) {
                return new Response(null, {
                  status: 302,
                  headers: {
                    Location: picked,
                    "Cache-Control": "public, max-age=3600"
                  }
                });
              }
            } catch {}
          }
        }
      }

      return json({ error: "Image not found" }, 404, origin, env);
    }

    if (!env.DB) {
      return json({
        error: "Database is not configured",
        code: "D1_NOT_CONFIGURED"
      }, 503, origin, env);
    }

    try {
      // =========================================================================
      // 1. ADMIN AUTHENTICATION (100% D1 PBKDF2-SHA256 + HttpOnly Cookie)
      // =========================================================================
      const authPaths = [
        "/api/admin/bootstrap",
        "/api/admin/login",
        "/api/admin/change-password",
        "/api/admin/session",
        "/api/admin/logout"
      ];

      if (authPaths.includes(url.pathname)) {
        if (request.method === "POST" && (!origin || !isAllowedOrigin(origin, env))) {
          return json({ error: "Valid Origin required" }, 403, origin, env);
        }

        if (url.pathname === "/api/admin/bootstrap" && request.method === "POST") {
          if (!env.ADMIN_BOOTSTRAP_SECRET || !env.ADMIN_EMAIL) {
            return json({ error: "Bootstrap is not configured" }, 503, origin, env);
          }

          const length = Number(request.headers.get("Content-Length") || 0);
          if (length > 8192) return json({ error: "Request too large" }, 413, origin, env);

          let body: Record<string, unknown>;
          try {
            body = await request.json() as Record<string, unknown>;
          } catch {
            return json({ error: "Invalid JSON" }, 400, origin, env);
          }

          const suppliedSecret = String(body.bootstrapSecret || "");
          const secretMatches = constantTimeEqual(
            new TextEncoder().encode(suppliedSecret),
            new TextEncoder().encode(env.ADMIN_BOOTSTRAP_SECRET)
          );

          const email = String(body.email || "").trim().toLowerCase();
          const password = String(body.password || "");

          if (!secretMatches || email !== env.ADMIN_EMAIL.trim().toLowerCase()) {
            return json({ error: "Invalid bootstrap credentials" }, 401, origin, env);
          }

          if (password.length < 12 || password.length > 128) {
            return json({ error: "Password must be 12 to 128 characters" }, 400, origin, env);
          }

          const existing = await env.DB.prepare(
            "SELECT id FROM admin_users LIMIT 1"
          ).first<{ id: string }>();

          if (existing) {
            return json({ error: "Bootstrap already completed" }, 409, origin, env);
          }

          const salt = randomBytes(16);
          const iterations = 310000;
          const passwordHash = await deriveAdminPasswordHash(password, salt, iterations);
          const now = new Date().toISOString();
          const adminId = crypto.randomUUID();

          const created = await env.DB.prepare(
            `INSERT INTO admin_users
             (id, email, password_hash, password_salt, password_iterations,
              is_active, created_at, updated_at, password_changed_at, role)
             SELECT ?, ?, ?, ?, ?, 1, ?, ?, ?, 'main_admin'
             WHERE NOT EXISTS (SELECT 1 FROM admin_users)`
          ).bind(
            adminId,
            email,
            passwordHash,
            bytesToBase64Url(salt),
            iterations,
            now,
            now,
            now
          ).run();

          if (!created.success || (created.meta?.changes ?? 0) !== 1) {
            return json({ error: "Admin account could not be created" }, 409, origin, env);
          }

          await buildAuditStatement(env.DB, adminId, adminId, "admin.bootstrapped", { email }, now).run();

          return json({ success: true, message: "Initial admin account created" }, 201, origin, env);
        }

        if (url.pathname === "/api/admin/login" && request.method === "POST") {
          const length = Number(request.headers.get("Content-Length") || 0);
          if (length > 8192) return json({ error: "Request too large" }, 413, origin, env);

          let body: Record<string, unknown>;
          try {
            body = await request.json() as Record<string, unknown>;
          } catch {
            return json({ error: "Invalid JSON" }, 400, origin, env);
          }

          const email = String(body.email || "").trim().toLowerCase();
          const password = String(body.password || "");

          if (!email || email.length > 254 || password.length > 128) {
            return json({ error: "Invalid email or password" }, 401, origin, env);
          }

          const ip = request.headers.get("CF-Connecting-IP") || "local";
          const attemptKey = await sha256Base64Url(`${email}:${ip}`);
          const attempt = await env.DB.prepare(
            "SELECT attempts, blocked_until FROM admin_login_attempts WHERE attempt_key = ?"
          ).bind(attemptKey).first<{ attempts: number; blocked_until: string | null }>();

          if (attempt?.blocked_until && Date.parse(attempt.blocked_until) > Date.now()) {
            return json({ error: "Too many attempts. Try again later." }, 429, origin, env);
          }

          const primaryAdminEmail = (env.ADMIN_EMAIL || "").trim().toLowerCase();
          const backupAdminEmail = (env.ADMIN_BACKUP_EMAIL || "").trim().toLowerCase();
          const isMainAdminAlias = Boolean(
            email && (email === primaryAdminEmail || email === backupAdminEmail)
          );

          const hasProfile = await hasAdminProfileColumns(env.DB);
          const admin = isMainAdminAlias
            ? await env.DB.prepare(
                hasProfile
                  ? `SELECT id, email, full_name, password_hash, password_salt, password_iterations, is_active, role
                     FROM admin_users WHERE role = 'main_admin' LIMIT 1`
                  : `SELECT id, email, password_hash, password_salt, password_iterations, is_active, role
                     FROM admin_users WHERE role = 'main_admin' LIMIT 1`
              ).first<{
                id: string;
                email: string;
                full_name?: string | null;
                password_hash: string;
                password_salt: string;
                password_iterations: number;
                is_active: number;
                role: "main_admin" | "employee_admin";
              }>()
            : await env.DB.prepare(
                hasProfile
                  ? `SELECT id, email, full_name, password_hash, password_salt, password_iterations, is_active, role
                     FROM admin_users WHERE email = ? COLLATE NOCASE LIMIT 1`
                  : `SELECT id, email, password_hash, password_salt, password_iterations, is_active, role
                     FROM admin_users WHERE email = ? COLLATE NOCASE LIMIT 1`
              ).bind(email).first<{
                id: string;
                email: string;
                full_name?: string | null;
                password_hash: string;
                password_salt: string;
                password_iterations: number;
                is_active: number;
                role: "main_admin" | "employee_admin";
              }>();

          const valid = Boolean(
            admin &&
            admin.is_active === 1 &&
            await verifyAdminPassword(
              password,
              base64UrlToBytes(admin.password_salt),
              admin.password_hash,
              admin.password_iterations
            )
          );

          if (!valid || !admin) {
            await env.DB.prepare(
              `INSERT INTO admin_login_attempts
               (attempt_key, attempts, window_started_at, blocked_until)
               VALUES (?, 1, datetime('now'), NULL)
               ON CONFLICT(attempt_key) DO UPDATE SET
                 attempts = CASE
                   WHEN window_started_at <= datetime('now', '-15 minutes') THEN 1
                   ELSE attempts + 1
                 END,
                 window_started_at = CASE
                   WHEN window_started_at <= datetime('now', '-15 minutes') THEN datetime('now')
                   ELSE window_started_at
                 END,
                 blocked_until = CASE
                   WHEN (CASE
                     WHEN window_started_at <= datetime('now', '-15 minutes') THEN 1
                     ELSE attempts + 1
                   END) >= 5 THEN datetime('now', '+15 minutes')
                   ELSE NULL
                 END`
            ).bind(attemptKey).run();

            return json({ error: "Invalid email or password" }, 401, origin, env);
          }

          const token = bytesToBase64Url(randomBytes(32));
          const tokenHash = await sha256Base64Url(token);
          const now = new Date();
          const nowIso = now.toISOString();
          const expires = new Date(now.getTime() + 12 * 60 * 60 * 1000);

          const batchResults = await env.DB.batch([
            env.DB.prepare("DELETE FROM admin_login_attempts WHERE attempt_key = ?").bind(attemptKey),
            env.DB.prepare(
              `INSERT INTO admin_sessions
               (token_hash, admin_id, created_at, expires_at, revoked_at, last_seen_at)
               VALUES (?, ?, ?, ?, NULL, ?)`
            ).bind(tokenHash, admin.id, nowIso, expires.toISOString(), nowIso),
            buildAuditStatement(env.DB, admin.id, admin.id, "admin.login", { email: admin.email, role: admin.role }, nowIso)
          ]);
          assertBatchSucceeded(batchResults);

          const loginPermissions = admin.role === "main_admin"
            ? [...MAIN_ADMIN_PERMISSIONS]
            : ((await env.DB.prepare(
                "SELECT permission_key FROM admin_permissions WHERE admin_id = ?"
              ).bind(admin.id).all<{ permission_key: string }>()).results || [])
                .map((row) => row.permission_key);

          const response = json({
            success: true,
            authenticated: true,
            email: admin.email,
            full_name: admin.full_name || "",
            role: admin.role,
            permissions: loginPermissions,
            expiresAt: expires.toISOString()
          }, 200, origin, env);

          response.headers.append(
            "Set-Cookie",
            serializeAdminSessionCookie(env, token, 43200)
          );

          return response;
        }

        if (url.pathname === "/api/admin/change-password" && request.method === "POST") {
          const session = await verifyAdminSession(request, env);
          if (!session) {
            return json({ error: "Authentication required" }, 401, origin, env);
          }

          let body: { currentPassword?: unknown; newPassword?: unknown };
          try {
            body = await request.json() as typeof body;
          } catch {
            return json({ error: "Invalid request body" }, 400, origin, env);
          }

          const currentPassword = typeof body.currentPassword === "string" ? body.currentPassword : "";
          const newPassword = typeof body.newPassword === "string" ? body.newPassword : "";

          if (newPassword.length < 12 || newPassword.length > 128) {
            return json({ error: "New password must be 12 to 128 characters long" }, 400, origin, env);
          }
          if (currentPassword.length === 0 || currentPassword.length > 128) {
            return json({ error: "Current password is required" }, 400, origin, env);
          }
          if (currentPassword === newPassword) {
            return json({ error: "New password must be different" }, 400, origin, env);
          }

          const admin = await env.DB.prepare(
            `SELECT password_hash, password_salt, password_iterations
             FROM admin_users WHERE id = ? AND is_active = 1 LIMIT 1`
          ).bind(session.admin_id).first<{
            password_hash: string;
            password_salt: string;
            password_iterations: number;
          }>();

          if (!admin || !(await verifyAdminPassword(
            currentPassword,
            base64UrlToBytes(admin.password_salt),
            admin.password_hash,
            admin.password_iterations
          ))) {
            return json({ error: "Current password is incorrect" }, 403, origin, env);
          }

          const salt = randomBytes(16);
          const iterations = 310000;
          const passwordHash = await deriveAdminPasswordHash(newPassword, salt, iterations);
          const now = new Date().toISOString();

          const batchResults = await env.DB.batch([
            env.DB.prepare(
              `UPDATE admin_users
               SET password_hash = ?, password_salt = ?, password_iterations = ?,
                   password_changed_at = ?, updated_at = ?
               WHERE id = ? AND is_active = 1`
            ).bind(passwordHash, bytesToBase64Url(salt), iterations, now, now, session.admin_id),
            env.DB.prepare(
              "UPDATE admin_sessions SET revoked_at = ? WHERE admin_id = ? AND revoked_at IS NULL"
            ).bind(now, session.admin_id),
            buildAuditStatement(env.DB, session.admin_id, session.admin_id, "admin.password_changed", { email: session.email }, now)
          ]);
          assertBatchSucceeded(batchResults);

          const response = json({ success: true, reLoginRequired: true }, 200, origin, env);
          response.headers.append("Set-Cookie", serializeAdminSessionCookie(env, "", 0));
          return response;
        }

        if (url.pathname === "/api/admin/session" && request.method === "GET") {
          const session = await verifyAdminSession(request, env);
          if (!session) {
            const existingAdmin = await env.DB.prepare(
              "SELECT id FROM admin_users LIMIT 1"
            ).first<{ id: string }>().catch(() => null);
            return json({
              authenticated: false,
              needs_bootstrap: !existingAdmin,
              requires_bootstrap_secret: true
            }, 401, origin, env);
          }

          const sessionPermissions = session.role === "main_admin"
            ? [...MAIN_ADMIN_PERMISSIONS]
            : ((await env.DB.prepare(
                "SELECT permission_key FROM admin_permissions WHERE admin_id = ?"
              ).bind(session.admin_id).all<{ permission_key: string }>()).results || [])
                .map((row) => row.permission_key);

          return json({
            authenticated: true,
            needs_bootstrap: false,
            email: session.email,
            full_name: session.full_name || "",
            role: session.role,
            permissions: sessionPermissions,
            expiresAt: session.expires_at
          }, 200, origin, env);
        }

        if (url.pathname === "/api/admin/logout" && request.method === "POST") {
          const session = await verifyAdminSession(request, env);
          const token = getCookieValue(request, adminSessionCookieName(env));
          const now = new Date().toISOString();

          if (token && /^[A-Za-z0-9_-]{40,100}$/.test(token)) {
            const tokenHash = await sha256Base64Url(token);
            const stmts: D1Statement[] = [
              env.DB.prepare(
                "UPDATE admin_sessions SET revoked_at = ? WHERE token_hash = ? AND revoked_at IS NULL"
              ).bind(now, tokenHash)
            ];
            if (session) {
              stmts.push(buildAuditStatement(env.DB, session.admin_id, session.admin_id, "admin.logout", { email: session.email }, now));
            }
            await env.DB.batch(stmts);
          }

          const response = json({ success: true, authenticated: false }, 200, origin, env);
          response.headers.append("Set-Cookie", serializeAdminSessionCookie(env, "", 0));
          return response;
        }

        return json({ error: "Method not allowed" }, 405, origin, env);
      }

      // =========================================================================
      // 2. EMPLOYEE MANAGEMENT & AUDIT LOGS (Main Admin ONLY)
      // =========================================================================
      const employeeRoute = url.pathname.match(/^\/api\/admin\/employees(?:\/([^/]+))?(?:\/(permissions|revoke-sessions|disable|enable))?$/);
      const employeeAuditRoute = url.pathname === "/api/admin/audit-logs";

      if (employeeRoute || employeeAuditRoute) {
        if (
          request.method !== "GET" &&
          request.method !== "HEAD" &&
          (!origin || !isAllowedOrigin(origin, env))
        ) {
          return json({ error: "Valid Origin required" }, 403, origin, env);
        }

        const auth = await requireAdminPermission(request, env, "main_admin");
        if (!auth.ok) {
          return json({ error: auth.error }, auth.status, origin, env);
        }
        const actor = auth.session;

        const audit = (action: string, targetId: string | null, details: Record<string, unknown>) =>
          buildAuditStatement(env.DB!, actor.admin_id, targetId, action, details);

        if (employeeAuditRoute && request.method === "GET") {
          const result = await env.DB.prepare(
            `SELECT l.id, l.actor_admin_id, l.target_admin_id, l.action,
                    l.details_json, l.created_at, a.email AS actor_email,
                    t.email AS target_email
             FROM admin_audit_logs l
             LEFT JOIN admin_users a ON a.id = l.actor_admin_id
             LEFT JOIN admin_users t ON t.id = l.target_admin_id
             ORDER BY l.created_at DESC LIMIT 200`
          ).all<Record<string, unknown>>();

          return json({ success: true, logs: result.results || [] }, 200, origin, env);
        }

        if (employeeRoute) {
          const employeeId = employeeRoute[1] ? decodeURIComponent(employeeRoute[1]) : null;
          const action = employeeRoute[2];
          const hasProfile = await hasAdminProfileColumns(env.DB);

          if (!employeeId && request.method === "GET") {
            const nowIso = new Date().toISOString();
            const result = await env.DB.prepare(
              hasProfile
                ? `SELECT u.id, u.email, u.full_name, u.phone, u.designation,
                          u.is_active, u.role, u.created_at, u.updated_at,
                          u.password_changed_at,
                          (SELECT COUNT(*)
                           FROM admin_sessions s
                           WHERE s.admin_id = u.id
                             AND s.revoked_at IS NULL
                             AND s.expires_at > ?) AS active_sessions
                   FROM admin_users u
                   WHERE u.role = 'employee_admin'
                   ORDER BY u.created_at DESC LIMIT 500`
                : `SELECT u.id, u.email,
                          u.is_active, u.role, u.created_at, u.updated_at,
                          u.password_changed_at,
                          (SELECT COUNT(*)
                           FROM admin_sessions s
                           WHERE s.admin_id = u.id
                             AND s.revoked_at IS NULL
                             AND s.expires_at > ?) AS active_sessions
                   FROM admin_users u
                   WHERE u.role = 'employee_admin'
                   ORDER BY u.created_at DESC LIMIT 500`
            ).bind(nowIso).all<Record<string, unknown>>();

            const employees = result.results || [];
            const permissionRows = await env.DB.prepare(
              `SELECT p.admin_id, p.permission_key
               FROM admin_permissions p
               INNER JOIN admin_users u ON u.id = p.admin_id
               WHERE u.role = 'employee_admin'`
            ).all<{ admin_id: string; permission_key: string }>();

            return json({
              success: true,
              employees: employees.map((employee) => ({
                ...employee,
                full_name: employee.full_name || "",
                phone: employee.phone || "",
                designation: employee.designation || "",
                active_sessions: Number(employee.active_sessions || 0),
                permissions: (permissionRows.results || [])
                  .filter((p) => p.admin_id === employee.id)
                  .map((p) => p.permission_key)
              }))
            }, 200, origin, env);
          }

          if (!employeeId && request.method === "POST") {
            let body: Record<string, unknown>;
            try {
              body = await request.json() as Record<string, unknown>;
            } catch {
              return json({ error: "Invalid JSON" }, 400, origin, env);
            }

            // Explicitly reject any attempt to specify role = main_admin
            if (body.role !== undefined && body.role !== "employee_admin") {
              return json({ error: "Cannot create main_admin accounts" }, 403, origin, env);
            }

            const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
            const password = typeof body.password === "string" ? body.password : "";
            const fullName = typeof body.full_name === "string" ? body.full_name.trim() : "";
            const phone = typeof body.phone === "string" ? body.phone.trim() : "";
            const designation = typeof body.designation === "string" ? body.designation.trim() : "";

            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
              return json({ error: "Valid employee email is required" }, 400, origin, env);
            }
            if (password.length < 12 || password.length > 128) {
              return json({ error: "Password must be 12 to 128 characters" }, 400, origin, env);
            }
            if (fullName.length > 120) {
              return json({ error: "Full name must be 120 characters or fewer" }, 400, origin, env);
            }
            if (phone.length > 40) {
              return json({ error: "Phone must be 40 characters or fewer" }, 400, origin, env);
            }
            if (designation.length > 100) {
              return json({ error: "Designation must be 100 characters or fewer" }, 400, origin, env);
            }

            let initialPermissions: string[] = [];
            if (body.permissions !== undefined) {
              if (
                !Array.isArray(body.permissions) ||
                body.permissions.some((p) => typeof p !== "string" || !GRANTABLE_EMPLOYEE_PERMISSIONS.has(p)) ||
                new Set(body.permissions).size !== body.permissions.length
              ) {
                return json({ error: "Invalid permissions list" }, 400, origin, env);
              }
              initialPermissions = body.permissions as string[];
            }

            const reservedPrimary = (env.ADMIN_EMAIL || "").trim().toLowerCase();
            const reservedBackup = (env.ADMIN_BACKUP_EMAIL || "").trim().toLowerCase();
            if ((reservedPrimary && email === reservedPrimary) || (reservedBackup && email === reservedBackup)) {
              return json({ error: "Email is reserved for Main Admin" }, 409, origin, env);
            }

            const existing = await env.DB.prepare(
              "SELECT id FROM admin_users WHERE email = ? COLLATE NOCASE LIMIT 1"
            ).bind(email).first<{ id: string }>();

            if (existing) return json({ error: "Email already exists" }, 409, origin, env);

            const id = crypto.randomUUID();
            const now = new Date().toISOString();
            const salt = randomBytes(16);
            const iterations = 310000;
            const passwordHash = await deriveAdminPasswordHash(password, salt, iterations);

            const insertUserStmt = hasProfile
              ? env.DB.prepare(
                  `INSERT INTO admin_users
                   (id, email, full_name, phone, designation, password_hash, password_salt, password_iterations,
                    is_active, created_at, updated_at, password_changed_at, role)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, 'employee_admin')`
                ).bind(
                  id,
                  email,
                  fullName || null,
                  phone || null,
                  designation || null,
                  passwordHash,
                  bytesToBase64Url(salt),
                  iterations,
                  now,
                  now,
                  now
                )
              : env.DB.prepare(
                  `INSERT INTO admin_users
                   (id, email, password_hash, password_salt, password_iterations,
                    is_active, created_at, updated_at, password_changed_at, role)
                   VALUES (?, ?, ?, ?, ?, 1, ?, ?, ?, 'employee_admin')`
                ).bind(
                  id,
                  email,
                  passwordHash,
                  bytesToBase64Url(salt),
                  iterations,
                  now,
                  now,
                  now
                );

            const statements: D1Statement[] = [
              insertUserStmt,
              ...initialPermissions.map((permission) =>
                env.DB!.prepare(
                  `INSERT INTO admin_permissions
                   (admin_id, permission_key, granted_by, created_at)
                   VALUES (?, ?, ?, ?)`
                ).bind(id, permission, actor.admin_id, now)
              ),
              audit("employee.created", id, {
                email,
                full_name: hasProfile && fullName ? fullName : undefined,
                designation: hasProfile && designation ? designation : undefined,
                permissions: initialPermissions
              })
            ];

            const results = await env.DB.batch(statements);

            if (!results[0]?.success || (results[0]?.meta?.changes ?? 0) !== 1 || results.some((r) => !r.success)) {
              return json({ error: "Employee account creation or audit logging failed" }, 500, origin, env);
            }

            return json({
              success: true,
              employee: {
                id,
                email,
                full_name: hasProfile ? fullName : "",
                phone: hasProfile ? phone : "",
                designation: hasProfile ? designation : "",
                role: "employee_admin",
                is_active: 1,
                active_sessions: 0,
                permissions: initialPermissions
              }
            }, 201, origin, env);
          }

          if (!employeeId) return json({ error: "Employee ID required" }, 400, origin, env);

          const target = await env.DB.prepare(
            hasProfile
              ? "SELECT id, email, full_name, phone, designation, role, is_active, created_at, updated_at, password_changed_at FROM admin_users WHERE id = ? LIMIT 1"
              : "SELECT id, email, role, is_active, created_at, updated_at, password_changed_at FROM admin_users WHERE id = ? LIMIT 1"
          ).bind(employeeId).first<{
            id: string;
            email: string;
            full_name?: string | null;
            phone?: string | null;
            designation?: string | null;
            role: string;
            is_active: number;
            created_at?: string;
            updated_at?: string;
            password_changed_at?: string | null;
          }>();

          if (!target || target.role !== "employee_admin") {
            return json({ error: "Employee not found" }, 404, origin, env);
          }

          if (!action && request.method === "GET") {
            const nowIso = new Date().toISOString();
            const [permRows, sessionCountRow] = await Promise.all([
              env.DB.prepare(
                "SELECT permission_key FROM admin_permissions WHERE admin_id = ? ORDER BY permission_key ASC"
              ).bind(employeeId).all<{ permission_key: string }>(),
              env.DB.prepare(
                `SELECT COUNT(*) AS active_sessions
                 FROM admin_sessions
                 WHERE admin_id = ? AND revoked_at IS NULL AND expires_at > ?`
              ).bind(employeeId, nowIso).first<{ active_sessions: number }>()
            ]);

            return json({
              success: true,
              employee: {
                id: target.id,
                email: target.email,
                full_name: target.full_name || "",
                phone: target.phone || "",
                designation: target.designation || "",
                role: target.role,
                is_active: target.is_active,
                created_at: target.created_at,
                updated_at: target.updated_at,
                password_changed_at: target.password_changed_at ?? null,
                active_sessions: Number(sessionCountRow?.active_sessions || 0),
                permissions: (permRows.results || []).map((p) => p.permission_key)
              }
            }, 200, origin, env);
          }

          if (action === "permissions" && request.method === "GET") {
            const permRows = await env.DB.prepare(
              "SELECT permission_key FROM admin_permissions WHERE admin_id = ? ORDER BY permission_key ASC"
            ).bind(employeeId).all<{ permission_key: string }>();

            return json({
              success: true,
              permissions: (permRows.results || []).map((p) => p.permission_key)
            }, 200, origin, env);
          }

          if (action === "permissions" && request.method === "PUT") {
            let body: { permissions?: unknown };
            try {
              body = await request.json() as typeof body;
            } catch {
              return json({ error: "Invalid JSON" }, 400, origin, env);
            }

            if (
              !Array.isArray(body.permissions) ||
              body.permissions.some((p) => typeof p !== "string" || !GRANTABLE_EMPLOYEE_PERMISSIONS.has(p)) ||
              new Set(body.permissions).size !== body.permissions.length
            ) {
              return json({ error: "Invalid permissions list" }, 400, origin, env);
            }

            const now = new Date().toISOString();
            const statements = [
              env.DB.prepare("DELETE FROM admin_permissions WHERE admin_id = ?").bind(employeeId),
              ...body.permissions.map((permission) =>
                env.DB!.prepare(
                  `INSERT INTO admin_permissions
                   (admin_id, permission_key, granted_by, created_at)
                   VALUES (?, ?, ?, ?)`
                ).bind(employeeId, permission, actor.admin_id, now)
              ),
              audit("employee.permissions_updated", employeeId, { permissions: body.permissions })
            ];

            const results = await env.DB.batch(statements);
            assertBatchSucceeded(results);

            return json({ success: true, permissions: body.permissions }, 200, origin, env);
          }

          if (action === "revoke-sessions" && request.method === "POST") {
            const now = new Date().toISOString();
            const results = await env.DB.batch([
              env.DB.prepare(
                "UPDATE admin_sessions SET revoked_at = ? WHERE admin_id = ? AND revoked_at IS NULL"
              ).bind(now, employeeId),
              audit("employee.sessions_revoked", employeeId, { email: target.email })
            ]);
            assertBatchSucceeded(results);

            return json({ success: true }, 200, origin, env);
          }

          if (action === "disable" && request.method === "POST") {
            const now = new Date().toISOString();
            const results = await env.DB.batch([
              env.DB.prepare(
                "UPDATE admin_users SET is_active = 0, updated_at = ? WHERE id = ? AND role = 'employee_admin'"
              ).bind(now, employeeId),
              env.DB.prepare(
                "UPDATE admin_sessions SET revoked_at = ? WHERE admin_id = ? AND revoked_at IS NULL"
              ).bind(now, employeeId),
              audit("employee.disabled", employeeId, { email: target.email, sessions_revoked: true })
            ]);
            if (!results[0]?.success || (results[0]?.meta?.changes ?? 0) !== 1 || results.some((r) => !r.success)) {
              return json({ error: "Failed to disable employee" }, 500, origin, env);
            }

            return json({
              success: true,
              sessionsRevoked: true,
              employee: {
                id: employeeId,
                email: target.email,
                full_name: target.full_name || "",
                phone: target.phone || "",
                designation: target.designation || "",
                role: "employee_admin",
                is_active: 0
              }
            }, 200, origin, env);
          }

          if (action === "enable" && request.method === "POST") {
            const now = new Date().toISOString();
            const results = await env.DB.batch([
              env.DB.prepare(
                "UPDATE admin_users SET is_active = 1, updated_at = ? WHERE id = ? AND role = 'employee_admin'"
              ).bind(now, employeeId),
              audit("employee.enabled", employeeId, { email: target.email })
            ]);
            if (!results[0]?.success || (results[0]?.meta?.changes ?? 0) !== 1 || results.some((r) => !r.success)) {
              return json({ error: "Failed to enable employee" }, 500, origin, env);
            }

            return json({
              success: true,
              employee: {
                id: employeeId,
                email: target.email,
                full_name: target.full_name || "",
                phone: target.phone || "",
                designation: target.designation || "",
                role: "employee_admin",
                is_active: 1
              }
            }, 200, origin, env);
          }

          if ((request.method === "PUT" || request.method === "PATCH") && !action) {
            let body: Record<string, unknown>;
            try {
              body = await request.json() as Record<string, unknown>;
            } catch {
              return json({ error: "Invalid JSON" }, 400, origin, env);
            }

            if (body.role !== undefined && body.role !== "employee_admin") {
              return json({ error: "Cannot change employee role" }, 403, origin, env);
            }

            const updates: string[] = [];
            const values: unknown[] = [];
            const profileChanges: Record<string, unknown> = {};
            let emailChanged = false;
            let nextEmail = target.email;
            let nextFullName = target.full_name || "";
            let nextPhone = target.phone || "";
            let nextDesignation = target.designation || "";
            let nextIsActive = target.is_active;

            if (typeof body.email === "string") {
              const normalizedEmail = body.email.trim().toLowerCase();
              if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail) || normalizedEmail.length > 254) {
                return json({ error: "Valid employee email is required" }, 400, origin, env);
              }
              if (normalizedEmail !== target.email.toLowerCase()) {
                const reservedPrimary = (env.ADMIN_EMAIL || "").trim().toLowerCase();
                const reservedBackup = (env.ADMIN_BACKUP_EMAIL || "").trim().toLowerCase();
                if ((reservedPrimary && normalizedEmail === reservedPrimary) || (reservedBackup && normalizedEmail === reservedBackup)) {
                  return json({ error: "Email is reserved for Main Admin" }, 409, origin, env);
                }
                const conflict = await env.DB.prepare(
                  "SELECT id FROM admin_users WHERE email = ? COLLATE NOCASE AND id != ? LIMIT 1"
                ).bind(normalizedEmail, employeeId).first<{ id: string }>();
                if (conflict) {
                  return json({ error: "Email already exists" }, 409, origin, env);
                }
                updates.push("email = ?");
                values.push(normalizedEmail);
                profileChanges.email = { from: target.email, to: normalizedEmail };
                emailChanged = true;
                nextEmail = normalizedEmail;
              }
            }

            if (hasProfile && typeof body.full_name === "string") {
              const cleaned = body.full_name.trim();
              if (cleaned.length > 120) {
                return json({ error: "Full name must be 120 characters or fewer" }, 400, origin, env);
              }
              updates.push("full_name = ?");
              values.push(cleaned || null);
              profileChanges.full_name = cleaned;
              nextFullName = cleaned;
            }

            if (hasProfile && typeof body.phone === "string") {
              const cleaned = body.phone.trim();
              if (cleaned.length > 40) {
                return json({ error: "Phone must be 40 characters or fewer" }, 400, origin, env);
              }
              updates.push("phone = ?");
              values.push(cleaned || null);
              profileChanges.phone = cleaned;
              nextPhone = cleaned;
            }

            if (hasProfile && typeof body.designation === "string") {
              const cleaned = body.designation.trim();
              if (cleaned.length > 100) {
                return json({ error: "Designation must be 100 characters or fewer" }, 400, origin, env);
              }
              updates.push("designation = ?");
              values.push(cleaned || null);
              profileChanges.designation = cleaned;
              nextDesignation = cleaned;
            }

            if (typeof body.is_active === "boolean") {
              updates.push("is_active = ?");
              values.push(body.is_active ? 1 : 0);
              nextIsActive = body.is_active ? 1 : 0;
            }

            const now = new Date().toISOString();
            const isPasswordReset = typeof body.password === "string";

            if (isPasswordReset) {
              const newPassword = body.password as string;
              if (newPassword.length < 12 || newPassword.length > 128) {
                return json({ error: "Password must be 12 to 128 characters" }, 400, origin, env);
              }
              const salt = randomBytes(16);
              const iterations = 310000;
              const hash = await deriveAdminPasswordHash(newPassword, salt, iterations);

              updates.push(
                "password_hash = ?",
                "password_salt = ?",
                "password_iterations = ?",
                "password_changed_at = ?"
              );
              values.push(hash, bytesToBase64Url(salt), iterations, now);
            }

            if (updates.length === 0) {
              return json({ error: "No valid employee changes supplied" }, 400, origin, env);
            }

            updates.push("updated_at = ?");
            values.push(now, employeeId);

            const shouldRevokeSessions = body.is_active === false || isPasswordReset || emailChanged;

            const statements: D1Statement[] = [
              env.DB.prepare(
                `UPDATE admin_users SET ${updates.join(", ")}
                 WHERE id = ? AND role = 'employee_admin'`
              ).bind(...values)
            ];

            if (shouldRevokeSessions) {
              statements.push(
                env.DB.prepare(
                  "UPDATE admin_sessions SET revoked_at = ? WHERE admin_id = ? AND revoked_at IS NULL"
                ).bind(now, employeeId)
              );
            }

            if (Object.keys(profileChanges).length > 0) {
              statements.push(
                audit("employee.updated", employeeId, {
                  ...profileChanges,
                  sessions_revoked: emailChanged
                })
              );
            }
            if (body.is_active === false) {
              statements.push(
                audit("employee.disabled", employeeId, {
                  email: nextEmail,
                  sessions_revoked: true
                })
              );
            } else if (body.is_active === true) {
              statements.push(
                audit("employee.enabled", employeeId, {
                  email: nextEmail
                })
              );
            }
            if (isPasswordReset) {
              statements.push(
                audit("employee.password_reset", employeeId, {
                  email: nextEmail,
                  sessions_revoked: true
                })
              );
            }

            const results = await env.DB.batch(statements);
            if (!results[0]?.success || (results[0]?.meta?.changes ?? 0) !== 1 || results.some((r) => !r.success)) {
              return json({ error: "Employee update failed" }, 500, origin, env);
            }

            return json({
              success: true,
              sessionsRevoked: shouldRevokeSessions,
              employee: {
                id: employeeId,
                email: nextEmail,
                full_name: nextFullName,
                phone: nextPhone,
                designation: nextDesignation,
                role: "employee_admin",
                is_active: nextIsActive
              }
            }, 200, origin, env);
          }

          return json({ error: "Method not allowed" }, 405, origin, env);
        }
      }

      // =========================================================================
      // 3. SETTINGS (Public Allowlist GET + Admin GET/PUT with D1 confirmation)
      // =========================================================================
      if (url.pathname === "/api/settings") {
        if (request.method !== "GET") {
          return json({ success: false, error: "Method not allowed" }, 405, origin, env);
        }
        const allSettings = await loadAllSettings(env.DB);
        return finalizeResponse(publicJson({
          success: true,
          source: "d1",
          settings: filterPublicSettings(allSettings)
        }, 200, origin, env, "public, max-age=60, s-maxage=120, stale-while-revalidate=600"));
      }

      if (url.pathname === "/api/admin/settings") {
        if (!["GET", "PUT", "POST"].includes(request.method)) {
          return json({ success: false, error: "Method not allowed" }, 405, origin, env);
        }

        const auth = await requireAdminPermission(request, env, "settings.manage");
        if (!auth.ok) {
          return json({ success: false, error: auth.error }, auth.status, origin, env);
        }

        if (request.method === "GET") {
          const allSettings = await loadAllSettings(env.DB);
          return json({
            success: true,
            source: "d1",
            settings: allSettings
          }, 200, origin, env);
        }

        let rawBody: Record<string, unknown>;
        try {
          rawBody = await request.json() as Record<string, unknown>;
        } catch {
          return json({ success: false, error: "Invalid JSON" }, 400, origin, env);
        }

        const updates = (rawBody.settings && typeof rawBody.settings === "object" && !Array.isArray(rawBody.settings))
          ? (rawBody.settings as Record<string, unknown>)
          : rawBody;

        const sanitizedUpdates: Record<string, unknown> = {};
        const numericKeys = new Set([
          "delivery_inside_dhaka",
          "delivery_sub_dhaka",
          "delivery_outside_dhaka",
          "free_delivery_threshold"
        ]);
        const booleanKeys = new Set([
          "free_delivery_enabled",
          "live_sales_popup_enabled",
          "cod_enabled",
          "uddoktapay_enabled",
          "announcement_enabled",
          "manual_bkash_enabled",
          "manual_nagad_enabled",
          "manual_bank_enabled"
        ]);

        for (const [key, val] of Object.entries(updates)) {
          if (!/^[a-zA-Z0-9_]{1,80}$/.test(key)) continue;
          if (key === "admin_password" || key === "password_hash") continue;
          if (val === undefined) continue;

          if (numericKeys.has(key)) {
            const num = Number(val);
            if (!Number.isFinite(num) || num < 0) {
              return json({ success: false, error: `Invalid numeric setting: ${key}` }, 400, origin, env);
            }
            sanitizedUpdates[key] = num;
          } else if (booleanKeys.has(key)) {
            sanitizedUpdates[key] = val === true || val === 1 || val === "true" || val === "1";
          } else {
            sanitizedUpdates[key] = val;
          }
        }

        if (Object.keys(sanitizedUpdates).length === 0) {
          return json({ success: false, error: "No valid settings supplied" }, 400, origin, env);
        }

        const now = new Date().toISOString();
        sanitizedUpdates.updated_at = now;

        const statements: D1Statement[] = Object.entries(sanitizedUpdates).map(([key, value]) =>
          env.DB!.prepare(
            `INSERT INTO store_settings (setting_key, value_json, updated_at)
             VALUES (?, ?, ?)
             ON CONFLICT(setting_key) DO UPDATE SET
               value_json = excluded.value_json,
               updated_at = excluded.updated_at`
          ).bind(key, JSON.stringify(value), now)
        );

        statements.push(bumpCatalogMetaStatement(env.DB, now));
        statements.push(
          buildAuditStatement(env.DB, auth.session.admin_id, null, "settings.updated", {
            keys: Object.keys(sanitizedUpdates)
          }, now)
        );

        const batchResults = await env.DB.batch(statements);
        assertBatchSucceeded(batchResults);

        const persisted = await loadAllSettings(env.DB);
        return json({
          success: true,
          source: "d1",
          settings: persisted
        }, 200, origin, env);
      }

      // =========================================================================
      // 4. PAYMENT CONFIG (D1-backed, clean UTF-8 Bengali)
      // =========================================================================
      if (request.method === "GET" && url.pathname === "/api/payment/config") {
        const allSettings = await loadAllSettings(env.DB);
        const codEnabled = allSettings.cod_enabled !== false;
        const uddoktaEnabled = allSettings.uddoktapay_enabled === true && Boolean(env.UDDOKTAPAY_API_KEY || allSettings.uddoktapay_api_key);

        return json({
          success: true,
          source: "d1",
          methods: [
            {
              id: "cod",
              name: "Cash on Delivery",
              name_bn: "ক্যাশ অন ডেলিভারি (পণ্য হাতে পেয়ে মূল্য পরিশোধ)",
              enabled: codEnabled,
              recommended: true
            },
            {
              id: "uddoktapay",
              name: "Online Payment (bKash, Nagad, Rocket)",
              name_bn: "অনলাইন পেমেন্ট (বিকাশ, নগদ, রকেট, কার্ড)",
              gateway: "UddoktaPay",
              enabled: uddoktaEnabled,
              supported_methods: ["bKash", "Nagad", "Rocket", "Visa", "MasterCard"]
            }
          ]
        }, 200, origin, env);
      }

      // Helper to validate external payment gateway URLs (HTTPS only, blocks loopback/private/metadata IPs)
      const isSafeExternalGatewayUrl = (rawUrl: string): boolean => {
        try {
          const parsed = new URL(rawUrl);
          if (parsed.protocol !== "https:") return false;
          const host = parsed.hostname.toLowerCase();
          if (
            host === "localhost" ||
            host === "127.0.0.1" ||
            host === "::1" ||
            host === "0.0.0.0" ||
            host === "169.254.169.254" ||
            host.endsWith(".local") ||
            host.endsWith(".internal") ||
            /^10\./.test(host) ||
            /^192\.168\./.test(host) ||
            /^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
            /^169\.254\./.test(host)
          ) {
            return false;
          }
          return true;
        } catch {
          return false;
        }
      };

      if (request.method === "POST" && url.pathname === "/api/payment/uddoktapay/initiate") {
        let body: Record<string, unknown>;
        try {
          body = await request.json() as Record<string, unknown>;
        } catch {
          return json({ success: false, error: "Invalid JSON" }, 400, origin, env);
        }

        const orderIdOrNo = String(body.order_id || body.order_number || "").trim();
        if (!orderIdOrNo || orderIdOrNo.length > 128) {
          return json({ success: false, error: "Valid order_id is required" }, 400, origin, env);
        }

        const orderRow = await env.DB.prepare(
          `SELECT id, order_number, customer_name, customer_phone, email, total, payment_status
           FROM orders WHERE id = ? OR order_number = ? LIMIT 1`
        ).bind(orderIdOrNo, orderIdOrNo).first<{
          id: string;
          order_number: string;
          customer_name: string;
          customer_phone: string;
          email: string | null;
          total: number;
          payment_status: string | null;
        }>();

        if (!orderRow) {
          return json({ success: false, error: "Order not found" }, 404, origin, env);
        }

        const allSettings = await loadAllSettings(env.DB);
        const apiKey = String(env.UDDOKTAPAY_API_KEY || allSettings.uddoktapay_api_key || "").trim();
        const apiUrl = String(
          env.UDDOKTAPAY_API_URL ||
          allSettings.uddoktapay_api_url ||
          "https://pay.maxorabd.com/api/checkout-v2"
        ).trim();

        if (allSettings.uddoktapay_enabled !== true || !apiKey) {
          return json({
            success: false,
            error: "Online payment is currently unavailable. Please use Cash on Delivery."
          }, 503, origin, env);
        }

        if (!isSafeExternalGatewayUrl(apiUrl)) {
          return json({
            success: false,
            error: "Invalid payment gateway URL configuration"
          }, 500, origin, env);
        }

        const publicBase = (env.PUBLIC_BASE_URL || "https://maxorabd.com").replace(/\/+$/, "");
        const gatewayPayload = {
          full_name: orderRow.customer_name || String(body.customer_name || "Customer"),
          email: orderRow.email || String(body.email || "customer@maxorabd.com"),
          amount: String(Math.max(1, Number(orderRow.total || 0))),
          metadata: {
            order_id: orderRow.id,
            order_number: orderRow.order_number,
            phone: orderRow.customer_phone || ""
          },
          redirect_url: `${publicBase}/?payment=success&order=${encodeURIComponent(orderRow.order_number)}`,
          cancel_url: `${publicBase}/?payment=cancelled&order=${encodeURIComponent(orderRow.order_number)}`,
          return_type: "GET"
        };

        try {
          const gwRes = await fetch(apiUrl, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "Accept": "application/json",
              "RT-UDDOKTAPAY-API-KEY": apiKey
            },
            body: JSON.stringify(gatewayPayload)
          });
          const gwData = await gwRes.json().catch(() => ({})) as Record<string, unknown>;
          const paymentUrl = typeof gwData.payment_url === "string" ? gwData.payment_url : "";
          if (!gwRes.ok || !paymentUrl || !isSafeExternalGatewayUrl(paymentUrl)) {
            return json({
              success: false,
              error: typeof gwData.message === "string"
                ? gwData.message
                : "Payment gateway did not return a valid checkout URL"
            }, 502, origin, env);
          }

          return json({
            success: true,
            payment_url: paymentUrl,
            order_id: orderRow.id,
            order_number: orderRow.order_number
          }, 200, origin, env);
        } catch {
          return json({
            success: false,
            error: "Could not reach payment gateway. Please try Cash on Delivery."
          }, 502, origin, env);
        }
      }

      if (request.method === "POST" && url.pathname === "/api/admin/payment/test-connection") {
        if (!origin || !isAllowedOrigin(origin, env)) {
          return json({ success: false, error: "Valid Origin required" }, 403, origin, env);
        }
        const auth = await requireAdminPermission(request, env, "settings.manage");
        if (!auth.ok) {
          return json({ success: false, error: auth.error }, auth.status, origin, env);
        }

        let body: Record<string, unknown> = {};
        try {
          body = await request.json() as Record<string, unknown>;
        } catch {
          body = {};
        }

        const allSettings = await loadAllSettings(env.DB);
        const apiKey = String(
          body.apiKey || body.api_key || env.UDDOKTAPAY_API_KEY || allSettings.uddoktapay_api_key || ""
        ).trim();
        const apiUrl = String(
          body.apiUrl || body.api_url || body.base_url || env.UDDOKTAPAY_API_URL || allSettings.uddoktapay_api_url || "https://pay.maxorabd.com/api/checkout-v2"
        ).trim();

        if (!apiKey) {
          return json({ success: false, error: "UddoktaPay API key is not configured" }, 400, origin, env);
        }
        if (!isSafeExternalGatewayUrl(apiUrl)) {
          return json({ success: false, error: "Gateway URL must be a valid public HTTPS endpoint" }, 400, origin, env);
        }

        try {
          const probe = await fetch(apiUrl, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "Accept": "application/json",
              "RT-UDDOKTAPAY-API-KEY": apiKey
            },
            body: JSON.stringify({})
          });
          if (probe.status === 401 || probe.status === 403) {
            return json({ success: false, error: "Invalid UddoktaPay API key" }, 400, origin, env);
          }
          return json({
            success: true,
            message: `Gateway reachable (${new URL(apiUrl).hostname}, HTTP ${probe.status})`
          }, 200, origin, env);
        } catch {
          return json({ success: false, error: "Could not connect to UddoktaPay gateway URL" }, 502, origin, env);
        }
      }

      // =========================================================================
      // 5. CLOUDFLARE R2 IMAGE UPLOAD
      // =========================================================================
      if (request.method === "POST" && url.pathname === "/api/upload-image") {
        const auth = await requireAdminPermission(request, env, [
          "products.create",
          "products.update",
          "settings.manage",
          "taxonomy.manage"
        ]);
        if (!auth.ok) {
          return json({ success: false, error: auth.error }, auth.status, origin, env);
        }

        if (!env.MEDIA_BUCKET) {
          return json({
            success: false,
            error: "Cloudflare R2 media bucket is not configured",
            code: "R2_NOT_CONFIGURED"
          }, 503, origin, env);
        }

        const contentTypeHeader = request.headers.get("Content-Type") || "";
        let bytes: Uint8Array;
        let mimeType = "image/webp";
        let ext = "webp";
        let prefix = "media";

        const allowedMimes: Record<string, string> = {
          "image/jpeg": "jpg",
          "image/jpg": "jpg",
          "image/png": "png",
          "image/webp": "webp",
          "image/gif": "gif",
          "image/x-icon": "ico",
          "image/vnd.microsoft.icon": "ico",
          "image/svg+xml": "svg"
        };

        let productNameSlug = "";
        let galleryIndex = 0;
        let variantLabel = "";

        if (contentTypeHeader.includes("application/json")) {
          let body: Record<string, unknown>;
          try {
            body = await request.json() as Record<string, unknown>;
          } catch {
            return json({ success: false, error: "Invalid JSON" }, 400, origin, env);
          }

          const dataUrl = String(body.data_url || body.image || "");
          const match = dataUrl.match(/^data:([a-zA-Z0-9/+.-]+);base64,(.+)$/);
          if (!match) {
            return json({ success: false, error: "Valid base64 image data_url is required" }, 400, origin, env);
          }
          mimeType = match[1].toLowerCase();
          if (!allowedMimes[mimeType]) {
            return json({ success: false, error: "Unsupported image format" }, 400, origin, env);
          }
          ext = allowedMimes[mimeType];
          bytes = base64ToBytes(match[2]);
          if (typeof body.product_id === "string" && /^[a-zA-Z0-9_-]{1,64}$/.test(body.product_id)) {
            prefix = body.product_id;
          }
          const rawNameOrSlug = String(body.product_slug || body.product_name || "").trim();
          if (rawNameOrSlug) {
            productNameSlug = slugifyMediaName(rawNameOrSlug, 80) || slugifyMediaName(prefix, 64);
          }
          const parsedGalleryIdx = Number(body.gallery_index);
          if (Number.isInteger(parsedGalleryIdx) && parsedGalleryIdx >= 2 && parsedGalleryIdx <= 99) {
            galleryIndex = parsedGalleryIdx;
          }
          if (typeof body.variant_label === "string" && body.variant_label.trim()) {
            variantLabel = slugifyMediaName(body.variant_label, 24);
          }
        } else {
          return json({ success: false, error: "Content-Type application/json with data_url required" }, 400, origin, env);
        }

        if (bytes.byteLength === 0 || bytes.byteLength > 5 * 1024 * 1024) {
          return json({ success: false, error: "Image size must be between 1 byte and 5MB" }, 400, origin, env);
        }

        const publicBase = (env.PUBLIC_BASE_URL || "https://maxorabd.com").replace(/\/+$/, "");

        if (productNameSlug) {
          const baseName = variantLabel
            ? `${productNameSlug}-${variantLabel}`
            : galleryIndex >= 2
              ? `${productNameSlug}-${galleryIndex}`
              : productNameSlug;
          let objectKey = `${baseName}.${ext}`;

          // Avoid cache collision if an image with the exact branded filename already exists in R2
          const existing = env.MEDIA_BUCKET.head
            ? await env.MEDIA_BUCKET.head(objectKey)
            : await env.MEDIA_BUCKET.get(objectKey);
          if (existing) {
            objectKey = `${baseName}-${crypto.randomUUID().slice(0, 4)}.${ext}`;
          }

          await env.MEDIA_BUCKET.put(objectKey, bytes, {
            httpMetadata: {
              contentType: mimeType,
              cacheControl: "public, max-age=31536000, immutable"
            }
          });

          return json({
            success: true,
            id: objectKey,
            key: objectKey,
            url: `${publicBase}/${objectKey}`,
            relative_url: `/${objectKey}`,
            api_url: `/api/product-image/${encodeURIComponent(objectKey)}`
          }, 201, origin, env);
        }

        const objectKey = `${prefix}/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
        await env.MEDIA_BUCKET.put(objectKey, bytes, {
          httpMetadata: {
            contentType: mimeType,
            cacheControl: "public, max-age=31536000, immutable"
          }
        });

        return json({
          success: true,
          id: objectKey,
          key: objectKey,
          url: `/api/product-image/${encodeURIComponent(objectKey)}`
        }, 201, origin, env);
      }

      // =========================================================================
      // 6. PUBLIC PRODUCTS, CATALOG VERSION & SEO FEEDS (D1)
      // =========================================================================
      if (request.method === "GET" && url.pathname === "/api/products") {
        const rawLimit = Number(url.searchParams.get("limit") || 20);
        const rawOffset = Number(url.searchParams.get("offset") || 0);

        const limit = Number.isFinite(rawLimit)
          ? Math.min(100, Math.max(1, Math.floor(rawLimit)))
          : 20;

        const offset = Number.isFinite(rawOffset)
          ? Math.min(10000, Math.max(0, Math.floor(rawOffset)))
          : 0;

        const result = await env.DB.prepare(
          `SELECT p.id, p.active, p.stock, p.updated_at, p.data_json
           FROM products p
           LEFT JOIN deleted_products d ON d.product_id = p.id
           WHERE p.active = 1 AND d.product_id IS NULL
           ORDER BY p.created_at DESC, p.id DESC
           LIMIT ? OFFSET ?`
        ).bind(limit + 1, offset).all<ProductRow>();

        const rows = result.results || [];
        const hasMore = rows.length > limit;

        return finalizeResponse(publicJson({
          success: true,
          source: "d1",
          products: rows.slice(0, limit).map(publicProduct),
          pagination: {
            limit,
            offset,
            hasMore,
            nextOffset: hasMore ? offset + limit : null
          }
        }, 200, origin, env, "public, max-age=30, s-maxage=120, stale-while-revalidate=600"));
      }

      const productMatch = url.pathname.match(/^\/api\/products\/([^/]+)$/);
      if (request.method === "GET" && productMatch) {
        const idOrSlug = decodeURIComponent(productMatch[1]);

        const row = await env.DB.prepare(
          `SELECT p.id, p.active, p.stock, p.updated_at, p.data_json
           FROM products p
           LEFT JOIN deleted_products d ON d.product_id = p.id
           WHERE (p.id = ? OR LOWER(p.slug) = LOWER(?))
             AND p.active = 1
             AND d.product_id IS NULL
           LIMIT 1`
        ).bind(idOrSlug, idOrSlug).first<ProductRow>();

        if (!row) return json({ success: false, error: "Product not found" }, 404, origin, env);

        return finalizeResponse(publicJson(
          { success: true, source: "d1", product: publicProduct(row) },
          200,
          origin,
          env,
          "public, max-age=60, s-maxage=180, stale-while-revalidate=600"
        ));
      }

      if (request.method === "GET" && url.pathname === "/api/catalog/version") {
        const meta = await env.DB.prepare(
          "SELECT version, updated_at FROM catalog_meta WHERE id = 'catalog'"
        ).first<{ version: number; updated_at: string }>();

        return finalizeResponse(publicJson({
          source: "d1",
          version: meta?.version ?? 1,
          updated_at: meta?.updated_at ?? null
        }, 200, origin, env, "public, max-age=30, s-maxage=45, stale-while-revalidate=120"));
      }

      if (request.method === "GET" && url.pathname === "/api/google-shopping-feed") {
        const baseUrl = (env.PUBLIC_BASE_URL || "https://maxorabd.com").replace(/\/$/, "");
        const result = await env.DB.prepare(
          `SELECT p.id, p.active, p.stock, p.updated_at, p.data_json
           FROM products p
           LEFT JOIN deleted_products d ON d.product_id = p.id
           WHERE p.active = 1 AND d.product_id IS NULL
           ORDER BY p.created_at DESC
           LIMIT 1000`
        ).all<ProductRow>();

        const itemsXml = (result.results || []).map((row) => {
          const p = publicProduct(row);
          const title = plainText(p.name).slice(0, 150);
          const desc = plainText(p.description || p.meta_description || title).slice(0, 5000);
          const slug = String(p.slug || p.id);
          const link = `${baseUrl}/product/${encodeURIComponent(slug)}`;
          const sellingPrice = Math.max(0, Number(p.selling_price || 0));
          const finalPrice = Math.max(0, Number(p.final_price || sellingPrice));
          const stock = Number(p.stock || 0);
          const images = Array.isArray(p.images) ? p.images as string[] : [];
          const rawMainImg = String(p.image_url || images[0] || "");
          const mainImage = rawMainImg.startsWith("/") ? `${baseUrl}${rawMainImg}` : rawMainImg;
          const brand = plainText(p.brand || "Maxora Shop BD").slice(0, 70);

          const lines = [
            `<g:id>${escapeXml(p.sku || p.id)}</g:id>`,
            `<g:title>${escapeXml(title)}</g:title>`,
            `<g:description>${escapeXml(desc || title)}</g:description>`,
            `<g:link>${escapeXml(link)}</g:link>`,
            mainImage ? `<g:image_link>${escapeXml(mainImage)}</g:image_link>` : "",
            `<g:availability>${stock > 0 ? "in_stock" : "out_of_stock"}</g:availability>`,
            `<g:price>${sellingPrice.toFixed(2)} BDT</g:price>`,
            finalPrice < sellingPrice ? `<g:sale_price>${finalPrice.toFixed(2)} BDT</g:sale_price>` : "",
            `<g:condition>new</g:condition>`,
            `<g:brand>${escapeXml(brand)}</g:brand>`
          ].filter(Boolean);

          return `<item>\n  ${lines.join("\n  ")}\n</item>`;
        }).join("\n");

        const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">\n<channel>\n  <title>Maxora Shop BD Product Feed</title>\n  <link>${escapeXml(baseUrl)}</link>\n  <description>Google Merchant Center Product Feed for Maxora Shop BD</description>\n${itemsXml}\n</channel>\n</rss>`;

        return finalizeResponse(new Response(xml, {
          status: 200,
          headers: {
            "Content-Type": "application/xml; charset=utf-8",
            "Cache-Control": "public, max-age=300, s-maxage=900, stale-while-revalidate=3600"
          }
        }));
      }

      if (request.method === "GET" && url.pathname === "/api/sitemap") {
        const baseUrl = (env.PUBLIC_BASE_URL || "https://maxorabd.com").replace(/\/$/, "");
        const result = await env.DB.prepare(
          `SELECT p.id, p.slug, p.updated_at
           FROM products p
           LEFT JOIN deleted_products d ON d.product_id = p.id
           WHERE p.active = 1 AND d.product_id IS NULL
           ORDER BY p.updated_at DESC
           LIMIT 2000`
        ).all<{ id: string; slug: string | null; updated_at: string | null }>();

        const urls = [
          `<url><loc>${escapeXml(baseUrl)}/</loc><changefreq>daily</changefreq><priority>1.0</priority></url>`,
          ...(result.results || []).map((p) => {
            const slug = encodeURIComponent(p.slug || p.id);
            const lastmod = p.updated_at ? `<lastmod>${escapeXml(p.updated_at.slice(0, 10))}</lastmod>` : "";
            return `<url><loc>${escapeXml(baseUrl)}/product/${slug}</loc>${lastmod}<changefreq>weekly</changefreq><priority>0.8</priority></url>`;
          })
        ];

        const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>`;
        return finalizeResponse(new Response(xml, {
          status: 200,
          headers: {
            "Content-Type": "application/xml; charset=utf-8",
            "Cache-Control": "public, max-age=300, s-maxage=900, stale-while-revalidate=3600"
          }
        }));
      }

      // =========================================================================
      // 7. ADMIN PRODUCTS & STOCK MOVEMENT HISTORY
      // =========================================================================
      if (url.pathname === "/api/admin/stock-movements") {
        if (request.method !== "GET") {
          return json({ success: false, error: "Method not allowed" }, 405, origin, env);
        }
        const auth = await requireAdminPermission(request, env, "products.read");
        if (!auth.ok) return json({ success: false, error: auth.error }, auth.status, origin, env);

        const productId = url.searchParams.get("product_id");
        const orderId = url.searchParams.get("order_id");

        let rows: D1Result<Record<string, unknown>>;
        if (productId) {
          rows = await env.DB.prepare(
            "SELECT id, order_id, product_id, movement_type, quantity, created_at, data_json FROM stock_movements WHERE product_id = ? ORDER BY created_at DESC LIMIT 200"
          ).bind(productId).all<Record<string, unknown>>();
        } else if (orderId) {
          rows = await env.DB.prepare(
            "SELECT id, order_id, product_id, movement_type, quantity, created_at, data_json FROM stock_movements WHERE order_id = ? ORDER BY created_at DESC LIMIT 200"
          ).bind(orderId).all<Record<string, unknown>>();
        } else {
          rows = await env.DB.prepare(
            "SELECT id, order_id, product_id, movement_type, quantity, created_at, data_json FROM stock_movements ORDER BY created_at DESC LIMIT 200"
          ).all<Record<string, unknown>>();
        }

        return json({ success: true, source: "d1", movements: rows.results || [] }, 200, origin, env);
      }

      const isAdminProductRoute =
        url.pathname === "/api/admin/products" ||
        /^\/api\/admin\/products\/[^/]+$/.test(url.pathname);

      if (isAdminProductRoute) {
        const requiredPerm =
          request.method === "GET" ? "products.read"
          : request.method === "POST" ? "products.create"
          : request.method === "PUT" ? "products.update"
          : request.method === "DELETE" ? "products.delete"
          : "";

        if (!requiredPerm) {
          return json({ success: false, error: "Method not allowed" }, 405, origin, env);
        }

        const auth = await requireAdminPermission(request, env, requiredPerm);
        if (!auth.ok) {
          return json({ success: false, error: auth.error }, auth.status, origin, env);
        }

        if (request.method === "GET") {
          const includeDeleted = url.searchParams.get("includeDeleted") === "true";
          const result = includeDeleted
            ? await env.DB.prepare(
                "SELECT id, active, stock, updated_at, data_json FROM products ORDER BY created_at DESC LIMIT 1000"
              ).all<ProductRow>()
            : await env.DB.prepare(
                `SELECT p.id, p.active, p.stock, p.updated_at, p.data_json
                 FROM products p
                 LEFT JOIN deleted_products d ON d.product_id = p.id
                 WHERE d.product_id IS NULL
                 ORDER BY p.created_at DESC
                 LIMIT 1000`
              ).all<ProductRow>();

          const products = (result.results || []).map((row) => adminProduct(row));
          return json({ success: true, source: "d1", products }, 200, origin, env);
        }

        if (request.method === "POST") {
          if (url.pathname !== "/api/admin/products") {
            return json({ success: false, error: "Invalid route" }, 404, origin, env);
          }

          let body: unknown;
          try {
            body = await request.json();
          } catch {
            return json({ success: false, error: "Invalid JSON" }, 400, origin, env);
          }

          const product = extractProduct(body);
          if (!product) {
            return json({ success: false, error: "Invalid product data" }, 400, origin, env);
          }

          const existing = await env.DB.prepare(
            "SELECT id FROM products WHERE id = ?"
          ).bind(product.id).first<{ id: string }>();

          if (existing) {
            return json({ success: false, error: "Product ID already exists" }, 409, origin, env);
          }

          const now = product.updatedAt;
          const statements: D1Statement[] = [
            env.DB.prepare(
              `INSERT INTO products
              (id, sku, slug, name, category_id, category_slug, active,
               status, selling_price, regular_price, stock, created_at,
               updated_at, data_json)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
            ).bind(
              product.id, product.sku, product.slug, product.name,
              product.categoryId, product.categorySlug, product.active,
              product.status, product.sellingPrice, product.regularPrice,
              product.stock, product.createdAt, product.updatedAt,
              product.dataJson
            ),
            env.DB.prepare("DELETE FROM deleted_products WHERE product_id = ?").bind(product.id),
            bumpCatalogMetaStatement(env.DB, now),
            buildAuditStatement(env.DB, auth.session.admin_id, null, "product.created", {
              product_id: product.id,
              name: product.name,
              stock: product.stock
            }, now)
          ];

          if (product.stock > 0) {
            statements.push(
              env.DB.prepare(
                `INSERT INTO stock_movements
                 (id, order_id, product_id, movement_type, quantity, created_at, data_json)
                 VALUES (?, NULL, ?, 'admin_initial_stock', ?, ?, ?)`
              ).bind(
                crypto.randomUUID(),
                product.id,
                product.stock,
                now,
                JSON.stringify({ actor_admin_id: auth.session.admin_id, previous_stock: 0, new_stock: product.stock })
              )
            );
          }

          const batchResults = await env.DB.batch(statements);
          assertBatchSucceeded(batchResults);

          return json({
            success: true,
            source: "d1",
            product: adminProduct({
              id: product.id,
              active: product.active,
              stock: product.stock,
              updated_at: product.updatedAt,
              data_json: product.dataJson
            })
          }, 201, origin, env);
        }

        const match = url.pathname.match(/^\/api\/admin\/products\/([^/]+)$/);
        if (!match) return json({ success: false, error: "Invalid product route" }, 404, origin, env);

        const id = decodeURIComponent(match[1]);
        if (!/^[a-zA-Z0-9_-]{1,160}$/.test(id)) {
          return json({ success: false, error: "Invalid product ID" }, 400, origin, env);
        }

        const existing = await env.DB.prepare(
          "SELECT id, active, stock, updated_at, data_json FROM products WHERE id = ?"
        ).bind(id).first<ProductRow>();

        if (!existing) return json({ success: false, error: "Product not found" }, 404, origin, env);

        if (request.method === "PUT") {
          let body: unknown;
          try {
            body = await request.json();
          } catch {
            return json({ success: false, error: "Invalid JSON" }, 400, origin, env);
          }

          const bodyRecord =
            body && typeof body === "object" && !Array.isArray(body)
              ? (body as Record<string, unknown>)
              : {};

          let existingData: Record<string, unknown> = {};
          try {
            existingData = JSON.parse(existing.data_json) as Record<string, unknown>;
          } catch {
            existingData = {};
          }

          const previousStock = typeof existing.stock === "number"
            ? existing.stock
            : Number(existingData.stock ?? 0);

          const productInput = {
            ...existingData,
            ...bodyRecord,
            id,
            stock: Object.prototype.hasOwnProperty.call(bodyRecord, "stock")
              ? bodyRecord.stock
              : previousStock,
            active: Object.prototype.hasOwnProperty.call(bodyRecord, "active")
              ? bodyRecord.active
              : (existingData.active ?? (existing.active === 1))
          };

          const product = extractProduct(productInput, id);
          if (!product) {
            return json({ success: false, error: "Invalid product data" }, 400, origin, env);
          }

          product.data.created_at = existingData.created_at || product.createdAt;
          product.dataJson = JSON.stringify(product.data);
          const now = product.updatedAt;

          const statements: D1Statement[] = [
            env.DB.prepare(
              `UPDATE products SET sku=?, slug=?, name=?, category_id=?,
               category_slug=?, active=?, status=?, selling_price=?,
               regular_price=?, stock=?, created_at=?, updated_at=?,
               data_json=? WHERE id=?`
            ).bind(
              product.sku, product.slug, product.name, product.categoryId,
              product.categorySlug, product.active, product.status,
              product.sellingPrice, product.regularPrice, product.stock,
              product.data.created_at, product.updatedAt,
              product.dataJson, id
            ),
            env.DB.prepare("DELETE FROM deleted_products WHERE product_id = ?").bind(id),
            bumpCatalogMetaStatement(env.DB, now),
            buildAuditStatement(env.DB, auth.session.admin_id, null, "product.updated", {
              product_id: id,
              previous_stock: previousStock,
              new_stock: product.stock
            }, now)
          ];

          if (product.stock !== previousStock) {
            const delta = product.stock - previousStock;
            statements.push(
              env.DB.prepare(
                `INSERT INTO stock_movements
                 (id, order_id, product_id, movement_type, quantity, created_at, data_json)
                 VALUES (?, NULL, ?, ?, ?, ?, ?)`
              ).bind(
                crypto.randomUUID(),
                id,
                delta > 0 ? "admin_stock_increase" : "admin_stock_decrease",
                Math.abs(delta),
                now,
                JSON.stringify({
                  actor_admin_id: auth.session.admin_id,
                  previous_stock: previousStock,
                  new_stock: product.stock
                })
              )
            );
          }

          const batchResults = await env.DB.batch(statements);
          assertBatchSucceeded(batchResults);

          return json({
            success: true,
            source: "d1",
            product: adminProduct({
              id,
              active: product.active,
              stock: product.stock,
              updated_at: product.updatedAt,
              data_json: product.dataJson
            })
          }, 200, origin, env);
        }

        if (request.method === "DELETE") {
          const now = new Date().toISOString();
          const batchResults = await env.DB.batch([
            env.DB.prepare(
              "UPDATE products SET active = 0, updated_at = ?, data_json = json_set(data_json, '$.active', 0, '$.updated_at', ?) WHERE id = ?"
            ).bind(now, now, id),
            env.DB.prepare(
              `INSERT INTO deleted_products (product_id, deleted_at, reason)
               VALUES (?, ?, 'admin_delete')
               ON CONFLICT(product_id) DO UPDATE SET
                 deleted_at = excluded.deleted_at,
                 reason = excluded.reason`
            ).bind(id, now),
            bumpCatalogMetaStatement(env.DB, now),
            buildAuditStatement(env.DB, auth.session.admin_id, null, "product.deleted", { product_id: id }, now)
          ]);
          assertBatchSucceeded(batchResults);

          return json({ success: true, deleted: true, id }, 200, origin, env);
        }
      }

      // =========================================================================
      // 8. CUSTOMER CHECKOUT & PUBLIC ORDER TRACKING (D1 Source of Truth)
      // =========================================================================
      const trackMatch = url.pathname.match(/^\/api\/orders\/track\/([^/]+)$/);
      if (request.method === "GET" && trackMatch) {
        const queryVal = decodeURIComponent(trackMatch[1]).trim();
        if (!queryVal || queryVal.length > 160) {
          return json({ success: false, error: "Invalid order query" }, 400, origin, env);
        }

        const orderRow = await env.DB.prepare(
          `SELECT id, order_number, customer_name, status, payment_status,
                  payment_method, subtotal, discount, delivery_charge, total,
                  created_at, updated_at, data_json
           FROM orders
           WHERE id = ? OR LOWER(order_number) = LOWER(?)
           LIMIT 1`
        ).bind(queryVal, queryVal).first<Record<string, unknown>>();

        if (!orderRow) {
          return json({ success: false, error: "Order not found" }, 404, origin, env);
        }

        const itemsRes = await env.DB.prepare(
          "SELECT product_id, product_name, quantity, unit_price, line_total, image_url, selected_color FROM order_items WHERE order_id = ?"
        ).bind(orderRow.id).all<Record<string, unknown>>();

        let extra: Record<string, unknown> = {};
        try { extra = JSON.parse(String(orderRow.data_json || "{}")); } catch {}

        return json({
          success: true,
          source: "d1",
          order: {
            id: orderRow.id,
            order_number: orderRow.order_number,
            customer_name: orderRow.customer_name,
            status: orderRow.status,
            payment_status: orderRow.payment_status,
            payment_method: orderRow.payment_method,
            subtotal: orderRow.subtotal,
            discount: orderRow.discount,
            delivery_charge: orderRow.delivery_charge,
            total: orderRow.total,
            courier_name: extra.courier_name || null,
            courier_tracking_code: extra.courier_tracking_code || null,
            courier_tracking_url: extra.courier_tracking_url || null,
            timeline: Array.isArray(extra.timeline) ? extra.timeline : [],
            items: itemsRes.results || [],
            created_at: orderRow.created_at,
            updated_at: orderRow.updated_at
          }
        }, 200, origin, env);
      }

      if (request.method === "POST" && url.pathname === "/api/orders") {
        let body: Record<string, any>;
        try {
          body = await request.json() as Record<string, any>;
        } catch {
          return json({ success: false, error: "Invalid JSON" }, 400, origin, env);
        }

        const orderInput = body.order && typeof body.order === "object"
          ? body.order as Record<string, any>
          : body;

        const rawOrderId = String(body.id || orderInput.id || "").trim();
        const orderId = rawOrderId || `ord-${Date.now().toString(36)}-${crypto.randomUUID().slice(0, 8)}`;
        const headerIdempotencyKey = (request.headers.get("Idempotency-Key") || "").trim();
        const clientIdempotencyKey = headerIdempotencyKey || String(body.idempotency_key || orderInput.idempotency_key || "").trim();
        const idempotencyKey = clientIdempotencyKey
          ? `order_idem:${clientIdempotencyKey.slice(0, 140)}`
          : `order:${orderId}`;

        const phone = String(orderInput.phone || orderInput.customer_phone || body.phone || "").trim();
        const customerName = String(orderInput.customer_name || body.customer_name || "Customer").trim();
        const itemsInput = Array.isArray(body.items)
          ? body.items
          : Array.isArray(orderInput.items) ? orderInput.items : [];

        if (!/^[a-zA-Z0-9_-]{1,160}$/.test(orderId)) {
          return json({ success: false, error: "Invalid order ID" }, 400, origin, env);
        }
        if (!phone || !itemsInput.length || itemsInput.length > 50) {
          return json({ success: false, error: "Customer phone and valid order items are required" }, 400, origin, env);
        }

        // Check idempotency_keys FIRST (covers both explicit Idempotency-Key and same orderId)
        const existingKey = await env.DB.prepare(
          "SELECT result_json FROM idempotency_keys WHERE idempotency_key = ? OR idempotency_key = ? LIMIT 1"
        ).bind(idempotencyKey, `order:${orderId}`).first<{ result_json: string | null }>();

        if (existingKey?.result_json) {
          try {
            const cachedOrder = JSON.parse(existingKey.result_json);
            if (cachedOrder && cachedOrder.id) {
              return json({ success: true, duplicate: true, source: "d1", order: cachedOrder }, 200, origin, env);
            }
          } catch {}
        }

        const existing = await env.DB.prepare(
          "SELECT id, customer_id, data_json, updated_at FROM orders WHERE id = ? LIMIT 1"
        ).bind(orderId).first<{ id: string; customer_id: string | null; data_json: string; updated_at: string | null }>();

        if (existing) {
          let saved: Record<string, any> = {};
          try { saved = JSON.parse(existing.data_json || "{}"); } catch {}
          const savedItems = await env.DB.prepare(
            "SELECT id, product_id, product_name, sku, quantity, unit_price, line_total, buying_price, image_url, selected_color, slug, data_json FROM order_items WHERE order_id = ?"
          ).bind(orderId).all<Record<string, any>>();
          const items = (savedItems.results || []).map((item) => {
            let extra: Record<string, any> = {};
            try { extra = JSON.parse(String(item.data_json || "{}")); } catch {}
            return {
              ...extra,
              id: item.id,
              product_id: item.product_id,
              product_name: item.product_name,
              sku: item.sku,
              quantity: item.quantity,
              unit_price: item.unit_price,
              line_total: item.line_total,
              buying_price: item.buying_price,
              image_url: item.image_url,
              selected_color: item.selected_color,
              slug: item.slug
            };
          });
          return json({ success: true, duplicate: true, source: "d1", order: { ...saved, id: orderId, items } }, 200, origin, env);
        }

        const parsedItems: Record<string, any>[] = [];
        const quantities = new Map<string, number>();
        let subtotal = 0;
        const nowMs = Date.now();

        for (const raw of itemsInput) {
          const productId = String(raw?.product_id || "").trim();
          const quantity = Number(raw?.quantity);
          if (!productId || !Number.isSafeInteger(quantity) || quantity < 1 || quantity > 99) {
            return json({ success: false, error: "Invalid product or quantity" }, 400, origin, env);
          }

          const product = await env.DB.prepare(
            `SELECT p.id, p.sku, p.name, p.active, p.selling_price, p.stock, p.data_json
             FROM products p
             LEFT JOIN deleted_products d ON d.product_id = p.id
             WHERE p.id = ? AND d.product_id IS NULL
             LIMIT 1`
          ).bind(productId).first<Record<string, any>>();

          if (!product || Number(product.active) !== 1) {
            return json({ success: false, error: `Product unavailable: ${productId}`, code: "PRODUCT_UNAVAILABLE" }, 409, origin, env);
          }

          let productData: Record<string, any> = {};
          try { productData = JSON.parse(String(product.data_json || "{}")); } catch {}

          const unitPrice = resolveAuthoritativeUnitPrice(product, productData, nowMs);
          const lineTotal = Math.round(unitPrice * quantity * 100) / 100;
          const selectedColor = String(raw.selected_color || "");
          const colors = Array.isArray(productData.colors) ? productData.colors : [];
          const matchedColor = colors.find((c: any) => String(c?.name || "") === selectedColor);
          const images = Array.isArray(productData.images) ? productData.images : [];
          const imageUrl = String(matchedColor?.image_url || productData.image_url || images[0] || "");

          subtotal += lineTotal;
          quantities.set(productId, (quantities.get(productId) || 0) + quantity);

          parsedItems.push({
            id: `item-${crypto.randomUUID()}`,
            order_id: orderId,
            product_id: productId,
            product_name: String(product.name || ""),
            sku: String(product.sku || ""),
            quantity,
            unit_price: unitPrice,
            line_total: lineTotal,
            buying_price: Number(productData.buying_price || 0),
            image_url: imageUrl,
            selected_color: selectedColor,
            selected_color_code: String(raw.selected_color_code || matchedColor?.code || ""),
            slug: String(productData.slug || ""),
            data_json: JSON.stringify({
              selected_color_code: String(raw.selected_color_code || matchedColor?.code || "")
            })
          });
        }

        subtotal = Math.round(subtotal * 100) / 100;

        // Pre-validate aggregated quantities (final concurrency protection is inside atomic D1 batch)
        const productIds = Array.from(quantities.keys());
        const stockRows = await env.DB.prepare(
          `SELECT p.id, p.stock, p.active
           FROM products p
           LEFT JOIN deleted_products d ON d.product_id = p.id
           WHERE p.id IN (${productIds.map(() => "?").join(",")}) AND d.product_id IS NULL`
        ).bind(...productIds).all<{ id: string; stock: number; active: number }>();

        const stockById = new Map((stockRows.results || []).map((row) => [row.id, row]));

        for (const [productId, requestedQuantity] of quantities.entries()) {
          const productStock = stockById.get(productId);
          if (!productStock || Number(productStock.active) !== 1) {
            return json({ success: false, error: `Product unavailable: ${productId}`, code: "PRODUCT_UNAVAILABLE" }, 409, origin, env);
          }
          if (Number(productStock.stock) < requestedQuantity) {
            return json({
              success: false,
              error: `Insufficient stock for product: ${productId}`,
              code: "INSUFFICIENT_STOCK",
              available_stock: Number(productStock.stock),
              requested_quantity: requestedQuantity
            }, 409, origin, env);
          }
        }

        const settingsRows = await env.DB.prepare(
          "SELECT setting_key, value_json FROM store_settings WHERE setting_key IN ('delivery_inside_dhaka','delivery_sub_dhaka','delivery_outside_dhaka','free_delivery_enabled','free_delivery_threshold')"
        ).all<{ setting_key: string; value_json: string }>();

        const settings: Record<string, any> = {};
        for (const row of settingsRows.results || []) {
          try { settings[row.setting_key] = JSON.parse(row.value_json); }
          catch { settings[row.setting_key] = row.value_json; }
        }

        const rawDeliveryArea = String(orderInput.delivery_area || body.delivery_area || "inside_dhaka").trim().toLowerCase();
        const deliveryArea =
          rawDeliveryArea === "inside_dhaka" || rawDeliveryArea === "sub_dhaka" || rawDeliveryArea === "outside_dhaka"
            ? rawDeliveryArea
            : "outside_dhaka";

        const freeEnabled = settings.free_delivery_enabled === true;
        const threshold = Number(settings.free_delivery_threshold ?? 2500);
        let deliveryCharge = Number(settings.delivery_outside_dhaka ?? 130);

        if (deliveryArea === "inside_dhaka") {
          deliveryCharge = Number(settings.delivery_inside_dhaka ?? 70);
        } else if (deliveryArea === "sub_dhaka") {
          deliveryCharge = Number(settings.delivery_sub_dhaka ?? 100);
        }
        if (freeEnabled && subtotal >= threshold) deliveryCharge = 0;

        const total = Math.round((subtotal + deliveryCharge) * 100) / 100;
        const now = new Date().toISOString();
        const orderNumber = String(
          body.order_number ||
          orderInput.order_number ||
          `MX-${now.slice(0, 10).replace(/-/g, "")}-${crypto.randomUUID().slice(0, 5).toUpperCase()}`
        );
        const customerDigits = phone.replace(/[^0-9]/g, "");
        const customerId = `cust-${customerDigits || crypto.randomUUID().slice(0, 10)}`;
        const paymentMethod = String(orderInput.payment_method || "Cash on Delivery");
        const paymentStatus = "Pending";
        const paymentGateway = String(
          orderInput.payment_gateway ||
          (paymentMethod.toLowerCase().includes("online") ? "uddoktapay" : "cod")
        );

        const newOrder: Record<string, any> = {
          id: orderId,
          order_number: orderNumber,
          customer_id: customerId,
          customer_name: customerName,
          phone,
          customer_phone: phone,
          alt_phone: String(orderInput.alt_phone || ""),
          email: String(orderInput.email || ""),
          district: String(orderInput.district || ""),
          area: String(orderInput.area || ""),
          address: String(orderInput.address || ""),
          thana: String(orderInput.thana || orderInput.area || ""),
          delivery_area: deliveryArea,
          delivery_charge: deliveryCharge,
          subtotal,
          discount: 0,
          total,
          total_amount: total,
          status: "Pending",
          order_status: "Pending",
          payment_method: paymentMethod,
          payment_status: paymentStatus,
          payment_gateway: paymentGateway,
          transaction_id: String(orderInput.transaction_id || ""),
          payment_details: orderInput.payment_details || null,
          note: String(orderInput.note || ""),
          stock_released: false,
          created_at: now,
          updated_at: now,
          items: parsedItems.map(({ data_json, ...item }) => item),
          timeline: [{
            status: "Pending",
            timestamp: now,
            note: "Order placed by customer",
            by: "Customer"
          }]
        };

        const statements: D1Statement[] = [
          env.DB.prepare(
            "INSERT INTO idempotency_keys (idempotency_key, operation, result_json, created_at) VALUES (?, 'create_order', ?, ?)"
          ).bind(idempotencyKey, JSON.stringify(newOrder), now)
        ];

        if (idempotencyKey !== `order:${orderId}`) {
          statements.push(
            env.DB.prepare(
              "INSERT INTO idempotency_keys (idempotency_key, operation, result_json, created_at) VALUES (?, 'create_order', ?, ?)"
            ).bind(`order:${orderId}`, JSON.stringify(newOrder), now)
          );
        }

        // Atomic stock guard + deduction (updates BOTH SQL stock column AND data_json $.stock!)
        for (const [productId, quantity] of quantities.entries()) {
          statements.push(env.DB.prepare(
            `INSERT INTO stock_movements (id, order_id, product_id, movement_type, quantity, created_at, data_json)
             SELECT ?, ?, CASE WHEN EXISTS (
               SELECT 1 FROM products p
               LEFT JOIN deleted_products d ON d.product_id = p.id
               WHERE p.id = ? AND p.active = 1 AND d.product_id IS NULL AND p.stock >= ?
             ) THEN ? ELSE NULL END, 'order', ?, ?, ?`
          ).bind(
            crypto.randomUUID(),
            orderId,
            productId,
            quantity,
            productId,
            quantity,
            now,
            JSON.stringify({ reason: "customer_order_deduct" })
          ));

          statements.push(env.DB.prepare(
            `UPDATE products
             SET stock = stock - ?,
                 updated_at = ?,
                 data_json = json_set(data_json, '$.stock', stock - ?, '$.updated_at', ?)
             WHERE id = ? AND active = 1 AND stock >= ?`
          ).bind(quantity, now, quantity, now, productId, quantity));
        }

        statements.push(env.DB.prepare(
          `INSERT INTO orders (
            id, order_number, customer_id, customer_name, customer_phone,
            alt_phone, email, district, area, address, delivery_area, status,
            payment_status, payment_gateway, payment_method, transaction_id,
            subtotal, discount, delivery_charge, total, created_at, updated_at,
            note, data_json
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending', ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?)`
        ).bind(
          orderId, orderNumber, customerId, customerName, phone,
          newOrder.alt_phone, newOrder.email, newOrder.district, newOrder.area,
          newOrder.address, deliveryArea, paymentStatus, paymentGateway,
          paymentMethod, newOrder.transaction_id, subtotal, deliveryCharge,
          total, now, now, newOrder.note, JSON.stringify(newOrder)
        ));

        for (const item of parsedItems) {
          statements.push(env.DB.prepare(
            `INSERT INTO order_items (
              id, order_id, product_id, product_name, sku, quantity,
              unit_price, line_total, buying_price, image_url, selected_color,
              slug, data_json
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          ).bind(
            item.id, orderId, item.product_id, item.product_name, item.sku,
            item.quantity, item.unit_price, item.line_total, item.buying_price,
            item.image_url, item.selected_color, item.slug, item.data_json
          ));
        }

        // Recalculate customer stats accurately from active (non-cancelled/non-returned) orders
        statements.push(env.DB.prepare(
          `INSERT INTO customers (
            id, name, phone, alt_phone, email, district, area, address,
            total_orders, total_spent, created_at, updated_at, data_json
          ) VALUES (
            ?, ?, ?, ?, ?, ?, ?, ?,
            (SELECT COUNT(*) FROM orders WHERE customer_id = ? AND LOWER(COALESCE(status,'')) NOT IN ('cancelled','returned')),
            (SELECT COALESCE(SUM(total), 0) FROM orders WHERE customer_id = ? AND LOWER(COALESCE(status,'')) NOT IN ('cancelled','returned')),
            ?, ?, ?
          )
          ON CONFLICT(id) DO UPDATE SET
            name = excluded.name,
            phone = excluded.phone,
            alt_phone = excluded.alt_phone,
            email = excluded.email,
            district = excluded.district,
            area = excluded.area,
            address = excluded.address,
            total_orders = excluded.total_orders,
            total_spent = excluded.total_spent,
            updated_at = excluded.updated_at`
        ).bind(
          customerId, customerName, phone, newOrder.alt_phone, newOrder.email,
          newOrder.district, newOrder.area, newOrder.address,
          customerId, customerId, now, now,
          JSON.stringify({ id: customerId, name: customerName, phone })
        ));

        statements.push(bumpCatalogMetaStatement(env.DB, now));

        try {
          const batchResults = await env.DB.batch(statements);
          assertBatchSucceeded(batchResults);
          return json({ success: true, source: "d1", order: newOrder }, 201, origin, env);
        } catch (writeError) {
          const errMsg = writeError instanceof Error ? writeError.message : String(writeError);

          // 1. Check if duplicate concurrent request already saved this order
          try {
            const savedKey = await env.DB.prepare(
              "SELECT result_json FROM idempotency_keys WHERE idempotency_key = ? OR idempotency_key = ? LIMIT 1"
            ).bind(idempotencyKey, `order:${orderId}`).first<{ result_json: string | null }>();

            if (savedKey?.result_json) {
              const saved = JSON.parse(savedKey.result_json);
              return json({ success: true, duplicate: true, source: "d1", order: saved }, 200, origin, env);
            }

            const savedOrder = await env.DB.prepare(
              "SELECT id, data_json FROM orders WHERE id = ? LIMIT 1"
            ).bind(orderId).first<{ id: string; data_json: string }>();

            if (savedOrder) {
              let saved: Record<string, any> = {};
              try { saved = JSON.parse(savedOrder.data_json || "{}"); } catch {}
              return json({ success: true, duplicate: true, source: "d1", order: saved }, 200, origin, env);
            }
          } catch {}

          // 2. Check if failure was due to concurrent insufficient stock
          if (
            errMsg.includes("INSUFFICIENT_STOCK") ||
            errMsg.includes("stock_movements.product_id") ||
            errMsg.includes("NOT NULL constraint failed")
          ) {
            return json({
              success: false,
              error: "Insufficient stock for one or more products",
              code: "INSUFFICIENT_STOCK"
            }, 409, origin, env);
          }

          console.error("[ORDER_D1_WRITE_FAILED]", orderId, writeError);
          return json({
            success: false,
            error: "Order could not be saved to database. Please try again.",
            code: "DATABASE_WRITE_FAILED"
          }, 503, origin, env);
        }
      }

      // =========================================================================
      // 9. ADMIN DASHBOARD, TRAFFIC & CUSTOMERS
      // =========================================================================
      if (url.pathname === "/api/admin/dashboard") {
        if (request.method !== "GET") {
          return json({ success: false, error: "Method not allowed" }, 405, origin, env);
        }
        const auth = await requireAdminPermission(request, env, "dashboard.read");
        if (!auth.ok) return json({ success: false, error: auth.error }, auth.status, origin, env);

        // Use Bangladesh Standard Time (UTC+6) so Today's / Monthly sales match Dhaka calendar days
        const BST_OFFSET_MS = 6 * 60 * 60 * 1000;
        const bstNow = new Date(Date.now() + BST_OFFSET_MS);
        const today = bstNow.toISOString().slice(0, 10);
        const month = today.slice(0, 7);
        const fourteenDaysAgoDate = new Date(bstNow.getTime() - 13 * 86400000).toISOString().slice(0, 10);

        const totalsRow = await env.DB.prepare(`
          SELECT
            (SELECT COALESCE(SUM(total), 0) FROM orders
              WHERE substr(COALESCE(datetime(created_at, '+6 hours'), created_at), 1, 10) = ?
              AND LOWER(COALESCE(status, '')) NOT IN ('cancelled', 'returned')) AS today_sales,
            (SELECT COUNT(*) FROM orders
              WHERE substr(COALESCE(datetime(created_at, '+6 hours'), created_at), 1, 10) = ?
              AND LOWER(COALESCE(status, '')) NOT IN ('cancelled', 'returned')) AS today_orders,
            (SELECT COALESCE(SUM(total), 0) FROM orders
              WHERE substr(COALESCE(datetime(created_at, '+6 hours'), created_at), 1, 7) = ?
              AND LOWER(COALESCE(status, '')) NOT IN ('cancelled', 'returned')) AS monthly_sales,
            (SELECT COUNT(*) FROM orders
              WHERE substr(COALESCE(datetime(created_at, '+6 hours'), created_at), 1, 7) = ?
              AND LOWER(COALESCE(status, '')) NOT IN ('cancelled', 'returned')) AS monthly_orders,
            (SELECT COALESCE(SUM(total), 0) FROM orders
              WHERE LOWER(COALESCE(status, '')) NOT IN ('cancelled', 'returned')) AS total_sales,
            (SELECT COUNT(*) FROM orders) AS total_orders,
            (SELECT COUNT(*) FROM orders WHERE LOWER(status) = 'pending') AS pending,
            (SELECT COUNT(*) FROM orders WHERE LOWER(status) = 'confirmed') AS confirmed,
            (SELECT COUNT(*) FROM orders WHERE LOWER(status) = 'processing') AS processing,
            (SELECT COUNT(*) FROM orders WHERE LOWER(status) = 'shipped') AS shipped,
            (SELECT COUNT(*) FROM orders WHERE LOWER(status) = 'delivered') AS delivered,
            (SELECT COUNT(*) FROM orders WHERE LOWER(status) = 'cancelled') AS cancelled,
            (SELECT COUNT(*) FROM orders WHERE LOWER(status) = 'returned') AS returned,
            (SELECT COUNT(*) FROM products p LEFT JOIN deleted_products d ON d.product_id = p.id WHERE p.active = 1 AND d.product_id IS NULL) AS products,
            (SELECT COUNT(*) FROM customers) AS customers,
            (SELECT COALESCE(SUM(p.stock), 0) FROM products p LEFT JOIN deleted_products d ON d.product_id = p.id WHERE d.product_id IS NULL) AS total_stock,
            (SELECT COALESCE(SUM(COALESCE(oi.buying_price, 0) * COALESCE(oi.quantity, 1)), 0)
              FROM order_items oi
              INNER JOIN orders o ON o.id = oi.order_id
              WHERE LOWER(COALESCE(o.status, '')) NOT IN ('cancelled', 'returned')) AS total_expenses
        `).bind(today, today, month, month).first<Record<string, number | null>>();

        if (!totalsRow) {
          return json({ success: false, error: "Dashboard aggregation failed" }, 500, origin, env);
        }

        // 14-day daily sales & profit breakdown in Bangladesh Standard Time (UTC+6)
        const dailyOrdersRes = await env.DB.prepare(`
          SELECT
            substr(COALESCE(datetime(o.created_at, '+6 hours'), o.created_at), 1, 10) AS day,
            COUNT(*) AS orders,
            COALESCE(SUM(o.total), 0) AS sales
          FROM orders o
          WHERE substr(COALESCE(datetime(o.created_at, '+6 hours'), o.created_at), 1, 10) >= ?
            AND LOWER(COALESCE(o.status, '')) NOT IN ('cancelled', 'returned')
          GROUP BY day
          ORDER BY day ASC
        `).bind(fourteenDaysAgoDate).all<{ day: string; orders: number; sales: number }>();

        const dailyCostRes = await env.DB.prepare(`
          SELECT
            substr(COALESCE(datetime(o.created_at, '+6 hours'), o.created_at), 1, 10) AS day,
            COALESCE(SUM(COALESCE(oi.buying_price, 0) * COALESCE(oi.quantity, 1)), 0) AS cost
          FROM order_items oi
          INNER JOIN orders o ON o.id = oi.order_id
          WHERE substr(COALESCE(datetime(o.created_at, '+6 hours'), o.created_at), 1, 10) >= ?
            AND LOWER(COALESCE(o.status, '')) NOT IN ('cancelled', 'returned')
          GROUP BY day
        `).bind(fourteenDaysAgoDate).all<{ day: string; cost: number }>();

        const dailyOrderMap = new Map<string, { orders: number; sales: number }>();
        for (const row of dailyOrdersRes.results || []) {
          if (row.day) {
            dailyOrderMap.set(row.day, { orders: Number(row.orders || 0), sales: Number(row.sales || 0) });
          }
        }
        const dailyCostMap = new Map<string, number>();
        for (const row of dailyCostRes.results || []) {
          if (row.day) dailyCostMap.set(row.day, Number(row.cost || 0));
        }

        const dailySalesHistory: Array<{ date: string; label: string; orders: number; sales: number; profit: number }> = [];
        for (let i = 13; i >= 0; i--) {
          const dayStr = new Date(bstNow.getTime() - i * 86400000).toISOString().slice(0, 10);
          const agg = dailyOrderMap.get(dayStr);
          const sales = agg ? agg.sales : 0;
          const ordersCount = agg ? agg.orders : 0;
          const cost = dailyCostMap.get(dayStr) || 0;
          dailySalesHistory.push({
            date: dayStr,
            label: dayStr.split("-").slice(1).join("/"),
            orders: ordersCount,
            sales,
            profit: Math.max(0, sales - cost)
          });
        }

        // Top 6 Best Selling Products based on real non-cancelled order items
        const bestSellersRes = await env.DB.prepare(`
          SELECT
            oi.product_id AS product_id,
            MAX(oi.product_name) AS product_name,
            MAX(oi.sku) AS sku,
            MAX(oi.image_url) AS image_url,
            COALESCE(SUM(oi.quantity), 0) AS quantity,
            COALESCE(SUM(oi.line_total), 0) AS sales,
            COALESCE(SUM(COALESCE(oi.buying_price, 0) * COALESCE(oi.quantity, 1)), 0) AS cost,
            MAX(p.stock) AS stock,
            MAX(p.selling_price) AS selling_price
          FROM order_items oi
          INNER JOIN orders o ON o.id = oi.order_id
          LEFT JOIN products p ON p.id = oi.product_id
          WHERE LOWER(COALESCE(o.status, '')) NOT IN ('cancelled', 'returned')
          GROUP BY oi.product_id
          ORDER BY quantity DESC, sales DESC
          LIMIT 6
        `).all<Record<string, unknown>>();

        const bestProducts = (bestSellersRes.results || []).map((row) => {
          const sales = Number(row.sales || 0);
          const cost = Number(row.cost || 0);
          const qty = Number(row.quantity || 0);
          return {
            product_id: String(row.product_id || ""),
            name: String(row.product_name || "Product"),
            product_name: String(row.product_name || "Product"),
            sku: String(row.sku || ""),
            image_url: String(row.image_url || ""),
            quantity: qty,
            sold_count: qty,
            sales,
            selling_price: Number(row.selling_price ?? (qty > 0 ? Math.round(sales / qty) : 0)),
            stock: row.stock !== null && row.stock !== undefined ? Number(row.stock) : 0,
            profit: Math.max(0, sales - cost)
          };
        });

        const totalSales = Number(totalsRow.total_sales || 0);
        const totalExpenses = Number(totalsRow.total_expenses || 0);
        const netProfit = Math.max(0, totalSales - totalExpenses);
        const statusDistribution = {
          pending: Number(totalsRow.pending || 0),
          confirmed: Number(totalsRow.confirmed || 0),
          processing: Number(totalsRow.processing || 0),
          shipped: Number(totalsRow.shipped || 0),
          delivered: Number(totalsRow.delivered || 0),
          cancelled: Number(totalsRow.cancelled || 0),
          returned: Number(totalsRow.returned || 0)
        };

        return json({
          success: true,
          source: "d1",
          totals: {
            today_sales: Number(totalsRow.today_sales || 0),
            today_orders: Number(totalsRow.today_orders || 0),
            monthly_sales: Number(totalsRow.monthly_sales || 0),
            monthly_orders: Number(totalsRow.monthly_orders || 0),
            total_sales: totalSales,
            total_orders: Number(totalsRow.total_orders || 0),
            ...statusDistribution,
            status_distribution: statusDistribution,
            products: Number(totalsRow.products || 0),
            customers: Number(totalsRow.customers || 0),
            total_stock: Number(totalsRow.total_stock || 0),
            total_expenses: totalExpenses,
            profit: netProfit,
            estimated_profit: netProfit,
            daily_sales_history: dailySalesHistory,
            best_products: bestProducts,
            traffic: null
          }
        }, 200, origin, env);
      }

      if (url.pathname === "/api/admin/traffic/live") {
        if (request.method !== "GET") {
          return json({ success: false, error: "Method not allowed" }, 405, origin, env);
        }
        const auth = await requireAdminPermission(request, env, "traffic.read");
        if (!auth.ok) return json({ success: false, error: auth.error }, auth.status, origin, env);

        return json({
          success: true,
          available: false,
          traffic: null,
          message: "Live traffic tracking is not configured yet."
        }, 200, origin, env);
      }

      if (url.pathname === "/api/admin/customers") {
        if (request.method !== "GET") {
          return json({ success: false, error: "Method not allowed" }, 405, origin, env);
        }
        const auth = await requireAdminPermission(request, env, "customers.read");
        if (!auth.ok) return json({ success: false, error: auth.error }, auth.status, origin, env);

        const result = await env.DB.prepare(`
          SELECT id, name, phone, alt_phone, email, district, area, address,
                 total_orders, total_spent, created_at, updated_at, data_json
          FROM customers
          ORDER BY updated_at DESC
          LIMIT 1000
        `).all<Record<string, unknown>>();

        const customers = (result.results || []).map((row) => {
          let extra: Record<string, unknown> = {};
          try { extra = JSON.parse(String(row.data_json || "{}")); } catch {}
          return { ...extra, ...row, id: row.id };
        });

        return json({ success: true, source: "d1", customers }, 200, origin, env);
      }

      // =========================================================================
      // 10. ADMIN ORDERS (GET list / GET single / PUT edit & cancel / DELETE)
      // =========================================================================
      const adminOrdersMatch = url.pathname.match(/^\/api\/admin\/orders(?:\/([^/]+))?$/);

      if (adminOrdersMatch) {
        const requiredPerm: string | string[] =
          request.method === "GET" ? ["orders.read", "reports.read"]
          : request.method === "PUT" ? "orders.update"
          : request.method === "DELETE" ? "orders.delete"
          : "";

        if (!requiredPerm) {
          return json({ success: false, error: "Method not allowed" }, 405, origin, env);
        }

        const auth = await requireAdminPermission(request, env, requiredPerm);
        if (!auth.ok) {
          return json({ success: false, error: auth.error }, auth.status, origin, env);
        }
        const actorAdminId = auth.session.admin_id;
        const orderIdParam = adminOrdersMatch[1] ? decodeURIComponent(adminOrdersMatch[1]) : "";

        if (request.method === "GET") {
          if (orderIdParam) {
            const row = await env.DB.prepare(
              `SELECT id, order_number, customer_id, customer_name,
               customer_phone, alt_phone, email, district, area, address,
               delivery_area, status, payment_status, payment_gateway,
               payment_method, transaction_id, subtotal, discount,
               delivery_charge, total, created_at, updated_at, note, data_json
               FROM orders WHERE id = ? LIMIT 1`
            ).bind(orderIdParam).first<Record<string, unknown>>();

            if (!row) return json({ success: false, error: "Order not found" }, 404, origin, env);

            const itemsRes = await env.DB.prepare(
              "SELECT id, order_id, product_id, product_name, sku, quantity, unit_price, line_total, buying_price, image_url, selected_color, slug, data_json FROM order_items WHERE order_id = ?"
            ).bind(orderIdParam).all<Record<string, unknown>>();

            let data: Record<string, unknown> = {};
            try { data = JSON.parse(String(row.data_json || "{}")); } catch {}
            const items = (itemsRes.results || []).map((item) => {
              let itemData: Record<string, unknown> = {};
              try { itemData = JSON.parse(String(item.data_json || "{}")); } catch {}
              return { ...itemData, ...item, price: item.unit_price };
            });

            return json({
              success: true,
              source: "d1",
              order: {
                ...data,
                ...row,
                phone: row.customer_phone,
                order_status: row.status,
                total_amount: row.total,
                items
              }
            }, 200, origin, env);
          }

          const statusFilter = url.searchParams.get("status");
          const orderResult = statusFilter
            ? await env.DB.prepare(
                `SELECT id, order_number, customer_id, customer_name,
                 customer_phone, alt_phone, email, district, area, address,
                 delivery_area, status, payment_status, payment_gateway,
                 payment_method, transaction_id, subtotal, discount,
                 delivery_charge, total, created_at, updated_at, note, data_json
                 FROM orders WHERE LOWER(status) = LOWER(?)
                 ORDER BY created_at DESC LIMIT 500`
              ).bind(statusFilter).all<Record<string, unknown>>()
            : await env.DB.prepare(
                `SELECT id, order_number, customer_id, customer_name,
                 customer_phone, alt_phone, email, district, area, address,
                 delivery_area, status, payment_status, payment_gateway,
                 payment_method, transaction_id, subtotal, discount,
                 delivery_charge, total, created_at, updated_at, note, data_json
                 FROM orders ORDER BY created_at DESC LIMIT 500`
              ).all<Record<string, unknown>>();

          const itemQuery = statusFilter
            ? env.DB.prepare(
                `SELECT id, order_id, product_id, product_name, sku, quantity,
                 unit_price, line_total, buying_price, image_url, selected_color,
                 slug, data_json FROM order_items
                 WHERE order_id IN (
                   SELECT id FROM orders
                   WHERE LOWER(status) = LOWER(?)
                   ORDER BY created_at DESC LIMIT 500
                 )`
              ).bind(statusFilter)
            : env.DB.prepare(
                `SELECT id, order_id, product_id, product_name, sku, quantity,
                 unit_price, line_total, buying_price, image_url, selected_color,
                 slug, data_json FROM order_items
                 WHERE order_id IN (
                   SELECT id FROM orders
                   ORDER BY created_at DESC LIMIT 500
                 )`
              );
          const itemResult = await itemQuery.all<Record<string, unknown>>();

          const itemsByOrder = new Map<string, Record<string, unknown>[]>();
          for (const item of itemResult.results || []) {
            const oid = String(item.order_id || "");
            let itemData: Record<string, unknown> = {};
            try { itemData = JSON.parse(String(item.data_json || "{}")); } catch {}
            const mappedItem = {
              ...itemData,
              id: item.id,
              product_id: item.product_id,
              product_name: item.product_name,
              sku: item.sku,
              quantity: item.quantity,
              unit_price: item.unit_price,
              price: item.unit_price,
              line_total: item.line_total,
              buying_price: item.buying_price,
              image_url: item.image_url,
              selected_color: item.selected_color,
              slug: item.slug
            };
            const list = itemsByOrder.get(oid) || [];
            list.push(mappedItem);
            itemsByOrder.set(oid, list);
          }

          const orders = (orderResult.results || []).map((row) => {
            let data: Record<string, unknown> = {};
            try { data = JSON.parse(String(row.data_json || "{}")); } catch {}
            return {
              ...data,
              id: row.id,
              order_number: row.order_number,
              customer_id: row.customer_id,
              customer_name: row.customer_name,
              customer_phone: row.customer_phone,
              phone: row.customer_phone,
              alt_phone: row.alt_phone,
              email: row.email,
              district: row.district,
              area: row.area,
              address: row.address,
              delivery_area: row.delivery_area,
              status: row.status,
              order_status: row.status,
              payment_status: row.payment_status,
              payment_gateway: row.payment_gateway,
              payment_method: row.payment_method,
              transaction_id: row.transaction_id,
              subtotal: row.subtotal,
              discount: row.discount,
              delivery_charge: row.delivery_charge,
              total: row.total,
              total_amount: row.total,
              created_at: row.created_at,
              updated_at: row.updated_at,
              note: row.note,
              items: itemsByOrder.get(String(row.id)) || []
            };
          });

          return json({ success: true, source: "d1", orders }, 200, origin, env);
        }

        const orderId = orderIdParam;
        if (!orderId || !/^[a-zA-Z0-9_-]{1,160}$/.test(orderId)) {
          return json({ success: false, error: "Invalid order ID" }, 400, origin, env);
        }

        const existingOrder = await env.DB.prepare(
          "SELECT id, customer_id, status, subtotal, discount, delivery_charge, total, data_json, updated_at FROM orders WHERE id = ? LIMIT 1"
        ).bind(orderId).first<{
          id: string;
          customer_id: string | null;
          status: string;
          subtotal: number;
          discount: number;
          delivery_charge: number;
          total: number;
          data_json: string;
          updated_at: string | null;
        }>();

        if (!existingOrder) {
          return json({ success: false, error: "Order not found" }, 404, origin, env);
        }

        if (request.method === "PUT") {
          let body: Record<string, any>;
          try {
            body = await request.json() as Record<string, any>;
          } catch {
            return json({ success: false, error: "Invalid JSON" }, 400, origin, env);
          }

          const now = new Date().toISOString();
          let previous: Record<string, any> = {};
          try { previous = JSON.parse(existingOrder.data_json || "{}"); } catch {}

          const oldItemsResult = await env.DB.prepare(
            "SELECT id, product_id, product_name, sku, quantity, unit_price, line_total, buying_price, image_url, selected_color, slug, data_json FROM order_items WHERE order_id = ?"
          ).bind(orderId).all<Record<string, any>>();

          const oldItems = oldItemsResult.results || [];
          const oldQty = new Map<string, number>();
          for (const item of oldItems) {
            const pid = String(item.product_id || "");
            if (pid) oldQty.set(pid, (oldQty.get(pid) || 0) + Number(item.quantity || 0));
          }

          const isItemsExplicitlyUpdated = Array.isArray(body.items);
          const newItems: Record<string, any>[] = [];
          const newQty = new Map<string, number>();
          let subtotal = 0;

          if (!isItemsExplicitlyUpdated) {
            // Status / payment / courier / note-only edit: preserve existing items intact
            // even if a product was later discounted or soft-deleted!
            for (const item of oldItems) {
              const pid = String(item.product_id || "");
              const qty = Number(item.quantity || 1);
              const unitPrice = Number(item.unit_price || 0);
              const lineTotal = Math.round(unitPrice * qty * 100) / 100;
              subtotal += lineTotal;
              if (pid) newQty.set(pid, (newQty.get(pid) || 0) + qty);
              newItems.push({
                id: String(item.id),
                order_id: orderId,
                product_id: pid,
                product_name: String(item.product_name || ""),
                sku: String(item.sku || ""),
                quantity: qty,
                unit_price: unitPrice,
                line_total: lineTotal,
                buying_price: Number(item.buying_price || 0),
                image_url: String(item.image_url || ""),
                selected_color: String(item.selected_color || ""),
                slug: String(item.slug || ""),
                data_json: String(item.data_json || "{}")
              });
            }
          } else {
            const itemsInput = body.items as Record<string, any>[];
            if (itemsInput.length === 0 || itemsInput.length > 50) {
              return json({ success: false, error: "Order must have between 1 and 50 items" }, 400, origin, env);
            }

            const oldById = new Map(oldItems.map((item) => [String(item.id), item]));
            const nowMs = Date.now();

            for (const raw of itemsInput) {
              const productId = String(raw?.product_id || "").trim();
              const quantity = Number(raw?.quantity);

              if (!productId || !Number.isSafeInteger(quantity) || quantity < 1 || quantity > 99) {
                return json({ success: false, error: "Invalid product or quantity" }, 400, origin, env);
              }

              const oldItem = oldById.get(String(raw.id || ""));
              const product = await env.DB.prepare(
                "SELECT id, sku, name, active, selling_price, stock, data_json FROM products WHERE id = ? LIMIT 1"
              ).bind(productId).first<Record<string, any>>();

              if (!product) {
                return json({ success: false, error: `Product not found: ${productId}` }, 409, origin, env);
              }

              let productData: Record<string, any> = {};
              try { productData = JSON.parse(String(product.data_json || "{}")); } catch {}

              if (Number(product.active) !== 1 && (!oldItem || String(oldItem.product_id) !== productId)) {
                return json({ success: false, error: `Product unavailable: ${productId}` }, 409, origin, env);
              }

              const standardPrice = resolveAuthoritativeUnitPrice(product, productData, nowMs);
              const suppliedPrice = raw.unit_price ?? raw.price;
              const unitPrice = suppliedPrice === undefined
                ? (oldItem ? Number(oldItem.unit_price) : standardPrice)
                : Number(suppliedPrice);

              const maxAllowedPrice = Math.max(
                Number(product.selling_price || 0),
                oldItem ? Number(oldItem.unit_price || 0) : 0
              );

              if (!Number.isFinite(unitPrice) || unitPrice < 0 || unitPrice > maxAllowedPrice) {
                return json({
                  success: false,
                  error: `Invalid item price for ${productId}`,
                  code: "INVALID_ITEM_PRICE"
                }, 400, origin, env);
              }

              const lineTotal = Math.round(unitPrice * quantity * 100) / 100;
              subtotal += lineTotal;
              newQty.set(productId, (newQty.get(productId) || 0) + quantity);

              const selectedColor = String(raw.selected_color ?? oldItem?.selected_color ?? "");
              const colors = Array.isArray(productData.colors) ? productData.colors : [];
              const matchedColor = colors.find((c: any) => String(c?.name || "") === selectedColor);
              const images = Array.isArray(productData.images) ? productData.images : [];

              newItems.push({
                id: oldItem ? String(oldItem.id) : `item-${crypto.randomUUID()}`,
                order_id: orderId,
                product_id: productId,
                product_name: String(product.name || ""),
                sku: String(product.sku || ""),
                quantity,
                unit_price: unitPrice,
                line_total: lineTotal,
                buying_price: Number(productData.buying_price ?? oldItem?.buying_price ?? 0),
                image_url: String(raw.image_url ?? oldItem?.image_url ?? matchedColor?.image_url ?? productData.image_url ?? images[0] ?? ""),
                selected_color: selectedColor,
                slug: String(raw.slug ?? oldItem?.slug ?? productData.slug ?? ""),
                data_json: JSON.stringify({
                  ...(oldItem ? (() => {
                    try { return JSON.parse(String(oldItem.data_json || "{}")); } catch { return {}; }
                  })() : {}),
                  selected_color_code: String(raw.selected_color_code ?? matchedColor?.code ?? "")
                })
              });
            }
          }

          subtotal = Math.round(subtotal * 100) / 100;
          const discount = Number(body.discount ?? existingOrder.discount ?? previous.discount ?? 0);
          const deliveryCharge = Number(body.delivery_charge ?? existingOrder.delivery_charge ?? previous.delivery_charge ?? 0);

          if (
            !Number.isFinite(discount) || discount < 0 || discount > subtotal ||
            !Number.isFinite(deliveryCharge) || deliveryCharge < 0
          ) {
            return json({ success: false, error: "Invalid discount or delivery charge" }, 400, origin, env);
          }

          const total = Math.round((subtotal - discount + deliveryCharge) * 100) / 100;
          const status = String(body.status ?? body.order_status ?? existingOrder.status ?? previous.status ?? "Pending");
          const isTerminalStatus = isTerminalOrderStatus(status);
          const stockWasReleased =
            previous.stock_released === true ||
            isTerminalOrderStatus(existingOrder.status) ||
            isTerminalOrderStatus(previous.status);
          const stockShouldBeReserved = !isTerminalStatus;
          const paymentStatus = String(body.payment_status ?? previous.payment_status ?? "Pending");
          const customerPhone = String(body.customer_phone ?? body.phone ?? previous.customer_phone ?? previous.phone ?? "");
          const customerName = String(body.customer_name ?? previous.customer_name ?? "");
          const customerDigits = customerPhone.replace(/[^0-9]/g, "");
          const customerId = existingOrder.customer_id && !body.customer_phone && !body.phone
            ? existingOrder.customer_id
            : `cust-${customerDigits || crypto.randomUUID().slice(0, 10)}`;

          const merged: Record<string, any> = {
            ...previous,
            ...body,
            id: orderId,
            customer_id: customerId,
            customer_name: customerName,
            customer_phone: customerPhone,
            phone: customerPhone,
            status,
            order_status: status,
            payment_status: paymentStatus,
            subtotal,
            discount,
            delivery_charge: deliveryCharge,
            total,
            total_amount: total,
            items: newItems.map(({ data_json, ...item }) => item),
            stock_released: !stockShouldBeReserved,
            updated_at: now
          };

          const optimisticLockKey = `admin_order_update:${orderId}:${existingOrder.updated_at ?? "legacy"}:${crypto.randomUUID().slice(0, 8)}`;
          const statements: D1Statement[] = [
            env.DB.prepare(
              `INSERT INTO idempotency_keys
               (idempotency_key, operation, result_json, created_at)
               VALUES (?, CASE WHEN EXISTS (
                 SELECT 1 FROM orders WHERE id = ? AND updated_at IS ?
               ) THEN 'admin_order_update' ELSE NULL END, ?, ?)`
            ).bind(
              optimisticLockKey,
              orderId,
              existingOrder.updated_at ?? null,
              JSON.stringify({ order_id: orderId }),
              now
            )
          ];

          const changedProductIds = new Set([...oldQty.keys(), ...newQty.keys()]);
          let stockChanged = false;

          for (const productId of changedProductIds) {
            const oldReservedQty = stockWasReleased ? 0 : (oldQty.get(productId) || 0);
            const newReservedQty = stockShouldBeReserved ? (newQty.get(productId) || 0) : 0;
            const difference = newReservedQty - oldReservedQty;
            if (difference === 0) continue;

            stockChanged = true;
            const movementType = isTerminalStatus && difference < 0
              ? `order_cancel_restore_${crypto.randomUUID().slice(0, 8)}`
              : `admin_edit_${difference > 0 ? "deduct" : "restore"}_${crypto.randomUUID().slice(0, 8)}`;

            if (difference > 0) {
              // Single guarded movement + atomic stock & data_json deduction
              statements.push(env.DB.prepare(
                `INSERT INTO stock_movements
                 (id, order_id, product_id, movement_type, quantity, created_at, data_json)
                 SELECT ?, ?, CASE WHEN EXISTS (
                   SELECT 1 FROM products WHERE id = ? AND active = 1 AND stock >= ?
                 ) THEN ? ELSE NULL END, ?, ?, ?, ?`
              ).bind(
                crypto.randomUUID(),
                orderId,
                productId,
                difference,
                productId,
                movementType,
                difference,
                now,
                JSON.stringify({
                  reason: "admin_order_edit_deduct",
                  previous_reserved: oldReservedQty,
                  new_reserved: newReservedQty
                })
              ));

              statements.push(env.DB.prepare(
                `UPDATE products
                 SET stock = stock - ?,
                     updated_at = ?,
                     data_json = json_set(data_json, '$.stock', stock - ?, '$.updated_at', ?)
                 WHERE id = ? AND active = 1 AND stock >= ?`
              ).bind(difference, now, difference, now, productId, difference));
            } else {
              const restoreQty = Math.abs(difference);
              statements.push(env.DB.prepare(
                `UPDATE products
                 SET stock = stock + ?,
                     updated_at = ?,
                     data_json = json_set(data_json, '$.stock', stock + ?, '$.updated_at', ?)
                 WHERE id = ?`
              ).bind(restoreQty, now, restoreQty, now, productId));

              statements.push(env.DB.prepare(
                `INSERT INTO stock_movements
                 (id, order_id, product_id, movement_type, quantity, created_at, data_json)
                 VALUES (?, ?, ?, ?, ?, ?, ?)`
              ).bind(
                crypto.randomUUID(),
                orderId,
                productId,
                movementType,
                restoreQty,
                now,
                JSON.stringify({
                  reason: isTerminalStatus ? "order_cancelled_stock_restore" : "admin_order_edit_restore",
                  previous_reserved: oldReservedQty,
                  new_reserved: newReservedQty
                })
              ));
            }
          }

          if (isItemsExplicitlyUpdated) {
            statements.push(env.DB.prepare("DELETE FROM order_items WHERE order_id = ?").bind(orderId));
            for (const item of newItems) {
              statements.push(env.DB.prepare(
                `INSERT INTO order_items (
                  id, order_id, product_id, product_name, sku, quantity,
                  unit_price, line_total, buying_price, image_url, selected_color,
                  slug, data_json
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
              ).bind(
                item.id, orderId, item.product_id, item.product_name, item.sku,
                item.quantity, item.unit_price, item.line_total, item.buying_price,
                item.image_url, item.selected_color, item.slug, item.data_json
              ));
            }
          }

          statements.push(env.DB.prepare(
            `UPDATE orders SET
             customer_id=?, customer_name=?, customer_phone=?, alt_phone=?,
             email=?, district=?, area=?, address=?, delivery_area=?,
             status=?, payment_status=?, payment_gateway=?, payment_method=?,
             transaction_id=?, subtotal=?, discount=?, delivery_charge=?,
             total=?, updated_at=?, note=?, data_json=?
             WHERE id=?`
          ).bind(
            customerId, customerName, customerPhone,
            merged.alt_phone ?? null, merged.email ?? null,
            merged.district ?? null, merged.area ?? null,
            merged.address ?? null, merged.delivery_area ?? null,
            status, paymentStatus, merged.payment_gateway ?? null,
            merged.payment_method ?? null, merged.transaction_id ?? null,
            subtotal, discount, deliveryCharge, total, now,
            merged.note ?? null, JSON.stringify(merged), orderId
          ));

          // Recalculate customer stats excluding cancelled/returned orders
          statements.push(env.DB.prepare(
            `INSERT INTO customers (
              id, name, phone, alt_phone, email, district, area, address,
              total_orders, total_spent, created_at, updated_at
            ) VALUES (
              ?, ?, ?, ?, ?, ?, ?, ?,
              (SELECT COUNT(*) FROM orders WHERE customer_id = ? AND LOWER(COALESCE(status,'')) NOT IN ('cancelled','returned')),
              (SELECT COALESCE(SUM(total), 0) FROM orders WHERE customer_id = ? AND LOWER(COALESCE(status,'')) NOT IN ('cancelled','returned')),
              ?, ?
            )
            ON CONFLICT(id) DO UPDATE SET
              name = excluded.name,
              phone = excluded.phone,
              alt_phone = excluded.alt_phone,
              email = excluded.email,
              district = excluded.district,
              area = excluded.area,
              address = excluded.address,
              total_orders = excluded.total_orders,
              total_spent = excluded.total_spent,
              updated_at = excluded.updated_at`
          ).bind(
            customerId, customerName, customerPhone,
            merged.alt_phone ?? null, merged.email ?? null,
            merged.district ?? null, merged.area ?? null,
            merged.address ?? null, customerId, customerId, now, now
          ));

          const oldCustomerId = existingOrder.customer_id || previous.customer_id || null;
          if (oldCustomerId && oldCustomerId !== customerId) {
            statements.push(env.DB.prepare(
              `UPDATE customers SET
               total_orders = (SELECT COUNT(*) FROM orders WHERE customer_id = ? AND LOWER(COALESCE(status,'')) NOT IN ('cancelled','returned')),
               total_spent = (SELECT COALESCE(SUM(total), 0) FROM orders WHERE customer_id = ? AND LOWER(COALESCE(status,'')) NOT IN ('cancelled','returned')),
               updated_at = ?
               WHERE id = ?`
            ).bind(oldCustomerId, oldCustomerId, now, oldCustomerId));
          }

          if (stockChanged) {
            statements.push(bumpCatalogMetaStatement(env.DB, now));
          }

          statements.push(
            buildAuditStatement(env.DB, actorAdminId, null, "order.updated", {
              order_id: orderId,
              previous_status: existingOrder.status,
              new_status: status,
              reason: String(body.edit_reason || body.reason || "Admin order edit")
            }, now)
          );

          try {
            const batchResults = await env.DB.batch(statements);
            assertBatchSucceeded(batchResults);
          } catch (error) {
            const errMsg = error instanceof Error ? error.message : String(error);
            console.error("[ADMIN_ORDER_UPDATE_FAILED]", orderId, error);
            if (errMsg.includes("INSUFFICIENT_STOCK") || errMsg.includes("stock_movements.product_id")) {
              return json({
                success: false,
                error: "Insufficient stock for requested order edit",
                code: "INSUFFICIENT_STOCK"
              }, 409, origin, env);
            }
            return json({
              success: false,
              error: "Order edit failed. No changes were committed.",
              code: "ORDER_UPDATE_FAILED"
            }, 409, origin, env);
          }

          return json({ success: true, source: "d1", order: merged }, 200, origin, env);
        }

        // DELETE /api/admin/orders/:id
        const now = new Date().toISOString();
        const oldItemsResult = await env.DB.prepare(
          "SELECT id, product_id, product_name, sku, quantity, unit_price, line_total FROM order_items WHERE order_id = ?"
        ).bind(orderId).all<Record<string, any>>();
        const oldItems = oldItemsResult.results || [];
        let previous: Record<string, any> = {};
        try { previous = JSON.parse(existingOrder.data_json || "{}"); } catch {}

        const customerId = existingOrder.customer_id || previous.customer_id || null;
        const quantities = new Map<string, number>();
        for (const item of oldItems) {
          const productId = String(item.product_id || "");
          const quantity = Number(item.quantity || 0);
          if (productId && Number.isSafeInteger(quantity) && quantity > 0) {
            quantities.set(productId, (quantities.get(productId) || 0) + quantity);
          }
        }

        const stockAlreadyReleased =
          previous.stock_released === true ||
          isTerminalOrderStatus(existingOrder.status) ||
          isTerminalOrderStatus(previous.status);

        const deleteStatements: D1Statement[] = [];
        let restoredAnyStock = false;

        if (!stockAlreadyReleased) {
          for (const [productId, quantity] of quantities.entries()) {
            restoredAnyStock = true;
            deleteStatements.push(env.DB.prepare(
              `UPDATE products
               SET stock = stock + ?,
                   updated_at = ?,
                   data_json = json_set(data_json, '$.stock', stock + ?, '$.updated_at', ?)
               WHERE id = ?`
            ).bind(quantity, now, quantity, now, productId));

            deleteStatements.push(env.DB.prepare(
              `INSERT INTO stock_movements
               (id, order_id, product_id, movement_type, quantity, created_at, data_json)
               VALUES (?, ?, ?, 'admin_delete_restore', ?, ?, ?)`
            ).bind(
              crypto.randomUUID(), orderId, productId, quantity, now,
              JSON.stringify({ reason: "admin_order_delete_stock_restore" })
            ));
          }
        }

        deleteStatements.push(
          buildAuditStatement(env.DB, actorAdminId, null, "order.deleted", {
            order_id: orderId,
            reason: "Admin deleted order",
            status_before: existingOrder.status
          }, now)
        );
        deleteStatements.push(env.DB.prepare("DELETE FROM order_items WHERE order_id = ?").bind(orderId));
        deleteStatements.push(env.DB.prepare("DELETE FROM orders WHERE id = ?").bind(orderId));

        if (customerId) {
          deleteStatements.push(env.DB.prepare(
            `UPDATE customers SET
             total_orders = (SELECT COUNT(*) FROM orders WHERE customer_id = ? AND LOWER(COALESCE(status,'')) NOT IN ('cancelled','returned')),
             total_spent = (SELECT COALESCE(SUM(total), 0) FROM orders WHERE customer_id = ? AND LOWER(COALESCE(status,'')) NOT IN ('cancelled','returned')),
             updated_at = ?
             WHERE id = ?`
          ).bind(customerId, customerId, now, customerId));
        }

        if (restoredAnyStock) {
          deleteStatements.push(bumpCatalogMetaStatement(env.DB, now));
        }

        try {
          const batchResults = await env.DB.batch(deleteStatements);
          assertBatchSucceeded(batchResults);
        } catch (error) {
          console.error("[ADMIN_ORDER_DELETE_FAILED]", orderId, error);
          return json({
            success: false,
            error: "Order deletion failed. No changes were committed.",
            code: "ORDER_DELETE_FAILED"
          }, 409, origin, env);
        }

        return json({ success: true, source: "d1", deleted: true, id: orderId }, 200, origin, env);
      }

      // =========================================================================
      // 11. PUBLIC & ADMIN TAXONOMY (Categories, Subcategories, Brands, Types, Child)
      // =========================================================================
      if (request.method === "GET" && url.pathname === "/api/categories") {
        const stored = await env.DB.prepare(
          "SELECT id, slug, name, active, display_order, icon, image_url, meta_title, meta_description, data_json FROM categories ORDER BY display_order ASC, name ASC"
        ).all<Record<string, unknown>>();

        let categories: Record<string, unknown>[] = (stored.results || []).map((row) => {
          let data: Record<string, unknown> = {};
          try { data = JSON.parse(String(row.data_json || "{}")) as Record<string, unknown>; } catch {}
          return { ...data, ...row, data_json: undefined };
        });

        if (categories.length === 0) {
          const rows = await env.DB.prepare(`
            SELECT json_extract(data_json, '$.category_id') AS category_id,
                   json_extract(data_json, '$.category') AS name,
                   json_extract(data_json, '$.category_slug') AS slug
            FROM products
            WHERE trim(COALESCE(json_extract(data_json, '$.category'), '')) <> ''
            GROUP BY lower(trim(json_extract(data_json, '$.category')))
            ORDER BY name ASC
          `).all<{ category_id: string | null; name: string; slug: string | null }>();

          categories = (rows.results || []).map((row, index) => {
            const slug = row.slug || row.name.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
            return { id: row.category_id || `cat-${slug || index}`, name: row.name, slug, icon: "", image_url: "", display_order: index + 1, active: 1 };
          });
        }

        const activeOnly = url.searchParams.get("activeOnly") === "true";
        return finalizeResponse(publicJson({
          success: true,
          source: "d1",
          categories: activeOnly ? categories.filter((item) => item.active === 1) : categories
        }, 200, origin, env, "public, max-age=120, s-maxage=300, stale-while-revalidate=1800"));
      }

      const adminCategoriesMatch = url.pathname.match(/^\/api\/admin\/categories(?:\/([^/]+))?$/);
      if (adminCategoriesMatch) {
        if (!["POST", "PUT", "DELETE"].includes(request.method)) {
          return json({ success: false, error: "Method not allowed" }, 405, origin, env);
        }
        const auth = await requireAdminPermission(request, env, "taxonomy.manage");
        if (!auth.ok) return json({ success: false, error: auth.error }, auth.status, origin, env);

        const now = new Date().toISOString();
        if (request.method === "DELETE") {
          const id = decodeURIComponent(adminCategoriesMatch[1] || "");
          if (!/^[a-zA-Z0-9_-]{1,160}$/.test(id)) return json({ success: false, error: "Invalid category ID" }, 400, origin, env);
          const batchResults = await env.DB.batch([
            env.DB.prepare("DELETE FROM categories WHERE id = ?").bind(id),
            bumpCatalogMetaStatement(env.DB, now),
            buildAuditStatement(env.DB, auth.session.admin_id, null, "taxonomy.category_deleted", { id }, now)
          ]);
          assertBatchSucceeded(batchResults);
          return json({ success: true, deleted: true, id }, 200, origin, env);
        }

        let body: Record<string, unknown>;
        try { body = await request.json() as Record<string, unknown>; } catch { return json({ success: false, error: "Invalid JSON" }, 400, origin, env); }
        const id = String(adminCategoriesMatch[1] ? decodeURIComponent(adminCategoriesMatch[1]) : (body.id || `cat-${Date.now().toString(36)}`)).trim();
        const name = String(body.name || "").trim();
        const slug = String(body.slug || name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || id).trim();
        if (!/^[a-zA-Z0-9_-]{1,160}$/.test(id) || !name) return json({ success: false, error: "Invalid category data" }, 400, origin, env);
        const active = body.active === false || body.active === 0 || String(body.active) === "0" ? 0 : 1;
        const displayOrder = Number(body.display_order ?? 1);
        const data = { ...body, id, name, slug, active, display_order: Number.isFinite(displayOrder) ? displayOrder : 1, updated_at: now };

        const batchResults = await env.DB.batch([
          env.DB.prepare(
            `INSERT INTO categories (id, slug, name, active, display_order, icon, image_url, meta_title, meta_description, data_json)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
             ON CONFLICT(id) DO UPDATE SET
               slug=excluded.slug, name=excluded.name, active=excluded.active,
               display_order=excluded.display_order, icon=excluded.icon,
               image_url=excluded.image_url, meta_title=excluded.meta_title,
               meta_description=excluded.meta_description, data_json=excluded.data_json`
          ).bind(
            id, slug, name, active, data.display_order,
            body.icon || "", body.image_url || "",
            body.meta_title || "", body.meta_description || "",
            JSON.stringify(data)
          ),
          bumpCatalogMetaStatement(env.DB, now),
          buildAuditStatement(env.DB, auth.session.admin_id, null, "taxonomy.category_saved", { id, name }, now)
        ]);
        assertBatchSucceeded(batchResults);
        return json({ success: true, source: "d1", category: data }, 200, origin, env);
      }

      if (request.method === "GET" && url.pathname === "/api/subcategories") {
        const tableExists = await env.DB.prepare(
          "SELECT 1 AS found FROM sqlite_master WHERE type='table' AND name='subcategories' LIMIT 1"
        ).first<{ found: number }>();

        let subcategories: Record<string, unknown>[] = [];
        if (tableExists) {
          const rows = await env.DB.prepare(`
            SELECT id, category_id, category_slug, name, slug, active, display_order,
                   meta_title, meta_description, data_json
            FROM subcategories
            ORDER BY category_slug ASC, display_order ASC, name ASC
          `).all<Record<string, unknown>>();

          subcategories = (rows.results || []).map((row) => {
            let data: Record<string, unknown> = {};
            try { data = JSON.parse(String(row.data_json || "{}")) as Record<string, unknown>; } catch {}
            return { ...data, ...row, data_json: undefined };
          });
        }

        if (subcategories.length === 0) {
          const rows = await env.DB.prepare(`
            SELECT id, category_id, category_slug, slug, name,
                   active, display_order, meta_title, meta_description, data_json
            FROM child_categories
            WHERE category_id IS NOT NULL AND trim(COALESCE(category_slug, '')) <> ''
            ORDER BY category_slug ASC, display_order ASC, name ASC
          `).all<Record<string, unknown>>();

          subcategories = (rows.results || []).map((row) => ({
            ...row,
            id: `subcat-${row.category_slug}-${row.slug}`
          }));
        }

        const activeOnly = url.searchParams.get("activeOnly") === "true";
        return finalizeResponse(publicJson({
          success: true,
          source: "d1",
          subcategories: activeOnly ? subcategories.filter((item) => item.active === 1) : subcategories
        }, 200, origin, env, "public, max-age=120, s-maxage=300, stale-while-revalidate=1800"));
      }

      const adminSubcategoriesMatch = url.pathname.match(/^\/api\/admin\/subcategories(?:\/([^/]+))?$/);
      if (adminSubcategoriesMatch) {
        if (!["POST", "PUT", "DELETE"].includes(request.method)) {
          return json({ success: false, error: "Method not allowed" }, 405, origin, env);
        }
        const auth = await requireAdminPermission(request, env, "taxonomy.manage");
        if (!auth.ok) return json({ success: false, error: auth.error }, auth.status, origin, env);

        const now = new Date().toISOString();
        if (request.method === "DELETE") {
          const id = decodeURIComponent(adminSubcategoriesMatch[1] || "");
          if (!/^[a-zA-Z0-9_-]{1,160}$/.test(id)) return json({ success: false, error: "Invalid subcategory ID" }, 400, origin, env);
          const batchResults = await env.DB.batch([
            env.DB.prepare("DELETE FROM subcategories WHERE id = ?").bind(id),
            bumpCatalogMetaStatement(env.DB, now),
            buildAuditStatement(env.DB, auth.session.admin_id, null, "taxonomy.subcategory_deleted", { id }, now)
          ]);
          assertBatchSucceeded(batchResults);
          return json({ success: true, deleted: true, id }, 200, origin, env);
        }

        let body: Record<string, unknown>;
        try { body = await request.json() as Record<string, unknown>; } catch { return json({ success: false, error: "Invalid JSON" }, 400, origin, env); }
        const id = String(adminSubcategoriesMatch[1] ? decodeURIComponent(adminSubcategoriesMatch[1]) : (body.id || `subcat-${Date.now().toString(36)}`)).trim();
        const name = String(body.name || "").trim();
        const categoryId = String(body.category_id || "").trim();
        const categorySlug = String(body.category_slug || "").trim();
        const slug = String(body.slug || name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || id).trim();
        if (!/^[a-zA-Z0-9_-]{1,160}$/.test(id) || !name || !categoryId) {
          return json({ success: false, error: "Invalid subcategory data" }, 400, origin, env);
        }
        const active = body.active === false || body.active === 0 || String(body.active) === "0" ? 0 : 1;
        const displayOrder = Number(body.display_order ?? 1);
        const data = { ...body, id, category_id: categoryId, category_slug: categorySlug, name, slug, active, display_order: Number.isFinite(displayOrder) ? displayOrder : 1, created_at: body.created_at || now, updated_at: now };

        const batchResults = await env.DB.batch([
          env.DB.prepare(
            `INSERT INTO subcategories (id, category_id, category_slug, name, slug, active, display_order, meta_title, meta_description, created_at, updated_at, data_json)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
             ON CONFLICT(id) DO UPDATE SET
               category_id=excluded.category_id, category_slug=excluded.category_slug,
               name=excluded.name, slug=excluded.slug, active=excluded.active,
               display_order=excluded.display_order, meta_title=excluded.meta_title,
               meta_description=excluded.meta_description, updated_at=excluded.updated_at,
               data_json=excluded.data_json`
          ).bind(
            id, categoryId, categorySlug, name, slug, active, data.display_order,
            body.meta_title || "", body.meta_description || "",
            data.created_at, now, JSON.stringify(data)
          ),
          bumpCatalogMetaStatement(env.DB, now),
          buildAuditStatement(env.DB, auth.session.admin_id, null, "taxonomy.subcategory_saved", { id, name }, now)
        ]);
        assertBatchSucceeded(batchResults);
        return json({ success: true, source: "d1", subcategory: data }, 200, origin, env);
      }

      if (request.method === "GET" && url.pathname === "/api/brands") {
        const tableExists = await env.DB.prepare(
          "SELECT 1 AS found FROM sqlite_master WHERE type='table' AND name='brands' LIMIT 1"
        ).first<{ found: number }>();

        let brands: Record<string, unknown>[] = [];
        if (tableExists) {
          const rows = await env.DB.prepare(`
            SELECT id, name, slug, active, display_order, created_at, updated_at, data_json
            FROM brands ORDER BY display_order ASC, name ASC
          `).all<Record<string, unknown>>();

          brands = (rows.results || []).map((row) => {
            let data: Record<string, unknown> = {};
            try { data = JSON.parse(String(row.data_json || "{}")) as Record<string, unknown>; } catch {}
            return { ...data, ...row, data_json: undefined };
          });
        }

        if (brands.length === 0) {
          const rows = await env.DB.prepare(`
            SELECT MIN(trim(json_extract(data_json, '$.brand'))) AS name
            FROM products
            WHERE trim(COALESCE(json_extract(data_json, '$.brand'), '')) <> ''
              AND lower(trim(json_extract(data_json, '$.brand'))) <> 'unbranded'
            GROUP BY lower(trim(json_extract(data_json, '$.brand')))
            ORDER BY name ASC
          `).all<{ name: string }>();

          brands = (rows.results || []).map((row, index) => {
            const slug = row.name.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
            return { id: `brand-${slug || index}`, name: row.name, slug: slug || `brand-${index}`, active: 1, display_order: index + 1 };
          });
        }

        const activeOnly = url.searchParams.get("activeOnly") === "true";
        return finalizeResponse(publicJson({
          success: true,
          source: "d1",
          brands: activeOnly ? brands.filter((item) => item.active === 1) : brands
        }, 200, origin, env, "public, max-age=120, s-maxage=300, stale-while-revalidate=1800"));
      }

      const adminBrandsMatch = url.pathname.match(/^\/api\/admin\/brands(?:\/([^/]+))?$/);
      if (adminBrandsMatch) {
        if (!["POST", "PUT", "DELETE"].includes(request.method)) {
          return json({ success: false, error: "Method not allowed" }, 405, origin, env);
        }
        const auth = await requireAdminPermission(request, env, "taxonomy.manage");
        if (!auth.ok) return json({ success: false, error: auth.error }, auth.status, origin, env);

        const now = new Date().toISOString();
        if (request.method === "DELETE") {
          const id = decodeURIComponent(adminBrandsMatch[1] || "");
          if (!/^[a-zA-Z0-9_-]{1,160}$/.test(id)) return json({ success: false, error: "Invalid brand ID" }, 400, origin, env);
          const batchResults = await env.DB.batch([
            env.DB.prepare("DELETE FROM brands WHERE id = ?").bind(id),
            bumpCatalogMetaStatement(env.DB, now),
            buildAuditStatement(env.DB, auth.session.admin_id, null, "taxonomy.brand_deleted", { id }, now)
          ]);
          assertBatchSucceeded(batchResults);
          return json({ success: true, deleted: true, id }, 200, origin, env);
        }

        let body: Record<string, unknown>;
        try { body = await request.json() as Record<string, unknown>; } catch { return json({ success: false, error: "Invalid JSON" }, 400, origin, env); }
        const id = String(adminBrandsMatch[1] ? decodeURIComponent(adminBrandsMatch[1]) : (body.id || `brand-${Date.now().toString(36)}`)).trim();
        const name = String(body.name || "").trim();
        const slug = String(body.slug || name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || id).trim();
        if (!/^[a-zA-Z0-9_-]{1,160}$/.test(id) || !name) return json({ success: false, error: "Invalid brand data" }, 400, origin, env);
        const active = body.active === false || body.active === 0 || String(body.active) === "0" ? 0 : 1;
        const displayOrder = Number(body.display_order ?? 1);
        const data = { ...body, id, name, slug, active, display_order: Number.isFinite(displayOrder) ? displayOrder : 1, created_at: body.created_at || now, updated_at: now };

        const batchResults = await env.DB.batch([
          env.DB.prepare(
            `INSERT INTO brands (id, name, slug, active, display_order, created_at, updated_at, data_json)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)
             ON CONFLICT(id) DO UPDATE SET
               name=excluded.name, slug=excluded.slug, active=excluded.active,
               display_order=excluded.display_order, updated_at=excluded.updated_at,
               data_json=excluded.data_json`
          ).bind(id, name, slug, active, data.display_order, data.created_at, now, JSON.stringify(data)),
          bumpCatalogMetaStatement(env.DB, now),
          buildAuditStatement(env.DB, auth.session.admin_id, null, "taxonomy.brand_saved", { id, name }, now)
        ]);
        assertBatchSucceeded(batchResults);
        return json({ success: true, source: "d1", brand: data }, 200, origin, env);
      }

      const taxonomyConfig = {
        "/api/product-types": { table: "product_types", responseKey: "productTypes" },
        "/api/child-categories": { table: "child_categories", responseKey: "childCategories" }
      } as const;

      const publicTaxonomy = taxonomyConfig[url.pathname as keyof typeof taxonomyConfig];
      if (request.method === "GET" && publicTaxonomy) {
        const rows = await env.DB.prepare(
          `SELECT id, active, data_json FROM ${publicTaxonomy.table}
           ORDER BY display_order ASC, name ASC`
        ).all<{ id: string; active: number; data_json: string }>();

        const items = (rows.results || []).map((row) => {
          let data: Record<string, unknown> = {};
          try { data = JSON.parse(row.data_json) as Record<string, unknown>; } catch {}
          return { ...data, id: row.id, active: row.active };
        });

        const activeOnly = url.searchParams.get("activeOnly") === "true";
        const filtered = activeOnly ? items.filter((item) => item.active === 1) : items;

        return finalizeResponse(publicJson({
          success: true,
          source: "d1",
          [publicTaxonomy.responseKey]: filtered
        }, 200, origin, env, "public, max-age=120, s-maxage=300, stale-while-revalidate=1800"));
      }

      const taxonomyAdminMatch = url.pathname.match(
        /^\/api\/admin\/(product-types|child-categories)(?:\/([^/]+))?$/
      );

      if (taxonomyAdminMatch) {
        if (!["POST", "DELETE"].includes(request.method)) {
          return json({ success: false, error: "Method not allowed" }, 405, origin, env);
        }
        const auth = await requireAdminPermission(request, env, "taxonomy.manage");
        if (!auth.ok) return json({ success: false, error: auth.error }, auth.status, origin, env);

        const isProductType = taxonomyAdminMatch[1] === "product-types";
        const table = isProductType ? "product_types" : "child_categories";

        if (request.method === "POST") {
          if (taxonomyAdminMatch[2]) {
            return json({ success: false, error: "Invalid taxonomy route" }, 404, origin, env);
          }

          let body: Record<string, unknown>;
          try { body = await request.json() as Record<string, unknown>; } catch { return json({ success: false, error: "Invalid JSON" }, 400, origin, env); }
          const id = String(body.id || "").trim();
          const name = String(body.name || "").trim();
          const slug = String(body.slug || "").trim();

          if (!/^[a-zA-Z0-9_-]{1,160}$/.test(id) || !name || name.length > 200 || !slug || slug.length > 200) {
            return json({ success: false, error: "Invalid taxonomy data" }, 400, origin, env);
          }

          const displayOrder = Number(body.display_order ?? 1);
          if (!Number.isFinite(displayOrder)) {
            return json({ success: false, error: "Invalid display_order" }, 400, origin, env);
          }

          const now = new Date().toISOString();
          const active = body.active === false || body.active === 0 || String(body.active) === "0" ? 0 : 1;
          const data = {
            ...body,
            id, name, slug, active,
            display_order: displayOrder,
            created_at: body.created_at || now,
            updated_at: now
          };

          const existing = await env.DB.prepare(
            `SELECT data_json FROM ${table} WHERE id = ?`
          ).bind(id).first<{ data_json: string }>();

          let oldData: Record<string, unknown> = {};
          try {
            oldData = existing?.data_json ? JSON.parse(existing.data_json) as Record<string, unknown> : {};
          } catch {}

          const statements: D1Statement[] = [];

          if (isProductType) {
            statements.push(env.DB.prepare(
              `INSERT INTO product_types (
                id, category_id, category_slug, subcategory_id, subcategory_slug,
                name, slug, image_url, meta_title, meta_description,
                display_order, active, created_at, updated_at, data_json
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
              ON CONFLICT(id) DO UPDATE SET
                category_id=excluded.category_id, category_slug=excluded.category_slug,
                subcategory_id=excluded.subcategory_id, subcategory_slug=excluded.subcategory_slug,
                name=excluded.name, slug=excluded.slug, image_url=excluded.image_url,
                meta_title=excluded.meta_title, meta_description=excluded.meta_description,
                display_order=excluded.display_order, active=excluded.active,
                updated_at=excluded.updated_at, data_json=excluded.data_json`
            ).bind(
              id, body.category_id || null, body.category_slug || null,
              body.subcategory_id || null, body.subcategory_slug || null,
              name, slug, body.image_url || null,
              body.meta_title || null, body.meta_description || null,
              displayOrder, active, data.created_at, now, JSON.stringify(data)
            ));

            const oldSlug = String(oldData.slug || "");
            const oldName = String(oldData.name || "");
            if (existing && (oldSlug !== slug || oldName !== name)) {
              statements.push(env.DB.prepare(
                `UPDATE products
                 SET data_json=json_set(data_json,
                   '$.product_type', ?, '$.product_type_id', ?, '$.product_type_slug', ?),
                   updated_at=?
                 WHERE lower(trim(coalesce(json_extract(data_json,'$.product_type_id'),'')))=lower(?)
                    OR lower(trim(coalesce(json_extract(data_json,'$.product_type_slug'),'')))=lower(?)
                    OR lower(trim(coalesce(json_extract(data_json,'$.product_type'),'')))=lower(?)`
              ).bind(name, id, slug, now, id, oldSlug || slug, oldName || name));

              statements.push(env.DB.prepare(
                `UPDATE child_categories
                 SET product_type_id=?, product_type_slug=?, product_type_name=?,
                     updated_at=?,
                     data_json=json_set(data_json,
                       '$.product_type_id', ?, '$.product_type_slug', ?,
                       '$.product_type_name', ?, '$.updated_at', ?)
                 WHERE product_type_id=? OR product_type_slug=?`
              ).bind(id, slug, name, now, id, slug, name, now, id, oldSlug || slug));
            }
          } else {
            statements.push(env.DB.prepare(
              `INSERT INTO child_categories (
                id, category_id, category_slug, subcategory_id, subcategory_slug,
                product_type_id, product_type_slug, product_type_name,
                name, slug, image_url, meta_title, meta_description,
                display_order, active, created_at, updated_at, data_json
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
              ON CONFLICT(id) DO UPDATE SET
                category_id=excluded.category_id, category_slug=excluded.category_slug,
                subcategory_id=excluded.subcategory_id, subcategory_slug=excluded.subcategory_slug,
                product_type_id=excluded.product_type_id, product_type_slug=excluded.product_type_slug,
                product_type_name=excluded.product_type_name, name=excluded.name,
                slug=excluded.slug, image_url=excluded.image_url,
                meta_title=excluded.meta_title, meta_description=excluded.meta_description,
                display_order=excluded.display_order, active=excluded.active,
                updated_at=excluded.updated_at, data_json=excluded.data_json`
            ).bind(
              id, body.category_id || null, body.category_slug || null,
              body.subcategory_id || null, body.subcategory_slug || null,
              body.product_type_id || null, body.product_type_slug || null,
              body.product_type_name || null, name, slug,
              body.image_url || null, body.meta_title || null,
              body.meta_description || null, displayOrder, active,
              data.created_at, now, JSON.stringify(data)
            ));

            const oldSlug = String(oldData.slug || "");
            const oldName = String(oldData.name || "");
            if (existing && (oldSlug !== slug || oldName !== name)) {
              statements.push(env.DB.prepare(
                `UPDATE products
                 SET data_json=json_set(data_json,
                   '$.child_category', ?, '$.child_category_id', ?,
                   '$.childcategory_id', ?, '$.child_category_slug', ?,
                   '$.childcategory_slug', ?),
                   updated_at=?
                 WHERE lower(trim(coalesce(json_extract(data_json,'$.child_category_id'),'')))=lower(?)
                    OR lower(trim(coalesce(json_extract(data_json,'$.childcategory_id'),'')))=lower(?)
                    OR lower(trim(coalesce(json_extract(data_json,'$.child_category_slug'),'')))=lower(?)
                    OR lower(trim(coalesce(json_extract(data_json,'$.childcategory_slug'),'')))=lower(?)
                    OR lower(trim(coalesce(json_extract(data_json,'$.child_category'),'')))=lower(?)`
              ).bind(
                name, id, id, slug, slug, now,
                id, id, oldSlug || slug, oldSlug || slug, oldName || name
              ));
            }
          }

          statements.push(bumpCatalogMetaStatement(env.DB, now));
          const batchResults = await env.DB.batch(statements);
          assertBatchSucceeded(batchResults);

          return json({
            success: true,
            source: "d1",
            [isProductType ? "productType" : "childCategory"]: data
          }, 200, origin, env);
        }

        const id = decodeURIComponent(taxonomyAdminMatch[2] || "");
        if (!id || !/^[a-zA-Z0-9_-]{1,160}$/.test(id)) {
          return json({ success: false, error: "Invalid taxonomy ID" }, 400, origin, env);
        }

        const existing = await env.DB.prepare(
          `SELECT data_json FROM ${table} WHERE id=?`
        ).bind(id).first<{ data_json: string }>();
        if (!existing) {
          return json({ success: false, error: "Taxonomy record not found" }, 404, origin, env);
        }

        let oldData: Record<string, unknown> = {};
        try { oldData = JSON.parse(existing.data_json) as Record<string, unknown>; } catch {}

        const now = new Date().toISOString();
        const statements: D1Statement[] = [
          env.DB.prepare(
            `UPDATE ${table}
             SET active=0, updated_at=?,
                 data_json=json_set(data_json,'$.active',0,'$.updated_at',?)
             WHERE id=?`
          ).bind(now, now, id)
        ];

        const oldSlug = String(oldData.slug || "");
        const oldName = String(oldData.name || "");

        if (isProductType) {
          statements.push(env.DB.prepare(
            `UPDATE products
             SET data_json=json_set(data_json,
               '$.product_type','Standard Product',
               '$.product_type_id','',
               '$.product_type_slug',''),
               updated_at=?
             WHERE lower(trim(coalesce(json_extract(data_json,'$.product_type_id'),'')))=lower(?)
                OR lower(trim(coalesce(json_extract(data_json,'$.product_type_slug'),'')))=lower(?)
                OR lower(trim(coalesce(json_extract(data_json,'$.product_type'),'')))=lower(?)`
          ).bind(now, id, oldSlug, oldName));

          statements.push(env.DB.prepare(
            `UPDATE child_categories
             SET product_type_id='', product_type_slug='', product_type_name='',
                 updated_at=?,
                 data_json=json_set(data_json,
                   '$.product_type_id','', '$.product_type_slug','',
                   '$.product_type_name','', '$.updated_at',?)
             WHERE product_type_id=? OR product_type_slug=?`
          ).bind(now, now, id, oldSlug));
        } else {
          statements.push(env.DB.prepare(
            `UPDATE products
             SET data_json=json_set(data_json,
               '$.child_category','',
               '$.child_category_id','',
               '$.childcategory_id','',
               '$.child_category_slug','',
               '$.childcategory_slug',''),
               updated_at=?
             WHERE lower(trim(coalesce(json_extract(data_json,'$.child_category_id'),'')))=lower(?)
                OR lower(trim(coalesce(json_extract(data_json,'$.childcategory_id'),'')))=lower(?)
                OR lower(trim(coalesce(json_extract(data_json,'$.child_category_slug'),'')))=lower(?)
                OR lower(trim(coalesce(json_extract(data_json,'$.childcategory_slug'),'')))=lower(?)
                OR lower(trim(coalesce(json_extract(data_json,'$.child_category'),'')))=lower(?)`
          ).bind(now, id, id, oldSlug, oldSlug, oldName));
        }

        statements.push(bumpCatalogMetaStatement(env.DB, now));
        const batchResults = await env.DB.batch(statements);
        assertBatchSucceeded(batchResults);

        return json({ success: true, deleted: true, id }, 200, origin, env);
      }

      // =========================================================================
      // 11. CUSTOMER PRODUCT REVIEWS (D1)
      // =========================================================================
      if (url.pathname === "/api/reviews") {
        const hasReviewsTable = async (): Promise<boolean> => {
          try {
            const row = await env.DB!.prepare(
              "SELECT name FROM sqlite_master WHERE type='table' AND name='reviews' LIMIT 1"
            ).first<{ name: string }>();
            return Boolean(row?.name);
          } catch {
            return false;
          }
        };

        if (request.method === "GET") {
          const productId = (url.searchParams.get("product_id") || "").trim();
          const hasTable = await hasReviewsTable();
          if (!hasTable) {
            return json({ success: true, source: "d1", reviews: [] }, 200, origin, env);
          }

          const rows = productId
            ? await env.DB.prepare(
                `SELECT id, product_id, user_name, rating, comment, verified_purchase, images_json, created_at
                 FROM reviews WHERE product_id = ? ORDER BY created_at DESC LIMIT 200`
              ).bind(productId).all<{
                id: string;
                product_id: string;
                user_name: string;
                rating: number;
                comment: string;
                verified_purchase: number;
                images_json: string;
                created_at: string;
              }>()
            : await env.DB.prepare(
                `SELECT id, product_id, user_name, rating, comment, verified_purchase, images_json, created_at
                 FROM reviews ORDER BY created_at DESC LIMIT 300`
              ).all<{
                id: string;
                product_id: string;
                user_name: string;
                rating: number;
                comment: string;
                verified_purchase: number;
                images_json: string;
                created_at: string;
              }>();

          const reviews = (rows.results || []).map((r) => {
            let images: string[] = [];
            try {
              images = sanitizePublicImages(JSON.parse(r.images_json || "[]"));
            } catch {
              images = [];
            }
            return {
              id: r.id,
              product_id: r.product_id,
              user_name: r.user_name,
              rating: Number(r.rating),
              comment: r.comment,
              verified_purchase: r.verified_purchase === 1,
              images: images.length > 0 ? images : undefined,
              created_at: r.created_at
            };
          });

          return finalizeResponse(publicJson(
            { success: true, source: "d1", reviews },
            200,
            origin,
            env,
            "public, max-age=60, s-maxage=180, stale-while-revalidate=600"
          ));
        }

        if (request.method === "POST") {
          let body: Record<string, unknown>;
          try {
            body = await request.json() as Record<string, unknown>;
          } catch {
            return json({ success: false, error: "Invalid JSON" }, 400, origin, env);
          }

          const productId = String(body.product_id || "").trim();
          const comment = String(body.comment || "").trim();
          const userName = String(body.user_name || "Verified Customer").trim().slice(0, 100) || "Verified Customer";
          const rating = Math.round(Number(body.rating));

          if (!productId || productId.length > 128) {
            return json({ success: false, error: "Valid product_id is required" }, 400, origin, env);
          }
          if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
            return json({ success: false, error: "Rating must be between 1 and 5" }, 400, origin, env);
          }
          if (!comment || comment.length > 1500) {
            return json({ success: false, error: "Comment must be 1 to 1500 characters" }, 400, origin, env);
          }

          const hasTable = await hasReviewsTable();
          if (!hasTable) {
            return json({ success: false, error: "Reviews table migration (0010) not applied yet" }, 503, origin, env);
          }

          const id = typeof body.id === "string" && /^[a-zA-Z0-9_-]{3,80}$/.test(body.id)
            ? body.id
            : `rev-${Date.now()}-${crypto.randomUUID().slice(0, 8)}`;
          const now = new Date().toISOString();
          const safeImages = sanitizePublicImages(body.images);

          const res = await env.DB.prepare(
            `INSERT INTO reviews (id, product_id, user_name, rating, comment, verified_purchase, images_json, created_at)
             VALUES (?, ?, ?, ?, ?, 1, ?, ?)
             ON CONFLICT(id) DO UPDATE SET
               rating = excluded.rating,
               comment = excluded.comment,
               user_name = excluded.user_name`
          ).bind(id, productId, userName, rating, comment, JSON.stringify(safeImages), now).run();

          if (!res.success) {
            return json({ success: false, error: "Failed to save review" }, 500, origin, env);
          }

          return json({
            success: true,
            source: "d1",
            review: {
              id,
              product_id: productId,
              user_name: userName,
              rating,
              comment,
              verified_purchase: true,
              images: safeImages.length > 0 ? safeImages : undefined,
              created_at: now
            }
          }, 201, origin, env);
        }

        return json({ success: false, error: "Method not allowed" }, 405, origin, env);
      }

      // =========================================================================
      // 12. ABOUT US PAGE (D1 store_settings + R2 CEO Image Upload)
      // =========================================================================
      if (url.pathname === "/api/about" && request.method === "GET") {
        const row = await env.DB.prepare(
          "SELECT value_json FROM store_settings WHERE setting_key = 'about_page_data' LIMIT 1"
        ).first<{ value_json: string }>();

        let data: Record<string, unknown> | null = null;
        if (row?.value_json) {
          try {
            data = JSON.parse(row.value_json) as Record<string, unknown>;
          } catch {
            data = null;
          }
        }
        return finalizeResponse(publicJson(
          { success: true, source: "d1", data },
          200,
          origin,
          env,
          "public, max-age=300, s-maxage=600, stale-while-revalidate=3600"
        ));
      }

      if (url.pathname === "/api/admin/about") {
        if (request.method !== "GET" && (!origin || !isAllowedOrigin(origin, env))) {
          return json({ success: false, error: "Valid Origin required" }, 403, origin, env);
        }
        const auth = await requireAdminPermission(request, env, "settings.manage");
        if (!auth.ok) {
          return json({ success: false, error: auth.error }, auth.status, origin, env);
        }

        if (request.method === "GET") {
          const row = await env.DB.prepare(
            "SELECT value_json FROM store_settings WHERE setting_key = 'about_page_data' LIMIT 1"
          ).first<{ value_json: string }>();
          let data: Record<string, unknown> | null = null;
          if (row?.value_json) {
            try { data = JSON.parse(row.value_json) as Record<string, unknown>; } catch { data = null; }
          }
          return json({ success: true, source: "d1", data }, 200, origin, env);
        }

        if (request.method === "PUT" || request.method === "POST") {
          let body: Record<string, unknown>;
          try {
            body = await request.json() as Record<string, unknown>;
          } catch {
            return json({ success: false, error: "Invalid JSON" }, 400, origin, env);
          }

          const serialized = JSON.stringify({ ...body, updated_at: new Date().toISOString() });
          if (serialized.length > 200_000) {
            return json({ success: false, error: "About page payload too large" }, 413, origin, env);
          }

          const now = new Date().toISOString();
          const batchResults = await env.DB.batch([
            env.DB.prepare(
              `INSERT INTO store_settings (setting_key, value_json, updated_at)
               VALUES ('about_page_data', ?, ?)
               ON CONFLICT(setting_key) DO UPDATE SET
                 value_json = excluded.value_json,
                 updated_at = excluded.updated_at`
            ).bind(serialized, now),
            buildAuditStatement(env.DB, auth.session.admin_id, null, "about.updated", { size: serialized.length }, now)
          ]);
          assertBatchSucceeded(batchResults);

          return json({
            success: true,
            source: "d1",
            data: JSON.parse(serialized)
          }, 200, origin, env);
        }

        return json({ success: false, error: "Method not allowed" }, 405, origin, env);
      }

      if (url.pathname === "/api/admin/about/upload-ceo" && request.method === "POST") {
        if (!origin || !isAllowedOrigin(origin, env)) {
          return json({ success: false, error: "Valid Origin required" }, 403, origin, env);
        }
        const auth = await requireAdminPermission(request, env, "settings.manage");
        if (!auth.ok) {
          return json({ success: false, error: auth.error }, auth.status, origin, env);
        }
        if (!env.MEDIA_BUCKET) {
          return json({ success: false, error: "Cloudflare R2 media bucket is not configured", code: "R2_NOT_CONFIGURED" }, 503, origin, env);
        }

        let body: Record<string, unknown>;
        try {
          body = await request.json() as Record<string, unknown>;
        } catch {
          return json({ success: false, error: "Invalid JSON" }, 400, origin, env);
        }

        const dataUrl = String(body.data_url || "");
        const match = dataUrl.match(/^data:(image\/(?:jpeg|jpg|png|webp|gif));base64,(.+)$/i);
        if (!match) {
          return json({ success: false, error: "Valid base64 image (JPG, PNG, WebP, GIF) is required" }, 400, origin, env);
        }
        const mimeType = match[1].toLowerCase();
        const ext = mimeType.includes("png") ? "png" : mimeType.includes("webp") ? "webp" : mimeType.includes("gif") ? "gif" : "jpg";
        const bytes = base64ToBytes(match[2]);
        if (bytes.byteLength === 0 || bytes.byteLength > 5 * 1024 * 1024) {
          return json({ success: false, error: "Image size must be between 1 byte and 5MB" }, 400, origin, env);
        }

        const objectKey = `about/ceo-${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
        await env.MEDIA_BUCKET.put(objectKey, bytes, {
          httpMetadata: {
            contentType: mimeType,
            cacheControl: "public, max-age=31536000, immutable"
          }
        });

        return json({
          success: true,
          key: objectKey,
          url: `/api/product-image/${encodeURIComponent(objectKey)}`
        }, 201, origin, env);
      }

      // =========================================================================
      // 12b. COURIER DISPATCH (Steadfast & Pathao 1-Click API Integration)
      // =========================================================================
      const loadCourierSettings = async (db: D1Database): Promise<Record<string, string>> => {
        const res = await db.prepare(
          `SELECT setting_key, value_json FROM store_settings
           WHERE setting_key IN (
             'steadfast_api_key','steadfast_secret_key',
             'pathao_client_id','pathao_client_secret','pathao_username','pathao_password','pathao_store_id'
           )`
        ).all<{ setting_key: string; value_json: string }>();
        const out: Record<string, string> = {};
        for (const row of res.results || []) {
          try {
            const parsed = JSON.parse(row.value_json);
            if (parsed !== null && parsed !== undefined) out[row.setting_key] = String(parsed);
          } catch {
            if (row.value_json) out[row.setting_key] = String(row.value_json);
          }
        }
        return out;
      };

      if (url.pathname === "/api/admin/courier/steadfast/balance") {
        if (request.method !== "GET") {
          return json({ success: false, error: "Method not allowed" }, 405, origin, env);
        }
        const auth = await requireAdminPermission(request, env, "orders.update");
        if (!auth.ok) return json({ success: false, error: auth.error }, auth.status, origin, env);

        const stored = await loadCourierSettings(env.DB);
        const key = String(url.searchParams.get("apiKey") || stored.steadfast_api_key || "").trim();
        const secret = String(url.searchParams.get("secretKey") || stored.steadfast_secret_key || "").trim();
        if (!key || !secret) {
          return json({ success: false, error: "Steadfast API Key & Secret Key are required." }, 400, origin, env);
        }

        try {
          const sfRes = await fetch("https://portal.packzy.com/api/v1/get_balance", {
            method: "GET",
            headers: {
              "Api-Key": key,
              "Secret-Key": secret,
              Accept: "application/json"
            }
          });
          const data = await sfRes.json().catch(() => null) as Record<string, unknown> | null;
          if (!sfRes.ok || !data) {
            return json({
              success: false,
              error: String(data?.message || `Steadfast balance check failed (HTTP ${sfRes.status})`)
            }, 400, origin, env);
          }
          return json({
            success: true,
            current_balance: Number(data.current_balance ?? data.balance ?? 0)
          }, 200, origin, env);
        } catch (err) {
          return json({
            success: false,
            error: `Steadfast connection error: ${err instanceof Error ? err.message : "Network error"}`
          }, 502, origin, env);
        }
      }

      if (url.pathname === "/api/admin/courier/steadfast/book") {
        if (request.method !== "POST") {
          return json({ success: false, error: "Method not allowed" }, 405, origin, env);
        }
        const auth = await requireAdminPermission(request, env, "orders.update");
        if (!auth.ok) return json({ success: false, error: auth.error }, auth.status, origin, env);

        let body: Record<string, unknown>;
        try {
          body = await request.json() as Record<string, unknown>;
        } catch {
          return json({ success: false, error: "Invalid JSON" }, 400, origin, env);
        }

        const orderId = String(body.orderId || "").trim();
        if (!orderId) {
          return json({ success: false, error: "Order ID is required." }, 400, origin, env);
        }

        const orderRow = await env.DB.prepare(
          "SELECT id, order_number, status, total, customer_name, phone, address, district, area, data_json FROM orders WHERE id = ? OR order_number = ? LIMIT 1"
        ).bind(orderId, orderId).first<Record<string, unknown>>();
        if (!orderRow) {
          return json({ success: false, error: "Order not found." }, 404, origin, env);
        }

        let orderData: Record<string, unknown> = {};
        try { orderData = JSON.parse(String(orderRow.data_json || "{}")); } catch {}

        const stored = await loadCourierSettings(env.DB);
        const key = String(body.apiKey || stored.steadfast_api_key || "").trim();
        const secret = String(body.secretKey || stored.steadfast_secret_key || "").trim();
        if (!key || !secret) {
          return json({
            success: false,
            error: "Steadfast API Key অথবা Secret Key সেট করা নেই। অ্যাডমিন সেটিংস থেকে দিন।"
          }, 400, origin, env);
        }

        const recipientPhone = String(orderRow.phone || orderData.phone || orderData.customer_phone || "").replace(/[^0-9]/g, "");
        if (recipientPhone.length < 10) {
          return json({ success: false, error: "Valid recipient phone number is required for Steadfast booking." }, 400, origin, env);
        }

        const invoiceNumber = String(orderRow.order_number || orderRow.id);
        const codRaw = body.codAmount !== undefined ? Number(body.codAmount) : Number(orderRow.total ?? orderData.total ?? 0);
        const amountToCollect = Number.isFinite(codRaw) && codRaw >= 0 ? Math.round(codRaw) : 0;
        const recipientAddress = [
          orderRow.address || orderData.address,
          orderRow.area || orderData.area,
          orderData.thana,
          orderRow.district || orderData.district
        ].filter(Boolean).map(String).join(", ").trim() || "Bangladesh";

        let sfRes: Response;
        let sfData: Record<string, unknown> | null = null;
        try {
          sfRes = await fetch("https://portal.packzy.com/api/v1/create_order", {
            method: "POST",
            headers: {
              "Api-Key": key,
              "Secret-Key": secret,
              "Content-Type": "application/json",
              Accept: "application/json"
            },
            body: JSON.stringify({
              invoice: invoiceNumber,
              recipient_name: String(orderRow.customer_name || orderData.customer_name || "Customer").slice(0, 100),
              recipient_phone: recipientPhone,
              recipient_address: recipientAddress.slice(0, 250),
              cod_amount: amountToCollect,
              note: String(body.note || orderData.note || `Maxora Shop Order #${invoiceNumber}`).slice(0, 250)
            })
          });
          sfData = await sfRes.json().catch(() => null) as Record<string, unknown> | null;
        } catch (err) {
          return json({
            success: false,
            error: `Steadfast connection error: ${err instanceof Error ? err.message : "Network error"}`
          }, 502, origin, env);
        }

        const sfStatus = Number(sfData?.status ?? 0);
        if (!sfRes.ok || !sfData || (sfStatus !== 200 && sfStatus !== 201)) {
          const detail = sfData?.errors ? JSON.stringify(sfData.errors) : String(sfData?.message || `HTTP ${sfRes.status}`);
          return json({ success: false, error: `Steadfast Booking Failed: ${detail}` }, 400, origin, env);
        }

        const consignment = (sfData.consignment && typeof sfData.consignment === "object"
          ? sfData.consignment
          : {}) as Record<string, unknown>;
        const trkCode = String(consignment.tracking_code || consignment.consignment_id || "");
        const consignmentId = String(consignment.consignment_id || trkCode);
        const trkUrl = `https://steadfast.com.bd/t/${encodeURIComponent(trkCode || consignmentId)}`;
        const now = new Date().toISOString();

        const existingTimeline = Array.isArray(orderData.timeline) ? orderData.timeline : [];
        const timelineEvent = {
          status: "Shipped",
          timestamp: now,
          note: `Parcel booked with Steadfast Courier (Consignment: #${consignmentId}, Tracking: ${trkCode})`,
          by: auth.session.email
        };

        const updatedOrder: Record<string, unknown> = {
          ...orderData,
          id: String(orderRow.id),
          order_number: invoiceNumber,
          status: "Shipped",
          courier_name: "Steadfast",
          courier_tracking_code: trkCode,
          courier_consignment_id: consignmentId,
          courier_tracking_url: trkUrl,
          courier_status: String(consignment.status || "in_review"),
          courier_assigned_at: now,
          timeline: [...existingTimeline, timelineEvent],
          updated_at: now
        };

        const batchResults = await env.DB.batch([
          env.DB.prepare("UPDATE orders SET status = 'Shipped', data_json = ?, updated_at = ? WHERE id = ?")
            .bind(JSON.stringify(updatedOrder), now, String(orderRow.id)),
          buildAuditStatement(env.DB, auth.session.admin_id, null, "courier.steadfast.booked", {
            order_id: String(orderRow.id),
            order_number: invoiceNumber,
            consignment_id: consignmentId,
            tracking_code: trkCode
          }, now)
        ]);
        assertBatchSucceeded(batchResults);

        return json({
          success: true,
          message: `Steadfast-এ পার্সেল সফলভাবে বুক হয়েছে! ট্র্যাকিং কোড: ${trkCode}`,
          consignment_id: consignmentId,
          tracking_code: trkCode,
          tracking_url: trkUrl,
          order: updatedOrder
        }, 200, origin, env);
      }

      if (url.pathname === "/api/admin/courier/pathao/book") {
        if (request.method !== "POST") {
          return json({ success: false, error: "Method not allowed" }, 405, origin, env);
        }
        const auth = await requireAdminPermission(request, env, "orders.update");
        if (!auth.ok) return json({ success: false, error: auth.error }, auth.status, origin, env);

        let body: Record<string, unknown>;
        try {
          body = await request.json() as Record<string, unknown>;
        } catch {
          return json({ success: false, error: "Invalid JSON" }, 400, origin, env);
        }

        const orderId = String(body.orderId || "").trim();
        if (!orderId) {
          return json({ success: false, error: "Order ID is required." }, 400, origin, env);
        }

        const orderRow = await env.DB.prepare(
          "SELECT id, order_number, status, total, customer_name, phone, address, district, area, data_json FROM orders WHERE id = ? OR order_number = ? LIMIT 1"
        ).bind(orderId, orderId).first<Record<string, unknown>>();
        if (!orderRow) {
          return json({ success: false, error: "Order not found." }, 404, origin, env);
        }

        let orderData: Record<string, unknown> = {};
        try { orderData = JSON.parse(String(orderRow.data_json || "{}")); } catch {}

        const stored = await loadCourierSettings(env.DB);
        const cId = String(body.clientId || stored.pathao_client_id || "").trim();
        const cSecret = String(body.clientSecret || stored.pathao_client_secret || "").trim();
        const uName = String(body.username || stored.pathao_username || "").trim();
        const uPass = String(body.password || stored.pathao_password || "").trim();
        const sId = Number(body.storeId || stored.pathao_store_id || 1);

        if (!cId || !cSecret || !uName || !uPass) {
          return json({
            success: false,
            error: "Pathao Client ID, Client Secret, Username এবং Password প্রদান করুন।"
          }, 400, origin, env);
        }

        let accessToken = "";
        try {
          const authRes = await fetch("https://api-hermes.pathao.com/aladdin/api/v1/issue-token", {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify({
              client_id: cId,
              client_secret: cSecret,
              username: uName,
              password: uPass,
              grant_type: "password"
            })
          });
          const authData = await authRes.json().catch(() => null) as Record<string, unknown> | null;
          if (!authRes.ok || !authData?.access_token) {
            return json({
              success: false,
              error: `Pathao Authentication Failed: ${String(authData?.message || authData?.error || "Invalid credentials")}`
            }, 400, origin, env);
          }
          accessToken = String(authData.access_token);
        } catch (err) {
          return json({
            success: false,
            error: `Pathao connection error: ${err instanceof Error ? err.message : "Network error"}`
          }, 502, origin, env);
        }

        const recipientPhone = String(orderRow.phone || orderData.phone || orderData.customer_phone || "").replace(/[^0-9]/g, "");
        const invoiceNumber = String(orderRow.order_number || orderRow.id);
        const codRaw = body.codAmount !== undefined ? Number(body.codAmount) : Number(orderRow.total ?? orderData.total ?? 0);
        const amountToCollect = Number.isFinite(codRaw) && codRaw >= 0 ? Math.round(codRaw) : 0;
        const recipientAddress = [
          orderRow.address || orderData.address,
          orderRow.area || orderData.area,
          orderData.thana,
          orderRow.district || orderData.district
        ].filter(Boolean).map(String).join(", ").trim() || "Bangladesh";

        const itemsList = Array.isArray(orderData.items) ? orderData.items : [];
        let orderRes: Response;
        let pathaoResp: Record<string, unknown> | null = null;
        try {
          orderRes = await fetch("https://api-hermes.pathao.com/aladdin/api/v1/orders", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${accessToken}`,
              "Content-Type": "application/json",
              Accept: "application/json"
            },
            body: JSON.stringify({
              store_id: Number.isFinite(sId) ? sId : 1,
              merchant_order_id: invoiceNumber,
              recipient_name: String(orderRow.customer_name || orderData.customer_name || "Customer").slice(0, 100),
              recipient_phone: recipientPhone,
              recipient_address: recipientAddress.slice(0, 250),
              recipient_city: 1,
              recipient_zone: 1,
              delivery_type: 48,
              item_type: 2,
              special_instruction: String(body.note || orderData.note || "Handle with care").slice(0, 250),
              item_quantity: Math.max(1, itemsList.length),
              item_weight: 0.5,
              amount_to_collect: amountToCollect
            })
          });
          pathaoResp = await orderRes.json().catch(() => null) as Record<string, unknown> | null;
        } catch (err) {
          return json({
            success: false,
            error: `Pathao order request error: ${err instanceof Error ? err.message : "Network error"}`
          }, 502, origin, env);
        }

        const pData = (pathaoResp?.data && typeof pathaoResp.data === "object"
          ? pathaoResp.data
          : {}) as Record<string, unknown>;
        if (!orderRes.ok || !pData.consignment_id) {
          return json({
            success: false,
            error: `Pathao Order Creation Failed: ${String(pathaoResp?.message || JSON.stringify(pathaoResp?.errors || pathaoResp || "Unknown error"))}`
          }, 400, origin, env);
        }

        const consignmentId = String(pData.consignment_id);
        const trkUrl = `https://pathao.com/courier/tracking/?consignment_id=${encodeURIComponent(consignmentId)}`;
        const now = new Date().toISOString();
        const existingTimeline = Array.isArray(orderData.timeline) ? orderData.timeline : [];
        const timelineEvent = {
          status: "Shipped",
          timestamp: now,
          note: `Parcel booked with Pathao Courier (Consignment: #${consignmentId})`,
          by: auth.session.email
        };

        const updatedOrder: Record<string, unknown> = {
          ...orderData,
          id: String(orderRow.id),
          order_number: invoiceNumber,
          status: "Shipped",
          courier_name: "Pathao",
          courier_tracking_code: consignmentId,
          courier_consignment_id: consignmentId,
          courier_tracking_url: trkUrl,
          courier_status: String(pData.order_status || "Pending"),
          courier_assigned_at: now,
          timeline: [...existingTimeline, timelineEvent],
          updated_at: now
        };

        const batchResults = await env.DB.batch([
          env.DB.prepare("UPDATE orders SET status = 'Shipped', data_json = ?, updated_at = ? WHERE id = ?")
            .bind(JSON.stringify(updatedOrder), now, String(orderRow.id)),
          buildAuditStatement(env.DB, auth.session.admin_id, null, "courier.pathao.booked", {
            order_id: String(orderRow.id),
            order_number: invoiceNumber,
            consignment_id: consignmentId
          }, now)
        ]);
        assertBatchSucceeded(batchResults);

        return json({
          success: true,
          message: `Pathao-তে পার্সেল সফলভাবে বুক হয়েছে! কনসাইনমেন্ট আইডি: ${consignmentId}`,
          consignment_id: consignmentId,
          tracking_code: consignmentId,
          tracking_url: trkUrl,
          order: updatedOrder
        }, 200, origin, env);
      }

      // =========================================================================
      // 13. CATALOG REVALIDATE (Authenticated Admin Cache Bump)
      // =========================================================================
      if (url.pathname === "/api/revalidate" && request.method === "POST") {
        const auth = await requireAdminPermission(request, env, [
          "products.create",
          "products.update",
          "products.delete",
          "taxonomy.manage",
          "settings.manage"
        ]);
        if (!auth.ok) {
          return json({ success: false, error: auth.error }, auth.status, origin, env);
        }
        const now = new Date().toISOString();
        const res = await bumpCatalogMetaStatement(env.DB, now).run();
        if (!res.success) {
          return json({ success: false, error: "Failed to bump catalog version" }, 500, origin, env);
        }
        return json({ success: true, revalidated: true, updated_at: now }, 200, origin, env);
      }

      return json({ success: false, error: "Not found" }, 404, origin, env);
    } catch (error) {
      const message = error instanceof Error ? error.message : "";

      if (message.includes("UNIQUE constraint failed")) {
        return json({ success: false, error: "Duplicate resource conflict", code: "CONFLICT" }, 409, origin, env);
      }

      return json({
        success: false,
        error: "Database request failed",
        code: "DATABASE_ERROR"
      }, 500, origin, env);
    }
  }
};
