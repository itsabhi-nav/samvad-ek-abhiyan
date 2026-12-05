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

export async function uploadAdminFile(file, csrf, title = '') {
  const isPdf = file.type === 'application/pdf';
  const isImage = ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif'].includes(file.type);
  if (!isPdf && !isImage) throw new Error('file-type');
  if (file.size > (isPdf ? 25 : 10) * 1024 * 1024) throw new Error(isPdf ? 'pdf-size' : 'image-size');
  const optimized = await optimizePng(file);
  const form = new FormData();
  form.append('_csrf', csrf);
  form.append('file', optimized);
  if (title.trim()) form.append('title', title.trim());
  const response = await fetch('/api/admin/upload', { method: 'POST', body: form, headers: { Accept: 'application/json' } });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'upload-failed');
  return { ...data, originalBytes: file.size, uploadedBytes: optimized.size };
}
