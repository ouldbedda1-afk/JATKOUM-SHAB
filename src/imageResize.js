// تصغير الصور في المتصفح قبل رفعها: صور الكاميرا تتجاوز غالباً 3–8 ميغابايت وتُعرض بعرض أقل من 800 بكسل.
// يحافظ على الجودة المرئية: أطول ضلع ≤ maxEdge (لا تكبير أبداً) وجودة JPEG عالية، ويحترم اتجاه EXIF.
// أي فشل (صيغة غير مدعومة، ذاكرة…) يُرجع الملف الأصلي كما هو، فلا يتعطل الرفع أبداً.

const RESIZABLE = ['image/jpeg', 'image/png', 'image/webp'];

export async function shrinkImage(file, { maxEdge = 1600, quality = 0.82, minBytes = 250 * 1024 } = {}) {
  try {
    if (!file || !RESIZABLE.includes(file.type) || typeof createImageBitmap !== 'function') return file;

    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const longest = Math.max(bitmap.width, bitmap.height);
    // صغيرة أصلاً: لا حاجة لإعادة ضغطها
    if (longest <= maxEdge && file.size <= minBytes) { bitmap.close?.(); return file; }

    const scale = Math.min(1, maxEdge / longest);
    const w = Math.max(1, Math.round(bitmap.width * scale));
    const h = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext('2d');
    const asPng = file.type === 'image/png';
    if (!asPng) { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h); }   // JPEG بلا شفافية
    ctx.drawImage(bitmap, 0, 0, w, h);
    bitmap.close?.();

    const type = asPng ? 'image/png' : 'image/jpeg';
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, type, quality));
    // لا نستبدل الأصل إلا إن صار أصغر فعلاً
    if (!blob || blob.size >= file.size) return file;

    const base = (file.name || 'image').replace(/\.[^.]+$/, '');
    return new File([blob], `${base}.${asPng ? 'png' : 'jpg'}`, { type, lastModified: Date.now() });
  } catch {
    return file;
  }
}
