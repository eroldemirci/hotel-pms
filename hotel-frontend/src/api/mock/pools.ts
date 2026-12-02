export const TR_FIRST_NAMES = [
  'Ahmet', 'Mehmet', 'Mustafa', 'Ali', 'Hasan', 'Huseyin', 'Ibrahim', 'Emre', 'Burak', 'Can',
  'Deniz', 'Kerem', 'Baris', 'Serkan', 'Onur', 'Volkan', 'Cem', 'Tolga', 'Umut', 'Selim',
  'Ayse', 'Fatma', 'Zeynep', 'Elif', 'Meryem', 'Sevgi', 'Gizem', 'Merve', 'Ebru', 'Pinar',
  'Selin', 'Ceren', 'Ipek', 'Nihan', 'Duygu', 'Esra', 'Burcu', 'Aslihan', 'Melis', 'Yagmur',
];

export const TR_LAST_NAMES = [
  'Yilmaz', 'Kaya', 'Demir', 'Sahin', 'Celik', 'Yildiz', 'Yildirim', 'Ozturk', 'Aydin', 'Ozdemir',
  'Arslan', 'Dogan', 'Kilic', 'Aslan', 'Cetin', 'Kara', 'Koc', 'Kurt', 'Ozkan', 'Simsek',
  'Polat', 'Erdogan', 'Gunes', 'Turan', 'Bulut', 'Tekin', 'Acar', 'Korkmaz', 'Bozkurt', 'Ates',
];

export const INTL_GUESTS = [
  ['James', 'Whitfield', 'GB'], ['Olivia', 'Bennett', 'GB'], ['Lukas', 'Hoffmann', 'DE'],
  ['Anna', 'Schneider', 'DE'], ['Pierre', 'Dubois', 'FR'], ['Camille', 'Moreau', 'FR'],
  ['Marco', 'Rossi', 'IT'], ['Giulia', 'Conti', 'IT'], ['Ivan', 'Petrov', 'RU'],
  ['Natalia', 'Sokolova', 'RU'], ['Erik', 'Johansson', 'SE'], ['Sofia', 'Andersson', 'SE'],
  ['Ahmed', 'Al-Mansouri', 'AE'], ['Fatima', 'Al-Sayed', 'SA'], ['Daniel', 'Cohen', 'IL'],
  ['Maria', 'Garcia', 'ES'], ['Carlos', 'Fernandez', 'ES'], ['Hiroshi', 'Tanaka', 'JP'],
  ['Yuki', 'Nakamura', 'JP'], ['Michael', 'Brown', 'US'], ['Jennifer', 'Davis', 'US'],
  ['Jan', 'de Vries', 'NL'], ['Emma', 'Visser', 'NL'], ['Piotr', 'Kowalski', 'PL'],
];

export const COUNTRY_NAMES: Record<string, string> = {
  TR: 'Turkiye', GB: 'Birlesik Krallik', DE: 'Almanya', FR: 'Fransa', IT: 'Italya',
  RU: 'Rusya', SE: 'Isvec', AE: 'BAE', SA: 'Suudi Arabistan', IL: 'Israil',
  ES: 'Ispanya', JP: 'Japonya', US: 'ABD', NL: 'Hollanda', PL: 'Polonya',
};

export const GUEST_PREFERENCES = [
  'Ust kat tercih eder', 'Sessiz oda', 'Deniz manzarasi', 'Yuksek yastik',
  'Sigara icilmeyen oda', 'Erken giris talebi', 'Gec cikis talebi', 'Ek havlu',
  'Glutensiz kahvalti', 'Bebek yatagi', 'Asansore yakin', 'Balkonlu oda',
];

export const COMPANY_NAMES = [
  ['Anadolu Holding', 'corporate'], ['Ege Tekstil A.S.', 'corporate'],
  ['Marmara Lojistik', 'corporate'], ['Teknopark Yazilim', 'corporate'],
  ['Setur Seyahat', 'travel_agency'], ['Jolly Tur', 'travel_agency'],
  ['ETS Turizm', 'travel_agency'], ['Coral Travel', 'tour_operator'],
  ['TUI Group', 'tour_operator'], ['Anex Tour', 'tour_operator'],
  ['Booking.com B.V.', 'ota'], ['Expedia Group', 'ota'],
] as const;

export const AMENITIES = [
  'Klima', 'Minibar', 'Kasa', 'Ucretsiz Wi-Fi', 'LED TV', 'Sac kurutma makinesi',
  'Cay/kahve seti', 'Balkon', 'Banyo kuveti', 'Terlik ve bornoz', 'Calisma masasi', 'Nespresso',
];

export const DEPARTMENTS = [
  ['ON', 'On Buro'], ['HK', 'Kat Hizmetleri'], ['FB', 'Yiyecek Icecek'],
  ['MTF', 'Teknik Servis'], ['MUH', 'Muhasebe'], ['IK', 'Insan Kaynaklari'],
  ['SAT', 'Satis ve Pazarlama'], ['GUV', 'Guvenlik'], ['SPA', 'Spa ve Wellness'],
] as const;

export const POSITIONS: Record<string, string[]> = {
  ON: ['On Buro Muduru', 'On Buro Sefi', 'Resepsiyonist', 'Gece Denetcisi', 'Bellboy', 'Rezervasyon Sorumlusu'],
  HK: ['Kat Hizmetleri Muduru', 'Kat Sefi', 'Oda Gorevlisi', 'Genel Alan Gorevlisi', 'Camasirhane Gorevlisi'],
  FB: ['Yiyecek Icecek Muduru', 'Sef', 'Sous Sef', 'Asci', 'Garson', 'Barmen', 'Bulasikci'],
  MTF: ['Teknik Servis Muduru', 'Elektrik Teknisyeni', 'Tesisat Teknisyeni', 'Genel Teknisyen'],
  MUH: ['Mali Isler Muduru', 'Muhasebe Uzmani', 'Gelir Denetcisi', 'Satin Alma Uzmani'],
  IK: ['Insan Kaynaklari Muduru', 'IK Uzmani', 'Bordro Uzmani'],
  SAT: ['Satis Muduru', 'Gelir Yonetim Uzmani', 'Dijital Pazarlama Uzmani'],
  GUV: ['Guvenlik Amiri', 'Guvenlik Gorevlisi'],
  SPA: ['Spa Muduru', 'Terapist', 'Havuz Gorevlisi'],
};

export const EXPENSE_CATEGORIES = [
  'Elektrik', 'Dogalgaz', 'Su', 'Internet ve telefon', 'Temizlik malzemesi',
  'Bakim onarim', 'Sigorta', 'Danismanlik', 'Reklam ve tanitim', 'Kirtasiye',
  'Camasirhane hizmeti', 'Arac yakiti', 'Yazilim lisansi', 'Komisyon giderleri',
];

export const SUPPLIER_NAMES = [
  ['Gida Tedarik A.S.', 'Yiyecek'], ['Deniz Urunleri Ltd.', 'Yiyecek'],
  ['Hijyen Market', 'Temizlik'], ['Tekstil Dunyasi', 'Tekstil'],
  ['Mutfak Ekipmanlari', 'Ekipman'], ['Beyaz Esya Servis', 'Teknik'],
  ['Icecek Dagitim', 'Icecek'], ['Ofis Malzeme', 'Kirtasiye'],
  ['Enerji Sistemleri', 'Teknik'], ['Amenity Tedarik', 'Misafir malzemesi'],
] as const;

export const INVENTORY_ITEMS = [
  ['Havlu (Banyo)', 'Tekstil', 'adet'], ['Havlu (El)', 'Tekstil', 'adet'],
  ['Nevresim Takimi', 'Tekstil', 'adet'], ['Yastik', 'Tekstil', 'adet'],
  ['Sampuan 30ml', 'Misafir malzemesi', 'adet'], ['Dus Jeli 30ml', 'Misafir malzemesi', 'adet'],
  ['Sabun 20gr', 'Misafir malzemesi', 'adet'], ['Terlik', 'Misafir malzemesi', 'adet'],
  ['Tuvalet Kagidi', 'Temizlik', 'paket'], ['Cam Temizleyici', 'Temizlik', 'lt'],
  ['Yuzey Dezenfektani', 'Temizlik', 'lt'], ['Camasir Deterjani', 'Temizlik', 'kg'],
  ['Kahve Cekirdegi', 'Yiyecek', 'kg'], ['Cay', 'Yiyecek', 'kg'],
  ['Zeytinyagi', 'Yiyecek', 'lt'], ['Un', 'Yiyecek', 'kg'],
  ['Seker', 'Yiyecek', 'kg'], ['Su 0.5lt', 'Icecek', 'kutu'],
  ['Kola 330ml', 'Icecek', 'kutu'], ['Bira 330ml', 'Icecek', 'kutu'],
  ['Sarap (Kirmizi)', 'Icecek', 'adet'], ['Ampul LED', 'Teknik', 'adet'],
  ['Kart Anahtar', 'Teknik', 'adet'], ['A4 Kagit', 'Kirtasiye', 'paket'],
] as const;

export const POS_MENU: Record<string, [string, number, string][]> = {
  REST: [
    ['Mercimek Corbasi', 145, 'Baslangic'], ['Ezogelin Corbasi', 145, 'Baslangic'],
    ['Sezar Salata', 285, 'Salata'], ['Akdeniz Salata', 265, 'Salata'],
    ['Izgara Levrek', 720, 'Ana Yemek'], ['Kuzu Pirzola', 890, 'Ana Yemek'],
    ['Tavuk Sote', 460, 'Ana Yemek'], ['Mantar Risotto', 420, 'Ana Yemek'],
    ['Kunefe', 220, 'Tatli'], ['Sufle', 240, 'Tatli'],
  ],
  BAR: [
    ['Efes Draft 50cl', 190, 'Bira'], ['Kirmizi Sarap (Kadeh)', 280, 'Sarap'],
    ['Beyaz Sarap (Kadeh)', 280, 'Sarap'], ['Mojito', 350, 'Kokteyl'],
    ['Negroni', 380, 'Kokteyl'], ['Espresso', 110, 'Sicak Icecek'],
    ['Turk Kahvesi', 120, 'Sicak Icecek'], ['Taze Portakal Suyu', 160, 'Mesrubat'],
  ],
  SPA: [
    ['Klasik Masaj 50dk', 1450, 'Masaj'], ['Aroma Terapi 60dk', 1750, 'Masaj'],
    ['Tas Masaji 70dk', 2100, 'Masaj'], ['Hamam + Kese', 950, 'Hamam'],
    ['Yuz Bakimi', 1250, 'Bakim'], ['Manikur', 550, 'Bakim'],
  ],
  MINI: [
    ['Su 0.5lt', 60, 'Icecek'], ['Kola 330ml', 120, 'Icecek'],
    ['Bira 330ml', 190, 'Icecek'], ['Cikolata', 110, 'Atistirmalik'],
    ['Cips', 95, 'Atistirmalik'], ['Kuruyemis', 140, 'Atistirmalik'],
  ],
};

export const WORK_ORDER_TITLES: [string, string][] = [
  ['Klima sogutmuyor', 'hvac'], ['Duş bataryasi damlatiyor', 'plumbing'],
  ['Priz calismiyor', 'electrical'], ['TV sinyal almiyor', 'electronics'],
  ['Kapi kilidi sikisiyor', 'other'], ['Lavabo gideri tikali', 'plumbing'],
  ['Banyo ampulu yanmiyor', 'electrical'], ['Perde rayi kirik', 'furniture'],
  ['Wi-Fi zayif', 'it'], ['Duvar boyasi kabarmis', 'painting'],
  ['Minibar sogutmuyor', 'electronics'], ['Sandalye ayagi kirik', 'furniture'],
  ['Kombi basinci dusuk', 'hvac'], ['Kasa sifresi sifirlanmali', 'other'],
  ['Asansor buton isigi yanmiyor', 'electrical'],
];

export const CITIES = ['Istanbul', 'Ankara', 'Izmir', 'Antalya', 'Bursa', 'Adana', 'Konya', 'Mugla', 'Trabzon', 'Eskisehir'];

export const LOST_FOUND_ITEMS = [
  ['Sarj aleti', 'Elektronik'], ['Gozluk', 'Kisisel'], ['Kitap', 'Kisisel'],
  ['Kol saati', 'Deger'], ['Kupe', 'Deger'], ['Sapka', 'Giyim'],
  ['Mont', 'Giyim'], ['Kulaklik', 'Elektronik'], ['Pasaport kilifi', 'Belge'],
  ['Cocuk oyuncagi', 'Kisisel'], ['Bavul kilidi', 'Kisisel'], ['Powerbank', 'Elektronik'],
] as const;
