const User = require('../models/User');
const { AppError } = require('../../../shared/errors');

function normalizeEmail(email) {
  if (!email || typeof email !== 'string') return null;
  const t = email.trim().toLowerCase();
  return t || null;
}

function emailNotVerified(existing) {
  return new AppError(
    403,
    'NEON_EMAIL_NOT_VERIFIED',
    existing
      ? 'Email này đã có tài khoản. Hãy xác nhận email để liên kết và giữ nguyên dữ liệu cũ.'
      : 'Email chưa được xác nhận. Nhập mã xác nhận đã gửi tới email để tiếp tục.',
  );
}

/** Chỉ điền vào chỗ trống — không ghi đè tên/ảnh người dùng đã tự chỉnh. */
function fillProfileBlanks(user, { name, image }) {
  let changed = false;
  if (name && (!user.displayName || user.displayName === 'User')) {
    user.displayName = name;
    changed = true;
  }
  if (image && !user.avatar) {
    user.avatar = image;
    changed = true;
  }
  return changed;
}

const isDuplicateKey = (err) => err && (err.code === 11000 || err.code === 11001);

/**
 * Tìm hoặc liên kết user Mongo với tài khoản Neon Auth (claims đã verify chữ ký).
 *
 * Thứ tự:
 *   1. `neonAuthId === sub` → user đã liên kết.
 *   2. Email trùng user cũ (Google/Firebase hoặc local) → liên kết, giữ nguyên dữ liệu.
 *      CHỈ khi Neon xác nhận email (`emailVerified`) — nếu không, ai cũng có thể
 *      đăng ký Neon bằng email người khác để chiếm tài khoản cũ.
 *   3. Tạo user mới (cũng yêu cầu email đã xác nhận, giống chính sách cũ của app).
 *
 * @returns {Promise<{ user: import('mongoose').Document, created: boolean, linked: boolean }>}
 */
async function findOrLinkNeonUser(claims, { UserModel = User } = {}) {
  const neonAuthId = String(claims?.sub || '').trim();
  if (!neonAuthId) throw new AppError(401, 'NEON_TOKEN_INVALID', 'Token Neon Auth thiếu định danh người dùng');
  const email = normalizeEmail(claims.email);
  const name = typeof claims.name === 'string' ? claims.name.trim() : '';
  const image = typeof claims.image === 'string' ? claims.image.trim() : '';

  const byNeonId = await UserModel.findOne({ neonAuthId });
  if (byNeonId) {
    let changed = fillProfileBlanks(byNeonId, { name, image });
    if (claims.emailVerified && byNeonId.emailVerified !== true) {
      byNeonId.emailVerified = true;
      changed = true;
    }
    if (changed) await byNeonId.save();
    return { user: byNeonId, created: false, linked: false };
  }

  if (!email) {
    throw new AppError(400, 'NEON_EMAIL_REQUIRED', 'Tài khoản Neon Auth không có email.');
  }

  const existing = await UserModel.findOne({ email });
  if (!claims.emailVerified) throw emailNotVerified(Boolean(existing));

  if (existing) {
    if (existing.neonAuthId && existing.neonAuthId !== neonAuthId) {
      // Tài khoản Neon cũ bị xóa rồi tạo lại với cùng email đã xác nhận.
      console.warn('[auth] neon relink: user %s đổi neonAuthId', String(existing._id));
    }
    existing.neonAuthId = neonAuthId;
    existing.emailVerified = true;
    existing.provider = 'neon';
    fillProfileBlanks(existing, { name, image });
    await existing.save();
    return { user: existing, created: false, linked: true };
  }

  try {
    const user = await UserModel.create({
      email,
      neonAuthId,
      displayName: name || email.split('@')[0] || 'User',
      avatar: image || null,
      provider: 'neon',
      providerId: neonAuthId,
      emailVerified: true,
    });
    return { user, created: true, linked: false };
  } catch (err) {
    // Hai request song song cho cùng user mới: request thua đọc lại bản đã tạo.
    if (isDuplicateKey(err)) {
      const raced = await UserModel.findOne({ neonAuthId });
      if (raced) return { user: raced, created: false, linked: false };
    }
    throw err;
  }
}

module.exports = { normalizeEmail, findOrLinkNeonUser };
