'use strict';

const zlib = require('zlib');

const MIN_BYTES = 2048;

/**
 * Nén phản hồi JSON/văn bản (Brotli nếu trình duyệt hỗ trợ, không thì gzip) — dùng zlib có sẵn của Node.
 * Ví dụ: /api/learning-path ~3 MB JSON → ~0,4 MB trên đường truyền.
 */
function compressionMiddleware(req, res, next) {
  const accept = String(req.headers['accept-encoding'] || '');
  const encoding = /\bbr\b/.test(accept) ? 'br' : /\bgzip\b/.test(accept) ? 'gzip' : null;
  if (!encoding || req.method === 'HEAD') return next();

  const send = res.send.bind(res);
  res.send = function sendCompressed(body) {
    try {
      if (res.getHeader('Content-Encoding')) return send(body);
      if (!(typeof body === 'string' || Buffer.isBuffer(body))) return send(body);
      const type = String(res.getHeader('Content-Type') || '');
      if (!/json|text\/|javascript|xml/i.test(type)) return send(body);
      const buf = Buffer.isBuffer(body) ? body : Buffer.from(body, 'utf8');
      if (buf.length < MIN_BYTES) return send(body);

      const out =
        encoding === 'br'
          ? zlib.brotliCompressSync(buf, {
              params: {
                [zlib.constants.BROTLI_PARAM_QUALITY]: 4,
                [zlib.constants.BROTLI_PARAM_SIZE_HINT]: buf.length,
              },
            })
          : zlib.gzipSync(buf, { level: 6 });

      const vary = String(res.getHeader('Vary') || '');
      if (!/accept-encoding/i.test(vary)) res.setHeader('Vary', vary ? `${vary}, Accept-Encoding` : 'Accept-Encoding');
      res.setHeader('Content-Encoding', encoding);
      res.removeHeader('Content-Length');
      return send(out);
    } catch {
      return send(body);
    }
  };
  return next();
}

module.exports = { compressionMiddleware };
