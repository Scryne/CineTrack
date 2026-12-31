// Yön 1, Akşam: açık, sakin, zamana göre kurulu. İmza: akşam çizelgesi (bölümler süreleri kadar yer kaplar).
;(() => {
  const S = { bas: 20 * 60 + 30, dk: 150, tempo: 2, film: null, hepsi: false }
  const AZAMI = 240
  function plan() {
    const aday = M.sirada().filter((x) => !x.uyku && !M.atla.has(x.d.id)), o = []; let t = 0, tur = 0
    if (S.film && !M.filmIzlendi.has(S.film[0])) { o.push({ film: S.film, dk: S.film[5] }); t = S.film[5] }
    const sig = (dk) => t + dk <= S.dk
    while (tur < 6 && aday.length) {
      let koydu = false
      for (const x of aday) { const b = x.kalan.filter((y) => x.d.bol.indexOf(y) >= x.d.bol.indexOf(x.b))[tur]; if (!b) continue; const dk = b.dk || x.d.orta || 45; if (sig(dk)) { o.push({ x, b, dk, tahmin: !b.dk }); t += dk; koydu = true } else if (!o.length) { o.push({ x, b, dk, tahmin: !b.dk }); t += dk } }
      if (!koydu) break; tur++
    }
    // Aynı dizinin bölümleri arka arkaya gelsin
    const sirali = o.filter((p) => p.film); for (const p of o) if (!p.film && !sirali.includes(p)) sirali.push(...o.filter((q) => q.x?.d === p.x.d))
    const kalan = aday.find((x) => !o.some((p) => p.x?.d === x.d))
    return { o: sirali, t, sonra: kalan && { x: kalan, b: kalan.b, dk: kalan.b.dk || kalan.d.orta || 45 } }
  }
  const aksam = (dk) => { const n = Math.ceil(dk / Math.max(S.dk, 30)); return n <= 1 ? 'bir akşamda biter' : n > 60 ? `yaklaşık ${Math.round(n / 30)} ay sürer` : `${n} akşamda biter` }
  const ust = () => `<a class="gec" href="#ana">İçeriğe geç</a><header class="ust"><button class="logo" data-git="bugun">${logo}<span>CineTrack</span></button><nav aria-label="Ana menü">${menu()}</nav><button class="yuvar" data-ara aria-label="Ara">${ik('ara')}</button></header>`
  const alt = () => `<footer class="dip"><p>Film ve dizi bilgisi TMDB'den gelir. CineTrack, TMDB tarafından onaylanmış ya da desteklenmiş değildir.</p></footer><nav class="altm" aria-label="Alt menü">${menu(4)}<button data-sonra="Menü">Menü</button></nav>`
  const seritler = (d) => { const g = M.iz(d.id); return `<span class="serit" role="img" aria-label="${g.size} / ${d.bol.length} bölüm izlendi">${d.sez.map(([s, , , b]) => { const l = d.bol.filter((x) => x.s === s), n = l.filter((x) => g.has(x.k)).length; return `<i style="flex:${b.length}"><b style="width:${(n / b.length) * 100}%"></b></i>` }).join('')}</span>` }

  function cizelge() {
    const { o, t, sonra } = plan(), son = S.bas + S.dk; let c = S.bas
    const blok = o.map((p, i) => {
      const b0 = c; c += p.dk; const d = p.x?.d
      const gor = p.film ? p.film[3] : p.b.kare || d.ar
      return `<li class="blok" style="--dk:${p.dk};--r:${p.film ? p.film[9] : d.renk}">
        ${gor ? `<img src="${tmdb(gor, 500)}" alt="" data-ad="">` : ''}
        <div class="blok-y"><span class="saat say">${saat(b0)}</span>
          <strong class="kirp2">${p.film ? K(p.film[1]) : `<button data-dizi="${d.id}">${K(d.ad)}</button>`}</strong>
          <span class="kirp">${p.film ? 'Film' : `S${p.b.s} B${p.b.e}`}, ${p.tahmin ? 'süresi belli değil' : `<span class="say">${sure(p.dk)}</span>`}</span></div>
        <div class="blok-d">${p.film ? `<button class="tik" data-film="${p.film[0]}" data-ad="${K(p.film[1])}" aria-label="${K(p.film[1])} izledim">${ik('tamam')}</button><button class="tik" data-filmcik aria-label="Filmi akşamdan çıkar">${ik('degis')}</button>` : `<button class="tik" data-o="b${i}" data-izledim="${d.id}:${p.b.k}" aria-label="${K(d.ad)} ${SB(p.b)} izledim">${ik('tamam')}</button><button class="tik" data-atla="${d.id}" aria-label="${K(d.ad)} yerine başka bir şey koy">${ik('degis')}</button>`}</div>
      </li>`
    }).join('')
    const cizgi = Array.from({ length: 5 }, (_, i) => `<span style="--x:${(i * 60) / AZAMI}">${saat(S.bas + i * 60)}</span>`).join('')
    return `<section class="gok" aria-label="Akşam çizelgesi">
      <div class="gok-ust"><label class="sure"><span>Ne kadar vaktin var?</span><input type="range" data-o="sure" min="30" max="${AZAMI}" step="15" value="${S.dk}" aria-valuetext="${sure(S.dk)}, ${saat(son)}'e kadar"><output class="say">${sure(S.dk)}</output></label>
        <div class="basla"><span>Başlangıç</span><button data-bas="-15" data-o="b-" aria-label="15 dakika erken">${ik('eksi')}</button><b class="say">${saat(S.bas)}</b><button data-bas="15" data-o="b+" aria-label="15 dakika geç">${ik('arti')}</button></div></div>
      <div class="yol" style="--azami:${AZAMI};--son:${S.dk}">
        <ol class="bloklar">${blok}${sonra && t + sonra.dk <= AZAMI + 30 ? `<li class="blok bos" style="--dk:${Math.min(sonra.dk, AZAMI - t)}"><button data-uzat="${t + sonra.dk}">${ik('arti')}<span><b class="kirp2">${K(sonra.x.d.ad)}</b><small class="say">${sure(sonra.dk)} daha, ${saat(S.bas + t + sonra.dk)} biter</small></span></button></li>` : ''}</ol>
        <div class="saatler say" aria-hidden="true">${cizgi}</div>
      </div></section>`
  }
  const gunSatir = (y) => `<li><button ${y.d ? `data-dizi="${y.d.id}"` : 'data-sonra="Film sayfası"'}><span class="gunno"><b class="say">${T.gun(y.tarih)}</b><small>${T.ay(y.tarih)}</small></span>${resim(y.d ? y.d.af : y.f[2], 92, y.d ? y.d.ad : y.f[1], y.d?.renk)}<span class="gy"><strong class="kirp2">${K(y.d ? y.d.ad : y.f[1])}</strong><small>${y.d ? `S${y.b.s} B${y.b.e}${y.fazla ? `, ardından ${y.fazla} bölüm` : ''}` : 'Film'}</small></span><em>${goreli(y.tarih)}</em></button></li>`
  const afisler = (l, dizi) => `<ul class="afisler" data-kay="${dizi ? 'dh' : 'fh'}">${l.map((x) => `<li><button ${dizi ? (DIZI.has(x[0]) ? `data-dizi="${x[0]}"` : 'data-sonra="Bu dizinin sayfası"') : 'data-sonra="Film sayfası"'}>${resim(x[2], 342, x[1], dizi ? x[4] : x[9])}<span class="kirp2">${K(x[1])}</span></button></li>`).join('')}</ul>`

  function bugun() {
    const s = M.sirada(), canli = s.filter((x) => !x.uyku), uyku = s.filter((x) => x.uyku), p = plan(), y = M.yakinda()
    const bosMu = !M.izle.size
    if (bosMu) return ust() + bos() + alt()
    const n = p.o.filter((x) => !x.film).length, f = p.o.some((x) => x.film)
    const baslik = p.o.length ? `${T.hafta(BUGUN)} akşamına ${f ? 'bir film' : ''}${f && n ? ' ve ' : ''}${n ? `${n} bölüm` : ''} sığıyor, ${saat(S.bas + p.t)}'${ek(S.bas + p.t)} biter.` : 'Sırada izlenecek bölüm kalmadı.'
    const filmler = M.filmListe.filter((x) => !M.filmIzlendi.has(x[0])), sigan = filmler.filter((x) => x[5] <= S.dk)
    return ust() + `<main id="ana"><div class="bas"><p class="tarih">${T.tam(BUGUN)}</p><h1 tabindex="-1">${baslik}</h1></div>${cizelge()}
    <div class="iki"><section><div class="bb"><h2>Yarım kalanlar</h2><p>${canli.length} dizi, toplam ${sure(canli.reduce((a, x) => a + x.dk, 0))}</p></div>
      <ul class="yarim">${(S.hepsi ? canli : canli.slice(0, 8)).map((x) => `<li>${resim(x.d.af, 154, x.d.ad, x.d.renk)}<div><button class="ad kirp2" data-dizi="${x.d.id}">${K(x.d.ad)}</button><p class="kirp">S${x.b.s} B${x.b.e}: ${K(bolumAdi(x.b))}</p>${seritler(x.d)}<p class="kalan"><b class="say">${x.kalan.length}</b> bölüm kaldı, ${x.dk ? aksam(x.dk) : 'süresi belli değil'}</p></div><button class="tik buyuk" data-o="y${x.d.id}" data-izledim="${x.d.id}:${x.b.k}" aria-label="${K(x.d.ad)} ${SB(x.b)} izledim">${ik('tamam')}</button></li>`).join('')}</ul>
      ${canli.length > 8 ? `<button class="hap" data-hepsi data-o="hepsi">${S.hepsi ? 'Daha az göster' : `${canli.length - 8} dizi daha`}</button>` : ''}
      ${uyku.length ? `<div class="uyku"><h3>Ara verdiklerin</h3><p>Bir buçuk aydan uzun süredir dokunmadın; akşam planına girmezler.</p><ul>${uyku.map((x) => `<li><button data-dizi="${x.d.id}">${resim(x.d.af, 92, x.d.ad, x.d.renk)}<span><strong class="kirp">${K(x.d.ad)}</strong><small>${goreli(x.son)} S${x.b.s} B${x.b.e} önünde kaldı</small></span></button></li>`).join('')}</ul></div>` : ''}</section>
      <aside><div class="bb"><h2>Yolda</h2><button class="lnk" data-sonra="Takvim">Takvim${ik('sag')}</button></div>${y.length ? `<ol class="yolda">${y.slice(0, 7).map(gunSatir).join('')}</ol>` : '<p class="not">Takip ettiklerinden tarihi belli yeni bölüm yok.</p>'}
      ${M.yarim && !M.filmIzlendi.has(M.yarim.f[0]) ? `<div class="yfilm"><img src="${tmdb(M.yarim.f[3], 500)}" alt="" data-ad=""><div><small>Yarım kalan film</small><strong>${K(M.yarim.f[1])}</strong><p>${sure(M.yarim.f[5] - M.yarim.dk)} kaldı, bu akşama sığar</p><button class="ana" data-sonra="Oynatıcı">${ik('oynat')}Devam et</button></div></div>` : ''}</aside></div>
    ${filmler.length ? `<section><div class="bb"><h2>Bu akşama sığan filmler</h2><p>${sigan.length ? `Listendeki ${filmler.length} filmden ${sigan.length} tanesi ${sure(S.dk)} içinde biter` : `Listendeki hiçbir film ${sure(S.dk)} içinde bitmiyor. Çizelgedeki süreyi uzat.`}</p></div><ul class="sigan" data-kay="sg">${sigan.map((x) => `<li>${resim(x[2], 342, x[1], x[9])}<strong class="kirp2">${K(x[1])}</strong><small class="say">${sure(x[5])}</small><button class="hap" data-koy="${x[0]}" data-o="k${x[0]}" aria-pressed="${S.film?.[0] === x[0]}">${S.film?.[0] === x[0] ? 'Akşamdan çıkar' : 'Akşama koy'}</button></li>`).join('')}</ul></section>` : ''}
    <section><div class="bb"><h2>Bu hafta dizilerde</h2><button class="lnk" data-sonra="Keşfet">Keşfet${ik('sag')}</button></div>${afisler(VERI.dizihafta, 1)}</section></main>` + alt()
  }
  // Saat ekine göre: 23.04'te, 22.30'da
  function ek(dk) { const m = dk % 60, h = Math.floor(dk / 60) % 24, n = m || h; const son = n % 10 ? { 1: 'de', 2: 'de', 3: 'te', 4: 'te', 5: 'te', 6: 'da', 7: 'de', 8: 'de', 9: 'da' }[n % 10] : { 0: 'da', 10: 'da', 20: 'de', 30: 'da', 40: 'ta', 50: 'de' }[n]; return son }
  function bos() {
    const o = VERI.dizihafta.map((x) => DIZI.get(x[0])).filter(Boolean).concat([95396, 95480, 126308, 125988, 77994].map((i) => DIZI.get(i))).filter((d, i, l) => l.indexOf(d) === i && d.orta).slice(0, 4)
    let c = S.bas
    return `<main id="ana"><div class="bas"><p class="tarih">${T.tam(BUGUN)}</p><h1 tabindex="-1">Bu akşam boş. İlk bölümü sen koy.</h1><p class="alt-b">İzlediğin diziyi bul, kaldığın yeri işaretle. Sırada ne olduğunu ve kaçta biteceğini CineTrack hesaplar.</p><div class="dugmeler"><button class="ana" data-ara>${ik('ara')}İzlediğin diziyi bul</button><button class="hap" data-sonra="Yedekten geri yükleme">${ik('yukle')}Yedekten geri yükle</button></div></div>
    <section class="gok"><div class="gok-ust"><p class="ornek">Örnek bir akşam. Bir bölümü işaretle, dizi senin olsun.</p></div><div class="yol" style="--azami:${AZAMI};--son:${AZAMI}"><ol class="bloklar">${o.map((d) => { const b = d.bol[0], b0 = c, dk = b.dk || d.orta; c += dk; if (c - S.bas > AZAMI + 5) return ''; return `<li class="blok hayal" style="--dk:${dk};--r:${d.renk}"><img src="${tmdb(b.kare || d.ar, 500)}" alt="" data-ad=""><div class="blok-y"><span class="saat say">${saat(b0)}</span><strong class="kirp2"><button data-dizi="${d.id}">${K(d.ad)}</button></strong><span class="kirp">İlk bölüm, ${sure(dk)}</span></div><div class="blok-d"><button class="tik" data-izledim="${d.id}:${b.k}" aria-label="${K(d.ad)} ilk bölümü izledim">${ik('tamam')}</button></div></li>` }).join('')}</ol><div class="saatler say" aria-hidden="true">${Array.from({ length: 5 }, (_, i) => `<span style="--x:${i / 4}">${saat(S.bas + i * 60)}</span>`).join('')}</div></div></section>
    <p class="guven">Kayıtların yalnız bu tarayıcıda durur. Hesap gerekmez, istediğinde yedeğini indirirsin.</p>
    <section><div class="bb"><h2>Bu hafta dizilerde</h2><button class="lnk" data-sonra="Keşfet">Keşfet${ik('sag')}</button></div>${afisler(VERI.dizihafta, 1)}</section><section><div class="bb"><h2>Bu hafta filmlerde</h2><button class="lnk" data-sonra="Keşfet">Keşfet${ik('sag')}</button></div>${afisler(VERI.hafta)}</section></main>`
  }
  function dizi(d) {
    const i = M.ilerleme(d), b = M.sonraki(d), g = M.iz(d.id), gl = M.gelecek(d)
    const sz = P.sezon ?? b?.s ?? gl?.s ?? d.sez.at(-1)[0], sl = d.bol.filter((x) => x.s === sz)
    // Bitirme planı: kalan bölümler akşamlara dağılır
    const gunler = []; for (let k = 0; k < i.kalan.length; k += S.tempo) gunler.push(i.kalan.slice(k, k + S.tempo))
    const bit = tarihten(gunNo(BUGUN) + gunler.length - 1), uc = gunler.length <= 10 ? gunler : gunler.slice(0, 9)
    const enY = Math.max(...uc.map((l) => l.reduce((n, x) => n + (x.dk || d.orta || 45), 0)), 1)
    const h1 = !i.kalan.length ? (i.izlenen ? (d.bitti ? `${K(d.ad)} bitti.` : `${K(d.ad)}: yayınlananların hepsini izledin.`) : `${K(d.ad)} henüz yayınlanmadı.`) : null
    return ust() + `<main id="ana" class="dz"><section class="dbas" style="--r:${d.renk}">${d.ar ? `<img class="ar" src="${tmdb(d.ar, 1280)}" alt="" data-ad="">` : ''}
      <div class="dic">${resim(d.af, 342, d.ad, d.renk, 'daf')}<div><p class="kun">${[d.bol[0]?.tarih.slice(0, 4), d.bitti ? 'Bitti' : 'Sürüyor', `${d.sez.length} sezon`, d.orta ? `bölümü ${d.orta} dk` : '', ...d.tur.slice(0, 2)].filter(Boolean).join(', ')}</p><h1 tabindex="-1">${K(d.ad)}</h1>${d.oz && d.oz !== d.ad ? `<p class="oz">${K(d.oz)}</p>` : ''}
        <div class="dugmeler">${b ? `<button class="ana" data-o="izl" data-izledim="${d.id}:${b.k}">${ik('tamam')}S${b.s} B${b.e} izledim</button><button class="hap" data-sonra="Oynatıcı">${ik('oynat')}İzle</button>` : ''}<button class="hap" data-liste="${d.id}" data-o="ls">${ik(M.bekle.includes(d.id) ? 'tamam' : 'arti')}${M.bekle.includes(d.id) ? 'Listende' : 'Listeme ekle'}</button></div></div></div></section>
    ${i.kalan.length ? `<section class="gok plan"><div class="gok-ust"><h2>${gunler.length === 1 ? 'Bu akşam bitiyor.' : gunler.length > 60 ? `Akşamda ${S.tempo} bölümle ${T.uzun(bit)} tarihinde biter.` : `Akşamda ${S.tempo} bölümle ${T.tam(bit)} akşamı biter.`}</h2><p>${i.izlenen ? `${i.izlenen} bölüm izledin, ${i.kalan.length} kaldı` : `Baştan sona ${i.kalan.length} bölüm`}${i.dk ? `, ${sure(i.dk)}` : ''}</p>
        <div class="tempo" role="group" aria-label="Akşamda kaç bölüm">${[1, 2, 3, 4].map((n) => `<button data-tempo="${n}" data-o="t${n}" aria-pressed="${S.tempo === n}">${n}</button>`).join('')}<span>bölüm / akşam</span></div></div>
      <ol class="kule" data-kay="kule">${uc.map((l, k) => { const t = tarihten(gunNo(BUGUN) + k); return `<li><div>${l.map((x) => `<button data-bolum="${x.k}" style="--h:${(x.dk || d.orta || 45) / enY}" title="${K(SB(x) + ' ' + bolumAdi(x))}">${x.kare ? `<img src="${tmdb(x.kare, 300)}" alt="" loading="lazy" data-ad="">` : ''}<span>S${x.s} B${x.e}</span></button>`).join('')}</div><b class="say">${T.gun(t)}</b><small>${k ? T.hkisa(t) : 'bu akşam'}</small></li>` }).join('')}${gunler.length > 10 ? `<li class="dahasi"><div><span><b class="say">${gunler.length - 9}</b> akşam daha</span></div><b class="say">${T.gun(bit)}</b><small>${T.ay(bit)}${bit.slice(0, 4) !== BUGUN.slice(0, 4) && gunler.length > 60 ? ' ' + bit.slice(0, 4) : ''}</small></li>` : ''}</ol></section>` : `<section class="gok plan tam"><div class="gok-ust"><h2>${h1}</h2><p>${i.izlenen} bölüm izledin.${gl ? ` Sıradaki: S${gl.s} B${gl.e}, ${T.tam(gl.tarih)} (${goreli(gl.tarih)}).` : d.bitti ? '' : ' Yeni bölümün tarihi belli değil.'}</p></div></section>`}
    <div class="iki"><section><div class="bb"><h2>Bölümler</h2><button class="lnk" data-sezonu="${d.id}:${sz}" data-o="sz">${sl.filter((x) => x.cikti).every((x) => g.has(x.k)) && sl.some((x) => x.cikti) ? 'Sezonu sıfırla' : 'Sezonu tamamla'}</button></div>
      <div class="sezonlar" data-kay="sez" role="group" aria-label="Sezon">${d.sez.map(([s, , , l]) => { const n = d.bol.filter((x) => x.s === s && g.has(x.k)).length; return `<button data-sezon="${s}" data-o="s${s}" aria-pressed="${s === sz}"><b>${s}</b><span class="say">${n === l.length ? 'tamam' : `${n}/${l.length}`}</span></button>` }).join('')}</div>
      <ol class="bolumler">${sl.map((x) => `<li class="${g.has(x.k) ? 'v' : ''} ${b === x ? 'sira' : ''} ${x.cikti ? '' : 'yakin'}" id="b${x.k}"><span class="no say">${x.e}</span>${x.kare ? `<img src="${tmdb(x.kare, 300)}" alt="" loading="lazy" data-ad="">` : '<span class="karesiz"></span>'}<div><strong class="kirp2">${K(bolumAdi(x))}</strong><small>${x.tarih ? (x.cikti ? T.uzun(x.tarih) : `${T.uzun(x.tarih)}, ${goreli(x.tarih)}`) : 'Tarihi belli değil'}${x.dk ? `, ${x.dk} dk` : ''}</small></div>${x.cikti ? `<button class="tik buyuk" data-o="e${x.k}" data-izledim="${d.id}:${x.k}" aria-pressed="${g.has(x.k)}" aria-label="${SB(x)} izledim">${ik('tamam')}</button>` : ''}</li>`).join('')}</ol></section>
      <aside><div class="kutu"><h2>Konusu</h2><p>${K(d.ozet) || 'Türkçe özet henüz yok.'}</p></div><div class="kutu"><h2>Türkiye'de nerede</h2><p>${d.nerede.length ? K(d.nerede.join(', ')) : 'Abonelikle izlenebilen bir yer görünmüyor.'}</p></div>${d.oy.length ? `<div class="kutu"><h2>Oyuncular</h2><ul class="oy">${d.oy.slice(0, 6).map(([a, r, f]) => `<li>${resim(f, 185, a.split(' ').map((z) => z[0]).join(''), '#8b93ad')}<span><strong>${K(a)}</strong><small class="kirp">${K(r)}</small></span></li>`).join('')}</ul></div>` : ''}</aside></div></main>` + alt()
  }
  P.yonler[0] = { sinif: 'aksam', bugun, dizi,
    sonra(k) { const r = k.querySelector('input[type=range]'); if (r) { r.oninput = () => { S.dk = +r.value; const y = document.createElement('div'); y.innerHTML = bugun(); k.querySelector('h1').innerHTML = y.querySelector('h1').innerHTML; k.querySelector('.yol').replaceWith(y.querySelector('.yol')); k.querySelector('output').textContent = sure(S.dk); r.setAttribute('aria-valuetext', sure(S.dk)) }; r.onchange = () => P.ciz() } },
    tik(b, v) {
      if (v.bas) { S.bas = Math.min(Math.max(S.bas + +v.bas, 17 * 60), 23 * 60); P.ciz() }
      if (v.uzat) { S.dk = Math.min(AZAMI, Math.ceil(v.uzat / 15) * 15); P.ciz() }
      if (v.atla) { const id = +v.atla; M.atla.add(id); bildir(`${kirp(DIZI.get(id).ad)} bu akşamdan çıktı`, () => { M.atla.delete(id); P.ciz() }); P.ciz() }
      if (v.koy) { S.film = S.film?.[0] === +v.koy ? null : M.filmListe.find((x) => x[0] === +v.koy); P.ciz(); kok.querySelector('.gok').scrollIntoView({ block: 'center', behavior: 'smooth' }) }
      if ('filmcik' in v) { S.film = null; P.ciz() }
      if ('hepsi' in v) { S.hepsi = !S.hepsi; P.ciz() }
      if (v.tempo) { S.tempo = +v.tempo; P.ciz() }
      if (v.sezon) { P.sezon = +v.sezon; P.ciz() }
      if (v.bolum) { P.sezon = +v.bolum.split('-')[0]; P.ciz(); document.getElementById('b' + v.bolum)?.scrollIntoView({ block: 'center', behavior: 'smooth' }) }
    } }
})()
