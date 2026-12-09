import { createApp } from './app.js';
import { getState, persist, DATA_DIR } from './store.js';
import { createAdmin, findAdminByEmail, hashPassword, pruneSessions } from './auth.js';

const PORT = Number(process.env.PORT || 8787);
const HOST = process.env.HOST || '0.0.0.0';

function bootstrapAdmin() {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) return;
  const existing = findAdminByEmail(email);
  if (existing) {
    if (!password || password.length < 10) return;
    existing.passwordHash = hashPassword(password);
    persist();
    console.log('[boot] administrator password synchronised from environment');
    return;
  }
  try {
    createAdmin({ email, password, name: process.env.ADMIN_NAME || 'Administrator' });
    console.log('[boot] administrator account created from environment');
  } catch (err) {
    console.warn('[boot] could not create administrator from environment:', err.message);
  }
}

const state = getState();
console.log(
  `[boot] Dumisani Mobiles API — ${state.products.length} product(s), ${state.admins.length} administrator(s), data in ${DATA_DIR}`,
);
bootstrapAdmin();
pruneSessions();

const app = createApp();
const server = app.listen(PORT, HOST, () => {
  console.log(`[boot] listening on http://${HOST}:${PORT}`);
});

for (const signal of ['SIGTERM', 'SIGINT']) {
  process.on(signal, () => {
    console.log(`[boot] ${signal} received, closing server`);
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 5000).unref();
  });
}
