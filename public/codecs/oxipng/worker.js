import init, { optimise } from './squoosh_oxipng.js';

// Refuse animated or very large PNGs and preserve all ancillary metadata.
function inspect(bytes) {
  if (bytes.length < 33 || ![137,80,78,71,13,10,26,10].every((x, i) => bytes[i] === x)) throw Error('Invalid PNG');
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (view.getUint32(8) !== 13 || view.getUint32(12) !== 0x49484452) throw Error('Invalid header');
  const width = view.getUint32(16), height = view.getUint32(20);
  if (!width || !height || width > 6000 || height > 6000 || width * height > 8000000) throw Error('Image too large to optimize safely');
  const metadata = [];
  let offset = 8;
  while (offset + 12 <= bytes.length) {
    const size = view.getUint32(offset), end = offset + size + 12;
    if (end > bytes.length) throw Error('Invalid chunk');
    const type = String.fromCharCode(...bytes.subarray(offset + 4, offset + 8));
    if (type === 'acTL' || type === 'fcTL' || type === 'fdAT') throw Error('Animated PNG');
    if (type[0] >= 'a' && type[0] <= 'z') metadata.push(bytes.slice(offset, end));
    offset = end;
    if (type === 'IEND') {
      if (size !== 0 || end !== bytes.length) throw Error('Invalid end');
      return { width, height, metadata };
    }
  }
  throw Error('Truncated PNG');
}

self.onmessage = async ({ data }) => {
  try {
    const input = new Uint8Array(data), before = inspect(input);
    await init('/codecs/oxipng/squoosh_oxipng_bg.wasm');
    const output = optimise(input, 2, false, false);
    const after = inspect(output);
    const sameMetadata = before.metadata.length === after.metadata.length && before.metadata.every((chunk, i) => chunk.length === after.metadata[i].length && chunk.every((byte, j) => byte === after.metadata[i][j]));
    if (!sameMetadata || before.width !== after.width || before.height !== after.height || output.length >= input.length) throw Error('Original is preferred');
    self.postMessage({ ok: true, bytes: output.buffer }, [output.buffer]);
  } catch { self.postMessage({ ok: false }); }
};
