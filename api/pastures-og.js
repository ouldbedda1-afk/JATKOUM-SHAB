// معاينة صفحة المراعي والجراد لروبوتات الشبكات الاجتماعية (فيسبوك، واتساب، تيليغرام…).
// الموقع تطبيق صفحة واحدة: /pastures يُرجع index.html بوسوم Open Graph العامة للرئيسية،
// فتظهر بطاقة الموقع العامة في منشور الجراد على فيسبوك. vercel.json يوجّه طلبات
// الروبوتات وحدها إلى هنا لتأخذ عنواناً ووصفاً مناسبين؛ الزوار يصلون إلى التطبيق كالمعتاد.

const SITE = 'https://www.jatkoumshab.com';
const PAGE_URL = `${SITE}/pastures`;
const TITLE = 'المراعي وتنبيهات الجراد في موريتانيا — جاتكم اسحاب';
const DESCRIPTION = 'حالة المراعي ومقارنتها بين السنوات، وتنبيهات الجراد الصحراوي المبنية على مسوحات المركز الوطني لمكافحة الجراد، لكل ولايات موريتانيا.';
const IMAGE = `${SITE}/logo.png`;
// معرّف التطبيق علني بطبيعته (يظهر في SDK المتصفح)؛ وسم fb:app_id يزيل تحذير أداة Sharing Debugger
const FB_APP_ID = process.env.VITE_FACEBOOK_APP_ID || '';

function esc(s) {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export default function handler(request, response) {
  const html = `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<title>${esc(TITLE)}</title>
<meta name="description" content="${esc(DESCRIPTION)}">
<link rel="canonical" href="${esc(PAGE_URL)}">
<meta property="og:site_name" content="جاتكم اسحاب">
${FB_APP_ID ? `<meta property="fb:app_id" content="${esc(FB_APP_ID)}">` : ''}
<meta property="og:locale" content="ar_AR">
<meta property="og:type" content="website">
<meta property="og:url" content="${esc(PAGE_URL)}">
<meta property="og:title" content="${esc(TITLE)}">
<meta property="og:description" content="${esc(DESCRIPTION)}">
<meta property="og:image" content="${esc(IMAGE)}">
<meta name="twitter:card" content="summary">
</head>
<body>
<h1>${esc(TITLE)}</h1>
<p>${esc(DESCRIPTION)}</p>
<p><a href="${esc(PAGE_URL)}">${esc(PAGE_URL)}</a></p>
</body>
</html>`;

  response.setHeader('Content-Type', 'text/html; charset=utf-8');
  response.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=86400');
  return response.status(200).send(html);
}
