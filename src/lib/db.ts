import Database from "@tauri-apps/plugin-sql";
import type {
  Category,
  Contact,
  Credential,
  CredentialType,
  Platform,
  Priority,
  Subcategory,
  Tag,
} from "./types";
import { generateId, calcPasswordStrength } from "./utils";

let _dbPromise: Promise<Database> | null = null;

export function getDb(): Promise<Database> {
  if (!_dbPromise) {
    _dbPromise = Database.load("sqlite:zpassword.db").then(async (db) => {
      await initSchema(db);
      return db;
    });
  }
  return _dbPromise;
}

async function exec(sql: string, params: unknown[] = []) {
  const db = await getDb();
  return db.execute(sql, params);
}

async function query<T>(sql: string, params: unknown[] = []): Promise<T[]> {
  const db = await getDb();
  return db.select<T[]>(sql, params);
}

async function initSchema(db: Database) {
  await db.execute(`CREATE TABLE IF NOT EXISTS platforms (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    icon TEXT,
    website TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  )`);

  await db.execute(`CREATE TABLE IF NOT EXISTS categories (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    icon TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  )`);

  await db.execute(`CREATE TABLE IF NOT EXISTS subcategories (
    id TEXT PRIMARY KEY,
    category_id TEXT NOT NULL,
    name TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now'))
  )`);

  await db.execute(`CREATE TABLE IF NOT EXISTS tags (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    color TEXT DEFAULT '#6366f1',
    created_at TEXT DEFAULT (datetime('now'))
  )`);

  await db.execute(`CREATE TABLE IF NOT EXISTS credentials (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    type TEXT NOT NULL DEFAULT 'password',
    platform_id TEXT,
    category_id TEXT,
    subcategory_id TEXT,
    username TEXT,
    email TEXT,
    phone TEXT,
    secret TEXT NOT NULL DEFAULT '',
    extra_fields TEXT DEFAULT '{}',
    url TEXT,
    notes TEXT,
    is_favorite INTEGER DEFAULT 0,
    is_archived INTEGER DEFAULT 0,
    priority TEXT DEFAULT 'medium',
    strength TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  )`);

  await db.execute(`CREATE TABLE IF NOT EXISTS credential_tags (
    credential_id TEXT NOT NULL,
    tag_id TEXT NOT NULL,
    PRIMARY KEY (credential_id, tag_id)
  )`);

  await db.execute(`CREATE TABLE IF NOT EXISTS contacts (
    id TEXT PRIMARY KEY,
    type TEXT NOT NULL,
    value TEXT NOT NULL UNIQUE,
    label TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  )`);

  await db.execute(`CREATE TABLE IF NOT EXISTS credential_contacts (
    credential_id TEXT NOT NULL,
    contact_id TEXT NOT NULL,
    PRIMARY KEY (credential_id, contact_id)
  )`);

  // Migrations for existing databases
  const migrations = [
    "ALTER TABLE credentials ADD COLUMN is_archived INTEGER DEFAULT 0",
    "ALTER TABLE credentials ADD COLUMN priority TEXT DEFAULT 'medium'",
  ];
  for (const sql of migrations) {
    try { await db.execute(sql); } catch { /* column already exists */ }
  }
}

// ─── Domain helpers ───────────────────────────────────────────────────────────

/**
 * Extract { name, rootDomain } from any URL.
 * Handles IP addresses, localhost, and regular domains.
 * e.g. "https://accounts.google.com/login" → { name: "Google", rootDomain: "google.com" }
 * e.g. "http://192.168.1.1:8080/"          → { name: "192.168.1.1", rootDomain: "192.168.1.1" }
 */
export function extractRootDomain(url: string): { name: string; rootDomain: string } | null {
  try {
    const { hostname } = new URL(url.startsWith("http") ? url : `https://${url}`);

    // IP address (v4) or localhost
    if (/^(\d{1,3}\.){3}\d{1,3}$/.test(hostname) || hostname === "localhost") {
      return { name: hostname, rootDomain: hostname };
    }

    const parts = hostname.replace(/^www\./, "").split(".");
    if (parts.length < 1) return null;
    const sld = parts[parts.length - 2] ?? parts[0]; // second-level domain
    const tld = parts[parts.length - 1];
    const rootDomain = parts.length >= 2 ? `${sld}.${tld}` : hostname;
    const name = sld.charAt(0).toUpperCase() + sld.slice(1);
    return { name, rootDomain };
  } catch {
    return null;
  }
}

/**
 * Find an existing platform whose website contains rootDomain, or create one.
 * Returns the platform id.
 */
export async function upsertPlatformByUrl(url: string): Promise<string | undefined> {
  const info = extractRootDomain(url);
  if (!info) return undefined;

  // For IPs: match by exact name; for domains: match by website LIKE or exact name
  const existing = await query<Platform>(
    "SELECT * FROM platforms WHERE name = ? COLLATE NOCASE OR website LIKE ?",
    [info.name, `%${info.rootDomain}%`]
  );
  if (existing.length > 0) return existing[0].id;

  // Create a new platform
  const id = generateId();
  const website = /^(\d{1,3}\.){3}\d{1,3}$/.test(info.rootDomain) || info.rootDomain === "localhost"
    ? `http://${info.rootDomain}`
    : `https://${info.rootDomain}`;
  await exec(
    "INSERT INTO platforms (id, name, website) VALUES (?, ?, ?)",
    [id, info.name, website]
  );
  return id;
}

/**
 * For every credential that has a URL but no platform_id, auto-assign a platform.
 * Safe to call repeatedly (idempotent).
 */
export async function syncPlatformsFromUrls(): Promise<void> {
  const rows = await query<{ id: string; url: string }>(
    "SELECT id, url FROM credentials WHERE url IS NOT NULL AND url != '' AND (platform_id IS NULL OR platform_id = '')"
  );
  for (const row of rows) {
    const platformId = await upsertPlatformByUrl(row.url);
    if (platformId) {
      await exec("UPDATE credentials SET platform_id = ? WHERE id = ?", [platformId, row.id]);
    }
  }
}

/**
 * Fix credentials that have IP-address URLs but were assigned wrong platforms.
 * Detects credentials with IP URLs, corrects their platform assignment.
 */
export async function repairIPPlatforms(): Promise<void> {
  const rows = await query<{ id: string; url: string; platform_id: string | null }>(
    "SELECT id, url, platform_id FROM credentials WHERE url IS NOT NULL AND url != ''"
  );
  for (const row of rows) {
    const info = extractRootDomain(row.url);
    if (!info) continue;
    // Only process IP/localhost entries
    if (!/^(\d{1,3}\.){3}\d{1,3}$/.test(info.rootDomain) && info.rootDomain !== "localhost") continue;

    // Check if current platform matches the IP
    if (row.platform_id) {
      const platforms = await query<Platform>("SELECT * FROM platforms WHERE id = ?", [row.platform_id]);
      if (platforms.length > 0 && platforms[0].name === info.name) continue; // already correct
    }
    // Reassign to the correct IP-based platform
    const platformId = await upsertPlatformByUrl(row.url);
    if (platformId) {
      await exec("UPDATE credentials SET platform_id = ? WHERE id = ?", [platformId, row.id]);
    }
  }
}

// ─── Platforms ───────────────────────────────────────────────────────────────

export async function getPlatforms(): Promise<Platform[]> {
  return query<Platform>("SELECT * FROM platforms ORDER BY name");
}

export async function createPlatform(name: string, website?: string, icon?: string): Promise<Platform> {
  const id = generateId();
  await exec("INSERT INTO platforms (id, name, website, icon) VALUES (?, ?, ?, ?)", [id, name, website ?? null, icon ?? null]);
  const rows = await query<Platform>("SELECT * FROM platforms WHERE id = ?", [id]);
  return rows[0];
}

export async function deletePlatform(id: string) {
  await exec("DELETE FROM platforms WHERE id = ?", [id]);
}

// ─── Categories ──────────────────────────────────────────────────────────────

export async function getCategories(): Promise<Category[]> {
  return query<Category>("SELECT * FROM categories ORDER BY name");
}

export async function createCategory(name: string, icon?: string): Promise<Category> {
  const id = generateId();
  await exec("INSERT INTO categories (id, name, icon) VALUES (?, ?, ?)", [id, name, icon ?? null]);
  const rows = await query<Category>("SELECT * FROM categories WHERE id = ?", [id]);
  return rows[0];
}

export async function deleteCategory(id: string) {
  await exec("DELETE FROM subcategories WHERE category_id = ?", [id]);
  await exec("DELETE FROM categories WHERE id = ?", [id]);
}

// ─── Subcategories ────────────────────────────────────────────────────────────

export async function getSubcategories(): Promise<Subcategory[]> {
  return query<Subcategory>("SELECT * FROM subcategories ORDER BY name");
}

export async function createSubcategory(categoryId: string, name: string): Promise<Subcategory> {
  const id = generateId();
  await exec("INSERT INTO subcategories (id, category_id, name) VALUES (?, ?, ?)", [id, categoryId, name]);
  const rows = await query<Subcategory>("SELECT * FROM subcategories WHERE id = ?", [id]);
  return rows[0];
}

export async function deleteSubcategory(id: string) {
  await exec("DELETE FROM subcategories WHERE id = ?", [id]);
}

// ─── Tags ─────────────────────────────────────────────────────────────────────

export async function getTags(): Promise<Tag[]> {
  return query<Tag>("SELECT * FROM tags ORDER BY name");
}

export async function createTag(name: string, color = "#6366f1"): Promise<Tag> {
  const id = generateId();
  await exec("INSERT INTO tags (id, name, color) VALUES (?, ?, ?)", [id, name, color]);
  const rows = await query<Tag>("SELECT * FROM tags WHERE id = ?", [id]);
  return rows[0];
}

export async function deleteTag(id: string) {
  await exec("DELETE FROM credential_tags WHERE tag_id = ?", [id]);
  await exec("DELETE FROM tags WHERE id = ?", [id]);
}

// ─── Contacts ─────────────────────────────────────────────────────────────────

export async function getContacts(): Promise<Contact[]> {
  return query<Contact>("SELECT * FROM contacts ORDER BY value");
}

export async function upsertContact(type: "phone" | "email", value: string, label?: string): Promise<Contact> {
  const existing = await query<Contact>("SELECT * FROM contacts WHERE value = ?", [value]);
  if (existing.length > 0) return existing[0];
  const id = generateId();
  await exec("INSERT INTO contacts (id, type, value, label) VALUES (?, ?, ?, ?)", [id, type, value, label ?? null]);
  const rows = await query<Contact>("SELECT * FROM contacts WHERE id = ?", [id]);
  return rows[0];
}

export async function deleteContact(id: string) {
  await exec("DELETE FROM credential_contacts WHERE contact_id = ?", [id]);
  await exec("DELETE FROM contacts WHERE id = ?", [id]);
}

// ─── Credentials ─────────────────────────────────────────────────────────────

export async function getCredentials(): Promise<Credential[]> {
  const creds = await query<Credential>("SELECT * FROM credentials ORDER BY title");
  for (const c of creds) {
    c.tags = await getCredentialTags(c.id);
    c.contacts = await getCredentialContacts(c.id);
  }
  return creds;
}

export async function getCredentialById(id: string): Promise<Credential | null> {
  const rows = await query<Credential>("SELECT * FROM credentials WHERE id = ?", [id]);
  if (!rows[0]) return null;
  const c = rows[0];
  c.tags = await getCredentialTags(c.id);
  c.contacts = await getCredentialContacts(c.id);
  return c;
}

async function getCredentialTags(credentialId: string): Promise<Tag[]> {
  return query<Tag>(
    "SELECT t.* FROM tags t JOIN credential_tags ct ON t.id = ct.tag_id WHERE ct.credential_id = ?",
    [credentialId]
  );
}

async function getCredentialContacts(credentialId: string): Promise<Contact[]> {
  return query<Contact>(
    "SELECT c.* FROM contacts c JOIN credential_contacts cc ON c.id = cc.contact_id WHERE cc.credential_id = ?",
    [credentialId]
  );
}

export interface CreateCredentialInput {
  title: string;
  type: CredentialType;
  platform_id?: string;
  category_id?: string;
  subcategory_id?: string;
  username?: string;
  email?: string;
  phone?: string;
  secret: string;
  extra_fields?: Record<string, string>;
  url?: string;
  notes?: string;
  is_favorite?: boolean;
  priority?: Priority | null;
  tag_ids?: string[];
  contact_values?: { type: "phone" | "email"; value: string }[];
}

export async function createCredential(input: CreateCredentialInput): Promise<Credential> {
  const id = generateId();
  const strength = input.type === "password" ? calcPasswordStrength(input.secret) : undefined;

  let resolvedPlatformId = input.platform_id;
  if (!resolvedPlatformId && input.url) {
    resolvedPlatformId = await upsertPlatformByUrl(input.url);
  }

  await exec(
    `INSERT INTO credentials
      (id, title, type, platform_id, category_id, subcategory_id, username, email, phone,
       secret, extra_fields, url, notes, is_favorite, is_archived, priority, strength)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`,
    [
      id,
      input.title,
      input.type,
      resolvedPlatformId ?? null,
      input.category_id ?? null,
      input.subcategory_id ?? null,
      input.username ?? null,
      input.email ?? null,
      input.phone ?? null,
      input.secret,
      JSON.stringify(input.extra_fields ?? {}),
      input.url ?? null,
      input.notes ?? null,
      input.is_favorite ? 1 : 0,
      input.priority ?? "medium",
      strength ?? null,
    ]
  );

  for (const tagId of input.tag_ids ?? []) {
    await exec("INSERT OR IGNORE INTO credential_tags (credential_id, tag_id) VALUES (?, ?)", [id, tagId]);
  }

  for (const cv of input.contact_values ?? []) {
    if (cv.value.trim()) {
      const contact = await upsertContact(cv.type, cv.value.trim());
      await exec("INSERT OR IGNORE INTO credential_contacts (credential_id, contact_id) VALUES (?, ?)", [id, contact.id]);
    }
  }

  return (await getCredentialById(id))!;
}

export async function updateCredential(id: string, input: Partial<CreateCredentialInput>): Promise<Credential> {
  const current = await getCredentialById(id);
  if (!current) throw new Error("Credential not found");

  const strength =
    input.type === "password" || (current.type === "password" && input.secret)
      ? calcPasswordStrength(input.secret ?? current.secret)
      : current.strength;

  let resolvedPlatformId =
    input.platform_id !== undefined ? (input.platform_id || null) : current.platform_id ?? null;
  if (!resolvedPlatformId) {
    const effectiveUrl = input.url !== undefined ? input.url : current.url;
    if (effectiveUrl) {
      resolvedPlatformId = (await upsertPlatformByUrl(effectiveUrl)) ?? null;
    }
  }

  await exec(
    `UPDATE credentials SET
      title = ?, type = ?, platform_id = ?, category_id = ?, subcategory_id = ?,
      username = ?, email = ?, phone = ?, secret = ?, extra_fields = ?,
      url = ?, notes = ?, is_favorite = ?, priority = ?, strength = ?,
      updated_at = datetime('now')
     WHERE id = ?`,
    [
      input.title ?? current.title,
      input.type ?? current.type,
      resolvedPlatformId,
      input.category_id !== undefined ? (input.category_id || null) : current.category_id ?? null,
      input.subcategory_id !== undefined ? (input.subcategory_id || null) : current.subcategory_id ?? null,
      input.username !== undefined ? (input.username || null) : current.username ?? null,
      input.email !== undefined ? (input.email || null) : current.email ?? null,
      input.phone !== undefined ? (input.phone || null) : current.phone ?? null,
      input.secret ?? current.secret,
      input.extra_fields ? JSON.stringify(input.extra_fields) : current.extra_fields,
      input.url !== undefined ? (input.url || null) : current.url ?? null,
      input.notes !== undefined ? (input.notes || null) : current.notes ?? null,
      input.is_favorite !== undefined ? (input.is_favorite ? 1 : 0) : current.is_favorite,
      input.priority !== undefined ? (input.priority ?? "medium") : (current.priority ?? "medium"),
      strength ?? null,
      id,
    ]
  );

  if (input.tag_ids !== undefined) {
    await exec("DELETE FROM credential_tags WHERE credential_id = ?", [id]);
    for (const tagId of input.tag_ids) {
      await exec("INSERT OR IGNORE INTO credential_tags (credential_id, tag_id) VALUES (?, ?)", [id, tagId]);
    }
  }

  if (input.contact_values !== undefined) {
    await exec("DELETE FROM credential_contacts WHERE credential_id = ?", [id]);
    for (const cv of input.contact_values) {
      if (cv.value.trim()) {
        const contact = await upsertContact(cv.type, cv.value.trim());
        await exec("INSERT OR IGNORE INTO credential_contacts (credential_id, contact_id) VALUES (?, ?)", [id, contact.id]);
      }
    }
  }

  return (await getCredentialById(id))!;
}

export async function deleteCredential(id: string) {
  await exec("DELETE FROM credential_tags WHERE credential_id = ?", [id]);
  await exec("DELETE FROM credential_contacts WHERE credential_id = ?", [id]);
  await exec("DELETE FROM credentials WHERE id = ?", [id]);
}

export async function toggleFavorite(id: string, isFavorite: boolean) {
  await exec("UPDATE credentials SET is_favorite = ? WHERE id = ?", [isFavorite ? 1 : 0, id]);
}

// ─── Batch operations ─────────────────────────────────────────────────────────

export async function batchArchive(ids: string[], archive = true): Promise<void> {
  for (const id of ids) {
    await exec(
      "UPDATE credentials SET is_archived = ?, updated_at = datetime('now') WHERE id = ?",
      [archive ? 1 : 0, id]
    );
  }
}

export async function batchSetCategory(ids: string[], categoryId: string | null): Promise<void> {
  for (const id of ids) {
    await exec(
      "UPDATE credentials SET category_id = ?, updated_at = datetime('now') WHERE id = ?",
      [categoryId, id]
    );
  }
}

export async function batchAddTags(ids: string[], tagIds: string[]): Promise<void> {
  for (const credId of ids) {
    for (const tagId of tagIds) {
      await exec(
        "INSERT OR IGNORE INTO credential_tags (credential_id, tag_id) VALUES (?, ?)",
        [credId, tagId]
      );
    }
  }
}

export async function batchSetPriority(ids: string[], priority: Priority): Promise<void> {
  for (const id of ids) {
    await exec(
      "UPDATE credentials SET priority = ?, updated_at = datetime('now') WHERE id = ?",
      [priority, id]
    );
  }
}

// ─── Maintenance ─────────────────────────────────────────────────────────────

/**
 * Delete platforms that have no credentials linked.
 * Safe to call on every startup (idempotent, fast).
 */
export async function cleanupEmptyPlatforms(): Promise<void> {
  await exec(`
    DELETE FROM platforms
    WHERE id NOT IN (
      SELECT DISTINCT platform_id FROM credentials
      WHERE platform_id IS NOT NULL AND platform_id != ''
    )
  `);
}

// ─── Other queries ────────────────────────────────────────────────────────────

export async function getCredentialsByContactId(contactId: string): Promise<Credential[]> {
  const ids = await query<{ credential_id: string }>(
    "SELECT credential_id FROM credential_contacts WHERE contact_id = ?",
    [contactId]
  );
  const creds: Credential[] = [];
  for (const { credential_id } of ids) {
    const c = await getCredentialById(credential_id);
    if (c) creds.push(c);
  }
  return creds;
}

export async function bulkImportCredentials(entries: CreateCredentialInput[]): Promise<number> {
  let count = 0;
  for (const entry of entries) {
    await createCredential(entry);
    count++;
  }
  return count;
}
