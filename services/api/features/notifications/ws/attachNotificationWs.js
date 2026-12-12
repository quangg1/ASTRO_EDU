const { WebSocketServer } = require('ws');
const { verifyToken } = require('@galaxies/auth-shared');
const { findAccountSummary } = require('../../auth/services/userDirectoryService');
const { extractAuthTokenFromRequest } = require('../../../shared/authCookie');
const { addConnection, removeConnection } = require('./notificationHub');

const WS_PATH = '/ws/notifications';

function toOrigin(value) {
  try {
    return new URL(String(value || '')).origin;
  } catch {
    return null;
  }
}

/**
 * Trình duyệt luôn gửi Origin khi mở WebSocket và tự đính cookie phiên — nếu không
 * kiểm tra Origin, trang lạ có thể mở kết nối bằng phiên của người dùng (CSWSH).
 */
function isAllowedOrigin(request, allowedOrigins) {
  const origin = toOrigin(request.headers?.origin);
  return Boolean(origin && allowedOrigins.has(origin));
}

/** Chỉ nhận JWT từ cookie phiên / header Authorization — không nhận qua `?token=` (lộ trong log, lịch sử). */
function tokenFromRequest(request) {
  return extractAuthTokenFromRequest(request) || null;
}

function rejectUpgrade(socket, statusLine) {
  socket.write(`HTTP/1.1 ${statusLine}\r\nConnection: close\r\n\r\n`);
  socket.destroy();
}

/**
 * @param {import('http').Server} server
 * @param {{ allowedOrigin?: string | string[] }} [options] — origin client (CLIENT_URL), giống CORS.
 */
function attachNotificationWebSocket(server, { allowedOrigin } = {}) {
  const wss = new WebSocketServer({ noServer: true });
  const allowedOrigins = new Set(
    (Array.isArray(allowedOrigin) ? allowedOrigin : [allowedOrigin]).map(toOrigin).filter(Boolean),
  );

  server.on('upgrade', (request, socket, head) => {
    const url = new URL(request.url || '', `http://${request.headers.host}`);
    if (url.pathname !== WS_PATH) {
      socket.destroy();
      return;
    }

    if (!isAllowedOrigin(request, allowedOrigins)) {
      rejectUpgrade(socket, '403 Forbidden');
      return;
    }

    const token = tokenFromRequest(request);
    const payload = token ? verifyToken(token) : null;
    if (!payload?.sub) {
      rejectUpgrade(socket, '401 Unauthorized');
      return;
    }

    wss.handleUpgrade(request, socket, head, (ws) => {
      wss.emit('connection', ws, request);
    });
  });

  wss.on('connection', (ws, request) => {
    void (async () => {
      try {
        const token = tokenFromRequest(request);
        const payload = token ? verifyToken(token) : null;
        if (!payload?.sub) {
          ws.close(4401, 'unauthorized');
          return;
        }
        const account = await findAccountSummary(payload.sub);
        if (!account?.isActive) {
          ws.close(4403, 'account_deactivated');
          return;
        }
        const userId = String(payload.sub);
        addConnection(userId, ws);
        ws.send(JSON.stringify({ type: 'connected', userId }));

        ws.on('close', () => removeConnection(userId, ws));
        ws.on('error', () => removeConnection(userId, ws));
      } catch {
        ws.close(1011, 'server_error');
      }
    })();
  });

  return wss;
}

module.exports = { attachNotificationWebSocket, isAllowedOrigin, WS_PATH };
