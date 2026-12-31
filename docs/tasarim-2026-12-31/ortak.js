// Üç yönün ortak verisi, hesabı ve eylemleri. Görünüm burada değil, her yönün kendi dosyasında.
const BUGUN = '2026-12-31'
const GUN = 864e5
const gunNo = (t) => Date.parse(t + 'T00:00:00Z') / GUN
const tarihten = (n) => new Date(n * GUN).toISOString().slice(0, 10)
const bicim = (o) => { const f = new Intl.DateTimeFormat('tr-TR', { timeZone: 'UTC', ...o }); return (t) => f.format(new Date(t + 'T00:00:00Z')) }
const T = { gun: bicim({ day: 'numeric' }), ay: bicim({ month: 'short' }), kisa: bicim({ day: 'numeric', month: 'short' }), uzun: bicim({ day: 'numeric', month: 'long', year: 'numeric' }), hafta: bicim({ weekday: 'long' }), hkisa: bicim({ weekday: 'short' }), tam: bicim({ day: 'numeric', month: 'long', weekday: 'long' }) }
const kac = (t) => gunNo(t) - gunNo(BUGUN)
const goreli = (t) => { const n = kac(t); return n === 0 ? 'bugün' : n === 1 ? 'yarın' : n === -1 ? 'dün' : n > 0 ? `${n} gün sonra` : n > -60 ? `${-n} gün önce` : `${Math.round(-n / 30)} ay önce` }
const sure = (dk) => { dk = Math.round(dk); const s = Math.floor(dk / 60), d = dk % 60; return s ? (d ? `${s} sa ${d} dk` : `${s} saat`) : `${d} dk` }
const saat = (dk) => { dk = ((dk % 1440) + 1440) % 1440; return `${String(Math.floor(dk / 60)).padStart(2, '0')}.${String(dk % 60).padStart(2, '0')}` }
const sayi = (n) => n.toLocaleString('tr-TR')
const K = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const tmdb = (yol, w) => `https://image.tmdb.org/t/p/w${w}${yol}`
const resim = (yol, w, ad, renk, sinif = '') => yol
  ? `<img class="${sinif}" src="${tmdb(yol, w)}" alt="" loading="lazy" decoding="async" style="background:${renk || '#8885'}" data-ad="${K(ad)}">`
  : `<span class="yok ${sinif}" style="background:${renk || '#5b6478'}">${K(ad)}</span>`
document.addEventListener('error', (e) => {
  const i = e.target
  if (i.tagName === 'IMG' && i.dataset.ad !== undefined) { const s = document.createElement('span'); s.className = 'yok ' + i.className; s.style.background = i.style.background; s.textContent = i.dataset.ad; i.replaceWith(s) }
}, true)
const IK = { ara: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>', tamam: '<path d="M20 6 9 17l-5-5"/>', oynat: '<path d="M7 4.5v15l12-7.5z" fill="currentColor"/>', arti: '<path d="M12 5v14M5 12h14"/>', eksi: '<path d="M5 12h14"/>', sag: '<path d="m9 6 6 6-6 6"/>', sol: '<path d="m15 6-6 6 6 6"/>', degis: '<path d="M3 7h13l-3-3M21 17H8l3 3"/>', takvim: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>', menu: '<path d="M4 7h16M4 12h16M4 17h16"/>', ay: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z"/>', etiket: '<path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9z"/><circle cx="8" cy="8" r="1.3"/>', yukle: '<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>', ev: '<path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z"/>' }
const ik = (a) => `<svg class="ik" viewBox="0 0 24 24" aria-hidden="true">${IK[a]}</svg>`

// ── Veri hâlleri ────────────────────────────────────────────────
const SENTETIK = { id: -1, ad: "Boğaziçi'nin Kayıp Günlükleri: Kanlıca'daki Yalının Anlatılmamış Hikâyesi ve Mektuplar", oz: '', af: null, ar: null, bitti: false, tur: [], ozet: '', kanal: [], puan: 0, renk: '#6d5a72', oy: [], nerede: [], sez: [[1, '1. Sezon', '', Array.from({ length: 13 }, (_, i) => [i === 3 ? "Kimsenin Açmadığı Mektubun İçinden Çıkan Fotoğraf ve Kâhyanın Sakladığı Anahtar" : `${i + 1}. Bölüm`, i % 4 ? 0 : 135, i < 9 ? tarihten(gunNo('2026-10-29') + i * 7) : '', ''])]] }
const DIZI = new Map([...VERI.diziler, SENTETIK].map((d) => {
  d.bol = []
  for (const [s, , , b] of d.sez) b.forEach(([ad, dk, tarih, kare], i) => d.bol.push({ d, s, e: i + 1, ad, dk, tarih, kare, k: `${s}-${i + 1}`, cikti: !!tarih && tarih <= BUGUN }))
  const say = d.bol.map((b) => b.dk).filter(Boolean).sort((a, b) => a - b)
  d.orta = say[say.length >> 1] || 0
  return [d.id, d]
}))
// id: [izlenen son sezon, son bölüm, kaç gün önce, bölüm arası gün]
const ORTA = { 95396: [2, 6, 1, 1.2], 95480: [5, 3, 2, 1], 259909: [2, 8, 4, 7], 136315: [4, 1, 3, .7], 107113: [6, 4, 8, 7], 231254: [2, 1, 5, 2], 117488: [4, 5, 9, 7], 225171: [1, 4, 6, 1.5], 1438: [3, 7, 11, 2], 100088: [2, 3, 13, 3], 40417: [3, 8, 16, 1], 46648: [2, 2, 19, 3], 93740: [3, 4, 22, 3], 1104: [4, 6, 27, 2], 84773: [2, 2, 74, 4], 37854: [9, 20, 96, .4], 62560: [3, 5, 128, 2], 456: [7, 12, 210, 1], 136311: [2, 4, 61, 3], 95479: [1, 18, 150, 1] }
const TAM = { 125988: 90, 95557: 210, 250307: 180, 245927: 200, 126308: 400, 119051: 120, 94997: 100, 106379: 300, 111803: 500, 97546: 80, 1396: 900, 60059: 620, 1399: 1100, 70523: 700, 94605: 640, 76331: 560, 87108: 980, 66732: 330, 2316: 450, 1668: 1300, 83867: 520, 76479: 140, 60622: 380, 1398: 760, 77994: 840, 32519: 1500, 39176: 1200, 115678: 60, 1429: 690 }
const BEKLE = [57243, 39892, 42009, 112745, 209867, 337372, 130853]
const kur = {
  yogun() {
    const g = new Map()
    for (const [id, [s, e, once, ara]] of Object.entries(ORTA)) { const d = DIZI.get(+id); if (!d) continue; const l = d.bol.filter((b) => b.cikti && (b.s < s || (b.s === s && b.e <= e))); g.set(+id, new Map(l.map((b, i) => [b.k, tarihten(gunNo(BUGUN) - once - Math.floor((l.length - 1 - i) * ara))]))) }
    // Gerçek hayat: arada atlanmış bölüm de var
    g.get(1438)?.delete('3-4')
    for (const [id, once] of Object.entries(TAM)) { const d = DIZI.get(+id); if (!d) continue; const l = d.bol.filter((b) => b.cikti); g.set(+id, new Map(l.map((b, i) => [b.k, tarihten(gunNo(BUGUN) - once - (l.length - 1 - i))]))) }
    return { izle: g, bekle: BEKLE.filter((i) => DIZI.has(i)), film: 312, filmListe: VERI.liste, yarim: { f: VERI.liste[3], dk: 47 } }
  },
  bos: () => ({ izle: new Map(), bekle: [], film: 0, filmListe: [], yarim: null }),
  uzun() {
    const g = new Map(), al = (id, n, once) => { const l = DIZI.get(id).bol.filter((b) => b.cikti).slice(0, n); g.set(id, new Map(l.map((b, i) => [b.k, tarihten(gunNo(BUGUN) - once - (l.length - 1 - i))]))) }
    al(-1, 3, 1); al(456, 512, 2); al(84773, 10, 3); al(209867, 6, 5)
    if (DIZI.has(46195)) al(46195, 21, 6)
    if (DIZI.has(77696)) al(77696, 40, 8)
    al(39176, 31, 12); al(37854, 900, 14)
    return { izle: g, bekle: [39892], film: 7, filmListe: VERI.liste.slice(0, 5), yarim: null }
  },
}
const M = {
  hal: 'yogun', ekran: 'bugun', id: 0, filmIzlendi: new Set(), atla: new Set(),
  sec(h) { this.hal = h; Object.assign(this, kur[h]()); this.filmIzlendi = new Set(); this.atla = new Set() },
  iz(id) { return this.izle.get(id) || new Map() },
  ilerleme(d) { const g = this.iz(d.id), c = d.bol.filter((b) => b.cikti); const kalanlar = c.filter((b) => !g.has(b.k)); return { izlenen: g.size, cikan: c.length, toplam: d.bol.length, kalan: kalanlar, dk: kalanlar.reduce((n, b) => n + (b.dk || d.orta), 0), belirsiz: kalanlar.some((b) => !b.dk && !d.orta), son: [...g.values()].sort().at(-1) } },
  // Sıradaki: son izlenenden sonraki ilk izlenmemiş; yoksa baştaki atlanmış bölüm
  sonraki(d) { const g = this.iz(d.id), c = d.bol.filter((b) => b.cikti); let j = -1; c.forEach((b, i) => { if (g.has(b.k)) j = i }); return c.slice(j + 1).find((b) => !g.has(b.k)) || c.find((b) => !g.has(b.k)) },
  gelecek(d) { return d.bol.find((b) => b.tarih > BUGUN) },
  sirada() { const o = []; for (const id of this.izle.keys()) { const d = DIZI.get(id), i = this.ilerleme(d); if (i.izlenen && i.kalan.length) o.push({ d, b: this.sonraki(d), ...i, uyku: kac(i.son) < -45 }) } return o.sort((a, b) => (a.son < b.son ? 1 : -1)) },
  guncel() { return [...this.izle.keys()].map((i) => DIZI.get(i)).filter((d) => { const i = this.ilerleme(d); return i.izlenen && !i.kalan.length }) },
  yakinda(gun = 60) {
    const o = []
    for (const id of new Set([...this.izle.keys(), ...this.bekle])) { const d = DIZI.get(id), l = d.bol.filter((b) => b.tarih > BUGUN && kac(b.tarih) <= gun); if (l[0]) o.push({ tarih: l[0].tarih, d, b: l[0], fazla: l.length - 1 }) }
    if (this.hal !== 'bos') for (const f of VERI.gelen) if (f[4] > BUGUN) o.push({ tarih: f[4], f })
    return o.sort((a, b) => (a.tarih < b.tarih ? -1 : 1))
  },
  isaretle(d, bolumler, metin) {
    const once = this.izle.get(d.id) ? new Map(this.izle.get(d.id)) : null
    const g = new Map(once || []); const kaldir = bolumler.every((b) => g.has(b.k))
    for (const b of bolumler) kaldir ? g.delete(b.k) : g.set(b.k, BUGUN)
    g.size ? this.izle.set(d.id, g) : this.izle.delete(d.id)
    bildir(metin || (kaldir ? 'İzleme işareti kalktı' : bolumler.length === 1 ? `${kirp(d.ad)}, ${bolumler[0].s}. sezon ${bolumler[0].e}. bölüm izlendi` : `${bolumler.length} bölüm izlendi`), () => { once ? this.izle.set(d.id, once) : this.izle.delete(d.id); P.ciz() })
  },
}
const kirp = (s, n = 34) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s)
const bolumAdi = (b) => (/^\d+\. ?Bölüm$/i.test(b.ad) || !b.ad ? (b.cikti ? `${b.e}. bölüm` : 'Adı duyurulmadı') : b.ad)
const SB = (b) => `${b.s}. sezon ${b.e}. bölüm`

// ── Bildirim, arama, gezinme ────────────────────────────────────
let sayac
function bildir(metin, geri) {
  const k = document.getElementById('bildirim'); clearTimeout(sayac)
  k.innerHTML = `<div><span>${K(metin)}</span>${geri ? '<button>Geri al</button>' : ''}</div>`
  if (geri) k.querySelector('button').onclick = () => { k.innerHTML = ''; geri() }
  sayac = setTimeout(() => (k.innerHTML = ''), geri ? 6000 : 3500)
}
const MENU = ['Bugün', 'Dizilerim', 'Takvim', 'Koleksiyon', 'Keşfet', 'Öneriler', 'Geçmiş', 'Profil']
const menu = (n = MENU.length) => MENU.slice(0, n).map((a) => a === 'Bugün' ? `<button data-git="bugun" ${M.ekran === 'bugun' ? 'aria-current="page"' : ''}>${a}</button>` : `<button data-sonra="${a}">${a}${a === 'Koleksiyon' && M.bekle.length + M.filmListe.length ? `<b class="say">${M.bekle.length + M.filmListe.length}<span class="gizli"> bekliyor</span></b>` : ''}</button>`).join('')
const logo = `<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M20 7.2A9 9 0 1 0 20 16.8" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/><path d="M10.5 8.6v6.8l5.6-3.4z" fill="currentColor"/></svg>`
const ara = document.getElementById('ara')
function aramaAc() {
  ara.innerHTML = `<label><span class="gizli">Film ya da dizi ara</span><input type="search" placeholder="Film ya da dizi ara" autocomplete="off"></label><ul></ul><p></p>`
  const [g, l, p] = [ara.querySelector('input'), ara.querySelector('ul'), ara.querySelector('p')]
  const sade = (s) => s.toLocaleLowerCase('tr').normalize('NFD').replace(/\p{M}/gu, '').replace(/ı/g, 'i')
  const bak = () => {
    const q = sade(g.value.trim()); l.innerHTML = ''; p.textContent = ''
    if (q.length < 2) { p.textContent = 'En az iki harf yaz.'; return }
    const r = [...DIZI.values()].filter((d) => sade(d.ad + ' ' + d.oz).includes(q)).slice(0, 6), f = VERI.film.filter((x) => sade(x[1]).includes(q)).slice(0, 4)
    l.innerHTML = r.map((d) => `<li><button data-dizi="${d.id}">${resim(d.af, 92, d.ad, d.renk)}<span><span class="kirp2">${K(d.ad)}</span><small>Dizi, ${d.bol[0]?.tarih.slice(0, 4) || ''}${M.iz(d.id).size ? ', izliyorsun' : ''}</small></span></button></li>`).join('') + f.map((x) => `<li><button data-sonra="Film sayfası">${resim(x[2], 92, x[1])}<span>${K(x[1])}<br><small>Film, ${x[3]}</small></span></button></li>`).join('')
    if (!r.length && !f.length) p.textContent = `"${g.value}" için sonuç yok. Özgün adıyla da deneyebilirsin.`
  }
  g.oninput = bak; bak(); ara.showModal()
}
ara.addEventListener('click', (e) => { if (e.target === ara) ara.close() })

// ── Çizim ───────────────────────────────────────────────────────
const kok = document.getElementById('kok')
const P = {
  yonler: [], no: 0, hesap: null,
  ciz(basa) {
    const y = this.yonler[this.no]; const odak = document.activeElement?.dataset?.o
    const kay = [...kok.querySelectorAll('[data-kay]')].map((e) => [e.dataset.kay, e.scrollLeft])
    document.body.className = y.sinif + (kare ? ' kare' : '')
    if (basa) kok.innerHTML = ''
    kok.innerHTML = M.ekran === 'bugun' ? y.bugun() : y.dizi(DIZI.get(M.id))
    y.sonra?.(kok, !!basa)
    // Etkin sezon görünür alanda başlasın
    if (basa) kok.querySelectorAll('[data-kay] [data-sezon][aria-pressed=true]').forEach((e) => { const u = e.closest('[data-kay]'); u.scrollLeft += e.getBoundingClientRect().left - u.getBoundingClientRect().left - u.clientWidth / 2 + 30 })
    if (!basa) for (const [k, x] of kay) { const e = kok.querySelector(`[data-kay="${k}"]`); if (e) e.scrollLeft = x }
    if (odak) (kok.querySelector(`[data-o="${CSS.escape(odak)}"]`) || (basa ? null : kok.querySelector('h1[tabindex]')))?.focus({ preventScroll: true })
    if (basa) scrollTo(0, 0)
    halCiz(); adres()
  },
  git(ekran, id) { M.ekran = ekran; if (id !== undefined) { M.id = +id; this.sezon = null; this.bolum = null } ara.open && ara.close(); this.ciz(true) },
}
const q0 = new URLSearchParams(location.search), kare = q0.has('kare')
function adres() { const u = new URL(location); u.searchParams.set('hal', M.hal); u.searchParams.set('ekran', M.ekran); M.ekran === 'dizi' ? u.searchParams.set('id', M.id) : u.searchParams.delete('id'); history.replaceState(null, '', u) }
const HAL = [['yogun', 'Yoğun'], ['bos', 'Yeni'], ['uzun', 'Uzun/eksik']]
function halCiz() { document.getElementById('hal').innerHTML = HAL.map(([k, a]) => `<button data-hal="${k}" aria-pressed="${M.hal === k}">${a}</button>`).join('') + `<button data-ekran aria-pressed="${M.ekran === 'dizi'}">${M.ekran === 'dizi' ? 'Dizi' : 'Bugün'} ⇄</button>` }
const ornekDizi = () => ({ yogun: 95396, bos: 95396, uzun: 456 })[M.hal]
document.addEventListener('click', (e) => {
  const b = e.target.closest('button,a'); if (!b) return; const v = b.dataset
  if (v.hal) { M.sec(v.hal); M.id = ornekDizi(); P.sezon = P.bolum = null; return P.ciz(true) }
  if ('ekran' in v) return P.git(M.ekran === 'dizi' ? 'bugun' : 'dizi', M.id || ornekDizi())
  if (v.dizi) return P.git('dizi', v.dizi)
  if (v.git) return P.git(v.git)
  if (v.ara !== undefined) return aramaAc()
  if (v.sonra) { ara.open && ara.close(); return bildir(`${v.sonra}: bu prototipte yalnız Bugün ve dizi sayfası var`) }
  if (v.izledim) { const [id, k] = v.izledim.split(':'), d = DIZI.get(+id), x = d.bol.find((y) => y.k === k); P.yeni = v.izledim; M.isaretle(d, [x]); return P.ciz() }
  if (v.sezonu) { const [id, s] = v.sezonu.split(':').map(Number), d = DIZI.get(id), l = d.bol.filter((x) => x.s === s && x.cikti), g = M.iz(id), eksik = l.filter((x) => !g.has(x.k)); if (l.length) M.isaretle(d, eksik.length ? eksik : l); return P.ciz() }
  if (v.film) { const ad = v.ad; M.filmIzlendi.add(+v.film); bildir(`${kirp(ad)} izlendi`, () => { M.filmIzlendi.delete(+v.film); P.ciz() }); return P.ciz() }
  if (v.liste) { const id = +v.liste, var_ = M.bekle.includes(id); M.bekle = var_ ? M.bekle.filter((x) => x !== id) : [...M.bekle, id]; bildir(var_ ? 'Listenden çıktı' : 'Listene eklendi', () => { M.bekle = var_ ? [...M.bekle, id] : M.bekle.filter((x) => x !== id); P.ciz() }); return P.ciz() }
  P.yonler[P.no].tik?.(b, v)
})
document.addEventListener('keydown', (e) => {
  if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || ara.open) return
  if (e.key === '/' || ((e.ctrlKey || e.metaKey) && e.key === 'k')) { e.preventDefault(); aramaAc() }
})
