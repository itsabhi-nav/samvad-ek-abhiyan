// Optimize supported PNGs locally; retain the original whenever optimization is
// unsafe, unavailable, slower than the timeout or does not reduce file size.
async function optimizePng(file) {
  if (file.type !== 'image/png' || file.size < 32768 || typeof Worker === 'undefined') return file;
  let worker;
  try {
    const input = await file.arrayBuffer();
    worker = new Worker('/codecs/oxipng/worker.js', { type: 'module' });
    const result = await new Promise((resolve) => {
      const timer = setTimeout(() => resolve(null), 15000);
      const done = (value) => { clearTimeout(timer); resolve(value); };
      worker.onmessage = (event) => done(event.data?.ok ? event.data.bytes : null);
      worker.onerror = () => done(null);
      worker.onmessageerror = () => done(null);
      worker.postMessage(input, [input]);
    });
    if (!result || result.byteLength >= file.size) return file;
    return new File([result], file.name, { type: file.type, lastModified: file.lastModified });
  } catch { return file; }
  finally { worker?.terminate(); }
}

// Avoid flattening animated PNGs and keep transparent or metadata-rich artwork
// in PNG. Those files still receive the existing lossless optimization.
async function pngCanConvert(file) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (bytes.length < 33 || ![137,80,78,71,13,10,26,10].every((v, i) => bytes[i] === v)) return false;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (view.getUint32(8) !== 13 || view.getUint32(12) !== 0x49484452) return false;
  const width = view.getUint32(16), height = view.getUint32(20), color = bytes[25];
  if (!width || !height || width * height > 20000000 || color === 4 || color === 6) return false;
  let offset = 8;
  while (offset + 12 <= bytes.length) {
    const size = view.getUint32(offset), end = offset + size + 12;
    if (end > bytes.length) return false;
    const kind = String.fromCharCode(...bytes.subarray(offset + 4, offset + 8));
    if (['acTL', 'fcTL', 'fdAT', 'tRNS', 'iCCP', 'eXIf', 'iTXt', 'tEXt', 'zTXt', 'cICP', 'caBX'].includes(kind)) return false;
    offset = end;
    if (kind === 'IEND') return size === 0 && end === bytes.length;
  }
  return false;
}

// Keep very large files away from browser canvas memory limits; originals still upload.
async function jpegIsSafeSize(file) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return false;
  let i = 2, dimensionsSafe = false;
  while (i + 8 < bytes.length) {
    if (bytes[i++] !== 0xff) return false;
    while (bytes[i] === 0xff) i++;
    const marker = bytes[i++];
    if (marker === 0xd9 || marker === 0xda) return dimensionsSafe;
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;
    const length = (bytes[i] << 8) | bytes[i + 1];
    if (length < 2 || i + length > bytes.length) return false;
    // Canvas cannot retain embedded ICC profiles, XMP or Photoshop metadata.
    // Preserve such files as originals instead of silently changing their colour or credits.
    if (marker === 0xe2 || marker === 0xed) return false;
    if (marker === 0xe1 && length > 10) {
      const prefix = String.fromCharCode(...bytes.subarray(i + 2, i + 8));
      if (prefix !== 'Exif\0\0') return false;
    }
    if ([0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf].includes(marker)) {
      const height = (bytes[i + 3] << 8) | bytes[i + 4], width = (bytes[i + 5] << 8) | bytes[i + 6];
      dimensionsSafe = !!width && !!height && width * height <= 20000000;
    }
    i += length;
  }
  return false;
}

async function webpIsSafe(file) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (bytes.length < 20 || String.fromCharCode(...bytes.subarray(0, 4)) !== 'RIFF' || String.fromCharCode(...bytes.subarray(8, 12)) !== 'WEBP') return false;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (view.getUint32(4, true) + 8 !== bytes.length) return false;
  let offset = 12, width = 0, height = 0;
  while (offset + 8 <= bytes.length) {
    const kind = String.fromCharCode(...bytes.subarray(offset, offset + 4));
    const size = view.getUint32(offset + 4, true), start = offset + 8, end = start + size;
    if (end > bytes.length || ['ANIM', 'ANMF', 'EXIF', 'XMP ', 'ICCP'].includes(kind)) return false;
    if (kind === 'VP8X' && size >= 10) {
      if (bytes[start] & 2) return false;
      width = 1 + bytes[start+4] + (bytes[start+5] << 8) + (bytes[start+6] << 16);
      height = 1 + bytes[start+7] + (bytes[start+8] << 8) + (bytes[start+9] << 16);
    } else if (kind === 'VP8 ' && size >= 10 && !width) {
      width = view.getUint16(start + 6, true) & 0x3fff;
      height = view.getUint16(start + 8, true) & 0x3fff;
    } else if (kind === 'VP8L' && size >= 5 && bytes[start] === 0x2f && !width) {
      width = 1 + bytes[start+1] + ((bytes[start+2] & 0x3f) << 8);
      height = 1 + (bytes[start+2] >> 6) + (bytes[start+3] << 2) + ((bytes[start+4] & 15) << 10);
    }
    offset = end + (size & 1);
  }
  return offset === bytes.length && !!width && !!height && width * height <= 20000000;
}

async function optimizePhoto(file, type = file.type) {
  if (file.size < 65536 || typeof window === 'undefined' || typeof AbortController === 'undefined') return file;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  try {
    const { default: imageCompression } = await import('browser-image-compression');
    const result = await imageCompression(file, {
      maxSizeMB: 10, maxWidthOrHeight: 2560, initialQuality: 0.92, maxIteration: 1,
      alwaysKeepResolution: true, useWebWorker: true, preserveExif: type === 'image/jpeg',
      fileType: type, signal: controller.signal,
      libURL: `${window.location.origin}/codecs/browser-image-compression/browser-image-compression.js`,
    });
    // A format the browser cannot encode may silently become PNG. Never upload
    // it under the wrong type or accept an insignificant saving.
    if (!result || result.type !== type || !result.size || result.size >= file.size * 0.95) return file;
    const name = type === 'image/webp' ? `${file.name.replace(/\.[^.]+$/, '')}.webp` : file.name;
    return new File([result], name, { type, lastModified: file.lastModified });
  } catch { return file; }
  finally { clearTimeout(timer); }
}

async function optimizeImage(file) {
  if (file.type === 'image/jpeg') {
    return (await jpegIsSafeSize(file).catch(() => false)) ? optimizePhoto(file) : file;
  }
  if (file.type === 'image/png') {
    const lossless = await optimizePng(file);
    if (!(await pngCanConvert(file).catch(() => false))) return lossless;
    // Prefer exact pixels if they are already compact; only use WebP when it
    // saves a meaningful extra amount over the lossless result.
    const webp = await optimizePhoto(file, 'image/webp');
    return webp.type === 'image/webp' && webp.size < lossless.size * 0.8 ? webp : lossless;
  }
  if (file.type === 'image/webp') {
    return (await webpIsSafe(file).catch(() => false)) ? optimizePhoto(file) : file;
  }
  return file;
}

export async function uploadAdminFile(file, csrf, title = '') {
  const isPdf = file.type === 'application/pdf';
  const isImage = ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif'].includes(file.type);
  if (!isPdf && !isImage) throw new Error('file-type');
  if (file.size > (isPdf ? 25 : 10) * 1024 * 1024) throw new Error(isPdf ? 'pdf-size' : 'image-size');
  const optimized = isImage ? await optimizeImage(file) : file;
  const form = new FormData();
  form.append('_csrf', csrf);
  form.append('file', optimized);
  if (title.trim()) form.append('title', title.trim());
  const response = await fetch('/api/admin/upload', { method: 'POST', body: form, headers: { Accept: 'application/json' } });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'upload-failed');
  return { ...data, originalBytes: file.size, uploadedBytes: optimized.size };
}
