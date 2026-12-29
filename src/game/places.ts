export interface Place { id: string; name: string; area: string; lat: number; lon: number; note: string; beach?: boolean }
export const LON0 = 115.16, LAT0 = -8.7955, MX = 110020, MZ = 110600;
export const px = (p: { lon: number }) => (p.lon - LON0) * MX;
export const pz = (p: { lat: number }) => (LAT0 - p.lat) * MZ;
export const PLACES: Place[] = [
  { id: "gwk", name: "Garuda Wisnu Kencana", area: "Ungasan", lat: -8.81355, lon: 115.1669, note: "Tembaga dan kuningan, 75 m di atas alas beton 46 m. Sayap 64 m, total 121 m. Karya Nyoman Nuarta, diresmikan 2018." },
  { id: "uluwatu", name: "Pura Luhur Uluwatu", area: "Pecatu", lat: -8.82935, lon: 115.0851, note: "Pura Sad Kahyangan di tebing kapur 70 m. Meru beratap ijuk, candi bentar, dan amfiteater kecak menghadap laut." },
  { id: "suluban", name: "Pantai Suluban", area: "Pecatu", lat: -8.8156, lon: 115.0889, note: "Dikenal juga sebagai Blue Point, tempat peselancar turun lewat celah karang.", beach: true },
  { id: "padang", name: "Pantai Padang Padang", area: "Pecatu", lat: -8.81125, lon: 115.1039, note: "Pantai kecil di antara tebing, masuknya lewat tangga batu sempit.", beach: true },
  { id: "bingin", name: "Pantai Bingin", area: "Pecatu", lat: -8.8058, lon: 115.1133, note: "Warung dan ombak kiri di bawah tangga panjang.", beach: true },
  { id: "dreamland", name: "Pantai Dreamland", area: "Pecatu", lat: -8.7994, lon: 115.1172, note: "Pasir lebar dengan ombak besar di kawasan Pecatu Indah.", beach: true },
  { id: "balangan", name: "Pantai Balangan", area: "Jimbaran", lat: -8.7923, lon: 115.1236, note: "Pantai panjang di bawah tebing rumput, favorit untuk foto prewedding.", beach: true },
  { id: "tegalwangi", name: "Pantai Tegal Wangi", area: "Jimbaran", lat: -8.7825, lon: 115.1409, note: "Kolam karang alami yang muncul saat air surut.", beach: true },
  { id: "jimbaran", name: "Pantai Jimbaran", area: "Jimbaran", lat: -8.7765, lon: 115.1672, note: "Deretan kafe ikan bakar dengan meja di atas pasir.", beach: true },
  { id: "kedonganan", name: "Pasar Ikan Kedonganan", area: "Kedonganan", lat: -8.757, lon: 115.1687, note: "Jukung nelayan bersandar di sini membawa tangkapan pagi." },
  { id: "bandara", name: "Bandara I Gusti Ngurah Rai", area: "Tuban", lat: -8.7447, lon: 115.1666, note: "Landasannya sekitar 3 kilometer dan ujung baratnya menjorok ke laut." },
  { id: "unud", name: "Universitas Udayana", area: "Jimbaran", lat: -8.7982, lon: 115.1726, note: "Kampus Bukit Jimbaran, gedung Rektorat ada di sini." },
  { id: "nyang", name: "Pantai Nyang Nyang", area: "Pecatu", lat: -8.8401, lon: 115.0962, note: "Pantai sepi di kaki tebing selatan.", beach: true },
  { id: "melasti", name: "Pantai Melasti", area: "Ungasan", lat: -8.8478, lon: 115.1617, note: "Jalan berkelok membelah tebing kapur sampai ke pasir.", beach: true },
  { id: "greenbowl", name: "Pantai Green Bowl", area: "Ungasan", lat: -8.8484, lon: 115.1711, note: "Ratusan anak tangga menuju teluk hijau kecil.", beach: true },
  { id: "pandawa", name: "Pantai Pandawa", area: "Kutuh", lat: -8.8455, lon: 115.1853, note: "Enam patung batu putih 5 m di ceruk tebing: Kunti dan Pandawa Lima, di jalan yang dibelah tahun 2012.", beach: true },
  { id: "pesawat", name: "Pesawat Terbengkalai", area: "Kutuh", lat: -8.83205, lon: 115.18795, note: "Boeing 737-200 bekas Mandala PK-RII, teronggok di bekas tambang kapur Kutuh." },
  { id: "geger", name: "Pantai Geger", area: "Benoa", lat: -8.8193, lon: 115.2243, note: "Air tenang dengan Pura Geger di atas karang.", beach: true },
  { id: "waterblow", name: "Water Blow", area: "Nusa Dua", lat: -8.80381, lon: 115.23982, note: "Ombak masuk celah karang selebar 5 meter lalu meledak ke udara. Paling kuat saat pasang." },
  { id: "peninsula", name: "Taman Pulau Peninsula", area: "Nusa Dua", lat: -8.80222, lon: 115.23916, note: "Patung Kresna dan Arjuna setinggi 17 meter, prasasti pohon delegasi WTO, dan jalur lari keliling pulau." },
  { id: "itdc", name: "Gerbang ITDC Nusa Dua", area: "Nusa Dua", lat: -8.79853, lon: 115.22342, note: "Gapura candi bentar kawasan yang dulu bernama BTDC, dijaga sepasang lembu putih." },
  { id: "bc", name: "Bali Collection", area: "Nusa Dua", lat: -8.80153, lon: 115.22946, note: "Pusat belanja terbuka di tengah kawasan, dengan kolam pancur dan arca penyambut di pintu masuk." },
  { id: "pasifika", name: "Museum Pasifika", area: "Nusa Dua", lat: -8.7999, lon: 115.2305, note: "Koleksi seni Asia Pasifik di kawasan Nusa Dua." },
  { id: "puja", name: "Puja Mandala", area: "Benoa", lat: -8.8004, lon: 115.2146, note: "Pura Jagatnatha, Masjid Ibnu Batutah, gereja Katolik, gereja Protestan, dan Vihara Buddha Guna dalam satu kompleks." },
  { id: "tanjung", name: "Tanjung Benoa", area: "Tanjung Benoa", lat: -8.7655, lon: 115.2234, note: "Pusat olahraga air di semenanjung sempit.", beach: true },
  { id: "tol", name: "Tol Bali Mandara", area: "Teluk Benoa", lat: -8.7735, lon: 115.1962, note: "Jalan tol di atas laut yang menghubungkan Nusa Dua, bandara, dan Benoa." },
];
