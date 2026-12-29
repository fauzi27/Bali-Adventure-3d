export interface MajorMonument {
  id: "ngurah_rai" | "gatotkaca" | "nakula_sahadewa";
  name: string;
  x: number;
  z: number;
  /** Jari-jari zona pulau monumen agar pohon liar / tiang jalan tidak masuk */
  clearR: number;
  /** Jari-jari tabrakan alas patung */
  solidR: number;
  /** Tinggi tabrakan alas patung */
  solidH: number;
}

/**
 * Koordinat asli OSM / GPS untuk 3 monumen patung besar di Kuta Selatan & Tuban:
 * - Patung I Gusti Ngurah Rai: sisi timur Bundaran Ngurah Rai (bebas dari Terowongan Ngurah Rai, minRoad ~47,6 m)
 * - Patung Satria Gatotkaca ("Patung Kuda"): segitiga Taman Satria Gatotkaca, Tuban (-8.74438, 115.17886)
 * - Patung Nakula & Sahadewa: simpang Jl. Raya Uluwatu & Jl. Uluwatu II, Jimbaran
 */
export const MAJOR_MONUMENTS: MajorMonument[] = [
  {
    id: "ngurah_rai",
    name: "Patung I Gusti Ngurah Rai",
    x: 2564,
    z: -5586,
    clearR: 22.5,
    solidR: 6.2,
    solidH: 20,
  },
  {
    id: "gatotkaca",
    name: "Patung Satria Gatotkaca",
    x: 2069,
    z: -5655,
    clearR: 16.5,
    solidR: 6.0,
    solidH: 15,
  },
  {
    id: "nakula_sahadewa",
    name: "Patung Nakula & Sahadewa",
    x: 666,
    z: -1104,
    clearR: 9.8,
    solidR: 3.4,
    solidH: 13,
  },
];

export const isInsideMajorMonument = (x: number, z: number, pad = 0) =>
  MAJOR_MONUMENTS.some((m) => Math.hypot(x - m.x, z - m.z) < m.clearR + pad);
