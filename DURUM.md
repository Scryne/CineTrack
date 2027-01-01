# DURUM — CineTrack — film/dizi takip

> **Ne bu dosya:** sertifika değil **envanter**. Ölçülen gerçek durum; "yok" yazan satır kusur değil, kayıt.

**Ölçüm tarihi:** 2027-01-01 (arayüz: Şehir; öncesi denetim turu 7, `docs/denetim-2026-12-30.md`)

## 2027-01-01 ölçümü: Şehir arayüzü

- **Kod:** `tsc` 0, `eslint` 0/0, vitest 114/114, `next build` geçti, `npm audit` 0.
- **Arayüz baştan kuruldu** (`DESIGN.md`): bina dizi, kat sezon, pencere bölüm. Son cila: şehir yalnız Bugün ve Dizilerim'de;
  iç sayfalarda kısa başlık, büyük afiş, dizi ve sezon sayfasında dizinin kendi sahnesi; oyuncu sayfasında "izle" bağlantısı.
  14 görünüm × 4 genişlik: taşma ve konsol hatası 0; axe 12 sayfa × 2 genişlik × 2 tema: ihlal 0; yerel modda 55 uçtan uca deneme geçti. Eski işlevlerin yeni yeri ve doğrulaması
  `docs/arayuz-islev-envanteri.md` sonunda; yerel mod gerçek tarayıcıda, Supabase modu yerel sahte sunucuyla.
- **Mantık:** gerçek bölüm numarası, 40 yapım sınırının kalkması, atlanan bölümde doğru sıra, Türkiye vizyon tarihi,
  toplu işarette tarih seçimi, ocakta geçen yılın özeti.
- **Akıcılık:** 58 binalı şehirde kaydırma, işlemci dört kat yavaşlatılmışken ortalama 7 ms/kare.
- **Ölçülmedi:** gerçek Supabase hesabı, gömülü kaynakların oynatması, gerçek telefon.

## 2026-12-30 ölçümü

- **Kod:** Next 16.5.3; `tsc` 0, `eslint` 0/0, vitest 84/84, `next build` geçti, `npm audit` 0.
- **Arayüz baştan yazıldı** ("Işık masası"; yön reddedildi, 2026-12-31'de yerini Şehir aldı): açık/koyu tema, zaman şeridi, sıradaki bölüm, sezon şeridi.
  Gezi 21 rota × 4 genişlik × 2 tema = 168 kare, boş arşiv 80 kare: taşma, konsol ve istek hatası 0.
- **Uçtan uca:** 129 kontrol geçti (listeler, işaret ve geri alma, yedek, bozuk dosya, takvim, bildirim, oynatıcı).
- **Veri:** eski kayıt biçimi kayıpsız açılıyor (test); bozuk depo kenara alınıyor, yedek geri yüklenebiliyor.
- **Vekiller:** yalnız sitenin kendi isteği (403), izinli TMDB yolları (400), istek sınırı (429). Sınır sunucu örneği
  başına bellekte tutulur; Vercel birden çok örnek açarsa toplam sınır gevşer.
- **Ölçülmedi:** gömülü kaynakların gerçekten oynatması; gerçek Supabase hesabı (proje yok).

## Dış adımlar

- **Vercel ortam değişkenleri (isteğe bağlı, acil değil):** `TMDB_API_KEY`, `OMDB_API_KEY`, `OPENSUBTITLES_KEY` ekle, sonra
  `NEXT_PUBLIC_TMDB_KEY`, `NEXT_PUBLIC_OMDB_KEY`, `NEXT_PUBLIC_OPENSUBTITLES_KEY` sil ve yeniden yayınla. Eski adlar da
  okunuyor; değerler istemci paketine girmiyor (ölçüldü), ama önek ileride yanlışlıkla sızmaya açık.
- **Supabase anahtarları Vercel'de duruyor**, projesi yok (NXDOMAIN). Site 2026-12-30'a dek bu yüzden Supabase modunda
  açılıp girişe kilitleniyordu; artık yalnız `NEXT_PUBLIC_DATA_MODE=supabase` ile seçilir. İki eski değişken silinebilir.
- **OMDB anahtarı (401):** yeni anahtar gerekir; yalnız ek puanlar için, sayfalar onsuz çalışıyor.

## Bilinen sınırlar

- **Supabase projesi yok:** hesap ve bulut eşitleme kodu duruyor, gerçek bir projeyle denenmedi.
- **Yerel modda veri yalnız o tarayıcıdadır;** tarayıcı verisi silinirse kaybolur. Yedek Profil sayfasından alınır.
- **TMDB yedeği:** sunucu TMDB'ye ulaşamazsa istek `api.codetabs.com` üzerinden gider; o durumda TMDB anahtarı
  üçüncü tarafa görünür (`lib/tmdbServer.ts`). TMDB'nin engelli olduğu ağlar için kondu.
- **Oynatıcı kaynakları üçüncü taraftır** (`lib/sources.ts`); çalışmaları bu projeye bağlı değildir.

Daha eski ölçümler git geçmişindedir.
