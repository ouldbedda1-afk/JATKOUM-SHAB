// فحص توكن الإدارة (x-admin-token) مع حدّ للمحاولات الفاشلة وتسجيلها وتنبيه تيليغرام.
// يُستعمل في admin-news وmoderate وfire-hotspots (أوامر الإدارة).
//
// - بعد MAX_FAILS محاولة فاشلة من العنوان نفسه خلال WINDOW_MIN دقيقة تُرفض كل طلباته بـ429
//   (حتى بتوكن صحيح، فلا يُستفاد من الرد في التخمين).
// - المقارنة بزمن ثابت (عبر SHA-256).
// - المحاولات الفاشلة في جدول admin_login_attempts (migration 039). إن لم يتوفر الجدول بعد
//   يعمل الفحص كالسابق بلا حدّ ولا تسجيل، فلا ينكسر شيء إن سبقت الدوالُ الـmigration.
import { createClient } from 'npm:@supabase/supabase-js@2';

const MAX_FAILS = 5;
const WINDOW_MIN = 15;
const KEEP_DAYS = 7;

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
);

export type AdminCheck = { ok: true } | { ok: false; status: 401 | 429; error: string };

export function clientIp(req: Request): string {
  const h = req.headers;
  const raw = h.get('cf-connecting-ip') || h.get('x-real-ip') || (h.get('x-forwarded-for') ?? '').split(',')[0] || 'unknown';
  return raw.trim().slice(0, 64) || 'unknown';
}

async function sha256(s: string): Promise<Uint8Array> {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
}

// مقارنة بزمن ثابت: تجزئتان بالطول نفسه تُقارنان كاملتين دائماً
async function safeEqual(a: string, b: string): Promise<boolean> {
  const [ha, hb] = await Promise.all([sha256(a), sha256(b)]);
  let diff = 0;
  for (let i = 0; i < ha.length; i++) diff |= ha[i] ^ hb[i];
  return diff === 0;
}

async function alert(text: string) {
  const bot = Deno.env.get('TELEGRAM_BOT_TOKEN') ?? '';
  const chat = Deno.env.get('TELEGRAM_CHAT_ID') ?? '';
  if (!bot || !chat) return;
  await fetch(`https://api.telegram.org/bot${bot}/sendMessage`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ chat_id: chat, text }),
  }).catch(() => {});
}

export async function checkAdminToken(req: Request, fn: string): Promise<AdminCheck> {
  const adminToken = Deno.env.get('ADMIN_TOKEN') ?? '';
  if (!adminToken) return { ok: false, status: 401, error: 'غير مصرّح' };

  const ip = clientIp(req);
  const since = new Date(Date.now() - WINDOW_MIN * 60_000).toISOString();

  let fails = 0;
  try {
    const { count } = await supabase.from('admin_login_attempts')
      .select('id', { count: 'exact', head: true }).eq('ip', ip).gte('created_at', since);
    fails = count ?? 0;
  } catch { /* الجدول غير متوفر: بلا حدّ */ }

  if (fails >= MAX_FAILS) {
    return { ok: false, status: 429, error: `محاولات فاشلة كثيرة، أعد المحاولة بعد ${WINDOW_MIN} دقيقة` };
  }

  const given = req.headers.get('x-admin-token') ?? '';
  if (await safeEqual(given, adminToken)) return { ok: true };

  try {
    await supabase.from('admin_login_attempts').insert([{ ip, fn }]);
    // تنظيف القديم (مرة مع كل فشل — رخيص)
    await supabase.from('admin_login_attempts').delete()
      .lt('created_at', new Date(Date.now() - KEEP_DAYS * 86_400_000).toISOString());
  } catch { /* بلا تسجيل */ }

  if (fails + 1 === MAX_FAILS) {
    await alert(`🚨 ${MAX_FAILS} محاولات دخول فاشلة إلى لوحة الإدارة (${fn})\nالعنوان: ${ip}\nحُظر ${WINDOW_MIN} دقيقة.`);
  }
  return { ok: false, status: 401, error: 'غير مصرّح' };
}
