# Otel Yönetim Sistemi — Frontend

Kestrel Bay Resort örnek verisiyle çalışan, 120 odalı bir otelin tüm operasyonunu kapsayan
React arayüzü. Backend hazır olmadan çalışabilmesi için tüm veriler gerçekçi bir sahte
veritabanından (mock) gelir; tek bir ortam değişkeni ile gerçek API'ye geçilir.

## Hızlı başlangıç

```bash
npm install
npm run dev     # http://localhost:5173
```

Giriş ekranında demo hesaplardan birini seçip parolayı değiştirmeden giriş yapabilirsiniz.
Her hesabın yetkisi farklıdır, menü ve ekranlar role göre değişir.

| Rol | E-posta |
|---|---|
| Genel Müdür | selin.aydin@kestrelbay.example |
| Ön Büro Müdürü | kerem.dogan@kestrelbay.example |
| Resepsiyonist | merve.celik@kestrelbay.example |
| Kat Hizmetleri Şefi | ayse.yildiz@kestrelbay.example |
| Muhasebe Uzmanı | burcu.sahin@kestrelbay.example |
| İnsan Kaynakları Müdürü | tolga.arslan@kestrelbay.example |

## Komutlar

| Komut | Açıklama |
|---|---|
| `npm run dev` | Geliştirme sunucusu |
| `npm run build` | Tip kontrolü + üretim derlemesi |
| `npm run preview` | Derlenmiş çıktıyı yerelde sunar |
| `npm run lint` | oxlint |
| `npm run i18n:check` | Çeviri dosyaları arasındaki eksik/fazla anahtarları raporlar |
| `npx tsc -b` | Yalnızca tip kontrolü |

## Teknoloji

React 19, TypeScript, Vite, Tailwind CSS v4, React Router v7, TanStack Query,
Zustand, Recharts, React Hook Form + Zod, date-fns, Axios, i18next + react-i18next.

## Klasör yapısı

```
src/
  api/
    endpoints.ts        Backend ile sözleşme: tüm URL'ler burada
    http.ts             Axios örneği, token yenileme, mock anahtarı
    mock/               Sahte veritabanı ve üreticileri
    services/           Modül bazlı servis fonksiyonları
  app/
    navigation.ts       Menü ağacı ve izin eşleşmeleri
    providers.tsx       Query client, tema, oturum başlatma
    router.tsx          Rotalar ve izin korumaları
  components/
    ui/                 Buton, form, tablo, modal gibi temel parçalar
    charts/             Recharts sarmalayıcıları ve grafik paleti
    layout/             Kenar menü, üst çubuk, uygulama kabuğu
    common/             Gösterge kartları
  features/             Her modül kendi klasöründe
  i18n/                 i18next kurulumu, dil listesi, namespace tanımları
  locales/              tr / en / ru çeviri dosyaları (namespace başına bir JSON)
  lib/                  Biçimlendirme, etiketler, yardımcılar
  store/                Oturum ve arayüz durumu
  types/                Tüm alan modelleri (backend sözleşmesinin kaynağı)
```

## Çoklu dil (i18n)

Arayüz **Türkçe, İngilizce ve Rusça** destekler. Hiçbir metin bileşenlerin içinde
sabit yazılmaz; tümü `src/locales/<dil>/<namespace>.json` dosyalarından okunur.

**Kurulum:** `i18next` + `react-i18next` + `i18next-browser-languagedetector`.
Çeviri paketleri `i18next-resources-to-backend` ile tembel yüklenir — Vite her
dil/namespace çiftini ayrı bir parçaya ayırır, tarayıcı yalnızca açılan ekranın
ihtiyaç duyduğu paketi indirir.

**Dil seçimi:** Üst çubuktaki dil menüsünden ve giriş ekranından değiştirilir. Tercih
`localStorage` (`hpms.language`) içinde saklanır; kayıt yoksa tarayıcı dili kullanılır,
o da desteklenmiyorsa Türkçe'ye düşülür. Seçim `<html lang>` değerine de yansır.

**Namespace düzeni:** Modül başına bir namespace vardır (`reservations`, `billing`,
`hr` …). Bunların yanında üç ortak namespace bulunur:

| Namespace | İçerik |
|---|---|
| `common` | Butonlar, tablo/sayfalama metinleri, alan adları, birimler, doğrulama ve hata mesajları |
| `nav` | Menü grupları ve sayfa adları |
| `enums` | Durum kodlarının karşılıkları (rezervasyon durumu, ödeme yöntemi, izin türü …) |

**Durum kodları:** `src/lib/labels.ts` yalnızca rozet tonunu tutar; metin `enums`
namespace'inden gelir. Bileşenlerde `useLabels()` kancası kullanılır:

```tsx
const L = useLabels();
<Badge tone={L.reservationStatus.tone(row.status)}>{L.reservationStatus.label(row.status)}</Badge>
<Select options={L.paymentMethod.options} />
```

**Biçimlendirme:** `src/lib/format.ts` içindeki tarih, para ve sayı fonksiyonları aktif
dile göre çalışır (date-fns locale + `Intl` etiketi). Ayrı bir çağrı gerekmez.

**Servis katmanı:** Mock servisler kullanıcıya gösterilecek metin üretmez; kod döndürür
(`code: 'room_occupied'`, `labelKey: 'roomRevenue'`). Metin gösterim katmanında çevrilir.
Gerçek backend'e geçildiğinde de aynı sözleşme geçerlidir. Misafir adı, otel adı, log
kaydı gibi **veri** alanları çevrilmez; bunlar backend'in sorumluluğundadır.

**Yeni dil eklemek:**

1. `src/locales/<kod>/` klasörünü oluşturup mevcut JSON dosyalarını çevirin.
2. `src/i18n/languages.ts` içindeki `LANGUAGES` listesine kodu, görünen adı, `Intl`
   etiketini ve date-fns locale'ini ekleyin.
3. `npm run i18n:check` ile eksik anahtar kalmadığını doğrulayın.

**Yeni metin eklemek:** İlgili namespace'in üç dildeki dosyasına da anahtarı ekleyin,
bileşende `t('anahtar')` ile kullanın. `npm run i18n:check` diller arasındaki farkları
yakalar ve eksik varsa hata ile çıkar.

## Gerçek backend'e geçiş

1. `.env` dosyasında `VITE_USE_MOCK=false` yapın.
2. `VITE_API_BASE_URL` değerini backend adresi ile değiştirin.
3. Başka değişiklik gerekmez. `src/api/http.ts` içindeki `request()` fonksiyonu mock
   modunda sahte veriyi, normal modda gerçek HTTP isteğini çalıştırır.

Backend'in karşılaması gereken uç noktaların tam listesi `src/api/endpoints.ts`
dosyasındadır. İstek ve yanıt gövdelerinin tipleri `src/types/` altındadır.

## Kapsanan modüller

Ön büro (giriş, çıkış, oda planı, gece denetimi), rezervasyon (liste, doluluk takvimi,
yeni rezervasyon sihirbazı, detay), oda ve oda tipi yönetimi, fiyat takvimi ve fiyat
planları, misafir ve firma kayıtları, kat hizmetleri görev panosu, teknik servis iş
emirleri, satış noktaları, misafir folyoları, tahsilat, fatura, kasa vardiyaları,
yevmiye fişleri, giderler, hesap planı, mali tablolar, personel kayıtları, vardiya
planlama, puantaj, izin talepleri, bordro, performans ve eğitim, stok ve satın alma,
kanal yönetimi, raporlar, ayarlar ve denetim kaydı.
