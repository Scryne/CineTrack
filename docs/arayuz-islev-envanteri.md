# Arayüz işlev envanteri

2026-12-31, `f764c79` üzerinde kod okunarak çıkarıldı. Yeni arayüz yazılırken **hiçbir satır kaybolmaz**; inşada her satırın
karşısına yeni yeri yazılır ve çalışırken görülür. Görünüm (renk, yazı, düzen) bu listeye girmez.

`✎` veri yazar · `↶` altı saniye "Geri al" taşır · `?` onay ister · `🔗` durumu adreste durur

## 1. Kabuk (bütün sayfalar)

| No | İşlev | Dosya |
| --- | --- | --- |
| K1 | Menü: Bugün, Dizilerim, Takvim, Koleksiyon, Keşfet, Öneriler, Geçmiş, Profil; etkin sayfa `aria-current` | `components/layout/Shell.tsx` |
| K2 | Koleksiyon yanında bekleyen yapım sayısı (izlenenler sayılmaz) | `Shell.tsx`, `lib/library.ts` `waitingCount` |
| K3 | Telefonda alt menü (ilk beş), menü penceresi (sekizi + tema) | `Shell.tsx` |
| K4 | Tema: açık, koyu, sistem; `cinetrack-isik` anahtarında durur, boyamadan önce uygulanır | `components/layout/theme.ts`, `app/layout.tsx` |
| K5 | Arama penceresi: film, dizi, kişi; 250 ms bekleme, en az iki harf, 12 sonuç, izlenen işareti, tür/yıl/puan | `components/layout/SearchDialog.tsx` |
| K6 | Kısayollar: `/` ve `Ctrl/⌘ K` arama; aramada ↑ ↓ Enter Esc; yazı alanında ve açık pencerede çalışmaz | `Shell.tsx`, `SearchDialog.tsx` |
| K7 | "İçeriğe geç" bağlantısı, 900 px sonrası "Yukarı çık" | `Shell.tsx` |
| K8 | TMDB atıf metni (kullanım şartı; kalkamaz) | `Shell.tsx` |
| K9 | Bildirim: `notify` 3,5 sn, geri alınabilir 6 sn; hata `role="alert"`, 6 sn; aynı ileti yinelenmez | `components/ui/notify.tsx`, `ClientSetup.tsx` |
| K10 | Yeni sürüm yayınlanınca eski parça hatasında sayfa bir kez yenilenir | `ClientSetup.tsx` |
| K11 | Başka sekmedeki değişiklik canlı yansır | `hooks/useLibrary.ts` |
| K12 | `/auth` ve `/izle` kabuksuz açılır | `Shell.tsx` |

## 2. Bugün, `/` (`app/page.tsx`)

| No | İşlev | Dosya |
| --- | --- | --- |
| B1 | Bugünün tarihi; veriden kurulan başlık (sırada N dizi, bu hafta N yayın, ilk çıkış, hepsi izlendi, boş, depo açılamadı) | `headline()` |
| B2 | Zaman şeridi: 30 gün geri izlenenler, 30 gün ileri çıkacaklar; günde üç yapım + "+N" (takvim ya da izlenenlere gider); bugüne ortalanır | `components/home/TimeStrip.tsx` |
| B3 | Sıradaki bölümler (en çok 6): sahne, ad, S/B, bölüm adı, kalan bölüm, süre, sezon ilerlemesi | `components/home/UpNext.tsx` |
| B4 | ✎↶ "İzledim": bölümü işaretler, satır sonrakine geçer; dizi bittiyse konfeti | `UpNext.tsx`, `lib/actions.ts` `markEpisodes` |
| B5 | "İzle" → oynatıcı; bölüm bilgisi gelmezse satır içinde yeniden dene | `UpNext.tsx` |
| B6 | Yarım kalan film (en çok 2): açık kalma süresi, "Devam et" | `ResumeFilm` |
| B7 | Haftanın beş filmi: seçim, özet, Ayrıntılar, İzle, ✎↶ listeye ekle, ✎↶ izledim | `components/home/WeeklyFive.tsx` |
| B8 | Sana özel (7+ puan ya da son izlenenlerden, en çok 18) → Öneriler | `lib/recommend.ts` `personalPicks` |
| B9 | Bu hafta filmlerde, bu hafta dizilerde → Keşfet | `TrendRow` |
| B10 | Türe göre popüler filmler, 8 tür, aç/kapa → süzülmüş Keşfet | `components/home/GenreExplorer.tsx` |
| B11 | Boş arşiv: ne yapılacağı, Keşfet, yedekten geri yükle (yerel) ya da giriş (Supabase) | `app/page.tsx` |
| B12 | Bozuk depo uyarısı: ham dosyayı indir, `?` sil | `components/profil/CorruptNotice.tsx` |
| B13 | Kısmi eksik bilgi uyarısı + yeniden dene | `PartialNotice` |

## 3. Dizilerim, `/dizilerim` (`app/dizilerim/page.tsx`)

| No | İşlev |
| --- | --- |
| D1 | Başlık: N dizide N bölüm |
| D2 | 🔗 `sekme`: devam, bekleyen, tamam; sayılarıyla |
| D3 | 🔗 `sirala`: son dokunduğum, en çok ilerleyen, ada göre (Türkçe sıra) |
| D4 | Devam satırı: B3–B5'in aynısı |
| D5 | Bekleyen: bölüm sayısı, toplam süre, kaç gündür bekliyor / bugün ekledin |
| D6 | Tamam: sıradaki yayın ya da yayın durumu, izlenen süre, son izleme, puanım, sezon ilerlemeleri (ilk 6 + kalan) |
| D7 | 40 dizi sınırı: gizlenenlerin sayısı söylenir; gelmeyen dizi sayısı + yeniden dene |
| D8 | Sekme başına boş durum + "Dizi keşfet" |

## 4. Takvim, `/takvim` (`app/takvim/page.tsx`)

| No | İşlev |
| --- | --- |
| T1 | Başlık: hafta bitmeden N yayın |
| T2 | 🔗 `gorunum`: hafta, ay, yakında |
| T3 | Hafta: pazartesiden yedi gün, bugün vurgulu, boş gün "Yayın yok", izlenen işareti; bölüm → sezon sayfası, film → film |
| T4 | Dünyada bugün yayında (takip edilmeyenler dahil) |
| T5 | Ay: önceki/sonraki/bu ay, 7 sütun, günde iki afiş + "+N", gün seçimi, seçili günün izlenen ve çıkacakları |
| T6 | Yakında: yapım başına ilk tarih + "tarihi belli N bölüm daha"; vizyona girecek filmler (TR) |
| T7 | "Hatırlatıcı" penceresi (H1) |
| T8 | Kısmi eksik uyarısı, hata, boş durum |

**H1 Hatırlatıcı** ✎ (`components/takvim/ReminderSettings.tsx`, `lib/notifications.ts`; takvimde ve profilde aynı kayıt): anahtar,
saat alanı; izin yalnız anahtar açılınca istenir; reddedildi / desteklenmiyor / açıklama metinleri. Uygulama açıkken saatinde,
kapalıysa o gün ilk açılışta gösterir; tıklama açık sekmeye gider.

## 5. Koleksiyon, `/koleksiyon` (`app/koleksiyon/page.tsx`)

| No | İşlev |
| --- | --- |
| C1 | Başlık: N film ve N dizi izledin; listede N bekliyor |
| C2 | 🔗 `sekme`: izleme listem, izlediklerim, özel listeler |
| C3 | Ad araması (Türkçe İ/ı duyarsız); 🔗 `tur`, `etiket`, `sirala` (yeni, eski, ad, puanım) |
| C4 | Kart: afiş, ad, tarih, izlenen işareti, puanım, ✎↶ listeye ekle/çıkar, ✎↶ izledim |
| C5 | 60'ar 60'ar göster |
| C6 | Özel listeler: içerik, `?` ✎ listeyi sil (geri alınamaz) |
| C7 | Boş liste, boş izlenen, özel liste yok, süzgeç boş ("Süzgeci temizle") |
| C8 | `/liste` ve `/izlendi` yönlendirmeleri (`next.config.mjs`) |

## 6. Keşfet, `/kesif` (`app/kesif/page.tsx`, `components/kesif/*`)

| No | İşlev |
| --- | --- |
| E1 | 🔗 `type` film/dizi; geçersiz süzgeç tür değişince düşer |
| E2 | 🔗 `tur` (çoklu, hepsini taşıyanlar), `yil1`–`yil2` (denetimli), `puan` 7/8, `sure` kısa/orta/uzun (film), `dil` 8 dil |
| E3 | 🔗 `sirala`: popüler, puan, en yeni, hasılat (yalnız film) |
| E4 | 🔗 `gorunum`: ızgara, liste (özetli) |
| E5 | Sonuç sayısı, sonsuz kaydırma + "Daha fazla göster", kalan sayfada hata + yeniden dene |
| E6 | Telefonda süzgeç penceresi ve etkin süzgeç sayısı; "Süzgeci temizle" |

## 7. Öneriler, `/oneriler` (`app/oneriler/page.tsx`)

| No | İşlev |
| --- | --- |
| O1 | Sevdiğin türlerden (ilk üç tür adıyla) |
| O2 | "… izlediğin için": son üç izlenen |
| O3 | Seçemiyorsan: rastgele, "Başka öner", ✎↶ listeme ekle |
| O4 | Arkadaşına önereceklerin: 8+ puanlılar, "Listeyi kopyala", pano hatası |
| O5 | İzlenen yoksa yönlendirme; satır başına yükleniyor ve hata |

## 8. Film, `/film/[id]` (`components/media/FilmDetail.tsx`, `Detail.tsx`)

| No | İşlev |
| --- | --- |
| F1 | Afiş, ad, özgün ad, slogan, yıl, süre, türler, özet |
| F2 | Puanlar: TMDB, IMDb, Rotten Tomatoes, Metacritic; oy yoksa "Henüz puan verilmemiş" |
| F3 | ✎↶ izledim (tarihiyle), ✎↶ listeme ekle, İzle / Devam et |
| F4 | ✎↶ Puanım 1–10, aynı sayıya basınca ya da "Puanı kaldır" ile kalkar (`RatingInput.tsx`) |
| F5 | Liste ve etiket penceresi ✎: özel listeye ekle/çıkar, yeni liste, etiket ekle/kaldır, bilinen etiket önerisi, sayaç (`Organize.tsx`) |
| F6 | Türkiye'de nerede: abonelik, kirala, satın al, JustWatch bağlantısı; yok / hata halleri |
| F7 | Fragman: istenince yüklenir (youtube-nocookie) |
| F8 | Oyuncular (20) → kişi sayfası |
| F9 | "Bulunamadı" ile "bağlantı yok" ayrı; yükleniyor |
| F10 | Paylaşım üst verisi: yapım adı, yılı, görseli (`lib/pageMeta.ts`) |

## 9. Dizi, `/dizi/[id]` (`components/series/SeriesDetail.tsx`)

F1, F2, F4–F10 aynen; ayrıca:

| No | İşlev |
| --- | --- |
| S1 | Yayın durumu, sıradaki yayın (S/B, göreli gün, tarih) |
| S2 | ✎↶ "Diziyi izledim": yalnız yayınlanan bölümleri işaretler; kaldırınca bölümler durur |
| S3 | İzle: ilk bölüm ya da "S B devam et" |
| S4 | Sezonlar: afiş, ad, bölüm/izlenen sayısı, yıl, ilerleme; özel bölümler sonda ve ilerlemeye girmez |
| S5 | Durum: tamamlandı / yayınlananların hepsi / N / N / N bölüm yayınlandı |
| S6 | Sırada (başlanmış dizide B3–B5) |
| S7 | Künye: ilk yayın, sezon, bölüm, bölüm süresi, kanal |

## 10. Sezon, `/dizi/[id]/sezon/[n]` (`components/series/SeasonDetail.tsx`)

| No | İşlev |
| --- | --- |
| Z1 | Diziye dönüş, afiş, ad, bölüm sayısı, yıl, izlenen, ilerleme, özet |
| Z2 | ✎↶ Sezonu tamamla (yalnız yayınlananlar), konfeti |
| Z3 | ✎↶? Sezonu sıfırla |
| Z4 | Bölüm: sahne, no, ad, tarih / göreli çıkış, süre, TMDB puanı, özet aç/kapa, ✎↶ izledim, İzle; yayınlanmamışta düğme yok |
| Z5 | Önceki / sonraki sezon; bölümü duyurulmamış sezon |

## 11. Kişi, `/oyuncu/[id]` (`components/media/PersonDetail.tsx`)

| No | İşlev |
| --- | --- |
| P1 | Fotoğraf, ad, meslek, yaş ya da öldüğü yaş, doğum, ölüm, doğum yeri |
| P2 | Biyografi aç/kapa |
| P3 | Filmler / Diziler sekmesi, roller birleşik, en bilinen üstte, 24'er göster |

## 12. Geçmiş, `/gecmis` (`app/gecmis/page.tsx`)

| No | İşlev |
| --- | --- |
| G1 | Oynatıcı kayıtları: Bugün, Dün, Bu hafta, Daha önce; açık kalma süresi, saat/tarih, izlenen işareti |
| G2 | Devam et / Yeniden aç; ✎↶ tek kaydı sil; ✎? geçmişi temizle (geri alınamaz) |
| G3 | 20'şer göster, boş durum |

## 13. Profil, `/profil` (`app/profil/page.tsx`, `components/profil/*`)

| No | İşlev |
| --- | --- |
| R1 | Ad ve 15 simge ✎; "İsimsiz izleyici"; sinema kişiliği (`lib/cinema-personality.ts`) |
| R2 | Sayılar: film, dizi (bölüm), saat (yaklaşık), puan ortalaması |
| R3 | En çok izlenen altı tür |
| R4 | Son izlenen sekiz yapım |
| R5 | Paylaşım kartı: tuvalde çizim, PNG indir (`lib/shareCard.ts`, renkleri kendi içinde) |
| R6 | Yıl özeti: dört adım (sayı, saat + ay grafiği, tür + en yüksek puanlar, kişilik), sonunda kart |
| R7 | H1 hatırlatıcı |
| R8 | Uygulama olarak kur (yalnız tarayıcı sunarsa) |
| R9 | Yerel mod: yedek indir, geri yükle (denetim, özet, atlanan satır, birleştirme, ✎↶), bütün verileri sil (✎?↶, önce yedek önerisi); `#veri` |
| R10 | Supabase modu: çıkış yap |
| R11 | B12 bozuk depo uyarısı |

## 14. Oynatıcı, `/izle/film/[id]` ve `/izle/dizi/[id]/[sezon]/[bolum]` (`components/player/*`)

| No | İşlev |
| --- | --- |
| I1 | Dört kaynak, ulaşılamayan kapalı, seçim bölümler arasında korunur; otomatik sonraki kaynak; hepsi düşerse "Baştan dene" ve listeme ekle |
| I2 | 10 sn'de yavaş kaynak önerisi; çevrimdışı bandı; reklam penceresi engeli; üst %15 tıklanmaz |
| I3 | Altyazı: arama, dil sırası (Türkçe önce), seçim, ±0,5 sn, baştan başlat, hata |
| I4 | Tam ekran, `F` |
| I5 | ✎ İzleme kaydı 10 sn'de bir; "daha önce N açık tuttun" notu; 5 dk sonra bölüm kendiliğinden işaretlenir |
| I6 | Dizi: önceki/sonraki, telefonda yatay kaydırma, 5 sn geri sayım (Vazgeç, Hemen geç), kaynağın "bitti" iletisi |
| I7 | Bölüm seçici: sezon seç, izlenen, yayınlanmamış tarihiyle kapalı |
| I8 | ✎↶ bölümü/yapımı izledim, listeme ekle, puanım; son bölümde "Diziyi puanla" |
| I9 | Oyuncular; filmde benzer filmler |

## 15. Giriş, `/auth` (yalnız Supabase modu; `app/auth/*`)

| No | İşlev |
| --- | --- |
| A1 | Giriş, hesap açma (ad, e-posta, şifre ≥ 6), Google, şifre sıfırlama; Türkçe hata ve bilgi iletileri |
| A2 | Yerel modda `/auth` → `/`; oturumsuz korumalı rota → `/auth` (`proxy.ts`, `AuthGuard.tsx`, `lib/routes.ts`); `/auth/callback` |

## 16. Ortak

| No | İşlev | Dosya |
| --- | --- | --- |
| X1 | İki veri modu, tek sorgu katmanı: `local` (varsayılan, `cinetrack-yerel-v1`) ve `supabase` | `lib/dataMode.ts`, `lib/localClient.ts`, `lib/db.ts` |
| X2 | Hata dili: bulunamadı, bağlantı yok, çok istek, sunucu, bilinmeyen; depo dolu / kapalı; önce giriş yap | `lib/errors.ts`, `lib/actions.ts` |
| X3 | Yükleniyor iskeletleri, `aria-busy`, kısmi veri uyarısı | `components/ui/Feedback.tsx` |
| X4 | Pencere: odak içeride, Esc ve dış alan kapatır, odak geri döner | `components/ui/Dialog.tsx` |
| X5 | Sekme (ok, Home, End), bölmeli seçim (radyo), anahtar, yatay satır (oklar yalnız gidecek yer varken) | `components/ui/Tabs.tsx`, `Row.tsx` |
| X6 | Afişsiz ya da kırık görselde yapım adı | `components/media/Poster.tsx` |
| X7 | 404 ve sayfa hatası ekranı | `app/not-found.tsx`, `app/error.tsx` |
| X8 | PWA: manifest (renkler, iki kısayol), simgeler, `sw.js`, çevrimdışı sayfası | `public/` |
| X9 | Paylaşım görseli `og.png`, `themeColor`, `<title>` şablonu | `app/layout.tsx`, `lib/pageMeta.ts` |
| X10 | Hareket azaltma tercihi, güvenli alan boşlukları | `app/globals.css` |

## Görünüm değişince birlikte değişecek yerler

`app/globals.css`, `tailwind.config.ts`, `app/layout.tsx` (yazı tipi, `themeColor`), `components/layout/Logo.tsx`,
`components/layout/theme.ts`, `components/media/Marks.tsx`, konfeti renkleri (`UpNext.tsx`), `lib/shareCard.ts`,
`public/manifest.json`, `public/offline.html`, `public/icons/*`, `public/favicon.ico`, `public/og.png`, `public/banner.png`.

## Eski işlev → yeni yeri (Şehir arayüzü, 2026-12-31)

Her satır gerçek tarayıcıda çalıştırıldı: **Y** yerel mod, **S** Supabase modu (yerel sahte sunucuyla; gerçek proje yok).
`kod` işaretli satır yalnız kod okunarak ya da birim testle doğrulandı.

| No | Yeni yeri | Doğrulama |
| --- | --- | --- |
| K1, K2 | Üst çubuk; etkin sayfa dolu düğme | Y S |
| K3 | Alt menü ve menü penceresi | Y S |
| K4 | Üst çubukta gündüz/gece düğmesi, menüde Gündüz / Gece / Sistem | Y |
| K5, K6 | Üst çubuktaki arama alanı, `/`, `Ctrl K` | Y S |
| K7, K8 | İlk sekme durağı, sağ altta düğme, sayfa altı | Y |
| K9, K11 | Bildirim ve "Geri al"; başka sekmedeki kayıt canlı gelir | Y S |
| K10, K12 | Değişmedi | kod |
| B1–B5 | Gökyüzü sahnesi: durum cümlesi, seçili dizi paneli, sokak | Y S |
| B6–B13 | Yarım kalan filmler, son ay ve gelecek ay, haftanın beş filmi, tür gezgini; boş arşivde haftanın dizilerinden sokak | Y S |
| D1–D3 | Başlık, sekmeler, sıralama; ek olarak Şehir / Liste ve Uzak / Orta / Yakın | Y S |
| D4–D6 | Şehirde seçili dizi paneli, listede eski satırların tamamı | Y S |
| D7 | 40 dizi sınırı kalktı; 64 dizi mahallelere bölünür, gelmeyen dizi yine söylenir | Y S |
| D8 | Boş durum paneli | Y |
| T1–T8 | Yedi pencereli hafta, pencere pencere ay, yakında; Türkiye tarihi olmayan filmde "ana tarih" notu | Y S |
| H1 | Takvimde pencere, profilde panel; aynı kayıt | Y S |
| C1–C8 | Aynı sayfa, kısa başlıkla | Y S |
| E1–E6 | Aynı sayfa, kısa başlıkla | Y S |
| O1–O5 | Aynı sayfa; rastgele öneri ve arkadaş listesi panelde | Y S |
| F1–F10 | Açık hava sineması: perde, koltuklarla puan, vitrinlerde konu ve sağlayıcılar, kemerli oyuncular | Y S |
| S1–S7 | Dizinin binası: katlar, pencereler, seçili bölüm paneli; altında vitrinler | Y S |
| Z1–Z5 | Dizinin sahnesi ve bölüm panelleri; "Sezonu tamamla / sıfırla" yerine "Sezonu izledim / izlemedim"; izlenmemiş sahne kapalı, anahtarla açılır | Y S |
| P1–P3 | Kemerli portre; ek olarak "Arşivinde N yapımı var" ve her yapımda doğrudan "izle" bağlantısı | Y S |
| G1–G3 | Gün gün paneller | Y S |
| R1–R7 | Başlıkta ad ve simge, sayılar, son izlenenler, on iki binalı yıl, türler, yıl özeti, paylaşım kartında kullanıcının kendi sokağı | Y S |
| R8 | Değişmedi (tarayıcı izin verince görünür) | kod |
| R9, R11 | Verilerin bölümü, bozuk depo uyarısı | Y |
| R10 | Çıkış yap | S |
| I1, I6–I9 | Oynatıcı hep gece renklerinde; bölüm adları açık yazılır | Y S |
| I2–I5 | Değişmedi; dış kaynağa bağlı | kod |
| A1 | Giriş, kayıt, şifre sıfırlama, hata iletileri; sağda şehir | S |
| A2 | Yönlendirmeler | Y S |
| X1–X7 | Aynı katman; 404 ve hata sayfaları gök sahnesinde | Y S |
| X8–X10 | Yeni simgeler, manifest, çevrimdışı sayfası, `og.png`; azaltılmış hareket | Y |
