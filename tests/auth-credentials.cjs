const assert = require('node:assert/strict');
const { createHmac, randomBytes } = require('node:crypto');
const esbuild = require('esbuild');
(async () => {
  const bundle = await esbuild.build({ entryPoints: ['lib/auth.js'], bundle: true, platform: 'node', format: 'cjs', write: false,
    plugins: [{ name: 'cf-stub', setup(build) {
      build.onResolve({ filter: /^\.\/cf\.js$/ }, () => ({ path: 'cf', namespace: 'mock' }));
      build.onLoad({ filter: /.*/, namespace: 'mock' }, () => ({ contents: 'export async function getDB() { return null }', loader: 'js' }));
    }}] });
  const mod = { exports: {} }; new Function('module', 'exports', bundle.outputFiles[0].text)(mod, mod.exports);
  const { verifyPassword, hashPassword } = mod.exports;
  process.env.SESSION_SECRET = randomBytes(32).toString('base64url');
  const password = randomBytes(21).toString('base64url');
  const mac = createHmac('sha256', process.env.SESSION_SECRET).update('admin-random-password:' + password).digest('hex');
  assert.equal(await verifyPassword(password, 'random-v1$' + mac), true);
  assert.equal(await verifyPassword(randomBytes(21).toString('base64url'), 'random-v1$' + mac), false);
  assert.equal(await verifyPassword('short', 'random-v1$' + mac), false);
  const legacy = await hashPassword('a-strong-test-password', 10000);
  assert.equal(await verifyPassword('a-strong-test-password', legacy), true);
  assert.equal(await verifyPassword('wrong', legacy), false);
  console.log('Random credential and PBKDF2 compatibility checks passed.');
})().catch((error) => { console.error(error); process.exitCode = 1; });
