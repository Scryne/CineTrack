---
version: alpha
name: CineTrack
description: Kişisel film ve dizi arşivi. Işık masasında duran kareler, yağlı kalemle konan işaretler.
colors:
  primary: "#14181B"
  paper: "#E9ECED"
  sheet: "#F7F8F8"
  well: "#DCE1E3"
  ink: "#14181B"
  ink-soft: "#3F484D"
  ink-mute: "#566066"
  line: "#C6CDD0"
  mark: "#C42A17"
  on-mark: "#FFFFFF"
  warn: "#7A4A00"
  dark-paper: "#0F1214"
  dark-sheet: "#181C1F"
  dark-well: "#22282C"
  dark-ink: "#ECEFF0"
  dark-ink-soft: "#BCC5CA"
  dark-ink-mute: "#939EA5"
  dark-line: "#2E363B"
  dark-mark: "#FF6A52"
  dark-warn: "#F0B45E"
typography:
  display:
    fontFamily: Archivo
    fontSize: 2.75rem
    fontWeight: 640
    lineHeight: 1.05
    letterSpacing: -0.025em
  title:
    fontFamily: Archivo
    fontSize: 1.375rem
    fontWeight: 640
    lineHeight: 1.2
    letterSpacing: -0.015em
  body:
    fontFamily: Archivo
    fontSize: 1rem
    fontWeight: 400
    lineHeight: 1.6
  edge:
    fontFamily: Archivo
    fontSize: 0.8125rem
    fontWeight: 500
    lineHeight: 1.35
rounded:
  frame: 4px
  control: 8px
  panel: 12px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 40px
  section: 64px
components:
  page:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
  panel:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink-soft}"
    rounded: "{rounded.panel}"
    padding: 20px
  input:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    height: 44px
  track:
    backgroundColor: "{colors.well}"
    textColor: "{colors.ink-soft}"
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.sheet}"
    rounded: "{rounded.control}"
    height: 44px
  caption:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink-mute}"
    typography: "{typography.edge}"
  today:
    backgroundColor: "{colors.mark}"
    textColor: "{colors.on-mark}"
  notice:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.warn}"
  divider:
    backgroundColor: "{colors.line}"
    height: 1px
  page-dark:
    backgroundColor: "{colors.dark-paper}"
    textColor: "{colors.dark-ink}"
  panel-dark:
    backgroundColor: "{colors.dark-sheet}"
    textColor: "{colors.dark-ink-soft}"
  track-dark:
    backgroundColor: "{colors.dark-well}"
    textColor: "{colors.dark-ink-soft}"
  caption-dark:
    backgroundColor: "{colors.dark-paper}"
    textColor: "{colors.dark-ink-mute}"
  mark-dark:
    backgroundColor: "{colors.dark-paper}"
    textColor: "{colors.dark-mark}"
  notice-dark:
    backgroundColor: "{colors.dark-sheet}"
    textColor: "{colors.dark-warn}"
  divider-dark:
    backgroundColor: "{colors.dark-line}"
    height: 1px
---

# CineTrack

## Overview

CineTrack bir yayın platformu değil, bir kişinin izleme arşividir. Her ekran üç sorudan birine cevap verir:
**ne izledim, sırada hangi bölüm var, ne zaman çıkıyor.** Afiş ekrandaki tek renkli nesnedir; arayüz onu taşıyan
nötr zemindir.

Dünya: **ışık masası.** Kareler masaya dizilir, seçilenler kırmızı yağlı kalemle işaretlenir. Kırmızı bu yüzden
yalnız kullanıcının koyduğu işarettir: izledim, puanım, bugün.

### Nasıl seçildi (2026-12-30)

Bakılan gerçek ekranlar: Letterboxd, Trakt, Serializd, Simkl, Sofa Time, Queue, Moviebase (App Store ekranları ve
açık web sayfaları). Hepsi koyu zemin ve tek canlı renk kullanıyor: yeşil/turuncu, mor, camgöbeği, sarı, pembe.
Ortak güçlü yanları: gün numaralı günlük satırı (Letterboxd), bölüm başına tek dokunuşluk işaret ve "kaç bölüm kaldı"
(Trakt, Simkl), tarihli yayın akışı (Sofa Time).

| Yön | Fikir | Neden seçildi / elendi |
| --- | --- | --- |
| **Işık masası** | Açık nötr zemin, afişler baskı gibi, kırmızı el işareti, zaman şeridi | **Seçildi.** Pazarda karşılığı yok, afişi yıldız yapıyor, işaretleme eylemi doğrudan üründen geliyor |
| Gece akışı | Koyu zemin, bölüm kuyruğu odaklı yoğun liste | İşlevsel ama Trakt ve Simkl'den ayırt edilmiyor |
| Program dergisi | Gün gün yayın çizelgesi, tipografik ızgara | Takvime uyuyor, arşiv ve keşif ekranlarında afişi küçültüyor |

Bölüm işareti, kalan sayısı ve gün numarası diğer yönlerden değil ürünün kendi işinden geldiği için korunur.

## Colors

- Açık tema "ışık açık", koyu tema "ışık kapalı". Varsayılan sistem tercihidir; kullanıcı üst çubuktan değiştirir.
  Oynatıcı her zaman koyudur.
- `mark` yalnız kullanıcının işareti ve "bugün" içindir. Düğme dolgusu, bağlantı rengi ya da hata rengi değildir.
- Hata ve uyarı `warn` ile, simge ve cümleyle anlatılır.
- Birincil eylem mürekkep dolguludur. Degrade, parıltı ve cam yok; tek istisna sahne görseli üstündeki okunurluk örtüsü.

## Typography

Tek aile: Archivo, genişlik ekseniyle (`wdth`). Başlık ve sayılar daraltılmış (88), gövde normal (100). Alt yazılar
(`edge`) film kenarındaki kare numarası gibi afişin altında durur: yıl, tür, puan. Sayılar `tabular-nums`. Büyük harfe
çevrilmiş etiket kullanılmaz.

## Layout

En fazla 1240 px. Bölümler çizgiyle ya da boşlukla ayrılır, kart içine kart konmaz. Afiş ızgarası telefonda 2 sütun, sonrası en az 152 px genişlikte sığdığı kadar.
Masaüstünde üst çubuk, telefonda altta beş sekme.

## Elevation & Depth

Yüzeyler düzdür. Gölge yalnız masanın üstünde duran şeyde: afiş (ince baskı gölgesi) ve açılan pencere.

## Shapes

Afiş ve kare 4 px, denetimler 8 px, paneller 12 px. Hap biçimi yok.

## Components

- **Zaman şeridi (imza):** ana sayfada bir ay geri, bir ay ileri. Solda izlenenler, sağda çıkacaklar, ortada kırmızı
  "bugün" çizgisi. Boş günler ince çentiğe iner.
- **İşaret:** izlenen yapımın afişinde elle çizilmiş kırmızı tik. **Puanım:** elle daire içine alınmış sayı.
  TMDB puanı düz metindir; ikisi karışmaz.
- **Sırada satırı:** bölüm karesi, sıradaki bölüm, kaç bölüm kaldığı, tek dokunuşla "izledim". İşaret geri alınabilir.
- **Sezon şeridi:** her bölüm bir kare; dolu izlendi, boş izlenmedi, kesikli yayınlanmadı.

## Do's and Don'ts

- Ekran başlığı durumu cümleyle söyler ("Sırada 3 bölüm var"), sayfa adını değil.
- Dokunmatikte görünmeyen eylem olmaz; hedef en az 44 px (yoğun satırda 40).
- Yıkıcı eylem adını söyler ve ya onay ister ya da geri alınır.
- Hareket: 120–220 ms, yalnız opaklık ve dönüşüm. İşaret çizilerek gelir. `prefers-reduced-motion` hepsini kapatır.
- Yayın platformu kalıbı kullanma: tam ekran kahraman, otomatik dönen vitrin, "şimdi izle" baskısı.
