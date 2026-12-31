// Yön 3, Şehir: sürükleyici, gece. İmza: her dizi bir bina, her kat bir sezon, her pencere bir bölüm. İzledikçe ışık yanar.
;(() => {
  let sec = null
  const ust = () => `<a class="gec" href="#ana">İçeriğe geç</a><header class="ust"><button class="logo" data-git="bugun">${logo}<span>CineTrack</span></button><nav aria-label="Ana menü">${menu()}</nav><button class="yuvar" data-ara aria-label="Ara">${ik('ara')}</button></header>`
  const alt = () => `<footer class="dip"><p>Film ve dizi bilgisi TMDB'den gelir. CineTrack, TMDB tarafından onaylanmış ya da desteklenmiş değildir.</p></footer><nav class="altm" aria-label="Alt menü">${menu(4)}<button data-sonra="Menü">Menü</button></nav>`
  // Koyu afiş renginde sönük pencereler kaybolmasın
  const acikla = (r) => { const v = [1, 3, 5].map((i) => parseInt(r.slice(i, i + 2), 16)), l = Math.max(...v); return l > 120 ? r : '#' + v.map((x, i) => Math.round(x * .45 + [96, 110, 190][i] * .55).toString(16).padStart(2, '0')).join('') }
  const rast = (n) => { const x = Math.sin(n * 12.9898) * 43758.5453; return x - Math.floor(x) }

  // Bina: pencere boyu bölüm sayısına göre küçülür, kat = sezon (sığmayan sezon birkaç sıraya bölünür)
  function bina(d, azamiH, o = 1) {
    const g = M.iz(d.id), n = d.bol.length, sira = M.sonraki(d)
    const [pw, ph, bo] = (n > 500 ? [4, 5, 2] : n > 160 ? [6, 8, 3] : n > 70 ? [8, 11, 4] : n > 24 ? [11, 14, 5] : [16, 19, 7]).map((x) => x * o)
    const kat = Math.max(3 * o, bo * .9), sayiS = d.sez.map((s) => s[3].length); let c = 3
    const satir = (c) => sayiS.reduce((a, x) => a + Math.ceil(x / c), 0)
    while (satir(c) * (ph + bo) + sayiS.length * kat > azamiH && c < 60) c++
    c = Math.min(c, Math.max(...sayiS))
    const ken = 8 * o + bo, W = c * (pw + bo) - bo + ken * 2, H = satir(c) * (ph + bo) + sayiS.length * kat + ken
    const yol = { a: '', k: '', y: '' }; let y = H - ken / 2, ipucu = null, katlar = ''
    for (const [s, , , l] of d.sez) {
      l.forEach((_, i) => { const b = d.bol.find((q) => q.s === s && q.e === i + 1) || {}; const px = ken + (i % c) * (pw + bo), py = y - (Math.floor(i / c) + 1) * (ph + bo) + bo; const p = `M${px.toFixed(1)} ${py.toFixed(1)}h${pw}v${ph}h${-pw}z`; if (sira && b.k === sira.k) ipucu = [px, py]; else yol[g.has(b.k) ? 'a' : b.cikti ? 'k' : 'y'] += p })
      y -= Math.ceil(l.length / c) * (ph + bo) + kat
      katlar += `M0 ${(y + kat / 2 + bo / 2).toFixed(1)}h${W}`
    }
    const cati = Math.abs(d.id) % 4, up = 34, gl = M.gelecek(d)
    const tepe = gl ? `<path d="M${W * .3} 0V-30M${W * .3 - 12} -24H${W * .3 + Math.min(44, W * .6)}M${W * .3 + 26} -24v12" stroke="#ffb14a" stroke-width="2.5" fill="none"/>` : cati === 0 ? `<path d="M${W / 2} 0v-24" stroke="${d.renk}" stroke-width="2.5"/><circle cx="${W / 2}" cy="-26" r="3" fill="#ff6b6b"/>` : cati === 1 ? `<path d="M${W * .2} 0v-12h${W * .32}v12" fill="${d.renk}" opacity=".7"/>` : cati === 2 ? `<path d="M0 0 L${W / 2} -16 L${W} 0z" fill="${d.renk}" opacity=".75"/>` : ''
    const rk = acikla(d.renk), id = `g${d.id}${o}`.replace(/\W/g, '')
    return { W, H, svg: `<svg width="${W.toFixed(1)}" height="${(H + up).toFixed(1)}" viewBox="0 ${-up} ${W.toFixed(1)} ${(H + up).toFixed(1)}" aria-hidden="true">
      <linearGradient id="${id}" x1="0" x2="1"><stop offset="0" stop-color="${rk}" stop-opacity=".95"/><stop offset=".12" stop-color="${rk}" stop-opacity=".62"/><stop offset="1" stop-color="${rk}" stop-opacity=".3"/></linearGradient>
      ${tepe}<path d="M0 0h${W}v${H}h${-W}z" fill="#1b2350"/><path d="M0 0h${W}v${H}h${-W}z" fill="url(#${id})"/><path d="${katlar}" stroke="#0d1233" stroke-opacity=".45" stroke-width="1.5"/>
      <path class="kapali" d="${yol.k}"/><path class="insaat" d="${yol.y}"/><path class="acik" d="${yol.a}"/>${ipucu ? `<rect class="hale" x="${ipucu[0] - 4 * o}" y="${ipucu[1] - 4 * o}" width="${pw + 8 * o}" height="${ph + 8 * o}" rx="${3 * o}"/><rect class="siradaki" x="${ipucu[0]}" y="${ipucu[1]}" width="${pw}" height="${ph}"/>` : ''}</svg>` }
  }
  const yildiz = (n) => `<svg class="yildiz" aria-hidden="true">${Array.from({ length: n }, (_, i) => { let x = rast(i + 1) * 100, y = rast(i + 777) ** 1.3 * 74; if (x < 66 && y < 42) y = 42 + (y / 42) * 34; return [x, y] }).map(([x, y], i) => `<circle cx="${x.toFixed(2)}%" cy="${y.toFixed(2)}%" r="${(.7 + rast(i + 99) ** 3 * 1.7).toFixed(2)}" opacity="${(.45 + rast(i + 5) * .55).toFixed(2)}"/>`).join('')}</svg>`
  const suslu = (l) => `<div class="arka" aria-hidden="true">${l.map((d) => `<span>${bina(d, 262, .78).svg}</span>`).join('')}</div>`

  function panel(d) {
    const i = M.ilerleme(d), b = M.sonraki(d), gl = M.gelecek(d)
    return `<section class="panel" aria-label="Seçili dizi">${b && (b.kare || d.ar) ? `<img src="${tmdb(b.kare || d.ar, 780)}" alt="" data-ad="">` : ''}<div><h2><button data-dizi="${d.id}" class="kirp2">${K(d.ad)}</button></h2>
      ${b ? `<p class="bn"><b>${SB(b)}</b><span class="kirp">${K(bolumAdi(b))}${b.dk ? `, ${b.dk} dk` : ''}</span></p>` : `<p class="bn"><b>Bütün ışıklar yanıyor</b>${gl ? `<span>Yeni bölüm ${T.tam(gl.tarih)}</span>` : ''}</p>`}
      <div class="dg">${b ? `<button class="ana" data-o="on" data-izledim="${d.id}:${b.k}">${ik('tamam')}İzledim, ışığı yak</button><button class="cam" data-sonra="Oynatıcı">${ik('oynat')}İzle</button>` : `<button class="cam" data-dizi="${d.id}">Binaya gir</button>`}</div>
      <p class="kl">${i.kalan.length ? `<b class="say">${i.kalan.length}</b> pencere karanlık${i.dk ? `, ${sure(i.dk)}` : ''}` : `${i.izlenen} pencere yanıyor`}</p></div></section>`
  }
  const sokak = (l) => `<ul class="sokak" data-kay="sk">${l.map((d) => { const b = bina(d, innerWidth < 700 ? 200 : 312), i = M.ilerleme(d); return `<li style="--w:${b.W}px"><button data-sec="${d.id}" data-o="b${d.id}" ${sec === d.id ? 'aria-pressed="true"' : 'aria-pressed="false"'} aria-label="${K(d.ad)}, ${i.toplam} bölümden ${i.izlenen} izlendi">${b.svg}<span class="tab">${K(kirp(d.ad, 33))}</span></button></li>` }).join('')}</ul>`
  function bugun() {
    const s = M.sirada(), canli = s.filter((x) => !x.uyku), uyku = s.filter((x) => x.uyku), tamam = M.guncel(), y = M.yakinda()
    if (!M.izle.size) return ust() + bos() + alt()
    const hep = canli.length ? canli.map((x) => x.d) : tamam
    if (!M.izle.has(sec)) sec = hep[0].id
    const isik = [...M.izle.values()].reduce((n, g) => n + g.size, 0), filmler = M.filmListe.filter((x) => !M.filmIzlendi.has(x[0])), nf = M.film + M.filmIzlendi.size
    return ust() + `<main id="ana"><section class="sahne">${yildiz(nf)}${suslu(tamam.concat(uyku.map((x) => x.d)))}
      <div class="bas"><p>${T.tam(BUGUN)}</p><h1 tabindex="-1">Şehrinde <span class="say">${sayi(isik)}</span> pencere yanıyor.</h1><p class="ac">Bina dizi, kat sezon, pencere bölüm.${nf ? ` Gökte ${nf} film.` : ''}</p></div>${panel(DIZI.get(sec))}${sokak(hep)}</section>
    <div class="alan">
    <section class="ins"><div class="bb"><h2>İnşaatta</h2><p>Takip ettiklerinin yeni bölümleri</p><button class="lnk" data-sonra="Takvim">Takvim${ik('sag')}</button></div><ol data-kay="in">${y.slice(0, 9).map((x) => { const d = x.d; return `<li><button ${d ? `data-dizi="${d.id}"` : 'data-sonra="Film sayfası"'}><img src="${tmdb(d ? d.ar || d.af : x.f[3], 500)}" alt="" loading="lazy" data-ad=""><span class="gs"><b class="say">${kac(x.tarih)}</b> gün</span><strong class="kirp2">${K(d ? d.ad : x.f[1])}</strong><small>${T.kisa(x.tarih)} ${T.hkisa(x.tarih)}, ${d ? `S${x.b.s} B${x.b.e}` : 'film'}</small></button></li>` }).join('')}</ol></section>
    ${uyku.length ? `<section><div class="bb"><h2>Işığı yarım kalan binalar</h2><p>Bir buçuk aydır uğramadın</p></div><ul class="uyku">${uyku.map((x) => `<li><button data-dizi="${x.d.id}">${resim(x.d.af, 92, x.d.ad, x.d.renk)}<span><strong class="kirp">${K(x.d.ad)}</strong><small>S${x.b.s} B${x.b.e} önünde, ${goreli(x.son)}</small></span></button></li>`).join('')}</ul></section>` : ''}
    ${filmler.length ? `<section><div class="bb"><h2>Göğe eklenecek filmler</h2><p>Listende ${filmler.length} film var; izledikçe birer yıldız olurlar</p></div><ul class="film" data-kay="fl">${filmler.map((x) => `<li>${resim(x[2], 342, x[1], x[9])}<button class="yak" data-film="${x[0]}" data-ad="${K(x[1])}" aria-label="${K(x[1])} izledim">${ik('tamam')}</button><strong class="kirp2">${K(x[1])}</strong><small>${sure(x[5])}</small></li>`).join('')}</ul></section>` : ''}</div></main>` + alt()
  }
  function bos() {
    const o = [95396, 1396, 95480, 77994, 136315, 115678, 126308].map((i) => DIZI.get(i))
    return `<main id="ana"><section class="sahne yeni">${yildiz(26)}<div class="bas"><p>${T.tam(BUGUN)}</p><h1 tabindex="-1">Şehrin karanlık. İlk ışığı yak.</h1><p class="ac">Her dizi bir bina, her bölüm bir pencere. İzlediğin bölümü işaretle, penceresi yansın.</p><div class="dg"><button class="ana" data-ara>${ik('ara')}İzlediğin diziyi bul</button><button class="cam" data-sonra="Yedekten geri yükleme">${ik('yukle')}Yedekten geri yükle</button></div><p class="gv">Şehrin yalnız bu tarayıcıda durur. Hesap gerekmez.</p></div>
      ${sec && DIZI.has(sec) ? panel(DIZI.get(sec)) : ''}${sokak(o)}</section>
      <div class="alan"><section><div class="bb"><h2>Bu hafta dizilerde</h2><button class="lnk" data-sonra="Keşfet">Keşfet${ik('sag')}</button></div><ul class="film" data-kay="fl">${VERI.dizihafta.map((x) => `<li><button ${DIZI.has(x[0]) ? `data-dizi="${x[0]}"` : 'data-sonra="Bu dizinin sayfası"'}>${resim(x[2], 342, x[1], x[4])}<strong class="kirp2">${K(x[1])}</strong></button></li>`).join('')}</ul></section></div></main>`
  }
  function dizi(d) {
    const i = M.ilerleme(d), b = M.sonraki(d), g = M.iz(d.id), gl = M.gelecek(d), se = P.bolum && d.bol.find((x) => x.k === P.bolum) || b || gl || d.bol.at(-1), goz = g.has(se.k)
    const cok = d.sez.length > 12, az = i.toplam <= 30, acik = P.sezon ?? se.s
    return ust() + `<main id="ana" class="dz" style="--r:${d.renk}"><section class="sahne dzs">${yildiz(90)}<div class="bilgi"><div class="bas"><p>${[d.bol[0]?.tarih.slice(0, 4), d.bitti ? 'Bitti' : 'Sürüyor', ...d.tur.slice(0, 2)].filter(Boolean).join(', ')}</p><h1 tabindex="-1" class="${d.ad.length > 40 ? 'uz' : ''}">${K(d.ad)}</h1><p class="ac">${i.kalan.length ? (i.izlenen ? `${i.toplam} pencereden ${i.izlenen} tanesi yanıyor. Kalan ${i.kalan.length} bölüm${i.dk ? `, ${sure(i.dk)}` : ''}.` : `${d.sez.length} kat, ${i.toplam} pencere. Hepsi karanlık.`) : `Yayınlanan ${i.izlenen} pencerenin hepsi yanıyor.${gl ? ` Sıradaki ${T.tam(gl.tarih)}.` : ''}`}</p></div>
      <section class="panel" aria-live="polite">${se.kare || d.ar ? `<img src="${tmdb(se.kare || d.ar, 780)}" alt="" data-ad="">` : ''}<div><p class="bn"><b>${SB(se)}</b><span>${se.tarih ? (se.cikti ? T.uzun(se.tarih) : `${T.uzun(se.tarih)}, ${goreli(se.tarih)}`) : 'Tarihi belli değil'}${se.dk ? `, ${se.dk} dk` : ''}</span></p><h2 class="kirp2">${K(bolumAdi(se))}</h2>
        <div class="dg">${se.cikti ? `<button class="ana ${goz ? 'yandi' : ''}" data-o="on" data-izledim="${d.id}:${se.k}">${ik('tamam')}${goz ? 'İzledin, geri al' : 'İzledim, ışığı yak'}</button><button class="cam" data-sonra="Oynatıcı">${ik('oynat')}İzle</button>` : ''}<button class="cam" data-liste="${d.id}" data-o="ls">${ik(M.bekle.includes(d.id) ? 'tamam' : 'arti')}${M.bekle.includes(d.id) ? 'Listende' : 'Listeme ekle'}</button></div></div></section></div>
      <div class="kule3 ${cok ? 'cok' : az ? 'az' : ''}"><div class="cati">${gl ? `<span>İnşaat sürüyor: ${T.kisa(gl.tarih)}</span>` : ''}</div>
        <ol>${[...d.sez].reverse().map(([s]) => { const h = d.bol.filter((x) => x.s === s), n = h.filter((x) => g.has(x.k)).length; if (cok && s !== acik) return `<li class="kapa"><button data-sezon="${s}" data-o="m${s}" aria-expanded="false"><b>${s}. kat</b><span class="mini" aria-hidden="true">${h.map((x) => `<i class="${g.has(x.k) ? 'a' : x.cikti ? '' : 'y'}"></i>`).join('')}</span><span class="say">${n}/${h.length}</span></button></li>`
          return `<li><div class="katb"><b>${s}. kat</b><span class="say">${n}/${h.length}</span><button data-sezonu="${d.id}:${s}" data-o="z${s}" aria-label="${s}. sezonu ${n === h.length ? 'sıfırla' : 'tamamla'}">${n === h.length ? 'Söndür' : 'Hepsini yak'}</button></div><div class="pen">${h.map((x) => `<button class="${g.has(x.k) ? 'a' : ''} ${x.cikti ? '' : 'y'} ${b === x ? 's' : ''}" ${az && x.kare && g.has(x.k) ? `style="--k:url(${tmdb(x.kare, 300)})"` : ''} data-bolum="${x.k}" data-o="p${x.k}" ${se === x ? 'aria-current="true"' : ''} aria-label="${SB(x)}, ${g.has(x.k) ? 'izlendi' : x.cikti ? 'izlenmedi' : 'yayınlanmadı'}">${x.e}</button>`).join('')}</div></li>` }).join('')}</ol></div></section>
      <div class="alan ikili"><section><h2>Konusu</h2><p>${K(d.ozet) || 'Türkçe özet henüz yok.'}</p></section><section><h2>Türkiye'de nerede</h2><p>${d.nerede.length ? K(d.nerede.join(', ')) : 'Abonelikle izlenebilen bir yer görünmüyor.'}</p></section>
      ${d.oy.length ? `<section class="tam"><h2>Oyuncular</h2><ul class="film oyn" data-kay="oy">${d.oy.map(([a, r, f]) => `<li>${resim(f, 185, a.split(' ').map((z) => z[0]).join(''), '#3c4a8c')}<strong>${K(a)}</strong><small class="kirp2">${K(r)}</small></li>`).join('')}</ul></section>` : ''}</div></main>` + alt()
  }
  P.yonler[2] = { sinif: 'sehir', bugun, dizi,
    sonra(k) { const e = k.querySelector('.sokak [aria-pressed=true]'), u = e?.closest('ul'); if (u && u.scrollWidth > u.clientWidth) { const a = e.getBoundingClientRect(), c = u.getBoundingClientRect(); if (a.left < c.left || a.right > c.right) u.scrollLeft += a.left - c.left - 40 } },
    tik(b, v) { if (v.sec) { sec = +v.sec; P.ciz() } if (v.sezon) { P.sezon = +v.sezon; P.bolum = `${v.sezon}-1`; const f = DIZI.get(M.id).bol.find((x) => x.s === P.sezon && !M.iz(M.id).has(x.k)); if (f) P.bolum = f.k; P.ciz(); kok.querySelector('.pen').closest('li').scrollIntoView({ block: 'center' }) }
      if (v.bolum) { P.bolum = v.bolum; P.ciz(); if (innerWidth < 900) kok.querySelector('.panel').scrollIntoView({ block: 'center', behavior: 'smooth' }) } } }
  addEventListener('resize', () => { clearTimeout(P.rt); P.rt = setTimeout(() => P.no === 2 && P.ciz(), 200) })
})()
