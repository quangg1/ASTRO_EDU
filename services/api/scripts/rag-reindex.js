#!/usr/bin/env node
/**
 * Lập chỉ mục RAG vào Neon Postgres (bảng rag_chunks): bài học theo từng mục, khái niệm,
 * bách khoa, sự kiện thiên văn, bài cộng đồng/tin. Chạy lại an toàn — chỉ ghi đoạn đổi nội dung,
 * chỉ embed đoạn còn thiếu vector (khi Neon AI Gateway có credits).
 *
 *   node scripts/rag-reindex.js                 # mọi nguồn
 *   node scripts/rag-reindex.js lesson concept  # một số nguồn
 *   node scripts/rag-reindex.js --embed-only    # chỉ bù embedding
 */
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const mongoose = require('mongoose');
const { reindexSources, backfillEmbeddings } = require('../features/agent/rag/ragIndexer');
const { closeRagDb, query } = require('../features/agent/rag/ragDb');

(async () => {
  const args = process.argv.slice(2);
  const t0 = Date.now();
  let report;
  if (args.includes('--embed-only')) {
    report = { embeddings: await backfillEmbeddings() };
  } else {
    if (!process.env.MONGODB_URI) throw new Error('Thiếu MONGODB_URI');
    await mongoose.connect(process.env.MONGODB_URI);
    report = await reindexSources(args.filter((a) => !a.startsWith('--')).length ? args.filter((a) => !a.startsWith('--')) : undefined);
  }
  const { rows } = await query(
    `SELECT source_type, count(*)::int AS n, count(embedding)::int AS with_vec FROM rag_chunks GROUP BY 1 ORDER BY 1`,
  );
  console.log(JSON.stringify({ report, table: rows, seconds: Math.round((Date.now() - t0) / 1000) }, null, 2));
  await closeRagDb();
  await mongoose.disconnect().catch(() => {});
})().catch(async (e) => {
  console.error('[rag-reindex]', e.message);
  await closeRagDb();
  process.exit(1);
});
