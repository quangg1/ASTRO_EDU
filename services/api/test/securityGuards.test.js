const test = require('node:test');
const assert = require('node:assert/strict');

const userReporting = require('../features/admin/repositories/adminUserReportingRepository');
const { updateAdminUserRole, updateAdminUserStatus } = require('../features/admin/services/adminUserService');
const { orderRepository } = require('../features/payment/repositories/orderRepository');
const {
  confirmCheckout,
  isDemoConfirmEnabled,
} = require('../features/payment/services/orderCheckoutService');
const { isAllowedOrigin } = require('../features/notifications/ws/attachNotificationWs');
const { uploadContentHeaders } = require('../features/media/uploadStorage');

const USERS = {
  'scoped-admin': { role: 'admin', adminScopes: ['users'] },
  'full-admin': { role: 'admin', adminScopes: [] },
  'other-admin': { role: 'admin', adminScopes: ['orders'] },
  student: { role: 'student', adminScopes: [] },
};

/** Stub repository: không cần MongoDB; ghi nhận nếu có lệnh update lọt qua. */
function stubUserRepo(t) {
  const updates = [];
  const origFind = userReporting.findUserByIdLean;
  const origUpdate = userReporting.findUserByIdAndUpdate;
  userReporting.findUserByIdLean = async (id) => (USERS[id] ? { _id: id, ...USERS[id] } : null);
  userReporting.findUserByIdAndUpdate = async (id, update) => {
    updates.push({ id, update });
    throw new Error('update must not be reached');
  };
  t.after(() => {
    userReporting.findUserByIdLean = origFind;
    userReporting.findUserByIdAndUpdate = origUpdate;
  });
  return updates;
}

test('scoped admin (users scope) cannot grant the admin role', async (t) => {
  const updates = stubUserRepo(t);
  await assert.rejects(
    () => updateAdminUserRole({ actorUserId: 'scoped-admin', targetUserId: 'student', role: 'admin' }),
    (error) => error.status === 403 && error.code === 'FULL_ADMIN_REQUIRED',
  );
  assert.equal(updates.length, 0);
});

test('scoped admin cannot promote themselves to full admin via role update', async (t) => {
  const updates = stubUserRepo(t);
  await assert.rejects(
    () => updateAdminUserRole({ actorUserId: 'scoped-admin', targetUserId: 'scoped-admin', role: 'admin' }),
    (error) => error.code === 'FULL_ADMIN_REQUIRED',
  );
  assert.equal(updates.length, 0);
});

test('scoped admin cannot change the role of an existing admin', async (t) => {
  const updates = stubUserRepo(t);
  await assert.rejects(
    () => updateAdminUserRole({ actorUserId: 'scoped-admin', targetUserId: 'full-admin', role: 'student' }),
    (error) => error.code === 'FULL_ADMIN_REQUIRED',
  );
  assert.equal(updates.length, 0);
});

test('scoped admin cannot deactivate an admin account', async (t) => {
  const updates = stubUserRepo(t);
  await assert.rejects(
    () =>
      updateAdminUserStatus({
        actorUserId: 'scoped-admin',
        targetUserId: 'other-admin',
        accountStatus: 'deactivated',
      }),
    (error) => error.code === 'FULL_ADMIN_REQUIRED',
  );
  assert.equal(updates.length, 0);
});

test('full admin passes the role guard and promotion sets explicit empty scopes', async (t) => {
  const updates = stubUserRepo(t);
  await assert.rejects(
    () => updateAdminUserRole({ actorUserId: 'full-admin', targetUserId: 'student', role: 'admin' }),
    /update must not be reached/,
  );
  assert.deepEqual(updates, [
    { id: 'student', update: { $set: { role: 'admin', adminScopes: [] } } },
  ]);
});

function withEnv(t, vars) {
  const saved = {};
  for (const [key, value] of Object.entries(vars)) {
    saved[key] = process.env[key];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  t.after(() => {
    for (const [key, value] of Object.entries(saved)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });
}

function stubPendingOrder(t, order) {
  const orig = orderRepository.findDocByTxnRefForUser;
  orderRepository.findDocByTxnRefForUser = async () => order;
  t.after(() => {
    orderRepository.findDocByTxnRefForUser = orig;
  });
}

test('demo checkout confirm is refused without PAYMENT_DEMO_CONFIRM', async (t) => {
  withEnv(t, { PAYMENT_DEMO_CONFIRM: undefined, NODE_ENV: 'test' });
  stubPendingOrder(t, {
    txnRef: 'GAL1',
    amount: 499000,
    status: 'pending',
    createdAt: new Date(),
    expiresAt: new Date(Date.now() + 60_000),
  });
  await assert.rejects(
    () => confirmCheckout({ userId: 'u1', txnRef: 'GAL1', paymentMethod: 'card' }),
    (error) => error.status === 403 && error.code === 'DEMO_CONFIRM_DISABLED',
  );
});

test('demo checkout confirm is refused in production even with the flag', async (t) => {
  withEnv(t, { PAYMENT_DEMO_CONFIRM: '1', NODE_ENV: 'production' });
  stubPendingOrder(t, { txnRef: 'GAL1', amount: 499000, status: 'pending', createdAt: new Date() });
  assert.equal(isDemoConfirmEnabled(), false);
  await assert.rejects(
    () => confirmCheckout({ userId: 'u1', txnRef: 'GAL1', paymentMethod: 'card' }),
    (error) => error.code === 'DEMO_CONFIRM_DISABLED',
  );
});

test('demo checkout confirm flag only enabled with PAYMENT_DEMO_CONFIRM=1 outside production', (t) => {
  withEnv(t, { PAYMENT_DEMO_CONFIRM: '1', NODE_ENV: 'development' });
  assert.equal(isDemoConfirmEnabled(), true);
  process.env.PAYMENT_DEMO_CONFIRM = 'true';
  assert.equal(isDemoConfirmEnabled(), false);
});

test('notification WS only accepts the configured client origin', () => {
  const allowed = new Set(['https://app.example.com']);
  const req = (origin) => ({ headers: origin ? { origin } : {} });
  assert.equal(isAllowedOrigin(req('https://app.example.com'), allowed), true);
  assert.equal(isAllowedOrigin(req('https://evil.example.com'), allowed), false);
  assert.equal(isAllowedOrigin(req('null'), allowed), false);
  assert.equal(isAllowedOrigin(req(undefined), allowed), false);
});

test('upload Content-Type comes from the extension allowlist; SVG is rejected', () => {
  assert.deepEqual(uploadContentHeaders('files/a.PNG'), { contentType: 'image/png', attachment: false });
  assert.deepEqual(uploadContentHeaders('teacher-applications/u/cv-1.pdf'), {
    contentType: 'application/pdf',
    attachment: true,
  });
  assert.equal(uploadContentHeaders('files/x.svg'), null);
  assert.equal(uploadContentHeaders('files/x.html'), null);
});
