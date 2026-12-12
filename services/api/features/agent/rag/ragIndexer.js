/**
 * Đồng bộ đoạn RAG vào Postgres. Chỉ embed lại đoạn có nội dung đổi (content_hash).
 * Khi gateway chưa có credits: vẫn lưu đoạn (tìm theo từ khóa chạy được), embedding = NULL → lần sau bù.
 */
const crypto = require('crypto');
const { query, ensureSchema, refreshTermStats } = require('./ragDb');
const { embedTexts } = require('./gatewayEmbed');
const { SOURCE_LOADERS, docsToChunks } = require('./ragSources');

const BATCH = Number(process.env.RAG_EMBED_BATCH || 32);

function hashOf(c) {
  return crypto.createHash('sha1').update(`${c.title}\n${c.section}\n${c.content}`).digest('hex');
}

function embedInput(c) {
  return [c.title, c.section, c.content].filter(Boolean).join('\n');
}

async function upsertChunks(sourceType, chunks) {
  await ensureSchema();
  const existing = await query('SELECT id, content_hash, embedding IS NOT NULL AS has_emb FROM rag_chunks WHERE source_type = $1', [sourceType]);
  const prev = new Map(existing.rows.map((r) => [r.id, r]));
  const keep = new Set(chunks.map((c) => c.id));
  const stale = [...prev.keys()].filter((id) => !keep.has(id));
  if (stale.length) await query('DELETE FROM rag_chunks WHERE id = ANY($1)', [stale]);

  let written = 0;
  for (const c of chunks) {
    const h = hashOf(c);
    const p = prev.get(c.id);
    if (p && p.content_hash === h) continue;
    await query(
      `INSERT INTO rag_chunks (id, source_type, source_id, title, section, href, content, content_hash, meta, embedding, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,NULL,now())
       ON CONFLICT (id) DO UPDATE SET source_id=EXCLUDED.source_id, title=EXCLUDED.title, section=EXCLUDED.section,
         href=EXCLUDED.href, content=EXCLUDED.content, content_hash=EXCLUDED.content_hash, meta=EXCLUDED.meta,
         embedding=NULL, updated_at=now()`,
      [c.id, c.sourceType, c.sourceId, c.title || '', c.section || '', c.href, c.content, h, JSON.stringify(c.meta || {})],
    );
    written += 1;
  }
  return { total: chunks.length, written, removed: stale.length };
}

/** Embed mọi đoạn còn thiếu vector. @returns {Promise<{embedded:number, pending:number, ok:boolean}>} */
async function backfillEmbeddings(limit = 5000) {
  await ensureSchema();
  const { rows } = await query(
    'SELECT id, title, section, content FROM rag_chunks WHERE embedding IS NULL ORDER BY updated_at LIMIT $1',
    [limit],
  );
  let embedded = 0;
  for (let i = 0; i < rows.length; i += BATCH) {
    const batch = rows.slice(i, i + BATCH);
    const vecs = await embedTexts(batch.map(embedInput));
    if (!vecs) return { embedded, pending: rows.length - embedded, ok: false };
    for (let k = 0; k < batch.length; k += 1) {
      await query('UPDATE rag_chunks SET embedding = $2::vector WHERE id = $1', [batch[k].id, `[${vecs[k].join(',')}]`]);
      embedded += 1;
    }
  }
  return { embedded, pending: rows.length - embedded, ok: true };
}

/** @param {string[]} [types] mặc định mọi nguồn */
async function reindexSources(types = Object.keys(SOURCE_LOADERS)) {
  const report = {};
  for (const t of types) {
    const loader = SOURCE_LOADERS[t];
    if (!loader) continue;
    try {
      const docs = await loader();
      report[t] = await upsertChunks(t === 'community' ? 'community' : t, docsToChunks(docs));
    } catch (e) {
      report[t] = { error: e.message };
    }
  }
  await refreshTermStats();
  report.embeddings = await backfillEmbeddings();
  return report;
}

module.exports = { reindexSources, backfillEmbeddings, upsertChunks };
