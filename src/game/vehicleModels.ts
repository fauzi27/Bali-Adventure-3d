import * as THREE from "three";
import { bake, ball, box, cyl, part, rbox, side } from "./geo";

/** Mobil Sport merah aerodinamis ~4,4 m, hadap +z */
export function sportsCarGeo(): THREE.BufferGeometry {
  const R = "#d62828", W = "#f4f5f6", D = "#1d1f22", G = "#18242e", AL = "#b6bdc6", Y = "#ffe58f";
  const p: THREE.BufferGeometry[] = [
    // bodi utama rendah & lebar
    part(
      side(
        [
          [2.22, 0.24], [2.25, 0.56], [2.05, 0.78], [1.18, 0.9], [0.55, 1.24],
          [-0.25, 1.28], [-1.05, 1.22], [-1.62, 0.92], [-2.14, 0.88], [-2.22, 0.62], [-2.18, 0.24],
        ],
        1.88,
        0.09,
      ),
      R,
    ),
    // garis balap putih ganda di kap & atap
    part(box(0.18, 0.04, 1.25), W, [-0.14, 0.9, 1.48], [0.11, 0, 0]),
    part(box(0.18, 0.04, 1.25), W, [0.14, 0.9, 1.48], [0.11, 0, 0]),
    part(box(0.18, 0.04, 1.1), W, [-0.14, 1.29, -0.3], [0, 0, 0]),
    part(box(0.18, 0.04, 1.1), W, [0.14, 1.29, -0.3], [0, 0, 0]),
    // kaca kokpit gelap
    part(side([[0.95, 0.9], [0.46, 1.21], [-0.96, 1.19], [-1.42, 0.92]], 1.92, 0.02), G),
    part(box(1.56, 0.42, 0.06), G, [0, 1.07, 0.72], [-0.62, 0, 0]),
    part(box(1.42, 0.36, 0.06), G, [0, 1.06, -1.25], [0.58, 0, 0]),
    // splitter depan karbon & diffuser belakang
    part(box(1.94, 0.08, 0.4), D, [0, 0.22, 2.08]),
    part(box(1.9, 0.22, 0.24), D, [0, 0.34, -2.14]),
    // grille & knalpot ganda
    part(box(1.22, 0.2, 0.08), D, [0, 0.46, 2.22]),
    part(cyl(0.065, 0.065, 0.18, 10), AL, [-0.45, 0.36, -2.26], [Math.PI / 2, 0, 0]),
    part(cyl(0.065, 0.065, 0.18, 10), AL, [0.45, 0.36, -2.26], [Math.PI / 2, 0, 0]),
    // spoiler belakang karbon GT
    part(box(1.92, 0.06, 0.34), D, [0, 1.14, -2.02], [-0.14, 0, 0]),
    part(box(0.08, 0.28, 0.22), D, [-0.62, 0.98, -1.96]),
    part(box(0.08, 0.28, 0.22), D, [0.62, 0.98, -1.96]),
    // endplates spoiler
    part(box(0.04, 0.2, 0.36), R, [-0.96, 1.15, -2.02]),
    part(box(0.04, 0.2, 0.36), R, [0.96, 1.15, -2.02]),
  ];
  // lampu depan LED, lampu belakang & kaca spion
  for (const s of [-1, 1]) {
    p.push(
      part(box(0.38, 0.11, 0.12), Y, [s * 0.68, 0.66, 2.15], [0.18, 0, -s * 0.1]),
      part(box(0.46, 0.1, 0.08), "#ff2e2a", [s * 0.66, 0.72, -2.18]),
      part(box(0.22, 0.1, 0.16), R, [s * 1.02, 0.92, 0.56]),
    );
  }
  // 4 roda sport lebar dengan velg bintang abu metalik
  for (const s of [-1, 1]) {
    for (const z of [1.34, -1.32]) {
      p.push(
        part(cyl(0.34, 0.34, 0.28, 16), D, [s * 0.88, 0.34, z], [0, 0, Math.PI / 2]),
        part(cyl(0.22, 0.22, 0.3, 12), AL, [s * 0.88, 0.34, z], [0, 0, Math.PI / 2]),
        part(cyl(0.08, 0.08, 0.32, 8), R, [s * 0.88, 0.34, z], [0, 0, Math.PI / 2]),
      );
    }
  }
  return bake(p);
}

/** MotoGP fairing penuh oranye-putih-biru balap ~2,15 m, hadap +z */
export function motoGpGeo(): THREE.BufferGeometry {
  const O = "#ef6c20", W = "#f5f7fa", B = "#1b365d", D = "#1f2023", TI = "#9ea5ad";
  const p: THREE.BufferGeometry[] = [];
  // ban slick lebar depan & belakang + disc brake
  for (const [z, rw] of [[0.72, 0.13], [-0.7, 0.19]] as [number, number][]) {
    p.push(
      part(new THREE.TorusGeometry(0.22, rw * 0.56, 8, 18), D, [0, 0.29, z], [0, Math.PI / 2, 0]),
      part(cyl(0.16, 0.16, rw * 0.55, 12), O, [0, 0.29, z], [0, 0, Math.PI / 2]),
      part(cyl(0.12, 0.12, 0.03, 10), TI, [0.1, 0.29, z], [0, 0, Math.PI / 2]),
    );
  }
  // fairing aerodinamis menyatu
  p.push(
    part(
      side(
        [
          [0.92, 0.6], [0.85, 0.94], [0.48, 1.06], [0.18, 0.96], [-0.1, 0.88],
          [-0.45, 0.78], [-0.95, 1.04], [-1.05, 0.96], [-0.55, 0.56], [0.15, 0.3], [0.68, 0.32],
        ],
        0.42,
        0.06,
      ),
      O,
    ),
    // strip putih & biru fairing samping
    part(box(0.56, 0.2, 0.78), W, [0, 0.58, 0.18], [0.22, 0, 0]),
    part(box(0.54, 0.18, 0.6), B, [0, 0.38, -0.02]),
    // tangki & jok balap
    part(rbox(0.38, 0.26, 0.55, 0.08), O, [0, 0.92, 0.12], [-0.18, 0, 0]),
    part(box(0.28, 0.08, 0.44), D, [0, 0.84, -0.35]),
    // windshield bening gelap melengkung
    part(box(0.34, 0.32, 0.05), "#223447", [0, 1.12, 0.6], [-0.72, 0, 0]),
    // sayap aero (winglet) depan kiri-kanan
    part(box(0.84, 0.04, 0.16), D, [0, 0.68, 0.62], [0.15, 0, 0]),
    // fork depan USD emas + setang clip-on
    part(cyl(0.032, 0.032, 0.68, 6), "#d6a73d", [-0.12, 0.62, 0.62], [-0.36, 0, 0]),
    part(cyl(0.032, 0.032, 0.68, 6), "#d6a73d", [0.12, 0.62, 0.62], [-0.36, 0, 0]),
    part(cyl(0.02, 0.02, 0.64, 6), D, [0, 0.94, 0.4], [0, 0, Math.PI / 2]),
    // knalpot titanium racing miring ke atas
    part(cyl(0.05, 0.072, 0.58, 10), TI, [-0.22, 0.46, -0.58], [1.18, 0, 0]),
    part(cyl(0.052, 0.052, 0.08, 8), D, [-0.22, 0.57, -0.84], [1.18, 0, 0]),
    // nomor balap putih di hidung
    part(box(0.24, 0.14, 0.04), W, [0, 0.88, 0.86], [-0.35, 0, 0]),
  );
  return bake(p);
}

/** Pesawat jet komersial Garuda Indonesia (livery putih, biru tua & toska), hadap +z */
export function garudaJetGeo(): THREE.BufferGeometry {
  const W = "#f7f9fb", NV = "#0a3966", TQ = "#1496a3", D = "#1f252b", AL = "#d5dde2";
  const p: THREE.BufferGeometry[] = [
    // badan utama (fuselage)
    part(new THREE.CylinderGeometry(1.15, 1.15, 11.2, 18), W, [0, 0.6, 0.5], [Math.PI / 2, 0, 0]),
    part(ball(1.15, 18, 12), W, [0, 0.6, 6.1], [0, 0, 0], [1, 0.94, 1.95]),
    part(new THREE.CylinderGeometry(1.15, 0.28, 4.6, 16), NV, [0, 0.9, -7.25], [Math.PI / 2 - 0.14, 0, 0]),
    // kaca kokpit gelap
    part(box(1.38, 0.34, 0.68), "#152536", [0, 1.06, 7.25], [0.46, 0, 0]),
    // sirip ekor vertikal Garuda Indonesia (biru tua + garis sayap toska melengkung)
    part(
      side([[-5.6, 1.2], [-8.0, 5.2], [-9.3, 5.2], [-8.6, 1.2]], 0.24, 0.04),
      NV,
    ),
    part(box(0.28, 2.2, 0.55), TQ, [0, 2.8, -7.6], [-0.52, 0, 0]),
    part(box(0.3, 1.5, 0.35), "#33c0cc", [0, 3.6, -8.05], [-0.52, 0, 0]),
  ];
  for (const s of [-1, 1]) {
    // sayap utama menyapu ke belakang
    const wing = new THREE.Shape(
      [[0, 2.2], [8.8, -2.5], [9.2, -3.5], [3.6, -1.6], [0, -1.4]].map(([x, z]) => new THREE.Vector2(x * s, z)),
    );
    p.push(
      part(new THREE.ExtrudeGeometry(wing, { depth: 0.24, bevelEnabled: false }).rotateX(Math.PI / 2), AL, [0, 0.15, 0.8], [0, 0, s * 0.08]),
      // winglet toska di ujung sayap
      part(box(0.14, 1.1, 0.95), TQ, [s * 8.9, 1.2, -2.1], [-0.25, 0, -s * 0.22]),
      // stabilizer horizontal ekor
      part(
        new THREE.ExtrudeGeometry(
          new THREE.Shape([[0, 0.9], [3.4, -1.0], [3.5, -1.7], [0, -0.8]].map(([x, z]) => new THREE.Vector2(x * s, z))),
          { depth: 0.14, bevelEnabled: false },
        ).rotateX(Math.PI / 2),
        AL,
        [0, 1.05, -7.6],
      ),
      // mesin turbofan di bawah sayap
      part(cyl(0.56, 0.46, 2.15, 14), W, [s * 3.1, -0.42, 1.4], [Math.PI / 2, 0, 0]),
      part(cyl(0.57, 0.57, 0.42, 14), TQ, [s * 3.1, -0.42, 2.3], [Math.PI / 2, 0, 0]),
      part(cyl(0.46, 0.46, 0.12, 12), D, [s * 3.1, -0.42, 2.48], [Math.PI / 2, 0, 0]),
      // pita livery toska & jendela penumpang di lambung
      part(box(0.05, 0.26, 9.6), TQ, [s * 1.15, 0.42, 0.4]),
      part(box(0.05, 0.18, 9.2), "#1f2e3c", [s * 1.15, 0.82, 0.6]),
      // roda pendarat utama
      part(cyl(0.08, 0.08, 1.15, 6), "#8b939b", [s * 1.6, -1.0, -0.2]),
      part(cyl(0.28, 0.28, 0.36, 10), D, [s * 1.6, -1.55, -0.2], [0, 0, Math.PI / 2]),
    );
  }
  // roda hidung depan
  p.push(
    part(cyl(0.07, 0.07, 1.1, 6), "#8b939b", [0, -0.95, 5.4]),
    part(cyl(0.22, 0.22, 0.26, 10), D, [0, -1.48, 5.4], [0, 0, Math.PI / 2]),
  );
  return bake(p);
}

export interface HeliRig {
  group: THREE.Group;
  mainRotor: THREE.Group;
  tailRotor: THREE.Group;
}

/** Helikopter pariwisata/rescue Bali putih-biru-emas dengan rotor utama & ekor terpisah untuk animasi */
export function buildHeliRig(): HeliRig {
  const W = "#f4f6f8", B = "#1c5a99", AU = "#e2b23b", D = "#1f2429", G = "#183047";
  const bodyParts: THREE.BufferGeometry[] = [
    // kabin utama melengkung aerodinamis
    part(ball(1.15, 16, 12), W, [0, 1.48, 0.2], [0, 0, 0], [0.92, 0.88, 2.05]),
    // hidung & kaca kokpit panorama
    part(ball(0.92, 14, 10), G, [0, 1.56, 1.48], [0.18, 0, 0], [0.94, 0.72, 1.0]),
    // garis biru & emas di sisi kabin
    part(box(2.14, 0.28, 2.3), B, [0, 1.18, -0.1]),
    part(box(2.16, 0.09, 2.45), AU, [0, 1.38, -0.05]),
    // engine cowling atas
    part(rbox(1.15, 0.56, 1.9, 0.16), W, [0, 2.34, -0.25]),
    part(box(1.18, 0.18, 1.5), B, [0, 2.48, -0.28]),
    // tiang rotor utama (mast)
    part(cyl(0.11, 0.13, 0.65, 10), D, [0, 2.86, -0.05]),
    // tail boom panjang meruncing ke belakang
    part(cyl(0.18, 0.42, 4.4, 12), W, [0, 1.66, -3.55], [Math.PI / 2 - 0.05, 0, 0]),
    part(box(0.32, 0.12, 3.8), B, [0, 1.72, -3.45]),
    // stabilizer ekor horizontal & vertical fin
    part(box(2.1, 0.08, 0.46), B, [0, 1.72, -4.65]),
    part(side([[-5.1, 1.5], [-5.95, 2.95], [-6.3, 2.95], [-5.85, 1.3]], 0.12, 0.02), B),
    part(box(0.15, 0.7, 0.4), AU, [0, 2.42, -5.82], [-0.4, 0, 0]),
  ];
  // skid pendaratan & penyangga kiri-kanan
  for (const s of [-1, 1]) {
    bodyParts.push(
      part(cyl(0.065, 0.065, 4.2, 8), D, [s * 1.15, 0.1, 0.25], [Math.PI / 2, 0, 0]),
      part(cyl(0.06, 0.06, 0.65, 8), D, [s * 1.15, 0.26, 2.52], [-1.05, 0, 0]),
      part(cyl(0.048, 0.048, 0.85, 6), "#7d858d", [s * 0.92, 0.48, 1.05], [0, 0, s * 0.48]),
      part(cyl(0.048, 0.048, 0.85, 6), "#7d858d", [s * 0.92, 0.48, -0.7], [0, 0, s * 0.48]),
      // lampu navigasi hijau/merah di ujung stabilizer
      part(ball(0.09, 8, 6), s > 0 ? "#2de070" : "#ff3b30", [s * 1.08, 1.74, -4.65]),
    );
  }

  const group = new THREE.Group();
  const body = new THREE.Mesh(
    bake(bodyParts),
    new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.36, clearcoat: 0.85, clearcoatRoughness: 0.12 }),
  );
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Rotor utama 4 bilah
  const mainRotor = new THREE.Group();
  mainRotor.position.set(0, 3.16, -0.05);
  const mrParts: THREE.BufferGeometry[] = [
    part(cyl(0.24, 0.26, 0.16, 12), D, [0, 0, 0]),
    part(cyl(0.08, 0.08, 0.26, 8), AU, [0, 0.06, 0]),
  ];
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    mrParts.push(
      part(box(0.22, 0.035, 4.3), D, [Math.sin(a) * 2.15, 0.02, Math.cos(a) * 2.15], [0, a, 0]),
      part(box(0.23, 0.04, 0.48), AU, [Math.sin(a) * 4.08, 0.02, Math.cos(a) * 4.08], [0, a, 0]),
    );
  }
  const mrMesh = new THREE.Mesh(bake(mrParts), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45 }));
  mrMesh.castShadow = false;
  mainRotor.add(mrMesh);
  group.add(mainRotor);

  // Rotor ekor 2 bilah
  const tailRotor = new THREE.Group();
  tailRotor.position.set(0.22, 2.52, -5.85);
  const trParts: THREE.BufferGeometry[] = [
    part(cyl(0.09, 0.09, 0.16, 8), D, [0, 0, 0], [0, 0, Math.PI / 2]),
    part(box(0.04, 1.45, 0.12), D, [0.06, 0, 0]),
    part(box(0.04, 0.24, 0.13), AU, [0.06, 0.62, 0]),
    part(box(0.04, 0.24, 0.13), AU, [0.06, -0.62, 0]),
  ];
  const trMesh = new THREE.Mesh(bake(trParts), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45 }));
  tailRotor.add(trMesh);
  group.add(tailRotor);

  return { group, mainRotor, tailRotor };
}
