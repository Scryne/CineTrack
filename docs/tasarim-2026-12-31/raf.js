// Yön 2, Raf: dokunsal, koleksiyoncu. İmza: her dizi bir kutu sırtı; kurdele ne kadar inerse o kadar izlendi.
;(() => {
  let sec = null
  const ust = () => `<a class="gec" href="#ana">İçeriğe geç</a><header class="ust"><button class="logo" data-git="bugun">${logo}<span>CineTrack</span></button><nav aria-label="Ana menü">${menu()}</nav><button class="yuvar" data-ara aria-label="Ara">${ik('ara')}<span>Ara</span></button></header>`
  const alt = () => `<footer class="dip"><p>Film ve dizi bilgisi TMDB'den gelir. CineTrack, TMDB tarafından onaylanmış ya da desteklenmiş değildir.</p></footer><nav class="altm" aria-label="Alt menü">${menu(4)}<button data-sonra="Menü">Menü</button></nav>`
  const en = (n) => Math.round(Math.min(34 + Math.sqrt(n) * 3.1, 92))
  const boy = (id) => 262 + (Math.abs(id * 7) % 5) * 9
  // Sırt rengi afişin baskın renginden; yazı rengi parlaklığa göre
  const yazi = (r) => { const [a, b, c] = [1, 3, 5].map((i) => { const v = parseInt(r.slice(i, i + 2), 16) / 255; return v <= .04 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4 }); return .2126 * a + .7152 * b + .0722 * c > .19 ? '#14211d' : '#fff' }
  const sirt = (d, o, kur = true) => `<li><button class="sirt" data-sec="${d.id}" data-o="r${d.id}" ${sec === d.id ? 'aria-pressed="true"' : ''} style="--g:${en(d.bol.length)}px;--h:${boy(d.id)}px;--r:${d.renk};--y:${yazi(d.renk)};--o:${o}" aria-label="${K(d.ad)}, ${kur ? `yüzde ${Math.round(o * 100)} izlendi` : 'başlamadın'}">
    ${d.af ? `<img src="${tmdb(d.af, 185)}" alt="" loading="lazy" data-ad="">` : ''}<span class="et"><span>${K(d.ad)}</span></span>${kur ? '<i class="kurdele"></i>' : ''}</button></li>`
  const raf = (baslik, not, ic, kay, ek = '', sinif = '') => `<section class="raf ${sinif}"><div class="rb"><h2>${baslik}</h2><p>${not}</p>${ek}</div><div class="goz"><ul data-kay="${kay}">${ic}</ul></div></section>`
  const kutu = (d, sinif = '') => `<div class="kutu3 ${sinif}" style="--r:${d.renk};--w:${Math.min(en(d.bol.length), 60)}px">${resim(d.af, 500, d.ad, d.renk)}<i></i></div>`

  function onde(d) {
    const b = M.sonraki(d), i = M.ilerleme(d), gl = M.gelecek(d)
    return `<section class="onde" aria-label="Seçili dizi">${kutu(d)}<div class="kart"><p class="kst">${b ? `${i.izlenen ? 'Kurdele burada' : 'İlk bölümle başla'}: ${SB(b)}` : gl ? `Yeni bölüm ${T.tam(gl.tarih)}` : 'Hepsini izledin'}</p>
      <h2><button data-dizi="${d.id}">${K(d.ad)}</button></h2>${b ? `<div class="bk">${b.kare ? `<img src="${tmdb(b.kare, 500)}" alt="" data-ad="">` : ''}<div><strong class="kirp2">${K(bolumAdi(b))}</strong><p>${b.dk ? sure(b.dk) : 'Süresi belli değil'}, ${b.tarih ? T.uzun(b.tarih) : ''}</p></div></div>` : ''}
      <p class="kl">${i.kalan.length ? `Bitmesine <b>${i.kalan.length} bölüm</b>${i.dk ? `, ${sure(i.dk)}` : ''} var.` : `${i.izlenen} bölüm izledin.`}</p>
      <div class="dg">${b ? `<button class="ana" data-o="on" data-izledim="${d.id}:${b.k}">${ik('tamam')}İzledim</button><button class="iki2" data-sonra="Oynatıcı">${ik('oynat')}İzle</button>` : ''}<button class="iki2" data-dizi="${d.id}">Kutuyu aç</button></div></div></section>`
  }
  const yolda = (y) => `<section class="raf yol"><div class="rb"><h2>Yolda</h2><p>Paket, etiketindeki gün rafa çıkar.</p><button class="lnk" data-sonra="Takvim">Takvim${ik('sag')}</button></div><ul class="paketler" data-kay="pk">${y.slice(0, 9).map((x) => { const d = x.d; return `<li><button ${d ? `data-dizi="${d.id}"` : 'data-sonra="Film sayfası"'} class="paket">${resim(d ? d.af : x.f[2], 154, d ? d.ad : x.f[1], d?.renk)}<span class="pe"><b class="say">${T.gun(x.tarih)}</b><small>${T.ay(x.tarih)}</small></span><span class="pm"><strong class="kirp2">${K(d ? d.ad : x.f[1])}</strong><small>${d ? `S${x.b.s} B${x.b.e}` : 'Film'}, ${goreli(x.tarih)}</small></span></button></li>` }).join('')}</ul></section>`
  const filmler = () => {
    const l = VERI.film.slice(0, M.film), q = M.filmListe.filter((x) => !M.filmIzlendi.has(x[0]))
    return `<section class="raf"><div class="rb"><h2>Filmler</h2><p>${l.length} izlenen film, ${q.length} bekleyen</p><button class="lnk" data-sonra="Koleksiyon">Koleksiyon${ik('sag')}</button></div><div class="goz fg"><ul class="onyuz" data-kay="fb">${q.map((x) => `<li><button data-sonra="Film sayfası">${resim(x[2], 185, x[1], x[9])}<span class="gizli">${K(x[1])}</span></button><button class="mtik" data-film="${x[0]}" data-ad="${K(x[1])}" aria-label="${K(x[1])} izledim">${ik('tamam')}</button></li>`).join('')}</ul><div class="ince" role="img" aria-label="${l.length} izlenen filmin sırtı">${l.map((x) => { const h = (x[0] * 47) % 360; return `<i style="--h:${64 + (x[0] % 5) * 8}%;--c:oklch(${.42 + (x[0] % 7) * .06} .07 ${h})"></i>` }).join('')}</div></div></section>`
  }
  function bugun() {
    const s = M.sirada(), canli = s.filter((x) => !x.uyku), uyku = s.filter((x) => x.uyku), tamam = M.guncel(), y = M.yakinda()
    if (!M.izle.size) return ust() + bos() + alt()
    if (!DIZI.has(sec) || !M.izle.has(sec) && !M.bekle.includes(sec)) sec = (canli[0] || s[0] || { d: tamam[0] }).d.id
    const or = (d) => M.iz(d.id).size / d.bol.length, yakin = [...canli].sort((a, b) => a.kalan.length - b.kalan.length)[0]
    return ust() + `<main id="ana"><div class="sahne"><div class="bas"><p>${T.tam(BUGUN)}</p><h1 tabindex="-1">${canli.length ? `Rafında ${canli.length} yarım dizi var.` : 'Rafında yarım dizi kalmadı.'}</h1>${yakin ? `<p class="yk">Bitmeye en yakını <button data-sec="${yakin.d.id}">${K(kirp(yakin.d.ad, 30))}</button>, ${yakin.kalan.length} bölüm kaldı.</p>` : ''}</div>${onde(DIZI.get(sec))}</div>
    ${raf('Elinin altında', 'Kurdele ne kadar inmişse o kadar izledin. Kalın kutu, uzun dizi.', canli.map((x) => sirt(x.d, or(x.d))).join(''), 'r1', '', 'genis')}
    ${y.length ? yolda(y) : ''}
    ${uyku.length || M.bekle.length ? `<div class="cift">${uyku.length ? raf('Toz tutanlar', 'Bir buçuk aydır açılmadı.', uyku.map((x) => sirt(x.d, or(x.d))).join(''), 'r2') : ''}${M.bekle.length ? raf('Açılmamış', 'Listene ekledin, başlamadın.', M.bekle.map((i) => sirt(DIZI.get(i), 0, false)).join(''), 'r3') : ''}</div>` : ''}
    ${tamam.length ? raf('Bitirdiklerin ve güncel oldukların', `${tamam.length} dizi`, tamam.map((d) => sirt(d, or(d))).join(''), 'r4') : ''}
    ${filmler()}</main>` + alt()
  }
  function bos() {
    const o = [95396, 95480, 77994, 115678, 1396, 136315, 225171, 39176, 70523, 87108].map((i) => DIZI.get(i))
    return `<main id="ana"><div class="sahne"><div class="bas"><p>${T.tam(BUGUN)}</p><h1 tabindex="-1">Rafın hazır, ilk kutuyu koy.</h1><p class="yk">İzlediğin diziyi bul, kaldığın bölümü işaretle. Kurdele yerini tutar, raf kendiliğinden dolar.</p><div class="dg"><button class="ana" data-ara>${ik('ara')}İzlediğin diziyi bul</button><button class="iki2 kz" data-sonra="Yedekten geri yükleme">${ik('yukle')}Yedekten geri yükle</button></div><p class="gv">Raf yalnız bu tarayıcıda durur. Hesap gerekmez.</p></div>
      <div class="bosraf" aria-hidden="true"><div class="hayalet"></div><div class="hayalet i2"></div><div class="hayalet i3"></div></div></div>
      ${raf('Bunlardan biri tanıdık mı?', 'Birini çek; izlediysen işaretle, izlemediysen listene ekle.', o.map((d) => sirt(d, 0, false)).join(''), 'r1', '', 'genis')}${sec && DIZI.has(sec) ? onde(DIZI.get(sec)) : ''}
      <section class="raf yol"><div class="rb"><h2>Bu hafta filmlerde</h2><p></p><button class="lnk" data-sonra="Keşfet">Keşfet${ik('sag')}</button></div><div class="goz fg"><ul class="onyuz buyukk" data-kay="fb">${VERI.hafta.map((x) => `<li><button data-sonra="Film sayfası">${resim(x[2], 342, x[1], x[9])}<span class="gizli">${K(x[1])}</span></button></li>`).join('')}</ul></div></section></main>`
  }
  function dizi(d) {
    const i = M.ilerleme(d), b = M.sonraki(d), g = M.iz(d.id), gl = M.gelecek(d), sz = P.sezon ?? b?.s ?? gl?.s ?? d.sez.at(-1)[0], se = d.sez.find((x) => x[0] === sz), l = d.bol.filter((x) => x.s === sz), n = l.filter((x) => g.has(x.k)).length
    const cilt = (s) => { const h = d.bol.filter((x) => x.s === s[0]), k = h.filter((x) => g.has(x.k)).length; return `<li><button class="cilt" data-sezon="${s[0]}" data-o="c${s[0]}" aria-pressed="${s[0] === sz}" style="--w:${Math.round(Math.min(Math.max(34 + h.length * 1.5, 54), 92))}px;--o:${k / h.length}" aria-label="${s[0]}. sezon, ${h.length} bölümden ${k} izlendi"><b>${s[0]}</b><span>${k === h.length ? 'tamam' : k ? `${k}/${h.length}` : `${h.length} bölüm`}</span>${k ? '<i class="kurdele"></i>' : ''}</button></li>` }
    return ust() + `<main id="ana" class="dz"><div class="sahne">${kutu(d, 'dev')}<div class="bas"><p>${[d.bol[0]?.tarih.slice(0, 4), d.bitti ? 'Bitti' : 'Sürüyor', ...d.tur.slice(0, 2), d.kanal[0]].filter(Boolean).map(K).join(', ')}</p><h1 tabindex="-1" class="${d.ad.length > 40 ? 'uz' : ''}">${K(d.ad)}</h1>
      <p class="yk">${i.kalan.length ? (i.izlenen ? `Kurdele ${SB(b)}de. Bitmesine ${i.kalan.length} bölüm${i.dk ? `, ${sure(i.dk)}` : ''} var.` : `${d.sez.length} sezon, ${i.kalan.length} bölüm${i.dk ? `, ${sure(i.dk)}` : ''}. Kutu daha açılmadı.`) : gl ? `Yayınlananların hepsini izledin. Sıradaki ${T.tam(gl.tarih)}.` : `${i.izlenen} bölümün hepsini izledin.`}</p>
      <div class="dg">${b ? `<button class="ana" data-o="on" data-izledim="${d.id}:${b.k}">${ik('tamam')}S${b.s} B${b.e} izledim</button><button class="iki2 kz" data-sonra="Oynatıcı">${ik('oynat')}İzle</button>` : ''}<button class="iki2 kz" data-liste="${d.id}" data-o="ls">${ik(M.bekle.includes(d.id) ? 'tamam' : 'arti')}${M.bekle.includes(d.id) ? 'Listende' : 'Listeme ekle'}</button></div><div class="raf ciltler"><div class="goz"><ul data-kay="cl">${d.sez.map(cilt).join('')}</ul></div></div></div></div>
      <section class="kitap"><div class="sol">${resim(se[2] || d.af, 342, `${sz}. sezon`, d.renk)}<h2>${sz}. sezon</h2><p>${n ? `${l.length} bölümden ${n} tanesini izledin.` : `${l.length} bölüm`}</p><button class="iki2" data-sezonu="${d.id}:${sz}" data-o="sz">${l.filter((x) => x.cikti).every((x) => g.has(x.k)) && l.some((x) => x.cikti) ? 'Sezonu sıfırla' : 'Sezonu tamamla'}</button><h3>Konusu</h3><p>${K(d.ozet) || 'Türkçe özet henüz yok.'}</p><h3>Türkiye'de nerede</h3><p>${d.nerede.length ? K(d.nerede.join(', ')) : 'Abonelikle izlenebilen bir yer görünmüyor.'}</p></div>
        <div class="sag"><h2>İçindekiler</h2><ol>${l.map((x) => `<li class="${g.has(x.k) ? 'v' : ''} ${b === x ? 'sira' : ''} ${x.cikti ? '' : 'yakin'}"><span class="say no">${x.e}</span><strong class="kirp2">${K(bolumAdi(x))}</strong><i></i><small class="say">${x.cikti ? (x.dk ? `${x.dk} dk` : '') : x.tarih ? T.kisa(x.tarih) : 'tarihsiz'}</small>${x.cikti ? `<button class="mtik" data-o="e${x.k}" data-izledim="${d.id}:${x.k}" aria-pressed="${g.has(x.k)}" aria-label="${SB(x)} izledim">${ik('tamam')}</button>` : '<span class="mtik bosb"></span>'}</li>`).join('')}</ol></div></section>
      ${d.oy.length ? `<section class="oysec"><h2>Oyuncular</h2><ul data-kay="oy">${d.oy.map(([a, r, f]) => `<li>${resim(f, 185, a.split(' ').map((z) => z[0]).join(''), '#6f8a80')}<strong>${K(a)}</strong><small class="kirp2">${K(r)}</small></li>`).join('')}</ul></section>` : ''}</main>` + alt()
  }
  P.yonler[1] = { sinif: 'raf-y', bugun, dizi,
    tik(b, v) {
      if (v.sec) { sec = +v.sec; P.ciz(); const o = kok.querySelector('.onde'); if (o && o.getBoundingClientRect().top < 0) o.scrollIntoView({ block: 'start', behavior: 'smooth' }) }
      if (v.sezon) { P.sezon = +v.sezon; P.ciz() }
    } }
})()
