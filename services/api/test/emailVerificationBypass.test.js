const { test } = require('node:test');
const assert = require('node:assert/strict');

test('verifying an already-verified email never yields a session (no code bypass)', async () => {
  const User = require('../features/auth/models/User');
  const original = User.findOne;
  User.findOne = () => ({
    select: async () => ({ _id: 'u1', email: 'victim@example.com', provider: 'local', emailVerified: true }),
  });
  try {
    const { verifyEmail } = require('../features/auth/services/authAccountService');
    await assert.rejects(
      () => verifyEmail({ email: 'victim@example.com', code: '000000' }),
      (e) => e.code === 'ALREADY_VERIFIED' && e.status === 409,
    );
  } finally {
    User.findOne = original;
  }
});
