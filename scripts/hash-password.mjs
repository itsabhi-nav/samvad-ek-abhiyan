// Usage: node scripts/hash-password.mjs 'your-strong-password'
// Prints: pbkdf2$100000$<salt-b64>$<hash-b64> (Workers' PBKDF2 limit)
const { subtle } = globalThis.crypto;
const enc = new TextEncoder();

const b64 = (u8) => btoa(String.fromCharCode(...u8));
const password = process.argv[2];

if (!password || password.length < 12) {
  console.error("Provide a password of at least 12 characters.");
  process.exit(1);
}

const iterations = 100000;
const salt = crypto.getRandomValues(new Uint8Array(16));
const key = await subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
const bits = await subtle.deriveBits(
  { name: "PBKDF2", salt, iterations, hash: "SHA-256" },
  key,
  256
);

console.log(`pbkdf2$${iterations}$${b64(salt)}$${b64(new Uint8Array(bits))}`);
