import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import worker from "../cloudflare/src/index.ts";

// ---------------------------------------------------------------------------
// Faithful Cloudflare D1Database adapter backed by real SQLite (node:sqlite)
// Supports parameterized queries, first(), all(), run(), transactional batch(),
// and controlled write-failure injection for negative tests.
// ---------------------------------------------------------------------------
class LocalD1Statement {
  private params: unknown[] = [];

  constructor(
    private readonly db: LocalD1Database,
    private readonly sql: string
  ) {}

  bind(...values: unknown[]) {
    this.params = values.map((v) => (v === undefined ? null : v));
    return this;
  }

  private isWriteQuery(): boolean {
    return /^\s*(INSERT|UPDATE|DELETE|REPLACE|CREATE|DROP|ALTER)\b/i.test(this.sql);
  }

  async first<T = Record<string, unknown>>(column?: string): Promise<T | null> {
    if (this.db.failNextWrite && this.isWriteQuery()) {
      throw new Error("Simulated D1 write failure");
    }
    const stmt = this.db.sqlite.prepare(this.sql);
    const row = stmt.get(...(this.params as any[])) as Record<string, unknown> | undefined;
    if (!row) return null;
    if (column) return (row[column] as T) ?? null;
    return row as T;
  }

  async all<T = Record<string, unknown>>(): Promise<{ success: boolean; results: T[]; meta: { changes: number } }> {
    if (this.db.failNextWrite && this.isWriteQuery()) {
      throw new Error("Simulated D1 write failure");
    }
    const stmt = this.db.sqlite.prepare(this.sql);
    if (this.isWriteQuery() && !/\bRETURNING\b/i.test(this.sql)) {
      const info = stmt.run(...(this.params as any[]));
      return { success: true, results: [], meta: { changes: Number(info.changes ?? 0) } };
    }
    const rows = stmt.all(...(this.params as any[])) as T[];
    return { success: true, results: rows, meta: { changes: 0 } };
  }

  async run(): Promise<{ success: boolean; meta: { changes: number } }> {
    if (this.db.failNextWrite && this.isWriteQuery()) {
      throw new Error("Simulated D1 write failure");
    }
    const stmt = this.db.sqlite.prepare(this.sql);
    const info = stmt.run(...(this.params as any[]));
    return { success: true, meta: { changes: Number(info.changes ?? 0) } };
  }

  _executeSyncInBatch(): { success: boolean; results: unknown[]; meta: { changes: number } } {
    if (this.db.failNextWrite && this.isWriteQuery()) {
      throw new Error("Simulated D1 batch write failure");
    }
    const stmt = this.db.sqlite.prepare(this.sql);
    if (this.isWriteQuery() && !/\bRETURNING\b/i.test(this.sql)) {
      const info = stmt.run(...(this.params as any[]));
      return { success: true, results: [], meta: { changes: Number(info.changes ?? 0) } };
    }
    const rows = stmt.all(...(this.params as any[]));
    return { success: true, results: rows, meta: { changes: 0 } };
  }
}

class LocalD1Database {
  public readonly sqlite: DatabaseSync;
  public failNextWrite = false;

  constructor() {
    this.sqlite = new DatabaseSync(":memory:");
    this.sqlite.exec("PRAGMA foreign_keys = ON;");
  }

  prepare(sql: string) {
    return new LocalD1Statement(this, sql);
  }

  async batch(statements: LocalD1Statement[]) {
    const results: Array<{ success: boolean; results: unknown[]; meta: { changes: number } }> = [];
    this.sqlite.exec("BEGIN IMMEDIATE");
    try {
      for (const stmt of statements) {
        results.push(stmt._executeSyncInBatch());
      }
      this.sqlite.exec("COMMIT");
      return results;
    } catch (err) {
      try {
        this.sqlite.exec("ROLLBACK");
      } catch {
        // ignore rollback error
      }
      throw err;
    }
  }

  execSqlFile(filePath: string) {
    const sql = fs.readFileSync(filePath, "utf-8");
    this.sqlite.exec(sql);
  }
}

// ---------------------------------------------------------------------------
// In-memory R2Bucket adapter
// ---------------------------------------------------------------------------
class LocalR2Bucket {
  private store = new Map<string, { body: Uint8Array; contentType: string; etag: string }>();

  async put(
    key: string,
    value: ArrayBuffer | ArrayBufferView | string,
    options?: { httpMetadata?: { contentType?: string } }
  ) {
    let bytes: Uint8Array;
    if (typeof value === "string") {
      bytes = new TextEncoder().encode(value);
    } else if (ArrayBuffer.isView(value)) {
      bytes = new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
    } else {
      bytes = new Uint8Array(value);
    }
    const etag = `"r2-${Date.now()}-${bytes.byteLength}"`;
    this.store.set(key, {
      body: bytes,
      contentType: options?.httpMetadata?.contentType || "application/octet-stream",
      etag,
    });
    return { key, size: bytes.byteLength, etag };
  }

  async get(key: string) {
    const item = this.store.get(key);
    if (!item) return null;
    return {
      key,
      body: item.body,
      httpMetadata: { contentType: item.contentType },
      httpEtag: item.etag,
      async arrayBuffer() {
        return item.body.buffer.slice(item.body.byteOffset, item.body.byteOffset + item.body.byteLength);
      },
    };
  }

  async delete(key: string) {
    this.store.delete(key);
  }
}

// ---------------------------------------------------------------------------
// Test Runner Helpers
// ---------------------------------------------------------------------------
const db = new LocalD1Database();
const bucket = new LocalR2Bucket();

const migrationsDir = path.resolve(process.cwd(), "cloudflare/migrations");
const migrationFiles = fs
  .readdirSync(migrationsDir)
  .filter((f) => f.endsWith(".sql"))
  .sort();

for (const file of migrationFiles) {
  db.execSqlFile(path.join(migrationsDir, file));
}

const env: any = {
  DB: db,
  MEDIA_BUCKET: bucket,
  APP_ENV: "local",
  ADMIN_EMAIL: "owner@maxorabd.com",
  ADMIN_BOOTSTRAP_SECRET: "test-bootstrap-secret-999",
  PUBLIC_BASE_URL: "https://maxorabd.com",
};

async function callApi(
  method: string,
  pathname: string,
  options?: {
    body?: unknown;
    cookie?: string;
    token?: string;
    origin?: string | null;
    headers?: Record<string, string>;
  }
): Promise<{ status: number; json: any; text: string; headers: Headers }> {
  const headers = new Headers(options?.headers || {});
  if (options?.body !== undefined && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (options?.cookie) {
    headers.set("Cookie", options.cookie);
  }
  if (options?.token) {
    headers.set("Authorization", `Bearer ${options.token}`);
  }
  if (options?.origin === null) {
    // intentionally omit Origin header
  } else if (options?.origin !== undefined) {
    headers.set("Origin", options.origin);
  } else {
    headers.set("Origin", pathname.startsWith("/api/admin") || pathname === "/api/upload-image" ? "https://admin.maxorabd.com" : "https://maxorabd.com");
  }

  const req = new Request(`https://api.maxorabd.com${pathname}`, {
    method,
    headers,
    body: options?.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const res = await worker.fetch(req, env);
  const text = await res.text();
  let json: any = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }
  return { status: res.status, json, text, headers: res.headers };
}

function extractSessionCookie(headers: Headers): string {
  const raw = headers.get("set-cookie") || "";
  const match = raw.match(/maxora_admin_session=([^;]+)/);
  return match ? `maxora_admin_session=${match[1]}` : "";
}

type TestResult = { name: string; status: "PASS" | "FAIL"; detail?: string };
const results: TestResult[] = [];

async function runTest(name: string, fn: () => Promise<void>) {
  try {
    await fn();
    results.push({ name, status: "PASS" });
    console.log(`PASS | ${name}`);
  } catch (err: any) {
    results.push({ name, status: "FAIL", detail: err?.message || String(err) });
    console.error(`FAIL | ${name} -> ${err?.message || err}`);
    throw err;
  }
}

// ---------------------------------------------------------------------------
// Execute All Required Test Cases (1..17; Build/Typecheck is #18)
// ---------------------------------------------------------------------------
let mainAdminCookie = "";
let mainAdminToken = "";
let employeeId = "";
let employeeCookie = "";
let createdProductId = "";
let createdProductSlug = "";
let createdOrderId = "";
let secondOrderId = "";

async function main() {
  console.log(`Loaded ${migrationFiles.length} SQL migrations: ${migrationFiles.join(", ")}\n`);

  // TEST 13 (pre-auth): Unauthorized API & CORS Origin Rejection
  await runTest("13. Unauthorized API & Disallowed Origin Protection", async () => {
    const r1 = await callApi("GET", "/api/admin/orders");
    assert.equal(r1.status, 401);
    const r2 = await callApi("GET", "/api/admin/products");
    assert.equal(r2.status, 401);
    const r3 = await callApi("GET", "/api/admin/settings");
    assert.equal(r3.status, 401);
    const r4 = await callApi("GET", "/api/admin/employees");
    assert.equal(r4.status, 401);
    const r5 = await callApi("POST", "/api/upload-image", { body: { data_url: "data:image/png;base64,iVBORw0KGgo=" } });
    assert.equal(r5.status, 401);

    const badOrigin = await callApi("GET", "/api/products", { origin: "https://evil-attacker.example" });
    assert.equal(badOrigin.status, 403);
  });

  // TEST 12a: Bootstrap Single Main Admin
  await runTest("12a. Bootstrap Single Main Admin & Duplicate Bootstrap Block", async () => {
    const boot = await callApi("POST", "/api/admin/bootstrap", {
      body: {
        email: "owner@maxorabd.com",
        password: "StrongAdminPassword#2026",
        bootstrapSecret: "test-bootstrap-secret-999",
      },
    });
    assert.equal(boot.status, 201, `Expected 201, got ${boot.status}: ${boot.text}`);
    assert.equal(boot.json.success, true);

    const bootAgain = await callApi("POST", "/api/admin/bootstrap", {
      body: {
        email: "owner@maxorabd.com",
        password: "AnotherStrongPassword#2026",
        bootstrapSecret: "test-bootstrap-secret-999",
      },
    });
    assert.equal(bootAgain.status, 409, "Second main_admin bootstrap must be rejected");

    const login = await callApi("POST", "/api/admin/login", {
      body: { email: "owner@maxorabd.com", password: "StrongAdminPassword#2026" },
      origin: "https://admin.maxorabd.com",
    });
    assert.equal(login.status, 200, login.text);
    mainAdminCookie = extractSessionCookie(login.headers);
    mainAdminToken = login.json.token || "";
    assert.ok(mainAdminCookie.startsWith("maxora_admin_session="), "HttpOnly session cookie must be set");
    assert.equal(login.json.role, "main_admin");
  });

  // TEST 14: Settings Persistence & Public/Private Isolation
  await runTest("14. Settings Persistence, Public Allowlist & Private Secret Protection", async () => {
    const putRes = await callApi("PUT", "/api/admin/settings", {
      cookie: mainAdminCookie,
      body: {
        store_name: "Maxora Shop BD",
        delivery_inside_dhaka: 80,
        delivery_sub_dhaka: 110,
        delivery_outside_dhaka: 150,
        free_delivery_enabled: false,
        free_delivery_threshold: 5000,
        meta_pixel_id: "1234567890",
        google_tag_id: "G-TESTMAXORA",
        google_ads_conversion_id: "AW-999888777",
        google_ads_conversion_label: "AbCdEf123",
        tiktok_pixel_id: "TT-TEST-001",
        uddoktapay_api_key: "SECRET_UDDOKTA_KEY_NEVER_EXPOSE",
        steadfast_secret_key: "SECRET_STEADFAST_KEY_NEVER_EXPOSE",
        custom_head_code: "<script>console.log('private')</script>",
      },
    });
    assert.equal(putRes.status, 200, putRes.text);
    assert.equal(putRes.json.success, true);

    const adminGet = await callApi("GET", "/api/admin/settings", { cookie: mainAdminCookie });
    assert.equal(adminGet.status, 200);
    assert.equal(adminGet.json.settings.delivery_inside_dhaka, 80);
    assert.equal(adminGet.json.settings.uddoktapay_api_key, "SECRET_UDDOKTA_KEY_NEVER_EXPOSE");

    const publicGet = await callApi("GET", "/api/settings");
    assert.equal(publicGet.status, 200);
    assert.equal(publicGet.json.settings.delivery_inside_dhaka, 80);
    assert.equal(publicGet.json.settings.meta_pixel_id, "1234567890");
    assert.equal(publicGet.json.settings.google_tag_id, "G-TESTMAXORA");
    assert.equal(publicGet.json.settings.google_ads_conversion_id, "AW-999888777");
    assert.equal(publicGet.json.settings.uddoktapay_api_key, undefined, "Private key must NOT leak in /api/settings");
    assert.equal(publicGet.json.settings.steadfast_secret_key, undefined, "Private secret must NOT leak in /api/settings");
    assert.equal(publicGet.json.settings.custom_head_code, undefined, "custom_head_code must NOT leak in /api/settings");
  });

  // TEST 9: Product Add Persistence (incl. buying_price admin-only & catalog_meta bump)
  await runTest("9. Product Add Persistence, Admin buying_price & Public Hiding", async () => {
    const vBefore = (await callApi("GET", "/api/catalog/version")).json.version;

    const addRes = await callApi("POST", "/api/admin/products", {
      cookie: mainAdminCookie,
      body: {
        name: "Maxora Pro Smart Watch",
        sku: "MX-WATCH-001",
        category: "Smart Gadgets",
        brand: "Maxora",
        buying_price: 900,
        selling_price: 1500,
        discount: 200,
        stock: 5,
        active: 1,
        seo_title: "Maxora Pro Smart Watch Price in Bangladesh",
        meta_description: "Buy authentic Maxora Pro Smart Watch in BD with warranty.",
        images: ["https://maxorabd.com/img/watch-1.webp"],
      },
    });
    assert.equal(addRes.status, 201, addRes.text);
    assert.equal(addRes.json.success, true);
    createdProductId = addRes.json.product.id;
    createdProductSlug = addRes.json.product.slug;
    assert.ok(createdProductId);
    assert.ok(createdProductSlug);

    const adminList = await callApi("GET", "/api/admin/products", { cookie: mainAdminCookie });
    assert.equal(adminList.status, 200);
    const adminProd = adminList.json.products.find((p: any) => p.id === createdProductId);
    assert.ok(adminProd, "Product must exist in admin list");
    assert.equal(adminProd.buying_price, 900, "Admin read must preserve buying_price");
    assert.equal(adminProd.stock, 5);

    const pubList = await callApi("GET", "/api/products");
    assert.equal(pubList.status, 200);
    assert.equal(pubList.json.source, "d1", "Public /api/products must return source='d1'");
    const pubProd = pubList.json.products.find((p: any) => p.id === createdProductId);
    assert.ok(pubProd, "Product must exist in public list");
    assert.equal(pubProd.buying_price, undefined, "Public read must NOT expose buying_price");
    assert.equal(pubProd.final_price, 1300);

    const vAfter = (await callApi("GET", "/api/catalog/version")).json.version;
    assert.ok(vAfter > vBefore, "catalog_meta version must increment on product add");
  });

  // TEST 10: Product Update Persistence & Stock Adjustment Movement History
  await runTest("10. Product Update Persistence & Admin Stock Adjustment History", async () => {
    const upd = await callApi("PUT", `/api/admin/products/${createdProductId}`, {
      cookie: mainAdminCookie,
      body: {
        selling_price: 1600,
        discount: 100,
        stock: 6,
      },
    });
    assert.equal(upd.status, 200, upd.text);
    assert.equal(upd.json.product.selling_price, 1600);
    assert.equal(upd.json.product.discount, 100);
    assert.equal(upd.json.product.final_price, 1500);
    assert.equal(upd.json.product.buying_price, 900, "buying_price must be preserved on partial update");
    assert.equal(upd.json.product.stock, 6);

    const pubSingle = await callApi("GET", `/api/products/${createdProductSlug}`);
    assert.equal(pubSingle.status, 200);
    assert.equal(pubSingle.json.product.final_price, 1500);
    assert.equal(pubSingle.json.product.stock, 6);

    const movRes = await callApi("GET", `/api/admin/stock-movements?product_id=${createdProductId}`, {
      cookie: mainAdminCookie,
    });
    assert.equal(movRes.status, 200);
    assert.ok(
      movRes.json.movements.some((m: any) => m.movement_type === "admin_stock_increase" && Number(m.quantity) === 1),
      "Admin stock change must be logged in stock_movements"
    );
  });

  // TEST 1 & 5: Customer Order Create (Server-side Price/Delivery Validation + Stock Deduction)
  await runTest("1 & 5. Customer Order Create, Price Tamper Rejection & Stock Deduction", async () => {
    const vBefore = (await callApi("GET", "/api/catalog/version")).json.version;

    const orderRes = await callApi("POST", "/api/orders", {
      headers: { "Idempotency-Key": "idem-order-001" },
      body: {
        id: "ord-test-001",
        customer_name: "Rahim Uddin",
        phone: "01711000001",
        address: "House 12, Road 5, Dhanmondi, Dhaka",
        delivery_area: "inside_dhaka",
        payment_method: "Cash on Delivery",
        // Client tries to tamper prices to 1 BDT and 0 delivery!
        subtotal: 1,
        delivery_charge: 0,
        total: 1,
        items: [{ product_id: createdProductId, quantity: 2, unit_price: 1 }],
      },
    });
    assert.equal(orderRes.status, 201, orderRes.text);
    assert.equal(orderRes.json.success, true);
    createdOrderId = orderRes.json.order.id;

    // Authoritative price = 1500 * 2 = 3000; delivery_inside_dhaka from settings = 80; total = 3080
    assert.equal(orderRes.json.order.subtotal, 3000, "Server must ignore client tampered subtotal");
    assert.equal(orderRes.json.order.delivery_charge, 80, "Server must use D1 settings delivery charge");
    assert.equal(orderRes.json.order.total, 3080, "Server must calculate authoritative total");

    // Verify stock deducted from 6 -> 4 in BOTH SQL column and data_json
    const sqlRow = db.sqlite
      .prepare("SELECT stock, json_extract(data_json, '$.stock') AS json_stock FROM products WHERE id = ?")
      .get(createdProductId) as any;
    assert.equal(Number(sqlRow.stock), 4);
    assert.equal(Number(sqlRow.json_stock), 4, "data_json $.stock must stay synced with SQL stock");

    const vAfter = (await callApi("GET", "/api/catalog/version")).json.version;
    assert.ok(vAfter > vBefore, "catalog_meta version must increment on checkout stock deduction");

    // Verify stock movement logged
    const movRes = await callApi("GET", `/api/admin/stock-movements?product_id=${createdProductId}`, {
      cookie: mainAdminCookie,
    });
    assert.ok(
      movRes.json.movements.some(
        (m: any) => m.order_id === createdOrderId && m.movement_type === "order" && Number(m.quantity) === 2
      )
    );
  });

  // TEST 2: Duplicate Order Prevention (same ID & same Idempotency-Key)
  await runTest("2. Duplicate Order Prevention (Idempotency by Order ID & Header)", async () => {
    const dupById = await callApi("POST", "/api/orders", {
      body: {
        id: "ord-test-001",
        customer_name: "Rahim Uddin",
        phone: "01711000001",
        address: "House 12, Road 5, Dhanmondi, Dhaka",
        delivery_area: "inside_dhaka",
        items: [{ product_id: createdProductId, quantity: 2 }],
      },
    });
    assert.equal(dupById.status, 200);
    assert.equal(dupById.json.duplicate, true);
    assert.equal(dupById.json.order.id, createdOrderId);

    const dupByKey = await callApi("POST", "/api/orders", {
      headers: { "Idempotency-Key": "idem-order-001" },
      body: {
        id: "ord-test-001-retry-new-id",
        customer_name: "Rahim Uddin",
        phone: "01711000001",
        address: "House 12, Road 5, Dhanmondi, Dhaka",
        delivery_area: "inside_dhaka",
        items: [{ product_id: createdProductId, quantity: 2 }],
      },
    });
    assert.equal(dupByKey.status, 200);
    assert.equal(dupByKey.json.duplicate, true);
    assert.equal(dupByKey.json.order.id, createdOrderId);

    // Stock MUST STILL BE 4 and customer total_orders MUST STILL BE 1
    const sqlRow = db.sqlite.prepare("SELECT stock FROM products WHERE id = ?").get(createdProductId) as any;
    assert.equal(Number(sqlRow.stock), 4, "Duplicate order must NOT deduct stock twice");

    const cust = db.sqlite
      .prepare("SELECT total_orders, total_spent FROM customers WHERE phone = ?")
      .get("01711000001") as any;
    assert.equal(Number(cust.total_orders), 1, "Duplicate order must NOT increment customer total_orders twice");
    assert.equal(Number(cust.total_spent), 3080, "Duplicate order must NOT increment customer total_spent twice");
  });

  // TEST 4: Insufficient Stock Rejection
  await runTest("4. Insufficient Stock Rejection (No Overselling)", async () => {
    const res = await callApi("POST", "/api/orders", {
      body: {
        id: "ord-too-much-stock",
        customer_name: "Karim",
        phone: "01711000099",
        address: "Mirpur, Dhaka",
        delivery_area: "inside_dhaka",
        items: [{ product_id: createdProductId, quantity: 10 }],
      },
    });
    assert.equal(res.status, 409);
    assert.equal(res.json.code, "INSUFFICIENT_STOCK");

    const sqlRow = db.sqlite.prepare("SELECT stock FROM products WHERE id = ?").get(createdProductId) as any;
    assert.equal(Number(sqlRow.stock), 4, "Failed insufficient-stock checkout must leave stock untouched");
    const orderExists = db.sqlite.prepare("SELECT id FROM orders WHERE id = ?").get("ord-too-much-stock");
    assert.equal(orderExists, undefined, "Failed order must NOT be inserted");
  });

  // TEST 3: Concurrent Checkout Protection (2 racing orders against stock = 1)
  await runTest("3. Concurrent Checkout Protection (Race against stock = 1)", async () => {
    const prodRes = await callApi("POST", "/api/admin/products", {
      cookie: mainAdminCookie,
      body: {
        name: "Limited Edition Earbuds",
        sku: "MX-LIMITED-1",
        selling_price: 2000,
        discount: 0,
        stock: 1,
        active: 1,
      },
    });
    assert.equal(prodRes.status, 201);
    const limitedId = prodRes.json.product.id;

    const [rA, rB] = await Promise.all([
      callApi("POST", "/api/orders", {
        body: {
          id: "ord-race-A",
          customer_name: "Buyer A",
          phone: "01811000001",
          address: "Uttara, Dhaka",
          delivery_area: "inside_dhaka",
          items: [{ product_id: limitedId, quantity: 1 }],
        },
      }),
      callApi("POST", "/api/orders", {
        body: {
          id: "ord-race-B",
          customer_name: "Buyer B",
          phone: "01811000002",
          address: "Banani, Dhaka",
          delivery_area: "inside_dhaka",
          items: [{ product_id: limitedId, quantity: 1 }],
        },
      }),
    ]);

    const statuses = [rA.status, rB.status].sort();
    assert.deepEqual(statuses, [201, 409], `Expected one 201 and one 409, got ${statuses.join(", ")}`);
    const loser = rA.status === 409 ? rA : rB;
    assert.equal(loser.json.code, "INSUFFICIENT_STOCK");

    const finalStock = db.sqlite
      .prepare("SELECT stock, json_extract(data_json, '$.stock') AS json_stock FROM products WHERE id = ?")
      .get(limitedId) as any;
    assert.equal(Number(finalStock.stock), 0, "Stock must be exactly 0, never negative");
    assert.equal(Number(finalStock.json_stock), 0);
  });

  // TEST 6: Order Cancellation & Idempotent Stock Restoration
  await runTest("6. Order Cancellation, Stock Restoration & Double-Restore Prevention", async () => {
    // Stock of createdProductId is currently 4 (2 were deducted by createdOrderId)
    const cancel1 = await callApi("PUT", `/api/admin/orders/${createdOrderId}`, {
      cookie: mainAdminCookie,
      body: { status: "Cancelled", note: "Customer requested cancel" },
    });
    assert.equal(cancel1.status, 200, cancel1.text);
    assert.equal(cancel1.json.order.status, "Cancelled");

    let sqlRow = db.sqlite
      .prepare("SELECT stock, json_extract(data_json, '$.stock') AS json_stock FROM products WHERE id = ?")
      .get(createdProductId) as any;
    assert.equal(Number(sqlRow.stock), 6, "Stock must be restored from 4 -> 6");
    assert.equal(Number(sqlRow.json_stock), 6);

    // Repeating cancel MUST NOT double-restore stock!
    const cancel2 = await callApi("PUT", `/api/admin/orders/${createdOrderId}`, {
      cookie: mainAdminCookie,
      body: { status: "Cancelled", note: "Repeated cancel" },
    });
    assert.equal(cancel2.status, 200);
    sqlRow = db.sqlite.prepare("SELECT stock FROM products WHERE id = ?").get(createdProductId) as any;
    assert.equal(Number(sqlRow.stock), 6, "Repeated cancel must NOT double-restore stock");

    // Customer stats must exclude Cancelled order
    const cust = db.sqlite
      .prepare("SELECT total_orders, total_spent FROM customers WHERE phone = ?")
      .get("01711000001") as any;
    assert.equal(Number(cust.total_orders), 0, "Cancelled order must be excluded from active customer total_orders");
    assert.equal(Number(cust.total_spent), 0, "Cancelled order must be excluded from active customer total_spent");
  });

  // TEST 7 & 8: Admin Status Update, Payment Status, Edit & Delete (active + already-cancelled)
  await runTest("7 & 8. Admin Status Update, Payment Status Persistence & Order Delete Safety", async () => {
    // Create a second active order (qty 1 -> stock 6 -> 5)
    const ord2 = await callApi("POST", "/api/orders", {
      body: {
        id: "ord-test-002",
        customer_name: "Nadia Akter",
        phone: "01911000002",
        address: "Gulshan 2, Dhaka",
        delivery_area: "outside_dhaka",
        items: [{ product_id: createdProductId, quantity: 1 }],
      },
    });
    assert.equal(ord2.status, 201);
    secondOrderId = ord2.json.order.id;
    assert.equal(ord2.json.order.delivery_charge, 150);

    // Change product price AFTER order placed, then update order status & payment_status
    await callApi("PUT", `/api/admin/products/${createdProductId}`, {
      cookie: mainAdminCookie,
      body: { selling_price: 2200, discount: 0 },
    });

    const updStatus = await callApi("PUT", `/api/admin/orders/${secondOrderId}`, {
      cookie: mainAdminCookie,
      body: {
        status: "Confirmed",
        payment_status: "Paid",
        address: "Gulshan 2, Road 45, Dhaka",
        courier_name: "Steadfast",
        courier_tracking_code: "SF-998877",
      },
    });
    assert.equal(updStatus.status, 200, updStatus.text);
    assert.equal(updStatus.json.order.status, "Confirmed");
    assert.equal(updStatus.json.order.payment_status, "Paid");
    assert.equal(updStatus.json.order.total, 1650, "Original order total must remain intact after later catalog price edit");

    const fetchBack = await callApi("GET", `/api/admin/orders/${secondOrderId}`, { cookie: mainAdminCookie });
    assert.equal(fetchBack.status, 200);
    assert.equal(fetchBack.json.order.payment_status, "Paid");
    assert.equal(fetchBack.json.order.courier_tracking_code, "SF-998877");

    // Delete already-cancelled createdOrderId -> stock MUST remain 5 (NOT double-restored!)
    const delCancelled = await callApi("DELETE", `/api/admin/orders/${createdOrderId}`, {
      cookie: mainAdminCookie,
    });
    assert.equal(delCancelled.status, 200);
    assert.equal(delCancelled.json.deleted, true);
    let stockRow = db.sqlite.prepare("SELECT stock FROM products WHERE id = ?").get(createdProductId) as any;
    assert.equal(Number(stockRow.stock), 5, "Deleting an already-cancelled order must NOT double-restore stock");

    // Delete active secondOrderId -> stock MUST restore 5 -> 6!
    const delActive = await callApi("DELETE", `/api/admin/orders/${secondOrderId}`, {
      cookie: mainAdminCookie,
    });
    assert.equal(delActive.status, 200);
    assert.equal(delActive.json.deleted, true);
    stockRow = db.sqlite.prepare("SELECT stock FROM products WHERE id = ?").get(createdProductId) as any;
    assert.equal(Number(stockRow.stock), 6, "Deleting an active order must restore its stock once");
  });

  // TEST 12b: Employee Accounts, Profile Edit, Strict RBAC Matrix, Disable/Enable, Password Change & Session Revocation + Audit Logs
  await runTest("12b. Employee Accounts, Granular RBAC Matrix, Privilege Escalation Block, Session Revocation & Audit Logs", async () => {
    // 1. Verify Main Admin session reports main_admin + full permissions
    const mainSession = await callApi("GET", "/api/admin/session", { cookie: mainAdminCookie });
    assert.equal(mainSession.status, 200);
    assert.equal(mainSession.json.role, "main_admin");
    assert.ok(mainSession.json.permissions.includes("employees.manage"));

    // 2. Attempt to create a second main_admin via employee endpoint MUST fail with 403
    const tryMain = await callApi("POST", "/api/admin/employees", {
      cookie: mainAdminCookie,
      body: {
        email: "fake-main@maxorabd.com",
        password: "FakeMainPassword#2026",
        role: "main_admin",
      },
    });
    assert.equal(tryMain.status, 403, "Employee endpoint must reject role=main_admin with 403");

    // 3. Attempt to create employee with employees.manage initial permission MUST fail with 400
    const tryCreateWithEmpManage = await callApi("POST", "/api/admin/employees", {
      cookie: mainAdminCookie,
      body: {
        email: "escalate@maxorabd.com",
        password: "EscalatePassword#2026",
        permissions: ["orders.read", "employees.manage"],
      },
    });
    assert.equal(tryCreateWithEmpManage.status, 400, "employees.manage must NEVER be grantable on create");

    // 4. Create legitimate employee_admin with profile info & initial permissions
    const createEmp = await callApi("POST", "/api/admin/employees", {
      cookie: mainAdminCookie,
      body: {
        email: "staff@maxorabd.com",
        password: "StaffPassword#2026",
        full_name: "Tanvir Ahmed",
        phone: "01711223344",
        designation: "Order Executive",
        permissions: ["orders.read", "products.read"],
      },
    });
    assert.equal(createEmp.status, 201, createEmp.text);
    assert.equal(createEmp.json.employee.role, "employee_admin");
    assert.equal(createEmp.json.employee.full_name, "Tanvir Ahmed");
    assert.equal(createEmp.json.employee.phone, "01711223344");
    assert.equal(createEmp.json.employee.designation, "Order Executive");
    assert.deepEqual(createEmp.json.employee.permissions.sort(), ["orders.read", "products.read"]);
    employeeId = createEmp.json.employee.id;

    // 5. Granting employees.manage via PUT permissions MUST be rejected (400)
    const tryGrantEmployees = await callApi("PUT", `/api/admin/employees/${employeeId}/permissions`, {
      cookie: mainAdminCookie,
      body: { permissions: ["orders.read", "employees.manage"] },
    });
    assert.equal(tryGrantEmployees.status, 400, "employees.manage must NEVER be grantable to employees");

    // 6. Attempt to promote employee role via PUT MUST fail with 403
    const tryPromoteRole = await callApi("PUT", `/api/admin/employees/${employeeId}`, {
      cookie: mainAdminCookie,
      body: { role: "main_admin" },
    });
    assert.equal(tryPromoteRole.status, 403, "PUT /api/admin/employees/:id must reject role escalation");

    // 7. Login as employee and verify session metadata
    const empLogin = await callApi("POST", "/api/admin/login", {
      body: { email: "staff@maxorabd.com", password: "StaffPassword#2026" },
    });
    assert.equal(empLogin.status, 200, empLogin.text);
    assert.equal(empLogin.json.role, "employee_admin");
    assert.equal(empLogin.json.full_name, "Tanvir Ahmed");
    employeeCookie = extractSessionCookie(empLogin.headers);

    const empSession = await callApi("GET", "/api/admin/session", { cookie: employeeCookie });
    assert.equal(empSession.status, 200);
    assert.equal(empSession.json.role, "employee_admin");
    assert.equal(empSession.json.full_name, "Tanvir Ahmed");
    assert.deepEqual(empSession.json.permissions.sort(), ["orders.read", "products.read"]);

    // Verify GET /api/admin/employees shows active_sessions = 1 and profile fields
    const listEmps = await callApi("GET", "/api/admin/employees", { cookie: mainAdminCookie });
    assert.equal(listEmps.status, 200);
    const listedEmp = listEmps.json.employees.find((e: any) => e.id === employeeId);
    assert.ok(listedEmp);
    assert.equal(listedEmp.full_name, "Tanvir Ahmed");
    assert.equal(listedEmp.active_sessions, 1);

    // 8. Granular Backend API Permission Enforcement Matrix (currently has orders.read + products.read)
    assert.equal((await callApi("GET", "/api/admin/orders", { cookie: employeeCookie })).status, 200);
    assert.equal((await callApi("GET", "/api/admin/products", { cookie: employeeCookie })).status, 200);
    assert.equal((await callApi("GET", "/api/admin/dashboard", { cookie: employeeCookie })).status, 403);
    assert.equal((await callApi("GET", "/api/admin/traffic/live", { cookie: employeeCookie })).status, 403);
    assert.equal((await callApi("GET", "/api/admin/customers", { cookie: employeeCookie })).status, 403);
    assert.equal((await callApi("GET", "/api/admin/settings", { cookie: employeeCookie })).status, 403);
    assert.equal(
      (await callApi("PUT", "/api/admin/settings", { cookie: employeeCookie, body: { delivery_inside_dhaka: 0 } })).status,
      403
    );
    assert.equal(
      (await callApi("POST", "/api/admin/products", { cookie: employeeCookie, body: { name: "Blocked", selling_price: 100, stock: 1 } })).status,
      403
    );
    assert.equal(
      (await callApi("PUT", `/api/admin/products/${createdProductId}`, { cookie: employeeCookie, body: { stock: 999 } })).status,
      403
    );
    assert.equal(
      (await callApi("DELETE", `/api/admin/products/${createdProductId}`, { cookie: employeeCookie })).status,
      403
    );
    assert.equal(
      (await callApi("POST", "/api/admin/categories", { cookie: employeeCookie, body: { id: "c-blocked", name: "Blocked" } })).status,
      403
    );

    // 9. Privilege Escalation Block: Employee CANNOT list/create/edit employees, grant own permissions, or read audit logs
    assert.equal((await callApi("GET", "/api/admin/employees", { cookie: employeeCookie })).status, 403);
    assert.equal((await callApi("GET", "/api/admin/audit-logs", { cookie: employeeCookie })).status, 403);
    assert.equal(
      (await callApi("PUT", `/api/admin/employees/${employeeId}/permissions`, {
        cookie: employeeCookie,
        body: { permissions: ["orders.read", "settings.manage"] },
      })).status,
      403,
      "Employee must NOT be able to grant own permissions"
    );
    assert.equal(
      (await callApi("POST", "/api/admin/employees", {
        cookie: employeeCookie,
        body: { email: "rogue@maxorabd.com", password: "RoguePassword#123", role: "main_admin" },
      })).status,
      403,
      "Employee must NOT be able to create admin/employee accounts"
    );

    // 10. Update permissions dynamically -> backend enforces newly granted & revoked permissions immediately
    const updatePerms = await callApi("PUT", `/api/admin/employees/${employeeId}/permissions`, {
      cookie: mainAdminCookie,
      body: { permissions: ["dashboard.read", "traffic.read", "customers.read", "reports.read", "taxonomy.manage"] },
    });
    assert.equal(updatePerms.status, 200, updatePerms.text);

    assert.equal((await callApi("GET", "/api/admin/dashboard", { cookie: employeeCookie })).status, 200);
    assert.equal((await callApi("GET", "/api/admin/traffic/live", { cookie: employeeCookie })).status, 200);
    assert.equal((await callApi("GET", "/api/admin/customers", { cookie: employeeCookie })).status, 200);
    assert.equal((await callApi("GET", "/api/admin/orders", { cookie: employeeCookie })).status, 200, "reports.read allows reading orders for analytics");
    assert.equal((await callApi("GET", "/api/admin/products", { cookie: employeeCookie })).status, 403, "Revoked products.read must immediately deny access");

    // 11. Edit Employee Info (full_name, phone, designation, email) & duplicate email conflict check
    const dupEmailEdit = await callApi("PUT", `/api/admin/employees/${employeeId}`, {
      cookie: mainAdminCookie,
      body: { email: "owner@maxorabd.com" },
    });
    assert.equal(dupEmailEdit.status, 409, "Editing employee email to an existing email must fail with 409");

    const editInfo = await callApi("PUT", `/api/admin/employees/${employeeId}`, {
      cookie: mainAdminCookie,
      body: {
        full_name: "Tanvir Hossain",
        phone: "01899887766",
        designation: "Senior Operations Lead",
        email: "tanvir.ops@maxorabd.com",
      },
    });
    assert.equal(editInfo.status, 200, editInfo.text);
    assert.equal(editInfo.json.employee.full_name, "Tanvir Hossain");
    assert.equal(editInfo.json.employee.email, "tanvir.ops@maxorabd.com");
    assert.equal(editInfo.json.sessionsRevoked, true, "Changing login email must revoke existing active sessions");

    // Old session must be revoked after email change
    assert.equal((await callApi("GET", "/api/admin/dashboard", { cookie: employeeCookie })).status, 401);

    // Re-login with updated email
    const empLoginUpdated = await callApi("POST", "/api/admin/login", {
      body: { email: "tanvir.ops@maxorabd.com", password: "StaffPassword#2026" },
    });
    assert.equal(empLoginUpdated.status, 200, empLoginUpdated.text);
    const activeEmpCookie = extractSessionCookie(empLoginUpdated.headers);

    // 12. Disable Employee -> existing active session IMMEDIATELY fails (401) & disabled account CANNOT log in (401)
    const disableRes = await callApi("PUT", `/api/admin/employees/${employeeId}`, {
      cookie: mainAdminCookie,
      body: { is_active: false },
    });
    assert.equal(disableRes.status, 200, disableRes.text);
    assert.equal(disableRes.json.sessionsRevoked, true);

    assert.equal(
      (await callApi("GET", "/api/admin/session", { cookie: activeEmpCookie })).status,
      401,
      "Disabling employee must immediately invalidate active session"
    );
    assert.equal(
      (await callApi("GET", "/api/admin/dashboard", { cookie: activeEmpCookie })).status,
      401,
      "Disabled employee must NOT reuse existing session on protected APIs"
    );
    const disabledLogin = await callApi("POST", "/api/admin/login", {
      body: { email: "tanvir.ops@maxorabd.com", password: "StaffPassword#2026" },
    });
    assert.equal(disabledLogin.status, 401, "Disabled employee must NOT be able to log in");

    // 13. Re-enable Employee -> can log in again
    const enableRes = await callApi("PUT", `/api/admin/employees/${employeeId}`, {
      cookie: mainAdminCookie,
      body: { is_active: true },
    });
    assert.equal(enableRes.status, 200, enableRes.text);

    const empLoginReEnabled = await callApi("POST", "/api/admin/login", {
      body: { email: "tanvir.ops@maxorabd.com", password: "StaffPassword#2026" },
    });
    assert.equal(empLoginReEnabled.status, 200, empLoginReEnabled.text);
    const reEnabledCookie = extractSessionCookie(empLoginReEnabled.headers);

    // 14. Explicit Session Revocation endpoint
    const revokeRes = await callApi("POST", `/api/admin/employees/${employeeId}/revoke-sessions`, {
      cookie: mainAdminCookie,
    });
    assert.equal(revokeRes.status, 200, revokeRes.text);
    assert.equal(
      (await callApi("GET", "/api/admin/session", { cookie: reEnabledCookie })).status,
      401,
      "Revoke sessions must immediately invalidate active employee sessions"
    );

    // 15. Employee self password change -> revokes session, rejects old password, accepts new password
    const empLoginBeforeSelfChange = await callApi("POST", "/api/admin/login", {
      body: { email: "tanvir.ops@maxorabd.com", password: "StaffPassword#2026" },
    });
    assert.equal(empLoginBeforeSelfChange.status, 200);
    const selfChangeCookie = extractSessionCookie(empLoginBeforeSelfChange.headers);

    const selfPwdChange = await callApi("POST", "/api/admin/change-password", {
      cookie: selfChangeCookie,
      body: {
        currentPassword: "StaffPassword#2026",
        newPassword: "EmployeeSelfNew#2026",
      },
    });
    assert.equal(selfPwdChange.status, 200, selfPwdChange.text);
    assert.equal(
      (await callApi("GET", "/api/admin/session", { cookie: selfChangeCookie })).status,
      401,
      "Self password change must immediately revoke active session"
    );
    assert.equal(
      (await callApi("POST", "/api/admin/login", {
        body: { email: "tanvir.ops@maxorabd.com", password: "StaffPassword#2026" },
      })).status,
      401,
      "Old password must be rejected after self password change"
    );

    // Login with self-changed password
    const empLoginAfterSelf = await callApi("POST", "/api/admin/login", {
      body: { email: "tanvir.ops@maxorabd.com", password: "EmployeeSelfNew#2026" },
    });
    assert.equal(empLoginAfterSelf.status, 200, empLoginAfterSelf.text);
    const cookieBeforeAdminReset = extractSessionCookie(empLoginAfterSelf.headers);

    // 16. Main Admin password reset -> existing employee session MUST be revoked!
    const pwdReset = await callApi("PUT", `/api/admin/employees/${employeeId}`, {
      cookie: mainAdminCookie,
      body: { password: "AdminResetPass#2026" },
    });
    assert.equal(pwdReset.status, 200, pwdReset.text);
    assert.equal(
      (await callApi("GET", "/api/admin/dashboard", { cookie: cookieBeforeAdminReset })).status,
      401,
      "Admin password reset must immediately revoke existing employee session"
    );

    // 17. Re-login with admin-reset password and test logout revocation
    const empLogin2 = await callApi("POST", "/api/admin/login", {
      body: { email: "tanvir.ops@maxorabd.com", password: "AdminResetPass#2026" },
    });
    assert.equal(empLogin2.status, 200);
    const empCookie2 = extractSessionCookie(empLogin2.headers);

    const logoutRes = await callApi("POST", "/api/admin/logout", { cookie: empCookie2 });
    assert.equal(logoutRes.status, 200);
    const afterLogout = await callApi("GET", "/api/admin/dashboard", { cookie: empCookie2 });
    assert.equal(afterLogout.status, 401, "Logged-out session must immediately fail with 401");

    // 18. Verify GET /api/admin/employees/:id, GET /:id/permissions, PATCH /:id, POST /:id/disable & /:id/enable, Main Admin isolation & Origin enforcement
    const mainAdminRow = db.sqlite.prepare("SELECT id FROM admin_users WHERE role = 'main_admin' LIMIT 1").get() as { id: string };
    assert.equal(
      (await callApi("GET", `/api/admin/employees/${mainAdminRow.id}`, { cookie: mainAdminCookie })).status,
      404,
      "Main Admin account must NOT be exposed or targetable via /api/admin/employees/:id"
    );
    assert.equal(
      (await callApi("GET", "/api/admin/employees/non-existent-id", { cookie: mainAdminCookie })).status,
      404
    );

    const getOneEmp = await callApi("GET", `/api/admin/employees/${employeeId}`, { cookie: mainAdminCookie });
    assert.equal(getOneEmp.status, 200, getOneEmp.text);
    assert.equal(getOneEmp.json.employee.id, employeeId);
    assert.equal(getOneEmp.json.employee.email, "tanvir.ops@maxorabd.com");
    assert.equal(getOneEmp.json.employee.full_name, "Tanvir Hossain");
    assert.ok(Array.isArray(getOneEmp.json.employee.permissions));

    const getEmpPerms = await callApi("GET", `/api/admin/employees/${employeeId}/permissions`, { cookie: mainAdminCookie });
    assert.equal(getEmpPerms.status, 200, getEmpPerms.text);
    assert.ok(getEmpPerms.json.permissions.includes("dashboard.read"));

    const patchEmp = await callApi("PATCH", `/api/admin/employees/${employeeId}`, {
      cookie: mainAdminCookie,
      body: { designation: "Head of Operations" },
    });
    assert.equal(patchEmp.status, 200, patchEmp.text);
    assert.equal(patchEmp.json.employee.designation, "Head of Operations");

    // Mutating employee route without valid Origin must be rejected (403)
    const missingOriginMutation = await callApi("POST", `/api/admin/employees/${employeeId}/disable`, {
      cookie: mainAdminCookie,
      origin: null,
    });
    assert.equal(missingOriginMutation.status, 403, "Mutating employee endpoint must require valid Origin");

    // Dedicated POST /:id/disable immediately revokes active session & blocks login; POST /:id/enable restores login
    const empLoginForDisable = await callApi("POST", "/api/admin/login", {
      body: { email: "tanvir.ops@maxorabd.com", password: "AdminResetPass#2026" },
    });
    assert.equal(empLoginForDisable.status, 200);
    const cookieBeforeDedicatedDisable = extractSessionCookie(empLoginForDisable.headers);

    const dedicatedDisable = await callApi("POST", `/api/admin/employees/${employeeId}/disable`, {
      cookie: mainAdminCookie,
    });
    assert.equal(dedicatedDisable.status, 200, dedicatedDisable.text);
    assert.equal(dedicatedDisable.json.sessionsRevoked, true);
    assert.equal(dedicatedDisable.json.employee.is_active, 0);
    assert.equal(
      (await callApi("GET", "/api/admin/session", { cookie: cookieBeforeDedicatedDisable })).status,
      401,
      "POST /:id/disable must immediately revoke active employee session"
    );
    assert.equal(
      (await callApi("POST", "/api/admin/login", {
        body: { email: "tanvir.ops@maxorabd.com", password: "AdminResetPass#2026" },
      })).status,
      401,
      "Disabled employee must not log in after POST /:id/disable"
    );

    const dedicatedEnable = await callApi("POST", `/api/admin/employees/${employeeId}/enable`, {
      cookie: mainAdminCookie,
    });
    assert.equal(dedicatedEnable.status, 200, dedicatedEnable.text);
    assert.equal(dedicatedEnable.json.employee.is_active, 1);
    assert.equal(
      (await callApi("POST", "/api/admin/login", {
        body: { email: "tanvir.ops@maxorabd.com", password: "AdminResetPass#2026" },
      })).status,
      200,
      "Re-enabled employee must log in after POST /:id/enable"
    );

    // 19. Verify audit logs recorded ALL security & employee lifecycle events via /api/admin/audit-logs
    const auditRes = await callApi("GET", "/api/admin/audit-logs", { cookie: mainAdminCookie });
    assert.equal(auditRes.status, 200);
    const actions = new Set((auditRes.json.logs || []).map((a: any) => a.action));
    assert.ok(actions.has("admin.bootstrapped"), "Audit log must capture admin.bootstrapped");
    assert.ok(actions.has("admin.login"), "Audit log must capture admin.login");
    assert.ok(actions.has("admin.logout"), "Audit log must capture admin.logout");
    assert.ok(actions.has("admin.password_changed"), "Audit log must capture admin.password_changed");
    assert.ok(actions.has("employee.created"), "Audit log must capture employee.created");
    assert.ok(actions.has("employee.updated"), "Audit log must capture employee.updated");
    assert.ok(actions.has("employee.permissions_updated"), "Audit log must capture employee.permissions_updated");
    assert.ok(actions.has("employee.disabled"), "Audit log must capture employee.disabled");
    assert.ok(actions.has("employee.enabled"), "Audit log must capture employee.enabled");
    assert.ok(actions.has("employee.password_reset"), "Audit log must capture employee.password_reset");
    assert.ok(actions.has("employee.sessions_revoked"), "Audit log must capture employee.sessions_revoked");
    assert.ok(actions.has("settings.updated"), "Audit log must capture settings.updated");
  });

  // TEST 12c: Zero-Downtime Pre-0009/0010 Schema Compatibility (Migrations 0001-0008 ONLY)
  await runTest("12c. Zero-Downtime Legacy D1 Schema Compatibility (Migrations 0001-0008 without 0009/0010)", async () => {
    const legacyDb = new LocalD1Database();
    for (const file of migrationFiles.filter((f) => !f.startsWith("0009_") && !f.startsWith("0010_"))) {
      legacyDb.execSqlFile(path.join(migrationsDir, file));
    }

    const legacyEnv: any = {
      ...env,
      DB: legacyDb,
    };

    const callLegacyApi = async (
      method: string,
      pathname: string,
      options?: { body?: unknown; cookie?: string }
    ) => {
      const headers = new Headers({ Origin: "https://admin.maxorabd.com" });
      if (options?.body !== undefined) headers.set("Content-Type", "application/json");
      if (options?.cookie) headers.set("Cookie", options.cookie);
      const req = new Request(`https://api.maxorabd.com${pathname}`, {
        method,
        headers,
        body: options?.body !== undefined ? JSON.stringify(options.body) : undefined,
      });
      const res = await worker.fetch(req, legacyEnv);
      const text = await res.text();
      return { status: res.status, json: text ? JSON.parse(text) : null, text, headers: res.headers };
    };

    const boot = await callLegacyApi("POST", "/api/admin/bootstrap", {
      body: {
        email: "owner@maxorabd.com",
        password: "LegacyMainPassword#2026",
        bootstrapSecret: "test-bootstrap-secret-999",
      },
    });
    assert.equal(boot.status, 201, boot.text);

    const login = await callLegacyApi("POST", "/api/admin/login", {
      body: { email: "owner@maxorabd.com", password: "LegacyMainPassword#2026" },
    });
    assert.equal(login.status, 200, login.text);
    const legacyMainCookie = extractSessionCookie(login.headers);

    const sess = await callLegacyApi("GET", "/api/admin/session", { cookie: legacyMainCookie });
    assert.equal(sess.status, 200, sess.text);
    assert.equal(sess.json.role, "main_admin");

    const createEmp = await callLegacyApi("POST", "/api/admin/employees", {
      cookie: legacyMainCookie,
      body: {
        email: "legacy.staff@maxorabd.com",
        password: "LegacyStaffPass#2026",
        full_name: "Should Gracefully Ignore",
        permissions: ["orders.read"],
      },
    });
    assert.equal(createEmp.status, 201, createEmp.text);
    const legacyEmpId = createEmp.json.employee.id;

    const list = await callLegacyApi("GET", "/api/admin/employees", { cookie: legacyMainCookie });
    assert.equal(list.status, 200, list.text);
    assert.equal(list.json.employees.length, 1);

    const empLogin = await callLegacyApi("POST", "/api/admin/login", {
      body: { email: "legacy.staff@maxorabd.com", password: "LegacyStaffPass#2026" },
    });
    assert.equal(empLogin.status, 200, empLogin.text);
    const legacyEmpCookie = extractSessionCookie(empLogin.headers);

    assert.equal((await callLegacyApi("GET", "/api/admin/orders", { cookie: legacyEmpCookie })).status, 200);
    assert.equal((await callLegacyApi("GET", "/api/admin/products", { cookie: legacyEmpCookie })).status, 403);

    const disable = await callLegacyApi("POST", `/api/admin/employees/${legacyEmpId}/disable`, {
      cookie: legacyMainCookie,
    });
    assert.equal(disable.status, 200, disable.text);
    assert.equal((await callLegacyApi("GET", "/api/admin/session", { cookie: legacyEmpCookie })).status, 401);

    // Pre-0010 DB without reviews table must gracefully return empty list
    const legacyReviews = await callLegacyApi("GET", "/api/reviews?product_id=any-prod");
    assert.equal(legacyReviews.status, 200, legacyReviews.text);
    assert.deepEqual(legacyReviews.json.reviews, []);
  });

  // TEST 11: Product Soft Delete & Tombstone Exclusion from Public & Admin
  await runTest("11. Product Soft Delete, Tombstone & Stale Prevention", async () => {
    const vBefore = (await callApi("GET", "/api/catalog/version")).json.version;

    const delRes = await callApi("DELETE", `/api/admin/products/${createdProductId}`, {
      cookie: mainAdminCookie,
    });
    assert.equal(delRes.status, 200, delRes.text);
    assert.equal(delRes.json.deleted, true);

    const tombstone = db.sqlite.prepare("SELECT product_id FROM deleted_products WHERE product_id = ?").get(createdProductId);
    assert.ok(tombstone, "deleted_products tombstone must exist");

    const pubList = await callApi("GET", "/api/products");
    assert.equal(
      pubList.json.products.some((p: any) => p.id === createdProductId),
      false,
      "Soft-deleted product must NOT appear in public /api/products"
    );

    const adminList = await callApi("GET", "/api/admin/products", { cookie: mainAdminCookie });
    assert.equal(
      adminList.json.products.some((p: any) => p.id === createdProductId),
      false,
      "Soft-deleted product must NOT appear in admin /api/admin/products"
    );

    const slugRes = await callApi("GET", `/api/products/${createdProductSlug}`);
    assert.equal(slugRes.status, 404, "Direct slug lookup of deleted product must return 404");

    const vAfter = (await callApi("GET", "/api/catalog/version")).json.version;
    assert.ok(vAfter > vBefore, "catalog_meta version must increment on product delete");
  });

  // TEST 16 & 17: Taxonomy CRUD, R2 Upload/Serve, SEO Feeds, Order Tracking & Bengali UTF-8 Round-Trip
  await runTest("16 & 17. Taxonomy, R2 Media, SEO Feeds, Order Tracking & Bengali UTF-8 Round-Trip", async () => {
    // Bengali Category
    const bnCatName = "ইলেকট্রনিক্স ও গ্যাজেট";
    const catRes = await callApi("POST", "/api/admin/categories", {
      cookie: mainAdminCookie,
      body: { id: "cat-bn-1", name: bnCatName, slug: "electronics-gadget", active: 1 },
    });
    assert.equal(catRes.status, 200, catRes.text);
    const pubCats = await callApi("GET", "/api/categories");
    assert.ok(pubCats.json.categories.some((c: any) => c.name === bnCatName), "Bengali category must round-trip cleanly");

    // Brand CRUD
    const brandRes = await callApi("POST", "/api/admin/brands", {
      cookie: mainAdminCookie,
      body: { id: "brand-maxora", name: "Maxora", slug: "maxora", active: 1 },
    });
    assert.equal(brandRes.status, 200);

    // R2 Media Upload & Serve
    const tinyPngBase64 = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
    const upRes = await callApi("POST", "/api/upload-image", {
      cookie: mainAdminCookie,
      body: { data_url: tinyPngBase64, filename: "bn-watch.png", product_id: "bn-prod" },
    });
    assert.equal(upRes.status, 201, upRes.text);
    assert.ok(upRes.json.url.startsWith("/api/product-image/"));

    const serveRes = await callApi("GET", upRes.json.url);
    assert.equal(serveRes.status, 200);
    assert.equal(serveRes.headers.get("content-type"), "image/png");

    // Bengali Product Add & SEO Feeds
    const bnProductName = "ম্যাক্সোরা প্রিমিয়াম স্মার্ট ওয়াচ (বাংলা এডিশন)";
    const bnProdRes = await callApi("POST", "/api/admin/products", {
      cookie: mainAdminCookie,
      body: {
        name: bnProductName,
        slug: "maxora-premium-smart-watch-bn",
        sku: "MX-BN-001",
        category: bnCatName,
        brand: "Maxora",
        buying_price: 1200,
        selling_price: 2000,
        discount: 250,
        stock: 10,
        active: 1,
        images: [upRes.json.url],
        description: "১ বছরের অফিসিয়াল ওয়ারেন্টি সহ আসল স্মার্ট ওয়াচ।",
        seo_title: "ম্যাক্সোরা স্মার্ট ওয়াচ দাম বাংলাদেশ",
        meta_description: "সারা বাংলাদেশে ক্যাশ অন ডেলিভারিতে অর্ডার করুন।",
      },
    });
    assert.equal(bnProdRes.status, 201, bnProdRes.text);
    const bnProdId = bnProdRes.json.product.id;

    // Bengali Customer Order & Public Order Tracking
    const bnOrderRes = await callApi("POST", "/api/orders", {
      body: {
        id: "ord-bn-001",
        customer_name: "মোঃ সাকিবুল ইসলাম",
        phone: "01712345678",
        address: "বাড়ি ১৫, রোড ৭, মিরপুর ১০, ঢাকা",
        delivery_area: "inside_dhaka",
        items: [{ product_id: bnProdId, quantity: 1 }],
      },
    });
    assert.equal(bnOrderRes.status, 201, bnOrderRes.text);
    assert.equal(bnOrderRes.json.order.customer_name, "মোঃ সাকিবুল ইসলাম");
    assert.equal(bnOrderRes.json.order.address, "বাড়ি ১৫, রোড ৭, মিরপুর ১০, ঢাকা");

    const trackRes = await callApi("GET", `/api/orders/track/${bnOrderRes.json.order.order_number}`);
    assert.equal(trackRes.status, 200);
    assert.equal(trackRes.json.order.customer_name, "মোঃ সাকিবুল ইসলাম");

    // Google Merchant Center Feed XML & Sitemap XML
    const feedRes = await callApi("GET", "/api/google-shopping-feed");
    assert.equal(feedRes.status, 200);
    assert.ok(feedRes.headers.get("content-type")?.includes("xml"));
    assert.ok(feedRes.text.includes("maxora-premium-smart-watch-bn"), "Feed must include active product slug");
    assert.ok(feedRes.text.includes("1750.00 BDT"), "Feed must include BDT sale price");
    assert.equal(feedRes.text.includes(createdProductSlug), false, "Feed must exclude soft-deleted product");

    const sitemapRes = await callApi("GET", "/api/sitemap");
    assert.equal(sitemapRes.status, 200);
    assert.ok(sitemapRes.text.includes("https://maxorabd.com/product/maxora-premium-smart-watch-bn"));
    assert.equal(sitemapRes.text.includes(createdProductSlug), false, "Sitemap must exclude soft-deleted product");

    // Payment config Bengali labels
    const payCfg = await callApi("GET", "/api/payment/config");
    assert.equal(payCfg.status, 200);
    assert.ok(payCfg.json.methods[0].name_bn.includes("ক্যাশ অন ডেলিভারি"));
  });

  // TEST 18: Reviews API, About Us CMS & R2 CEO Upload, UddoktaPay SSRF Guards & Revalidate
  await runTest("18. Reviews D1 API, About Us CMS & R2 Upload, Payment SSRF Guards & Revalidate", async () => {
    // Re-login as employee (who lacks settings.manage) to verify RBAC enforcement on new admin routes
    const empLoginNew = await callApi("POST", "/api/admin/login", {
      body: { email: "tanvir.ops@maxorabd.com", password: "AdminResetPass#2026" },
    });
    assert.equal(empLoginNew.status, 200, empLoginNew.text);
    const nonSettingsEmpCookie = extractSessionCookie(empLoginNew.headers);

    // 1. Reviews API: reject invalid rating, store Bengali review, read back
    const badReview = await callApi("POST", "/api/reviews", {
      body: { product_id: "prod-rev-1", user_name: "রহিম", rating: 7, comment: "অসাধারণ!" },
    });
    assert.equal(badReview.status, 400, "Rating outside 1-5 must be rejected");

    const addReviewRes = await callApi("POST", "/api/reviews", {
      body: {
        product_id: "prod-rev-1",
        user_name: "মোঃ করিম উদ্দিন",
        rating: 5,
        comment: "খুবই ভালো মানের পণ্য এবং দ্রুত ডেলিভারি পেয়েছি।",
        verified_purchase: true,
      },
    });
    assert.equal(addReviewRes.status, 201, addReviewRes.text);
    assert.equal(addReviewRes.json.review.user_name, "মোঃ করিম উদ্দিন");

    const listReviewsRes = await callApi("GET", "/api/reviews?product_id=prod-rev-1");
    assert.equal(listReviewsRes.status, 200, listReviewsRes.text);
    assert.equal(listReviewsRes.json.reviews.length, 1);
    assert.equal(listReviewsRes.json.reviews[0].comment, "খুবই ভালো মানের পণ্য এবং দ্রুত ডেলিভারি পেয়েছি।");

    // 2. About Us CMS: public read, auth/RBAC enforcement on write, save & audit log
    const aboutBefore = await callApi("GET", "/api/about");
    assert.equal(aboutBefore.status, 200);
    assert.equal(aboutBefore.json.data, null);

    assert.equal(
      (await callApi("PUT", "/api/admin/about", { body: { title: "Unauth" } })).status,
      401,
      "Unauthenticated PUT /api/admin/about must return 401"
    );
    assert.equal(
      (await callApi("PUT", "/api/admin/about", { cookie: nonSettingsEmpCookie, body: { title: "No Perm" } })).status,
      403,
      "Employee without settings.manage must get 403 on PUT /api/admin/about"
    );

    const saveAbout = await callApi("PUT", "/api/admin/about", {
      cookie: mainAdminCookie,
      body: {
        title: "আমাদের সম্পর্কে - ম্যাক্সোরা শপ বিডি",
        subtitle: "সারা বাংলাদেশে বিশ্বস্ত অনলাইন শপিং",
        ceo_name: "Lutas Biswas",
        contact_info: { phone: "01635451746", email: "support@maxorabd.com" },
      },
    });
    assert.equal(saveAbout.status, 200, saveAbout.text);
    assert.equal(saveAbout.json.data.title, "আমাদের সম্পর্কে - ম্যাক্সোরা শপ বিডি");

    const aboutAfter = await callApi("GET", "/api/about");
    assert.equal(aboutAfter.status, 200);
    assert.equal(aboutAfter.json.data.title, "আমাদের সম্পর্কে - ম্যাক্সোরা শপ বিডি");

    const auditAfterAbout = await callApi("GET", "/api/admin/audit-logs", { cookie: mainAdminCookie });
    assert.ok(
      (auditAfterAbout.json.logs || []).some((l: any) => l.action === "about.updated"),
      "Audit log must record about.updated"
    );

    // 3. CEO R2 Image Upload
    const tinyPngBase64 = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
    assert.equal(
      (await callApi("POST", "/api/admin/about/upload-ceo", {
        cookie: nonSettingsEmpCookie,
        body: { data_url: tinyPngBase64, filename: "ceo.png" },
      })).status,
      403,
      "Employee without settings.manage must get 403 on CEO upload"
    );

    const ceoUpload = await callApi("POST", "/api/admin/about/upload-ceo", {
      cookie: mainAdminCookie,
      body: { data_url: tinyPngBase64, filename: "ceo-photo.png" },
    });
    assert.equal(ceoUpload.status, 201, ceoUpload.text);
    assert.ok(ceoUpload.json.url.startsWith("/api/product-image/"));
    const serveCeo = await callApi("GET", ceoUpload.json.url);
    assert.equal(serveCeo.status, 200);
    assert.equal(serveCeo.headers.get("content-type"), "image/png");

    // 4. Payment endpoints & SSRF URL guards
    assert.equal(
      (await callApi("POST", "/api/admin/payment/test-connection", {
        cookie: nonSettingsEmpCookie,
        body: { api_key: "key", base_url: "https://sandbox.uddoktapay.com/api/checkout-v2" },
      })).status,
      403,
      "Employee without settings.manage must get 403 on payment test-connection"
    );

    const ssrfLoopback = await callApi("POST", "/api/admin/payment/test-connection", {
      cookie: mainAdminCookie,
      body: { api_key: "key", base_url: "https://127.0.0.1/api/checkout-v2" },
    });
    assert.equal(ssrfLoopback.status, 400, "SSRF loopback URL must be blocked with 400");

    const ssrfHttp = await callApi("POST", "/api/admin/payment/test-connection", {
      cookie: mainAdminCookie,
      body: { api_key: "key", base_url: "http://pay.uddoktapay.com/api/checkout-v2" },
    });
    assert.equal(ssrfHttp.status, 400, "Insecure non-HTTPS gateway URL must be rejected with 400");

    const initMissingOrder = await callApi("POST", "/api/payment/uddoktapay/initiate", {
      body: { order_id: "non-existent-order" },
    });
    assert.equal(initMissingOrder.status, 404, "Initiating payment for non-existent order must return 404");

    const initDisabledGateway = await callApi("POST", "/api/payment/uddoktapay/initiate", {
      body: { order_id: "ord-bn-001" },
    });
    assert.equal(initDisabledGateway.status, 503, "Disabled UddoktaPay gateway must return 503");

    // 5. Revalidate endpoint
    assert.equal((await callApi("POST", "/api/revalidate")).status, 401);
    const vBeforeReval = (await callApi("GET", "/api/catalog/version")).json.version;
    const revalRes = await callApi("POST", "/api/revalidate", { cookie: mainAdminCookie });
    assert.equal(revalRes.status, 200, revalRes.text);
    const vAfterReval = (await callApi("GET", "/api/catalog/version")).json.version;
    assert.ok(vAfterReval > vBeforeReval, "POST /api/revalidate must bump catalog_meta version");
  });

  // TEST 19: Branded Product-Name Image URLs (https://maxorabd.com/<product-name>.<ext>)
  await runTest("19. Branded Product-Name Image URLs (https://maxorabd.com/<product-slug>.<ext>)", async () => {
    const tinyPngBase64 = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

    // 1. Main product image upload with product_name -> https://maxorabd.com/himalaya-anti-hair-fall-shampoo-375ml.png
    const mainUpload = await callApi("POST", "/api/upload-image", {
      cookie: mainAdminCookie,
      body: {
        data_url: tinyPngBase64,
        product_id: "prod-himalaya-1",
        product_name: "Himalaya Anti-Hair Fall Shampoo 375ml",
      },
    });
    assert.equal(mainUpload.status, 201, mainUpload.text);
    assert.equal(mainUpload.json.url, "https://maxorabd.com/himalaya-anti-hair-fall-shampoo-375ml.png");
    assert.equal(mainUpload.json.key, "himalaya-anti-hair-fall-shampoo-375ml.png");

    // 2. Serve branded URL directly from Worker root route
    const serveDirect = await callApi("GET", "/himalaya-anti-hair-fall-shampoo-375ml.png");
    assert.equal(serveDirect.status, 200);
    assert.equal(serveDirect.headers.get("content-type"), "image/png");
    assert.ok(serveDirect.headers.get("cache-control")?.includes("immutable"));

    // 3. Gallery image (index 2) -> https://maxorabd.com/himalaya-anti-hair-fall-shampoo-375ml-2.png
    const galleryUpload = await callApi("POST", "/api/upload-image", {
      cookie: mainAdminCookie,
      body: {
        data_url: tinyPngBase64,
        product_id: "prod-himalaya-1",
        product_name: "Himalaya Anti-Hair Fall Shampoo 375ml",
        gallery_index: 2,
      },
    });
    assert.equal(galleryUpload.status, 201, galleryUpload.text);
    assert.equal(galleryUpload.json.url, "https://maxorabd.com/himalaya-anti-hair-fall-shampoo-375ml-2.png");

    // 4. Color variant image -> https://maxorabd.com/himalaya-anti-hair-fall-shampoo-375ml-matte-black.png
    const colorUpload = await callApi("POST", "/api/upload-image", {
      cookie: mainAdminCookie,
      body: {
        data_url: tinyPngBase64,
        product_id: "prod-himalaya-1",
        product_name: "Himalaya Anti-Hair Fall Shampoo 375ml",
        variant_label: "Matte Black",
      },
    });
    assert.equal(colorUpload.status, 201, colorUpload.text);
    assert.equal(colorUpload.json.url, "https://maxorabd.com/himalaya-anti-hair-fall-shampoo-375ml-matte-black.png");

    // 5. Duplicate main upload appends 4-char cache-busting suffix instead of colliding
    const dupUpload = await callApi("POST", "/api/upload-image", {
      cookie: mainAdminCookie,
      body: {
        data_url: tinyPngBase64,
        product_id: "prod-himalaya-1",
        product_name: "Himalaya Anti-Hair Fall Shampoo 375ml",
      },
    });
    assert.equal(dupUpload.status, 201, dupUpload.text);
    assert.match(
      dupUpload.json.url,
      /^https:\/\/maxorabd\.com\/himalaya-anti-hair-fall-shampoo-375ml-[a-f0-9]{4}\.png$/
    );

    // 6. Existing D1 product (slug: maxora-premium-smart-watch-bn) dynamically serves its R2 image at /<slug>.png
    const dynamicSlugServe = await callApi("GET", "/maxora-premium-smart-watch-bn.png");
    assert.equal(dynamicSlugServe.status, 200);
    assert.equal(dynamicSlugServe.headers.get("content-type"), "image/png");
  });

  // TEST 15: Database Write Failure Handling (NEVER fake success!)
  await runTest("15. Database Write Failure Handling (Zero False-Positive Successes)", async () => {
    db.failNextWrite = true;
    try {
      const failSettings = await callApi("PUT", "/api/admin/settings", {
        cookie: mainAdminCookie,
        body: { delivery_inside_dhaka: 999 },
      });
      assert.ok(failSettings.status >= 500, `Expected 5xx on DB write failure, got ${failSettings.status}`);
      assert.notEqual(failSettings.json?.success, true);

      const failProduct = await callApi("POST", "/api/admin/products", {
        cookie: mainAdminCookie,
        body: { name: "Should Fail", selling_price: 500, stock: 2 },
      });
      assert.ok(failProduct.status >= 500, `Expected 5xx on DB write failure, got ${failProduct.status}`);
      assert.notEqual(failProduct.json?.success, true);

      const failOrder = await callApi("POST", "/api/orders", {
        body: {
          id: "ord-db-fail-test",
          customer_name: "Fail Test",
          phone: "01700000000",
          address: "Dhaka",
          delivery_area: "inside_dhaka",
          items: [{ product_id: "mx-bn-001", quantity: 1 }],
        },
      });
      assert.ok(failOrder.status >= 400, `Expected error status on DB write failure, got ${failOrder.status}`);
      assert.notEqual(failOrder.json?.success, true);
    } finally {
      db.failNextWrite = false;
    }
  });

  console.log(`\nALL ${results.length}/${results.length} AUTOMATED BACKEND TESTS PASSED!`);
}

main().catch((err) => {
  console.error("\nTEST SUITE FAILED:", err);
  process.exit(1);
});
