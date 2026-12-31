// Başlangıç durumu adresten: ?v=1..3 &hal=yogun|bos|uzun &ekran=bugun|dizi &id=... &kare (kare alırken seçicileri gizler)
M.sec(kur[q0.get('hal')] ? q0.get('hal') : 'yogun')
M.ekran = q0.get('ekran') === 'dizi' ? 'dizi' : 'bugun'
M.id = DIZI.has(+q0.get('id')) && q0.get('id') ? +q0.get('id') : ornekDizi()

// Seçici: PICKER.md'den birebir; yalnız mount() bu düzeneğe bağlandı
// `variants` is an array of render functions, one per variant, in picker order.
const variants = P.yonler
const picker = document.querySelector('.proto-picker');
const highlight = picker.querySelector('.proto-picker-highlight');
const items = [...picker.querySelectorAll('.proto-picker-item:not(.proto-picker-replay)')];
const replay = picker.querySelector('.proto-picker-replay');
let current = 0;

function moveHighlight() {
  const el = items[current];
  highlight.style.width = el.offsetWidth + 'px';
  highlight.style.transform = `translateX(${el.offsetLeft}px)`;
}

function mount(i) {
  P.no = i; P.sezon = P.bolum = null
  P.ciz(true)
}

function setActive(i) {
  if (i < 0 || i >= variants.length) return;
  current = i;
  items.forEach((el, j) => {
    el.toggleAttribute('data-active', j === i);
    if (j === i) el.setAttribute('aria-current', 'true');
    else el.removeAttribute('aria-current');
  });
  moveHighlight();
  const url = new URL(location);
  url.searchParams.set('v', i + 1);
  history.replaceState(null, '', url);
  mount(i);
}

items.forEach((el, i) => el.addEventListener('click', () => setActive(i)));
replay?.addEventListener('click', () => mount(current));
window.addEventListener('resize', moveHighlight);

document.addEventListener('keydown', (e) => {
  if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable) return;
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const num = parseInt(e.key, 10);
  if (num >= 1 && num <= variants.length) setActive(num - 1);
  else if (e.key === 'ArrowRight') setActive((current + 1) % variants.length);
  else if (e.key === 'ArrowLeft') setActive((current - 1 + variants.length) % variants.length);
  else if (e.key === 'r' || e.key === 'R') mount(current);
});

const requested = parseInt(new URLSearchParams(location.search).get('v'), 10);
setActive(requested >= 1 && requested <= variants.length ? requested - 1 : 0);
// Enable the slide only after first paint, so load doesn't animate.
requestAnimationFrame(() => requestAnimationFrame(() => picker.setAttribute('data-ready', '')));

// Dar ekranda yönlerin alt menüsü var; seçici kuraldaki gibi yukarı geçer
const dar = matchMedia('(max-width:1180px)')
const konum = () => dar.matches ? picker.setAttribute('data-position', 'top') : picker.removeAttribute('data-position')
dar.addEventListener('change', konum); konum()
