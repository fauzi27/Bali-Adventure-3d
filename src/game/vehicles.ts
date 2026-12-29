export type VehicleId = "scooter" | "sports" | "motogp" | "garuda" | "heli";

export interface VehicleSpec {
  id: VehicleId;
  name: string;
  category: "Darat" | "Udara";
  desc: string;
  /** Kecepatan jelajah (m/s) */
  vmax: number;
  /** Kecepatan boost Shift (m/s) */
  vmaxBoost: number;
  accel: number;
  brake: number;
  turnRate: number;
  /** Tinggi dudukan karakter di atas posisi kendaraan */
  riderY: number;
  /** Offset belakang karakter (negatif = ke belakang) */
  riderBack: number;
  /** Jarak kamera default */
  camDist: number;
  /** Radius tabrakan */
  radius: number;
  /** Apakah bisa terbang */
  air: boolean;
  /** Kecepatan naik/turun vertikal (m/s) untuk kendaraan udara */
  climbRate: number;
  /** Ketinggian badan di atas tanah saat parkir */
  parkOffset: number;
  /** Panjang badan untuk hitung pitch medan */
  wheelbase: number;
  /** Sembunyikan tubuh pemain (kabin tertutup seperti mobil/pesawat) */
  enclosed: boolean;
  accent: string;
}

export const VEHICLES: VehicleSpec[] = [
  {
    id: "scooter",
    name: "Skuter Matik",
    category: "Darat",
    desc: "Kuning klasik dengan boks nasi jinggo, lincah masuk gang sempit.",
    vmax: 18,
    vmaxBoost: 25,
    accel: 5.2,
    brake: 15,
    turnRate: 1.9,
    riderY: 0.4,
    riderBack: -0.24,
    camDist: 5.2,
    radius: 0.55,
    air: false,
    climbRate: 0,
    parkOffset: 0,
    wheelbase: 0.7,
    enclosed: false,
    accent: "#f5b21e",
  },
  {
    id: "sports",
    name: "Mobil Sport",
    category: "Darat",
    desc: "Coupe merah aerodinamis, stabil di jalan tol dan akselerasi cepat.",
    vmax: 36,
    vmaxBoost: 48,
    accel: 12.5,
    brake: 26,
    turnRate: 1.65,
    riderY: 0.35,
    riderBack: 0,
    camDist: 7.4,
    radius: 1.35,
    air: false,
    climbRate: 0,
    parkOffset: 0,
    wheelbase: 1.6,
    enclosed: true,
    accent: "#d62828",
  },
  {
    id: "motogp",
    name: "MotoGP",
    category: "Darat",
    desc: "Motor balap fairing penuh, miring tajam saat tikungan dan super ngebut.",
    vmax: 42,
    vmaxBoost: 56,
    accel: 15.0,
    brake: 28,
    turnRate: 2.15,
    riderY: 0.48,
    riderBack: -0.18,
    camDist: 5.5,
    radius: 0.65,
    air: false,
    climbRate: 0,
    parkOffset: 0,
    wheelbase: 0.85,
    enclosed: false,
    accent: "#ef6c20",
  },
  {
    id: "garuda",
    name: "Kapal Garuda Indonesia",
    category: "Udara",
    desc: "Pesawat jet livery putih-biru-toska Garuda untuk menjelajahi langit Bali.",
    vmax: 52,
    vmaxBoost: 74,
    accel: 14.0,
    brake: 18,
    turnRate: 0.95,
    riderY: 0.9,
    riderBack: 0,
    camDist: 17.5,
    radius: 2.8,
    air: true,
    climbRate: 18,
    parkOffset: 1.65,
    wheelbase: 3.0,
    enclosed: true,
    accent: "#0d7c8d",
  },
  {
    id: "heli",
    name: "Helikopter",
    category: "Udara",
    desc: "Lepas landas vertikal dari helipad Peninsula, bebas melayang di atas tebing.",
    vmax: 34,
    vmaxBoost: 48,
    accel: 11.0,
    brake: 16,
    turnRate: 1.45,
    riderY: 0.7,
    riderBack: 0,
    camDist: 11.5,
    radius: 2.0,
    air: true,
    climbRate: 16,
    parkOffset: 0.05,
    wheelbase: 1.6,
    enclosed: true,
    accent: "#1c5a99",
  },
];

export function getVehicleSpec(id: VehicleId): VehicleSpec {
  return VEHICLES.find((v) => v.id === id) ?? VEHICLES[0];
}

/** Pure helper: compute vertical motion for aircraft (helicopter / Garuda jet) */
export function stepAircraftVy(
  currentVy: number,
  climbInput: number, // +1 naik, -1 turun, 0 melayang
  climbRate: number,
  dt: number,
): number {
  const target = Math.max(-1, Math.min(1, climbInput)) * climbRate;
  const blend = Math.min(1, dt * 6);
  return currentVy + (target - currentVy) * blend;
}
