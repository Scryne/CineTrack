---
version: alpha
name: CineTrack Şehir
description: Film ve dizi arşivini bir şehir olarak gösteren takip uygulaması. Bina dizi, kat sezon, pencere bölüm, gökteki ışık film.
colors:
  # Gece (öntanımlı). Gündüz karşılıkları "Themes" tablosunda.
  paper: "#141B47"
  sheet: "#1D2661"
  well: "#28327A"
  line: "#3A468C"
  ink: "#F3F4FF"
  ink-soft: "#CDD4F5"
  ink-mute: "#A9B3E3"
  mark: "#FFCF6B"
  on-mark: "#2A1C00"
  next: "#FF8A52"
  warn: "#FFB86B"
  sky-top: "#0E1440"
  sky-mid: "#2A2F74"
  sky-low: "#7F4F80"
  sky-horizon: "#F0975F"
  street: "#10153C"
typography:
  display:
    fontFamily: Urbanist
    fontSize: 48px
    lineHeight: 1.06
    fontWeight: 600
    letterSpacing: -0.02em
  title:
    fontFamily: Urbanist
    fontSize: 23px
    lineHeight: 1.2
    fontWeight: 650
  body:
    fontFamily: Urbanist
    fontSize: 16px
    lineHeight: 1.5
    fontWeight: 500
  edge:
    fontFamily: Urbanist
    fontSize: 14px
    lineHeight: 1.4
    fontWeight: 550
rounded:
  frame: 6px
  control: 12px
  panel: 22px
spacing:
  tight: 8px
  base: 16px
  block: 24px
  section: 64px
components:
  button-primary:
    backgroundColor: "{colors.mark}"
    textColor: "{colors.on-mark}"
    rounded: "{rounded.control}"
    height: 44px
  button-secondary:
    backgroundColor: "{colors.well}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    height: 44px
  panel:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    rounded: "{rounded.panel}"
---

## Overview

CineTrack kişinin film ve dizi arşividir: ne izlendi, sırada hangi bölüm var, ne zaman çıkıyor. Arayüz bu arşivi bir şehir olarak çizer. Her bina gerçek bir dizidir, her kat bir sezon, her pencere bir bölüm; gökteki her nokta izlenmiş bir filmdir. İzledikçe şehir aydınlanır. İlerleme ayrı bir çubuk ya da yüzde değil, resmin kendisidir.

Karakter: akşam çöken bir sokak kadar sıcak ve davetkâr, bir takip aracı kadar kesin. Benzetme veriyi taşır, dili ele geçirmez.

## Colors

- `mark` izlenenin rengidir: yanan pencere, izlendi işareti, birincil düğme. Başka bir şey için kullanılmaz.
- `next` yalnız sıradaki bölümün penceresini gösterir.
- Gökyüzü geçişi (`sky-top` → `sky-horizon`) sahnelerde kullanılır, sayfa başında yalnız `sky-top` zemine iner; kart ve düğmede geçiş yoktur.
- Bina duvarları sekiz sabit malzemedendir (`.mat-0` … `.mat-7`, `app/city.css`). Renk dizinin kimliğinden seçilir, afişten alınmaz: afiş rengi komşu binaları çamurlaştırıyordu. Afişler renkli kalır, onların yanındaki yüzey düzdür.
- Işıksız pencere duvardan koyudur, yayınlanmamış bölüm yalnız kesik çizgidir. Üç durum renksiz bakışta da ayrılır.

## Themes

Gündüz, gecenin açılmış hâli değil ayrı bir sahnedir: aynı şehrin öğle vakti.

| Token | Gece | Gündüz |
|---|---|---|
| paper | #141B47 | #E1F0F8 |
| sheet | #1D2661 | #FAFDFF |
| well | #28327A | #CDE4F0 |
| line | #3A468C | #B4D2E2 |
| ink | #F3F4FF | #10304A |
| ink-soft | #CDD4F5 | #335169 |
| ink-mute | #A9B3E3 | #476379 |
| mark | #FFCF6B | #C23A1C |
| on-mark | #2A1C00 | #FFFFFF |
| next | #FF8A52 | #0A6FB8 |
| warn | #FFB86B | #8A4B00 |
| sky-top | #0E1440 | #6FC0EC |
| sky-mid | #2A2F74 | #A3D7F2 |
| sky-low | #7F4F80 | #D3EDF8 |
| sky-horizon | #F0975F | #FFF1CF |
| street | #10153C | #C6D9E5 |

| Anlam | Gece | Gündüz |
|---|---|---|
| İzlenen bölüm | Işığı yanan pencere, komşu duvara vuran sıcak ışık | Mercan tentesi açık, camı parlak pencere |
| İzlenmeyen bölüm | Karanlık cam | Kapalı kepenk, duvar renginde |
| Yayınlanmayan bölüm | Kesik çizgi ve çatıda vinç | Kesik çizgi ve çatıda vinç |
| İzlenen film | Yıldız | Kuş |
| Işık | Ay ışığı soldan, sokak lambası alttan | Güneş soldan, sağ yüz gölgede |

## Typography

Tek aile Urbanist: yuvarlak ve geometrik, tabela harfini andırır, Türkçe harfleri tamdır. Başlık adı değil durumu cümleyle söyler ("Sırada 9 dizi var"). Büyük sayılar `display` boyutunda, birimleri soluk ve küçüktür. Alt alta gelen her sayı `tabular-nums`'tır.

## Layout

- Bugün: gökyüzü sahnesi, solda durum cümlesi, sağda sıradaki bölüm paneli, altta kayan sokak. Telefonda sıra cümle, panel, sokaktır; panelin iki düğmesi ilk ekranda alt menünün üstünde kalır.
- Dizilerim: mahalleler alt alta sokaklara bölünür ve üç uzaklıktan görülür; aynı veri her zaman liste olarak da açılır.
- Dizi sayfası: solda panel, sağda binanın kendisi. Bir kat açıktır, ötekiler ince şerittir.
- Şehir yalnız Bugün ve Dizilerim sayfalarındadır. Öteki sayfalar resim taşımayan kısa bir gök bandıyla başlar; afişler ilk ekrana girer.
- Dizi ve sezon sayfasının başında dizinin kendi sahnesi durur: geniş ekranda yazı sütununun (34rem) sağında, dar ekranda üstte. Kenarları zemine saydamlaşır, üst çubuğun altından başlar.
- Afiş ürünün asıl görselidir: ızgarada en az 11rem, satırda 11.25rem (geniş ekran).
- Bina boyu bölüm sayısının logaritmasıyla uzar ve tavanda durur; dev dizinin pencereleri küçülür, komşularını ezmez.

## Elevation & Depth

Derinlik katmanla kurulur: gök, uzak siluet, sokak, ön panel. Panel yumuşak gölge ve üst kenarda ince bir parlama taşır; çerçeve çizgisi taşımaz. Binanın hacmi yan yüz ve çatıdan gelir.

## Shapes

Mimari köşeler keskin, dokunulan öğeler yuvarlaktır. Afiş `frame`, düğme ve alan `control`, panel ve pencere `panel` yarıçapını kullanır.

## Components

- Düğme metni eylemin düz adıdır: "İzledim", "Sezonu izledim", "Sezonu izlemedim". Işık ve kat benzetmesi düğmeye girmez; "2. sezon" yazılır.
- Birden çok bölümü değiştiren eylem tarih sorar ya da onay ister, sonrasında "Geri al" sunar.
- Sokak bir listedir: tek sekme durağı, ok tuşlarıyla gezilir, her bina adını ve ilerlemesini sözle söyler.
- İzlenmemiş bölümün sahnesi gösterilmez; adı, numarası ve tarihi okunur.
- Dizi sayfasının alt yarısı binanın giriş katıdır: konu, sağlayıcılar ve bilgiler tenteli vitrinlerde, oyuncular kemerli portrelerde durur.
- Takvimde hafta yedi pencereli tek cephedir, ayda her gün bir penceredir. Yıl grafiği on iki binadır; binanın boyu değerdir, sayısı üstünde yazar.
- Paylaşım kartı, giriş, 404, hata ve çevrimdışı sayfaları aynı gök ve sokağı kullanır. Veriden bağımsız olanlarda bina değil yalnız tepe ve lamba vardır.
- Oynatıcı temadan bağımsız olarak hep gecedir.
- Film sayfasının imzası açık hava sinemasıdır: sahne perdede durur, izlenen filmin perde ampulleri yanar.

## Do's and Don'ts

- Yalnız gerçek dizi bina olur. Boşluk doldurmak için bina çizilmez; tepe, bulut, ağaç ve lamba çizilebilir.
- Pencere yanması ürünün tek gösterişli hareketidir: 700 ms altında, araya girilebilir, azaltılmış harekette doğrudan son hâl.
- Sahne görselinin üstüne renkli örtü konmaz.
- Kuş ve yıldız metnin üstüne binmez; başlıkların arkası temiz gökyüzüdür.
- İşlem sürerken düğme `disabled` değil `aria-disabled` olur; klavye odağı yerinde kalır.
- Glow tek başına tıklanabilirlik anlatmaz.
