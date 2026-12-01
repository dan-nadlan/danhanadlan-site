{
const S = window.SITE || {};
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ICON = '<img class="ph-icon" src="images/logo-icon.svg" alt="">';
const SIZES = {'0-100': [0, 100], '100-300': [100, 300], '300-1000': [300, 1000], '1000-': [1000, Infinity]};
const inSize = (p, k) => { if (!k || !SIZES[k]) return true; const a = Number(p.area_sqm); return a >= SIZES[k][0] && a < SIZES[k][1]; };
function fillOptions(all, els) {
  ['deal', 'type', 'city'].forEach(k => {
    if (!els[k]) return;
    [...new Set(all.map(p => p[k]).filter(Boolean))].sort().forEach(v => {
      const o = document.createElement('option'); o.value = v; o.textContent = v; els[k].appendChild(o);
    });
  });
}
const SOLD = ['נמכר', 'הושכר'];
const ph = t => '<span class="ph">' + esc(t) + '</span>';

/* contact details from config.js */
const wa = text => S.whatsapp ? 'https://wa.me/' + S.whatsapp.replace(/\D/g, '') + (text ? '?text=' + encodeURIComponent(text) : '') : '#contact';
function fillContacts() {
  document.querySelectorAll('[data-phone]').forEach(el => {
    if (S.phone) { el.textContent = S.phoneDisplay || S.phone; if (el.tagName === 'A') el.href = 'tel:+' + S.phone.replace(/\D/g, ''); }
    else el.innerHTML = ph('[טלפון]');
  });
  document.querySelectorAll('[data-email]').forEach(el => {
    if (S.email) { el.textContent = S.email; if (el.tagName === 'A') el.href = 'mailto:' + S.email; }
    else el.innerHTML = ph('[אימייל]');
  });
  document.querySelectorAll('[data-whatsapp]').forEach(el => { el.href = wa(el.dataset.whatsapp); });
  document.querySelectorAll('[data-area]').forEach(el => { el.textContent = S.area || ''; });
  document.querySelectorAll('[data-year]').forEach(el => { el.textContent = new Date().getFullYear(); });
}

/* properties data: edited by the admin page */
async function loadProps() {
  try {
    const r = await fetch('data/properties.json', {cache: 'no-store'});
    const d = await r.json();
    return (d.properties || []).map((p, i) => ({...p, id: String(p.id || 'n' + (i + 1)).replace(/[^\w-]/g, '')}));
  } catch (e) { return null; }
}
const LAND = ['מגרש', 'קרקע'];
const sqm = p => {
  const a = Number(p.area_sqm);
  if (!a) return '';
  if (LAND.includes(p.type) && a >= 1000) return esc((a / 1000).toLocaleString('he-IL', {maximumFractionDigits: 1})) + ' דונם';
  return esc(a.toLocaleString('he-IL')) + ' מ״ר';
};
const place = p => [p.city, p.address].filter(Boolean).map(esc).join(', ');
const I = {
  pin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
  deal: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12l-8 8-9-9V3h8z"/><circle cx="7.5" cy="7.5" r="1.5"/></svg>',
  type: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 21V3h10v18M15 9h4v12M3 21h18M8 7h4M8 11h4M8 15h4"/></svg>',
  area: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 17L17 3l4 4L7 21z"/><path d="M7 13l2 2M10 10l2 2M13 7l2 2"/></svg>'
};
const isSold = p => SOLD.includes(p.status);
const thumb = p => p.images && p.images[0] ? '<img src="' + esc(p.images[0]) + '" alt="' + esc(p.title) + '" loading="lazy">' : ICON;

const LIVE = /danhanadlan\.co\.il$|netlify\.app$/.test(location.hostname);
const propUrl = id => LIVE ? '/p/' + id + '.html' : 'property.html#' + id;
function card(p) {
  const url = esc(propUrl(p.id));
  const meta = [[I.deal, 'סוג', p.deal ? esc(p.deal) : ''], [I.type, 'ייעוד', p.type ? esc(p.type) : ''], [I.area, 'שטח', sqm(p)]]
    .filter(m => m[2]).map(m => '<span>' + m[0] + m[1] + ': ' + m[2] + '</span>').join('');
  return '<article class="card"><a class="thumb" href="' + url + '" tabindex="-1" aria-hidden="true">' + thumb(p) +
    (isSold(p) ? '<div class="tags"><span class="tag off">' + esc(p.status) + '</span></div>' : '') +
    '</a><div class="body"><h3><a href="' + url + '">' + esc(p.title) + '</a></h3>' +
    (place(p) ? '<div class="loc">' + I.pin + place(p) + '</div>' : '') +
    (meta ? '<div class="specs">' + meta + '</div>' : '') +
    '<div class="acts"><a class="btn gold sm" href="' + url + '">פרטים נוספים</a>' +
    '<a class="btn line sm" href="' + esc(wa('היי דן, אני מתעניין בנכס: ' + (p.title || ''))) + '">שליחת הודעה</a></div></div></article>';
}
const failBox = '<p class="empty">לא הצלחנו לטעון את הנכסים כרגע. אפשר ליצור קשר ישירות.</p>';

async function home() {
  const box = document.getElementById('featured');
  const all = await loadProps();
  if (!all) { box.innerHTML = failBox; return; }
  const avail = all.filter(p => !isSold(p));
  document.querySelectorAll('[data-count-available]').forEach(el => { el.textContent = avail.length; });
  let list = avail.filter(p => p.featured);
  if (!list.length) list = avail;
  box.innerHTML = list.slice(0, 6).map(card).join('') || '<p class="empty">נכסים חדשים יעלו בקרוב.</p>';
  const sf = document.getElementById('search');
  if (sf) {
    fillOptions(all, {deal: sf.elements.deal, type: sf.elements.type, city: sf.elements.city});
    sf.addEventListener('submit', e => {
      e.preventDefault();
      const q = new URLSearchParams();
      ['deal', 'type', 'city', 'size'].forEach(k => { if (sf.elements[k].value) q.set(k, sf.elements[k].value); });
      location.href = 'properties.html' + (q.toString() ? '?' + q : '');
    });
  }
}

async function listing() {
  const box = document.getElementById('list'), count = document.getElementById('count');
  const all = await loadProps();
  if (!all) { box.innerHTML = failBox; return; }
  const f = {deal: document.getElementById('f-deal'), type: document.getElementById('f-type'), city: document.getElementById('f-city'), size: document.getElementById('f-size'), q: document.getElementById('f-q')};
  fillOptions(all, f);
  const params = new URLSearchParams(location.search);
  ['deal', 'type', 'city', 'size'].forEach(k => { const v = params.get(k); if (v && [...f[k].options].some(o => o.value === v)) f[k].value = v; });
  const draw = () => {
    const q = f.q.value.trim();
    const res = all.filter(p => (!f.deal.value || p.deal === f.deal.value) && (!f.type.value || p.type === f.type.value) &&
      (!f.city.value || p.city === f.city.value) && inSize(p, f.size.value) && (!q || [p.title, p.description, p.city, p.address, p.type, (p.features || []).join(' ')].join(' ').includes(q)))
      .sort((a, b) => isSold(a) - isSold(b));
    count.textContent = res.length === 1 ? 'נמצא נכס אחד' : 'נמצאו ' + res.length + ' נכסים';
    box.innerHTML = res.map(card).join('') || '<p class="empty">אין נכסים שמתאימים לחיפוש. נסו לשנות את הסינון, או דברו איתנו ונמצא לכם נכס.</p>';
  };
  Object.values(f).forEach(el => el.addEventListener('input', draw));
  draw();
}

async function detail() {
  const box = document.getElementById('prop');
  const all = await loadProps();
  const draw = () => {
    const inq0 = document.getElementById('inquiry-form');
    if (inq0 && box.contains(inq0)) { inq0.hidden = true; box.after(inq0); }
    if (!all) { box.innerHTML = failBox; return; }
    const p = all.find(x => x.id === (window.PROP_ID || location.hash.slice(1)));
    if (!p) { box.innerHTML = '<p class="empty">הנכס לא נמצא. אולי הוא כבר לא זמין. <a href="properties.html">לכל הנכסים</a></p>'; return; }
    document.title = p.title + ' | DAN NADLAN';
    const imgs = p.images && p.images.length ? p.images.map(s => '<div><img src="' + esc(s) + '" alt="' + esc(p.title) + '"></div>').join('') : '<div>' + ICON + '</div>';
    const fact = (k, v) => v ? '<div><dt>' + k + '</dt><dd>' + v + '</dd></div>' : '';
    box.innerHTML = '<div class="gallery">' + imgs + '</div><div class="prop"><div>' +
      '<h1 style="font-size:clamp(30px,4vw,44px)">' + esc(p.title) + '</h1>' +
      '<p class="meta loc">' + I.pin + [place(p), isSold(p) ? esc(p.status) : ''].filter(Boolean).join(' · ') + '</p>' +
      '<dl class="facts">' + fact('סוג עסקה', esc(p.deal)) + fact('סוג נכס', esc(p.type)) + fact('מיקום', place(p)) +
      fact('שטח', sqm(p)) + fact('קומה', esc(p.floor)) + '</dl>' +
      '<p style="white-space:pre-line">' + esc(p.description) + '</p>' +
      (p.features && p.features.length ? '<h2 style="font-size:24px;margin-top:24px">מה יש בנכס</h2><ul class="feat">' + p.features.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '') +
      '</div><aside class="side"><h2 style="font-size:24px">מתעניינים בנכס?</h2><p style="margin:0;color:#CFC8BC">דברו עם דן ישירות.</p>' +
      '<a class="btn gold" data-whatsapp="היי דן, אני מתעניין בנכס: ' + esc(p.title) + '" href="#">שליחת הודעה</a>' +
      '<a class="btn ghost" data-phone href="#"></a></aside></div>';
    fillContacts();
    const inq = document.getElementById('inquiry-form');
    if (inq) {
      inq.elements.property.value = p.title + ' (' + p.id + ')';
      box.querySelector('.side').appendChild(inq);
      inq.hidden = false;
    }
  };
  window.addEventListener('hashchange', draw);
  draw();
}

/* forms: Netlify Forms once live; in preview they explain instead of sending */
function form() {
  const forms = ['contact-form', 'inquiry-form', 'mgmt-form'].map(id => document.getElementById(id)).filter(Boolean);
  forms.forEach(fm => {
    const note = fm.id === 'contact-form' ? document.getElementById('form-note') : fm.querySelector('.note');
    fm.addEventListener('submit', async e => {
      e.preventDefault();
      const live = /danhanadlan\.co\.il$|netlify\.app$/.test(location.hostname);
      if (!live) { note.textContent = 'זו תצוגה מקדימה, ולכן ההודעה לא נשלחה. הטופס יעבוד אחרי שהאתר יעלה לאוויר.'; return; }
      try {
        const r = await fetch('/', {method: 'POST', headers: {'Content-Type': 'application/x-www-form-urlencoded'}, body: new URLSearchParams(new FormData(fm)).toString()});
        if (!r.ok) throw 0;
        const keep = fm.elements.property ? fm.elements.property.value : null;
        fm.reset(); if (keep !== null) fm.elements.property.value = keep;
        note.textContent = 'תודה! קיבלנו את הפרטים, ודן יחזור אליכם בהקדם.';
      } catch (err) { note.textContent = 'לא הצלחנו לשלוח כרגע. אפשר להתקשר או לשלוח וואטסאפ.'; }
    });
  });
}

/* carousels: dots, arrow keys and autoplay */
function carousels() {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.querySelectorAll('.carousel').forEach(track => {
    const sec = track.closest('section');
    const cards = [...track.children];
    const dotsBox = sec.querySelector('.dots');
    const atEnd = () => Math.abs(track.scrollLeft) + track.clientWidth >= track.scrollWidth - 4;
    const current = () => {
      const tr = track.getBoundingClientRect(), rtl = getComputedStyle(track).direction === 'rtl';
      let best = 0, d = Infinity;
      cards.forEach((c, i) => { const r = c.getBoundingClientRect(); const x = Math.abs(rtl ? r.right - tr.right : r.left - tr.left); if (x < d) { d = x; best = i; } });
      return best;
    };
    const show = i => {
      const c = cards[Math.max(0, Math.min(cards.length - 1, i))];
      const tr = track.getBoundingClientRect(), r = c.getBoundingClientRect(), rtl = getComputedStyle(track).direction === 'rtl';
      track.scrollBy({left: rtl ? r.right - tr.right : r.left - tr.left, behavior: calm ? 'auto' : 'smooth'});
    };
    let dots = [];
    const perView = () => { const c = cards[0]; if (!c) return 1; return Math.max(1, Math.round((track.clientWidth + 22) / (c.getBoundingClientRect().width + 22))); };
    const buildDots = () => {
      if (!dotsBox) return;
      const n = Math.max(1, cards.length - perView() + 1);
      if (dots.length === n) return;
      dotsBox.innerHTML = '';
      dots = Array.from({length: n}, (_, i) => {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'dot'; b.setAttribute('aria-label', 'מעבר לחלק ' + (i + 1) + ' מתוך ' + n);
        b.addEventListener('click', () => show(i));
        dotsBox.appendChild(b); return b;
      });
      dotsBox.hidden = n < 2;
    };
    const mark = () => { const i = atEnd() ? dots.length - 1 : Math.min(current(), dots.length - 1); dots.forEach((b, k) => b.setAttribute('aria-current', k === i ? 'true' : 'false')); };
    buildDots();
    window.addEventListener('resize', () => { buildDots(); mark(); });
    let st = 0; track.addEventListener('scroll', () => { clearTimeout(st); st = setTimeout(mark, 80); }, {passive: true});
    mark();
    const next = () => { if (atEnd()) show(0); else show(current() + 1); };
    track.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); show(current() + 1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); show(current() - 1); }
    });
    /* autoplay: pauses while the mouse is over it, while it has focus, and after a touch */
    let hover = false, focus = false, touchedAt = 0;
    sec.addEventListener('focusin', () => { focus = true; });
    sec.addEventListener('focusout', () => { focus = false; });
    track.addEventListener('touchstart', () => { touchedAt = Date.now(); }, {passive: true});
    if (!calm) setInterval(() => {
      if (hover || focus || document.hidden || Date.now() - touchedAt < 8000) return;
      if (track.scrollWidth <= track.clientWidth + 4) return;
      next();
    }, 4000);
    track.addEventListener('mouseenter', () => { hover = true; });
    track.addEventListener('mouseleave', () => { hover = false; });
  });
}

fillContacts();
form();
carousels();
({home, listing, detail}[document.body.dataset.page] || (() => {}))();
}
