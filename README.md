<p align="center">
  <img src="public/banner.png" alt="CineTrack: gece bir şehir; her bina bir dizi, her kat bir sezon, yanan her pencere izlenen bir bölüm" width="100%" />
</p>

# CineTrack

Film ve dizi takip aracı: ne izledin, sırada hangi bölüm var, ne zaman çıkıyor.

Canlı: https://cine-track-sable.vercel.app

Varsayılan **yerel mod**da hesap gerekmez; liste, işaret, puan ve geçmiş yalnız tarayıcıda durur. Profilden yedek
indirilir ve geri yüklenir. **Supabase modu** (`NEXT_PUBLIC_DATA_MODE=supabase`) aynı veriyi hesaba bağlar; bunun için
kendi Supabase projen gerekir.

## Özellikler

Arşiv bir şehir olarak çizilir: her bina bir dizi, her kat bir sezon, her pencere bir bölüm; izlenen filmler gökte birikir.
Bir bölümü işaretlediğinde penceresi yanar. Gece ve gündüz ayrı çizilmiştir.

- **Bugün:** sıradaki bölümün, dizilerinin sokağı, son otuz gün ve gelecek otuz gün. Tek dokunuşla "İzledim", altı saniye
  içinde "Geri al".
- **Dizilerim:** devam eden, başlanmamış ve biten diziler; şehir (üç uzaklıkta) ya da liste görünümü.
  Yayınlanmamış bölüm izlendi sayılmaz; toplu işaretlemede izleme tarihini sen seçersin.
- **Takvim:** takip ettiğin dizilerin gerçek bölüm tarihleri ve listendeki filmlerin çıkışları; hafta, ay, yakında.
- **Koleksiyon:** izleme listesi, izlenenler, özel listeler, etiketler, arama ve sıralama.
- **Keşfet ve Öneriler:** tür, yıl, puan, süre ve dile göre süzme; süzgeç adreste durur. Öneriler verdiğin puanlardan çıkar.
- **Film, dizi, sezon ve kişi sayfaları:** künye, puanlar, Türkiye'deki sağlayıcılar, oyuncular, fragman.
- **Profil:** istatistikler, sinema kişiliği, yıl özeti ve PNG paylaşım kartı, yedek.
- **Oynatıcı:** dört gömme kaynak (`lib/sources.ts`) ve OpenSubtitles altyazıları. Kaynaklar üçüncü taraflara aittir;
  çalışıp çalışmadıkları onlara bağlıdır.
- **Hatırlatıcı:** o gün çıkanları adıyla söyler. Uygulama açıkken saatinde, kapalıysa o gün ilk açılışta gelir.
- Gündüz, gece ve sistem teması, klavye (`/` ya da `Ctrl K` arama, `F` tam ekran), PWA kurulumu, çevrimdışı sayfası.

## Teknoloji

Next.js 16 (App Router), React 19, TypeScript 5, Tailwind CSS 3, Lucide, react-hot-toast, Vitest. Veri: TMDB; isteğe
bağlı OMDb, OpenSubtitles ve Supabase. Yazı tipi Urbanist (değişken); bina çizimleri `lib/city.ts`.

## Kurulum

### Gereksinimler

- [Node.js](https://nodejs.org/) 20.9+ (Next 16 gereği)
- [npm](https://www.npmjs.com/) veya [yarn](https://yarnpkg.com/)
- [TMDB API Key](https://www.themoviedb.org/settings/api) (ücretsiz)
- [Supabase Projesi](https://supabase.com/) (yalnız Supabase modu için; yerel modda gerekmez)

### Adımlar

1. **Projeyi klonlayın:**
   ```bash
   git clone https://github.com/Scryne/CineTrack.git
   cd CineTrack
   ```

2. **Bağımlılıkları yükleyin:**
   ```bash
   npm install
   ```

3. **Ortam değişkenlerini ayarlayın:**
   ```bash
   cp .env.local.example .env.local
   ```
   `.env.local` dosyasını açın ve API anahtarlarınızı ekleyin:
   ```env
   # Zorunlu
   TMDB_API_KEY=your_tmdb_api_key_here

   # İsteğe bağlı
   OMDB_API_KEY=your_omdb_api_key_here
   OPENSUBTITLES_KEY=your_opensubtitles_key_here
   ```

4. **Geliştirme sunucusunu başlatın:**
   ```bash
   npm run dev
   ```

5. [http://localhost:3000](http://localhost:3000) adresini açın.

### Testler ve denetim

```bash
npm run lint && npm run typecheck && npm test && npm run build
```

Aynı adımlar her push ve PR'da GitHub Actions'ta çalışır (`.github/workflows/ci.yml`); derleme gizli anahtar istemez.

## Yapı

```
app/          Rotalar; app/api altında TMDB, OMDb ve altyazı vekilleri
components/   ui (temel), layout, city (şehir çizimi), media, series, home, kesif, takvim, profil, player
hooks/        useLibrary (arşiv), useTracked (takip edilen diziler), useAsync, useQuery, useStats
lib/          db.ts (veri erişimi), localClient.ts (yerel depo), actions.ts (bütün yazmalar, geri alma),
              progress / schedule / stats (hesap), city.ts (binanın planı), tmdb.ts, sources.ts, backup.ts
tests/        Vitest
proxy.ts      Supabase modunda korumalı rotalar
```

## Anahtarlar

| Değişken | Ne için | Gerekli mi |
| --- | --- | --- |
| `TMDB_API_KEY` | Film ve dizi verisi | Evet |
| `OMDB_API_KEY` | IMDb, Rotten Tomatoes, Metacritic puanları | Hayır |
| `OPENSUBTITLES_KEY` | Altyazı | Hayır |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase modu | Hayır |
| `NEXT_PUBLIC_SITE_URL` | Paylaşım bağlantılarının kök adresi | Hayır |

İlk üçü yalnız sunucuda okunur. Eski `NEXT_PUBLIC_TMDB_KEY`, `NEXT_PUBLIC_OMDB_KEY` ve
`NEXT_PUBLIC_OPENSUBTITLES_KEY` adları da çalışır. Vekil uçlar yalnız sitenin kendi isteklerini, belirli TMDB yollarını ve
sınırlı hızda kabul eder.

## Lisans

[MIT](LICENSE). Bu ürün TMDB API'sini kullanır; TMDB tarafından onaylanmış ya da desteklenmiş değildir.
