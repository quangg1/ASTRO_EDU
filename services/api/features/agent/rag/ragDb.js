/**
 * Kho RAG trên Neon Postgres (pgvector + full-text). Một bảng `rag_chunks`:
 * mỗi dòng là một đoạn (≈ 900 ký tự) của bài học / khái niệm / bách khoa / sự kiện / bài cộng đồng.
 *
 * Kết nối: RAG_DATABASE_URL (ưu tiên) hoặc NEON_DATABASE_URL — lấy từ `neon env pull` (DATABASE_URL pooled).
 */
const { Pool } = require('pg');

const EMBED_DIM = Number(process.env.RAG_EMBED_DIM || 1024);

let pool = null;
let schemaReady = null;

function ragDbUrl() {
  return String(process.env.RAG_DATABASE_URL || process.env.NEON_DATABASE_URL || '').trim();
}

function isRagDbConfigured() {
  return Boolean(ragDbUrl());
}

function getPool() {
  if (!pool) {
    const url = ragDbUrl();
    if (!url) throw new Error('RAG_DATABASE_URL chưa cấu hình');
    pool = new Pool({ connectionString: url, max: 4, idleTimeoutMillis: 30000, connectionTimeoutMillis: 8000 });
    pool.on('error', (e) => console.warn('[rag] pool error:', e.message));
  }
  return pool;
}

async function query(sql, params) {
  return getPool().query(sql, params);
}

/** Tạo extension + bảng + chỉ mục (idempotent). */
function ensureSchema() {
  if (!schemaReady) {
    schemaReady = (async () => {
      await query('CREATE EXTENSION IF NOT EXISTS vector');
      await query('CREATE EXTENSION IF NOT EXISTS unaccent');
      // unaccent() không IMMUTABLE → bọc lại để dùng trong cột sinh tự động / chỉ mục.
      await query(`
        CREATE OR REPLACE FUNCTION rag_norm(t text) RETURNS text
        LANGUAGE sql IMMUTABLE PARALLEL SAFE AS
        $$ SELECT lower(public.unaccent('public.unaccent'::regdictionary, coalesce(t, ''))) $$`);
      await query(`
        CREATE TABLE IF NOT EXISTS rag_chunks (
          id           text PRIMARY KEY,
          source_type  text NOT NULL,
          source_id    text NOT NULL,
          title        text NOT NULL DEFAULT '',
          section      text NOT NULL DEFAULT '',
          href         text,
          content      text NOT NULL,
          content_hash text NOT NULL,
          meta         jsonb NOT NULL DEFAULT '{}'::jsonb,
          embedding    vector(${EMBED_DIM}),
          updated_at   timestamptz NOT NULL DEFAULT now()
        )`);
      // tsv v2: GIỮ DẤU làm chính (A tiêu đề, B mục, C nội dung) — bỏ dấu thì "mùa/mưa/múa" trùng nhau;
      // thêm lớp D không dấu cho người gõ không dấu.
      const ver = await query("SELECT value FROM rag_stats WHERE key = 'tsv_version'").catch(() => ({ rows: [] }));
      if (!ver.rows.length || Number(ver.rows[0].value) < 2) {
        await query('ALTER TABLE rag_chunks DROP COLUMN IF EXISTS tsv');
        await query(`ALTER TABLE rag_chunks ADD COLUMN tsv tsvector GENERATED ALWAYS AS (
            setweight(to_tsvector('simple', lower(title)), 'A') ||
            setweight(to_tsvector('simple', lower(section)), 'B') ||
            setweight(to_tsvector('simple', lower(content)), 'C') ||
            setweight(to_tsvector('simple', rag_norm(title || ' ' || section || ' ' || content)), 'D')
          ) STORED`);
        await query('CREATE TABLE IF NOT EXISTS rag_stats (key text PRIMARY KEY, value double precision NOT NULL)');
        await query(`INSERT INTO rag_stats (key, value) VALUES ('tsv_version', 2)
          ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`);
      }
      await query('CREATE INDEX IF NOT EXISTS rag_chunks_tsv_idx ON rag_chunks USING gin (tsv)');
      await query('CREATE INDEX IF NOT EXISTS rag_chunks_source_idx ON rag_chunks (source_type, source_id)');
      await query(
        'CREATE INDEX IF NOT EXISTS rag_chunks_embedding_idx ON rag_chunks USING hnsw (embedding vector_cosine_ops)',
      );
      // BM25 tự tính (Neon đã bỏ pg_search): số đoạn chứa mỗi từ + thống kê toàn kho.
      await query('CREATE TABLE IF NOT EXISTS rag_terms (term text PRIMARY KEY, df integer NOT NULL)');
      await query('CREATE TABLE IF NOT EXISTS rag_stats (key text PRIMARY KEY, value double precision NOT NULL)');
    })().catch((e) => {
      schemaReady = null;
      throw e;
    });
  }
  return schemaReady;
}

/** Tính lại df từng từ + N + độ dài trung bình — gọi sau mỗi lần lập chỉ mục. */
async function refreshTermStats() {
  await ensureSchema();
  await query('BEGIN');
  try {
    await query('TRUNCATE rag_terms');
    await query(`INSERT INTO rag_terms (term, df) SELECT word, ndoc FROM ts_stat('SELECT tsv FROM rag_chunks')`);
    await query(`INSERT INTO rag_stats (key, value)
      SELECT 'n', count(*) FROM rag_chunks
      UNION ALL SELECT 'avgdl', coalesce(avg(length(tsv)), 1) FROM rag_chunks
      ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`);
    await query('COMMIT');
  } catch (e) {
    await query('ROLLBACK').catch(() => {});
    throw e;
  }
}

async function closeRagDb() {
  if (pool) await pool.end().catch(() => {});
  pool = null;
  schemaReady = null;
}

module.exports = { EMBED_DIM, isRagDbConfigured, query, ensureSchema, refreshTermStats, closeRagDb };
