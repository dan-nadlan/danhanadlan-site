/*
  Runs on Netlify at every deploy (netlify.toml): creates a real page for each property
  in /p/<id>.html, so Google and AI search engines can index each one and WhatsApp
  shows a preview, and updates sitemap.xml. No extra packages are needed.
*/
const fs = require('fs');
const path = require('path');
const SITE = 'https://danhanadlan.co.il';
const root = path.join(__dirname, '..');
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const SOLD = ['נמכר', 'הושכר'];

const data = JSON.parse(fs.readFileSync(path.join(root, 'data/properties.json'), 'utf8'));
const props = (data.properties || []).map((p, i) => ({...p, id: String(p.id || 'n' + (i + 1)).replace(/[^\w-]/g, '')}));
const tpl = fs.readFileSync(path.join(root, 'property.html'), 'utf8');
const outDir = path.join(root, 'p');
fs.rmSync(outDir, {recursive: true, force: true});
fs.mkdirSync(outDir, {recursive: true});

const abs = src => !src ? SITE + '/images/og-image.jpg' : /^https?:/.test(src) ? src : SITE + (src.startsWith('/') ? '' : '/') + src;

for (const p of props) {
  const url = `${SITE}/p/${p.id}.html`;
  const sold = SOLD.includes(p.status);
  const what = [p.type, p.deal ? 'ל' + p.deal : '', p.city ? 'ב' + p.city : ''].filter(Boolean).join(' ');
  if (!p.description) p.description = '';
  const title = `${p.title}${what ? ' | ' + what : ''} | DAN NADLAN`;
  const desc = (p.description || what || p.title).replace(/\s+/g, ' ').slice(0, 155);
  const ld = {
    '@context': 'https://schema.org', '@type': 'RealEstateListing', name: p.title, description: p.description || desc, url,
    image: (p.images && p.images.length ? p.images : [null]).map(abs),
    provider: {'@type': 'RealEstateAgent', name: 'דן נדל״ן', url: SITE + '/'},
    about: {'@type': 'Place', address: {'@type': 'PostalAddress', streetAddress: p.address || undefined, addressLocality: p.city || '', addressCountry: 'IL'}}
  };
  if (p.area_sqm) ld.about.floorSize = {'@type': 'QuantitativeValue', value: Number(p.area_sqm), unitCode: 'MTK'};
  const head = `<base href="/">
<link rel="canonical" href="${url}">
${sold ? '<meta name="robots" content="noindex">\n' : ''}<meta property="og:type" content="website">
<meta property="og:locale" content="he_IL">
<meta property="og:site_name" content="DAN NADLAN">
<meta property="og:title" content="${esc(p.title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${esc(abs(p.images && p.images[0]))}">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>
`;
  const a = Number(p.area_sqm), land = ['מגרש', 'קרקע'].includes(p.type);
  const area = !a ? '' : land && a >= 1000 ? (a / 1000).toLocaleString('he-IL', {maximumFractionDigits: 1}) + ' דונם' : a.toLocaleString('he-IL') + ' מ״ר';
  const facts = [['סוג עסקה', p.deal], ['סוג נכס', p.type], ['מיקום', [p.city, p.address].filter(Boolean).join(', ')], ['שטח', area], ['קומה', p.floor]]
    .filter(f => f[1]).map(f => `<div><dt>${f[0]}</dt><dd>${esc(f[1])}</dd></div>`).join('');
  const body = `<h1>${esc(p.title)}</h1><dl class="facts">${facts}</dl><p style="white-space:pre-line">${esc(p.description)}</p>`;
  let html = tpl
    .replace(/<title>.*?<\/title>/, `<title>${esc(title)}</title>\n<meta name="description" content="${esc(desc)}">`)
    .replace('</head>', head + '</head>')
    .replace('<div id="prop"><p class="empty">טוען את הנכס…</p></div>', `<div id="prop">${body}</div>`)
    .replace('<script src="js/config.js"></script>', `<script>window.PROP_ID = ${JSON.stringify(p.id)};</script>\n<script src="js/config.js"></script>`);
  fs.writeFileSync(path.join(outDir, p.id + '.html'), html);
}

const today = new Date().toISOString().slice(0, 10);
const urls = ['/', '/properties.html', '/property-management.html', '/accessibility.html', '/privacy.html']
  .concat(props.filter(p => !SOLD.includes(p.status)).map(p => `/p/${p.id}.html`));
fs.writeFileSync(path.join(root, 'sitemap.xml'),
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  urls.map(u => `  <url><loc>${SITE}${u}</loc><lastmod>${today}</lastmod></url>`).join('\n') + '\n</urlset>\n');
console.log(`Built ${props.length} property pages and sitemap.xml (${urls.length} URLs).`);
