import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

const WHATSAPP = "5586998810050";

const MADEIRAS = {
  nogueira: ["#6E4428", "#3B2417"], cumaru: ["#9A6232", "#5E3718"], "jatobá": ["#8E3F2B", "#56200F"],
  peroba: ["#D29B6C", "#A86B45"], freijó: ["#B58B5A", "#7E5A34"], ébano: ["#38291F", "#15100C"],
  linho: ["#E6D8BC", "#BFA983"], musgo: ["#4A5D45", "#2C3A29"],
  carvalho: ["#B9935F", "#8A6436"], mogno: ["#7A2E22", "#45150F"], imbuia: ["#5C4326", "#2F2112"], teca: ["#A87438", "#6E4518"],
  pinus: ["#E0BC7E", "#BC8F4E"], cedro: ["#A9583A", "#73331E"], tauari: ["#D9BF94", "#AE9066"], "ipê": ["#6B4A22", "#3D2A10"],
  preto: ["#262322", "#0D0C0B"], branco: ["#EEEAE2", "#CFC8BA"], azul: ["#2F4858", "#1B2C37"], terracota: ["#B0553A", "#7C3522"],
};

// bloco: [largura, altura, profundidade, x, y, z] — tudo em cm reais,
// y negativo para cima, origem no centro do móvel (ver MEDIDAS)
// linguagem única de pernas: cilindro esguio afunilado (topo 3,8–5,5 cm,
// ponta ~2/3 disso), vertical ou com abertura máxima de ~4°, ponta plana
// no chão e posição recuada das bordas. A opção "maciços" (9 cm) só
// engrossa dentro dessa faixa — nunca vira bloco nem cunha.
const espPerna = (t, max = 5.5) => Math.min(Math.max(3.4 + t * 0.24, 3.8), max);
const pernas = (x, y, z, h, t) => { const e = espPerna(t); return [-x, x].flatMap((px) => [-z, z].map((pz) => [e, h, e, px, y, pz, { perna: true }])); };
// frentes de gaveta/porta com puxador, sempre na frente do móvel
const frentes = (xs, ys, w, h, z) => xs.flatMap((x) => ys.flatMap((y) => [[w, h, 2, x, y, z, { frente: true }], [14, 2, 3, x, y, z + 2.5, { ferragem: true }]]));
// pés palito: mesma perna esguia, abertura discreta (≤ ~3,5° combinados)
const palitos = (x, y, z, h, t, rz = 0.055, rx = 0.04) => { const e = espPerna(t, 5.2); return [-x, x].flatMap((px) => [-z, z].map((pz) =>
  [e, h, e, px, y, pz, { perna: true, rz: Math.sign(px) * rz, rx: -Math.sign(pz) * rx }])); };
// pés curtos (sofá, cama, criado): mesma perna, vertical e proporcional
// ao corpo — nada de pé torneado minúsculo sob peça grande
const pes = (x, y, z, h, t) => pernas(x, y, z, h, t);
// base/plinto recuado: cria a faixa de sombra sob o corpo e faz a peça
// parecer flutuar, em vez de apoiar em pés curtos e bojudo
const plinto = (w, h, d, y) => [[w, h, d, 0, y, 0, { plinto: true, raio: 1.5 }]];

const MODELOS = {
  // 120 × 38 × 60 — o aro desce até o chão: laterais integradas em
  // trenó, sem pé nenhum em qualquer opção de espessura (t ignorado
  // de propósito — nada de bloco aberto sustentando a curva)
  "mesa de centro vazada": () => [
    [120, 38, 60, 0, 0, 0, { aro: 8, raio: 14 }],
  ],
  // 160 × 55 × 42
  "rack curvo": (t) => [[160, 38, 42, 0, -8.5, 0, { aro: 6, raio: 14 }], [148, 26, 2, 0, -8.5, -14], ...palitos(68, 19, 14, 17.4, t)],
  // 180 × 75 × 45 — porta | nicho aberto | 3 gavetas, frentes embutidas
  // com folga de 0,3 cm (3 mm) em volta e caixa atrás de cada frente
  "buffet retrô": (t) => [
    [180, 4, 45, 0, -35.5, 0], [180, 4, 45, 0, 16, 0], [174, 47.5, 2, 0, -9.75, -20.5],
    ...[-88.5, 88.5].map((x) => [3, 47.5, 40, x, -9.75, -1]),
    ...[-30, 30].map((x) => [2.5, 47.5, 40, x, -9.75, -1]),
    [55.75, 2, 36, -59.125, -9.75, -1], [57.5, 2, 36, 0, -9.75, -1],
    [55.15, 46.9, 2, -59.125, -9.75, 20, { frente: true }], [3, 14, 3, -35, -9.75, 22.5, { ferragem: true }],
    ...[-24, 4].map((y) => [2, 6, 3, -87.4, y, 19.5, { ferragem: true }]),
    ...[-25.58, -9.75, 6.08].map((y) => [52, 12, 34, 59.125, y, 2]),
    ...[-18.83, -3].map((y) => [55.75, 1.5, 34, 59.125, y, 2]), [55.75, 1.92, 34, 59.125, 13.04, 2],
    ...frentes([59.125], [-25.58, -9.75, 6.08], 55.15, 15.23, 20),
    ...palitos(78, 27.6, 16, 19.2, t),
  ],
  // 120 × 80 × 35 — caixa de gavetas sob o tampo, prateleira inferior
  "aparador fino": (t) => [
    [120, 4, 35, 0, -38, 0], [110, 3, 32, 0, -19.5, 0], [110, 15, 2, 0, -28.5, -15],
    ...[-56.5, 56.5].map((x) => [3, 18, 32, x, -27, 0]),
    [2.5, 15, 30, 0, -28.5, -1],
    ...[-28.125, 28.125].map((x) => [44, 11, 28, x, -28.5, 0]),
    ...[-28.125, 28.125].map((x) => [53.75, 2, 28, x, -22, 0]),
    ...frentes([-28.125, 28.125], [-28.5], 53.15, 14.4, 15),
    [112, 3, 30, 0, 12, 0],
    ...pernas(52, 2, 12, 76, t),
  ],
  // 160 × 76 × 70
  // pedestal do chão ao vidro; pernas esguias com pontas calculadas:
  // topo em (68, -35) sob o vidro, pé em (73, 38) no chão (~4°)
  "escrivaninha inclinada": () => [
    [160, 3, 70, 0, -36.5, 0, { vidro: true }],
    [46, 2, 62, -52, -34, 0], [42, 71, 58, -52, 2.5, 0],
    ...frentes([-52], [-22, 1, 24], 36, 20, 30),
    [36, 16, 52, 56, -27, 0], [32, 12, 2, 56, -27, 27],
    [14, 2, 3, 56, -27, 29.5, { ferragem: true }],
    ...[-24, 24].map((z) => [120, 5, 6, 10, -32.5, z]),
    [6, 6, 48, 71, -16, 0],
    ...[-24, 24].map((z) => [5, 73.2, 5, 70.5, 1.5, z, { perna: true, rz: 0.068 }]),
  ],
  // 110 × 40 × 60 — tampo de 5 cm, prateleira a 10 cm do chão
  "mesa de centro": (t) => [[110, 5, 60, 0, -17.5, 0], [96, 3, 48, 0, 10, 0], ...pernas(48, 2.5, 24, 35, t)],
  // 50 × 55 × 50
  "mesa lateral": (t) => [[50, 4, 50, 0, -25.5, 0], [42, 3, 42, 0, 14, 0], ...pernas(20, 2, 20, 51, t)],
  // 130 × 76 × 60
  escrivaninha: (t) => [
    [130, 4, 60, 0, -36, 0], [44, 72, 54, 38, 2, 0],
    ...frentes([38], [-21, 2, 25], 38, 22, 28),
    [82, 10, 4, -21, -29, -24], [4, 10, 48, -58, -29, 0],
    ...[-24, 24].map((z) => [espPerna(t), 72, espPerna(t), -58, 2, z, { perna: true }]),
  ],
  // 82 × 82 × 80 — assento a 41 cm, braços a 60 cm
  poltrona: (t) => [
    [64, 10, 60, 0, 15, 4, { raio: 4, tecido: true }], [60, 15, 56, 0, 7, 7, { raio: 7, tecido: true }],
    [60, 54, 15, 0, -14, -31, { raio: 7, rx: -0.09, tecido: true }],
    ...[-35, 35].map((x) => [12, 30, 74, x, -1, 1, { raio: 5.5, tecido: true }]),
    ...palitos(31, 28.5, 29, 25, t, 0.055, 0.04),
  ],
  // 38 × 68 × 38 — assento a 68 cm (balcão)
  banqueta: (t) => [
    [36, 4, 36, 0, -32, 0, { raio: 2, tecido: true }], [38, 5, 38, 0, -27.5, 0],
    [30, 2.6, 2.6, 0, 18, 15.5, { eixo: "x" }], [30, 2.6, 2.6, 0, 18, -15.5, { eixo: "x" }],
    ...[-15.5, 15.5].map((x) => [2.6, 2.6, 30, x, 18, 0, { eixo: "z" }]),
    ...palitos(14, 2.5, 14, 64, t, 0.055, 0.04),
  ],
  // 158 × 105 × 210 — topo do colchão a 43 cm
  cama: (t) => [
    [150, 22, 194, 0, 20, 0, { tecido: true }], [154, 12, 204, 0, 37, 0],
    ...[-38, 38].map((x) => [62, 14, 40, x, 2, -72, { raio: 6, rx: -0.18, tecido: true }]),
    [150, 4, 70, 0, 7, 58, { raio: 2, tecido: true }],
    [158, 105, 8, 0, 0, -101, { raio: 3.5 }], [158, 45, 8, 0, 30, 101, { raio: 3.5 }], ...pes(70, 47, 94, 11, t),
  ],
  // 50 × 55 × 40 — carcaça com fundo, 2 gavetas embutidas (folga de 3 mm)
  "criado-mudo": (t) => [
    [50, 3, 40, 0, -26, 0], [46, 3, 38, 0, 11.5, 0], [40, 34.5, 2, 0, -7.25, -18],
    ...[-21.5, 21.5].map((x) => [3, 34.5, 38, x, -7.25, 0]),
    ...[-16.03, 0.93].map((y) => [36, 13, 34, 0, y, 1]),
    [40, 2, 34, 0, -8.53, 1], [40, 2.57, 34, 0, 8.72, 1],
    ...frentes([0], [-16.03, 0.93], 39.4, 16.35, 19),
    ...pes(18, 20.25, 14, 14.5, t),
  ],
  // 120 × 85 × 45 — carcaça com fundo e divisória, 6 gavetas embutidas
  cômoda: (t) => [
    [120, 4, 45, 0, -40.5, 0], [116, 3, 42, 0, 21.5, 0], [110, 58.5, 2, 0, -9.25, -20],
    ...[-56.5, 56.5].map((x) => [3, 58.5, 42, x, -9.25, 0]),
    [2.5, 58.5, 38, 0, -9.25, -1],
    ...[-28.125, 28.125].flatMap((x) => [-28.75, -9.25, 10.25].map((y) => [50, 15, 36, x, y, 1])),
    ...[-20.25, -0.75].map((y) => [110, 2, 36, 0, y, 1]), [110, 2.5, 36, 0, 18.75, 1],
    ...frentes([-28.125, 28.125], [-28.75, -9.25, 10.25], 53.15, 18.9, 20),
    ...pernas(52, 32.75, 17, 19.5, t),
  ],
  // 180 × 220 × 60
  "guarda-roupa": (t) => [
    [176, 206, 58, 0, -4, 0], [180, 5, 60, 0, -107.5, 0],
    ...[-43.65, 43.65].map((x) => [86.7, 196, 3, x, -4, 30, { frente: true }]),
    ...[-6, 6].map((x) => [2, 28, 3, x, -4, 33, { ferragem: true }]),
    ...plinto(164, 11, 48, 104.5),
  ],
  // 180 × 50 × 40 — gaveta | nicho aberto com fundo e prateleira | gaveta.
  // Frentes embutidas rente à carcaça, folga de 0,3 cm em volta, caixa
  // de gaveta encostada atrás de cada frente (nada flutua no vão).
  rack: (t) => [
    [180, 3, 40, 0, -23.5, 0], [180, 3, 40, 0, 10.5, 0], [174, 31, 2, 0, -6.5, -18],
    ...[-88.5, 88.5].map((x) => [3, 31, 38, x, -6.5, 0]),
    ...[-30, 30].map((x) => [2.5, 31, 36, x, -6.5, -1]),
    [57.5, 2, 35, 0, -6.5, -0.5],
    ...[-59.125, 59.125].map((x) => [52, 24, 34, x, -5, 1]),
    ...[-59.125, 59.125].map((x) => [55.75, 2, 34, x, 8, 1]),
    ...frentes([-59.125, 59.125], [-6.5], 55.15, 30.4, 19),
    ...plinto(164, 13, 32, 18.5),
  ],
  // 100 × 50 × 45
  baú: (t) => [
    [96, 34, 42, 0, 2, 0, { raio: 3 }], [100, 10, 45, 0, -20, 0, { raio: 3 }],
    [10, 12, 3, 0, -13, 23, { ferragem: true }],
    ...[-49, 49].map((x) => [3, 4, 16, x, -8, 0, { ferragem: true }]),
    ...[-30, 30].map((x) => [12, 6, 2, x, -15, -23.5, { ferragem: true }]),
    ...plinto(84, 6, 34, 22),
  ],
  // 200 × 82 × 92 — assento a 43 cm, braços a 66 cm
  sofá: (t) => [
    [168, 20, 72, 0, 20, 6, { raio: 6, tecido: true }], [168, 52, 20, 0, -15, -34, { raio: 7, rx: -0.06, tecido: true }],
    ...[-42, 42].map((x) => [80, 12, 62, x, 4, 10, { raio: 6, tecido: true }]),
    ...[-42, 42].map((x) => [80, 38, 14, x, -18, -22, { raio: 6, rx: -0.08, tecido: true }]),
    ...[-92, 92].map((x) => [16, 54, 92, x, 2, 0, { raio: 6, tecido: true }]), ...pes(90, 35, 35, 12, t),
  ],
  // 150 × 85 × 60 — assento a 41 cm
  "banco de jardim": (t) => [
    ...[-20, 0, 20].map((z) => [150, 4, 16, 0, 4, z, { raio: 1.8 }]),
    ...[-36, -20].map((y) => [150, 12, 3, 0, y, -29, { raio: 1.4, rx: -0.08 }]),
    ...[-68, 68].map((x) => [espPerna(t, 5), 48.5, espPerna(t, 5), x, -18.25, -29, { perna: true, inverte: true, rx: -0.05 }]),
    ...[-68, 68].map((x) => [6, 4, 56, x, 8, 0]), ...pernas(68, 22, 22, 41, t),
  ],
  // 140 × 80 × 40 — nichos de 21 cm de vão
  "aparador com nichos": (t) => [
    ...[-38, -13, 12].map((y) => [140, 4, 40, 0, y, 0]),
    ...[-68, -23, 23, 68].map((x) => [4, 54, 40, x, -13, 0]), ...pernas(62, 27, 15, 26, t),
  ],
  // 110 × 140 × 45 — tampo a 70 cm, espelho de 66 cm
  penteadeira: (t) => [
    [110, 4, 45, 0, 2, 0], [58, 60, 2, 0, -35, -19, { espelho: true }],
    ...[-30, 30].map((x) => [4, 70, 4, x, -35, -18]),
    [64, 4, 4, 0, -68, -18], [64, 4, 4, 0, -2, -18],
    ...[-37, 37].map((x) => [32, 14, 40, x, 11, 0]),
    ...frentes([-37, 37], [11], 30, 11, 21), ...pernas(48, 37, 16, 66, t),
  ],
  // 50 × 175 × 50
  cabideiro: (t) => [
    [espPerna(t, 5), 175, espPerna(t, 5), 0, 0, 0, { perna: true, inverte: true }],
    [44, 3, 3, 0, -78, 0], [3, 3, 44, 0, -62, 0],
    ...[-19, 19].map((x) => [3, 12, 3, x, -73, 0]),
    ...[-19, 19].map((z) => [3, 12, 3, 0, -57, z]),
    [48, 4, 10, 0, 85.5, 0], [10, 4, 48, 0, 85.5, 0],
  ],
  // 180 × 76 × 90
  cavalete: () => [
    [180, 5, 90, 0, -35.5, 0],
    ...[-70, 70].flatMap((x) => [-24, 24].map((z) => [5, 72.4, 5, x, 2, z, { perna: true, rx: -Math.sign(z) * 0.07 }])),
    ...[-70, 70].map((x) => [8, 5, 72, x, 35.5, 0]),
    ...[-70, 70].map((x) => [8, 6, 56, x, -30, 0]),
    ...[-70, 70].map((x) => [6, 5, 54, x, 18, 0]), [140, 6, 8, 0, 18, 0],
  ],
  // 100 × 75 × 24 — vãos de 19 cm entre prateleiras
  prateleiras: (t) => [
    ...[-34, -12, 10, 32].map((y) => [94, 3, 24, 0, y, 0]),
    ...[-48.5, 48.5].map((x) => [3, 75, 24, x, 0, 0]),
  ],
  // 160 × 76 × 90 — tampo de 5 cm
  mesa: (t) => [[160, 5, 90, 0, -35.5, 0], ...[-36, 36].map((z) => [140, 10, 4, 0, -28, z]), ...[-70, 70].map((x) => [4, 10, 72, x, -28, 0]), ...pernas(70, 2.5, 36, 71, t)],
  // 120 × 45 × 35 — assento a 45 cm
  banco: (t) => [
    [116, 4, 32, 0, -20, 0, { raio: 2, tecido: true }], [120, 5, 35, 0, -15.5, 0],
    ...[-12.75, 12.75].map((z) => [104, 3, 3, 0, 10, z, { eixo: "x" }]),
    ...palitos(52, 2.5, 12, 40.5, t, 0.05, 0.04),
  ],
  // 45 × 88 × 52 — assento esculpido a 46 cm, pernas cônicas abertas,
  // montantes inclinados e encosto curvo em dois painéis
  cadeira: (t) => {
    const p = espPerna(t, 4.5); // perna de cadeira: 3,8–4,5 cm
    return [
      [45, 4, 42, 0, 0, 4, { assento: true, rx: -0.03 }],
      [36, 4, 3, 0, 3.5, 15.5], ...[-16.5, 16.5].map((x) => [3, 4, 32, x, 3.5, 0]),
      ...[-1, 1].map((s) => [p, 42.4, p, s * 18.8, 23, 18.2, { perna: true, rz: s * 0.05, rx: -0.04 }]),
      ...[-1, 1].map((s) => [p, 42.4, p, s * 17.6, 23, -19.2, { perna: true, rz: s * 0.045, rx: 0.05 }]),
      ...[-1, 1].map((s) => [3.6, 45, 3.6, s * 17.4, -21.5, -22, { perna: true, rz: s * 0.03, rx: -0.1, inverte: true }]),
      [42, 13, 5, 0, -36.5, -24, { curva: 80, espessura: 1.4, rx: -0.1 }],
      [40, 9, 5, 0, -21, -22.5, { curva: 80, espessura: 1.4, rx: -0.1 }],
      ...[-18.4, 18.4].map((x) => [2.6, 2.6, 36, x, 28, 0, { eixo: "z" }]),
      [37, 2.6, 2.6, 0, 24, 19.2, { eixo: "x" }],
      [35, 2.6, 2.6, 0, 32, -20.4, { eixo: "x" }],
    ];
  },
  // 90 × 180 × 32 — 5 vãos de 32 cm
  estante: () => [
    ...[-43, 43].map((x) => [4, 180, 32, x, 0, 0]),
    ...[-88, -53, -18, 17, 52, 88.5].map((y) => [82, 3, 30, 0, y, 0]),
    [86, 176, 2, 0, 0, -15],
  ],
  // 150 × 80 × 40 — carcaça com fundo, prateleiras internas e 2 portas
  // embutidas com folga de 3 mm (antes: corpo maciço e vão de 3 cm)
  aparador: (t) => [
    [150, 4, 40, 0, -38, 0], [146, 3, 38, 0, 10.5, 0], [140, 45, 2, 0, -13.5, -18],
    ...[-71.5, 71.5].map((x) => [3, 45, 38, x, -13.5, 0]),
    [2.5, 45, 36, 0, -13.5, -1],
    ...[-35.625, 35.625].map((x) => [68, 2, 34, x, -13.5, -1]),
    ...[-35.625, 35.625].map((x) => [68.15, 44.4, 2, x, -13.5, 19, { frente: true }]),
    ...[-6, 6].map((x) => [2, 16, 3, x, -13.5, 21.5, { ferragem: true }]),
    ...[-69.9, 69.9].flatMap((x) => [-26, -1].map((y) => [2, 6, 3, x, y, 18.5, { ferragem: true }])),
    ...pernas(66, 26, 15, 28, t),
  ],
};

const ALTURAS = { baixa: 0.9, padrão: 1, alta: 1.1 };
const FERRAGENS = { latão: ["#B08A4A", "#7A5C2A"], preta: ["#222222", "#000000"], inox: ["#C9CDD1", "#8E949A"], cobre: ["#B87352", "#7E4A30"] };
const TAMANHOS = { mini: 0.8, pequeno: 0.9, médio: 1, grande: 1.1, extra: 1.2 };
// espessura real dos pés/laterais, em cm
const PES = { delgados: 3, finos: 4, clássicos: 5.5, robustos: 7, maciços: 9 };
// tecidos do estofado (sofá, poltrona e colchão): [claro, escuro]
const TECIDOS = {
  linho: ["#E8DCC4", "#C9B48F"], areia: ["#D9C3A3", "#B2946E"], musgo: ["#5A6E54", "#3C4C38"],
  terracota: ["#B96A4B", "#8F4A30"], grafite: ["#5B5B5B", "#3A3A3A"], azul: ["#466274", "#2C4250"],
};
const BRILHOS = { fosco: 0.9, encerado: 0.7, acetinado: 0.5, brilhante: 0.25, verniz: 0.1 }; // rugosidade

// entalhes desenhados sobre a textura (canvas 512x512)
const linhas = (g, passo, ang) => { g.save(); g.translate(256, 256); g.rotate(ang); for (let i = -384; i <= 384; i += passo) { g.beginPath(); g.moveTo(i, -384); g.lineTo(i, 384); g.stroke(); } g.restore(); };
const circulos = (g, passo, f) => { for (let x = passo / 2; x < 512; x += passo) for (let y = passo / 2; y < 512; y += passo) f(x, y); };
const arco = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.stroke(); };
const ENTALHES = {
  liso: null,
  losangos: (g) => { linhas(g, 64, 0.78); linhas(g, 64, -0.78); },
  frisos: (g) => linhas(g, 48, 0),
  ripado: (g) => { g.lineWidth = 10; linhas(g, 32, 0); },
  xadrez: (g) => { linhas(g, 64, 0); linhas(g, 64, Math.PI / 2); },
  colmeia: (g) => circulos(g, 64, (x, y) => arco(g, x, y, 24)),
  ondas: (g) => { for (let r = 40; r < 600; r += 40) arco(g, 256, 0, r); },
  raios: (g) => { for (let a = 0; a < 6.28; a += 0.26) { g.beginPath(); g.moveTo(256, 256); g.lineTo(256 + 400 * Math.cos(a), 256 + 400 * Math.sin(a)); g.stroke(); } },
  chevron: (g) => { for (let y = -64; y < 576; y += 56) { g.beginPath(); for (let x = 0; x <= 512; x += 64) g.lineTo(x, y + (x % 128 ? 48 : 0)); g.stroke(); } },
  molduras: (g) => [40, 80, 120].forEach((m) => g.strokeRect(m, m, 512 - 2 * m, 512 - 2 * m)),
};

function textura([clara, escura], entalhe) {
  const tela = document.createElement("canvas");
  tela.width = tela.height = 512;
  const g = tela.getContext("2d");
  g.fillStyle = clara;
  g.fillRect(0, 0, 512, 512);
  g.strokeStyle = escura;
  // faixas largas de tom, veios finos e poros
  for (let i = 0; i < 40; i++) {
    g.globalAlpha = 0.04 + Math.random() * 0.1;
    g.fillStyle = Math.random() > 0.3 ? escura : "#fff1d6";
    g.fillRect(0, Math.random() * 512, 512, 4 + Math.random() * 30);
  }
  const fase = Math.random() * 6;
  for (let y = -20; y < 530; y += 3 + Math.random() * 6) {
    g.globalAlpha = 0.08 + Math.random() * 0.3;
    g.lineWidth = 0.5 + Math.random() * 1.4;
    g.beginPath();
    for (let x = 0; x <= 512; x += 16) g.lineTo(x, y + 9 * Math.sin(x / 110 + fase + y / 90) + Math.random());
    g.stroke();
  }
  g.fillStyle = escura;
  for (let i = 0; i < 2500; i++) {
    g.globalAlpha = Math.random() * 0.25;
    g.fillRect(Math.random() * 512, Math.random() * 512, 2 + Math.random() * 6, 1);
  }
  if (entalhe) { g.globalAlpha = 0.45; g.lineWidth = 3; g.strokeStyle = "#1a0f08"; entalhe(g); }
  const t = new THREE.CanvasTexture(tela);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 2);
  t.anisotropy = 8;
  return t;
}

// bouclé procedural: milhares de lacinhos claros/escuros, sem veio de madeira
function texturaTecido([clara, escura]) {
  const tela = document.createElement("canvas");
  tela.width = tela.height = 512;
  const g = tela.getContext("2d");
  g.fillStyle = clara;
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 9000; i++) {
    const x = Math.random() * 512, y = Math.random() * 512, r = 1.5 + Math.random() * 3.5;
    g.globalAlpha = 0.12 + Math.random() * 0.35;
    g.strokeStyle = Math.random() > 0.45 ? escura : "#ffffff";
    g.lineWidth = 0.8 + Math.random() * 1.2;
    g.beginPath();
    g.arc(x, y, r, Math.random() * 6.28, Math.random() * 6.28 + 3.5);
    g.stroke();
  }
  for (let i = 0; i < 5000; i++) {
    g.globalAlpha = Math.random() * 0.18;
    g.fillStyle = Math.random() > 0.5 ? escura : "#ffffff";
    g.fillRect(Math.random() * 512, Math.random() * 512, 1.5, 1.5);
  }
  const t = new THREE.CanvasTexture(tela);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 3);
  t.anisotropy = 8;
  return t;
}

function geometria([w, h, d], peça, extra = {}) {
  // painel de encosto curvo: setor de anel extrudado, côncavo para a frente
  if (extra.curva) {
    const R = extra.curva, e = extra.espessura || 1.4;
    const a = Math.asin(Math.min(1, w / 2 / R));
    const ponto = (r, t) => [r * Math.sin(t), -r * Math.cos(t) + R * Math.cos(a)];
    const f = new THREE.Shape();
    for (let i = 0; i <= 24; i++) { const [x, y] = ponto(R, -a + (2 * a * i) / 24); i ? f.lineTo(x, y) : f.moveTo(x, y); }
    for (let i = 24; i >= 0; i--) { const [x, y] = ponto(R - e, -a + (2 * a * i) / 24); f.lineTo(x, y); }
    const geo = new THREE.ExtrudeGeometry(f, { depth: h - 1, bevelThickness: 0.5, bevelSize: 0.5, bevelSegments: 3, curveSegments: 24 });
    geo.rotateX(Math.PI / 2).center();
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / w + 0.5, uv.getY(i) / h + 0.5);
    return geo;
  }
  // assento esculpido: trapézio em planta (frente larga, fundo estreito),
  // cantos bem arredondados e borda chanfrada pelo bevel
  if (extra.assento) {
    const b = 1.2, zf = d / 2 - b, zt = -d / 2 + b, xf = w / 2 - b, xt = w / 2 - 4.2;
    const f = new THREE.Shape();
    f.moveTo(-xt + 5, zt); f.lineTo(xt - 5, zt); f.quadraticCurveTo(xt, zt, xt + 1.5, zt + 6);
    f.lineTo(xf, zf - 7); f.quadraticCurveTo(xf, zf, xf - 7, zf);
    f.lineTo(-xf + 7, zf); f.quadraticCurveTo(-xf, zf, -xf, zf - 7);
    f.lineTo(-xt - 1.5, zt + 6); f.quadraticCurveTo(-xt, zt, -xt + 5, zt);
    const geo = new THREE.ExtrudeGeometry(f, { depth: Math.max(1, h - 2 * b), bevelThickness: b, bevelSize: b, bevelSegments: 4, curveSegments: 24 });
    geo.rotateX(Math.PI / 2).center();
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / w + 0.5, uv.getY(i) / d + 0.5);
    return geo;
  }
  // travessas cilíndricas deitadas
  if (extra.eixo) {
    const geo = new THREE.CylinderGeometry(h / 2, h / 2, extra.eixo === "x" ? w : d, 20);
    if (extra.eixo === "x") geo.rotateZ(Math.PI / 2); else geo.rotateX(Math.PI / 2);
    return geo;
  }
  // moldura de cantos curvos, vazada de um lado ao outro
  if (extra.aro) {
    const contorno = (caminho, l, a, r) => {
      const x = l / 2, y = a / 2;
      caminho.absarc(x - r, y - r, r, 0, Math.PI / 2);
      caminho.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI);
      caminho.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5);
      caminho.absarc(x - r, -y + r, r, Math.PI * 1.5, Math.PI * 2);
      return caminho;
    };
    const forma = contorno(new THREE.Shape(), w - 8, h - 8, extra.raio);
    forma.holes.push(contorno(new THREE.Path(), w - 2 * extra.aro, h - 2 * extra.aro, extra.raio * 0.8));
    const geo = new THREE.ExtrudeGeometry(forma, { depth: d - 8, bevelThickness: 4, bevelSize: 4, bevelSegments: 4, curveSegments: 32 });
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 120, uv.getY(i) / 60);
    return geo.center();
  }
  // perna da linguagem única: cilindro afunilado de perfil reto,
  // tampas planas (contato cheio com chão e corpo), sem bojo nem cunha
  if (extra.perna || extra.pe)
    return new THREE.CylinderGeometry(extra.inverte ? w * 0.34 : w / 2, extra.inverte ? w / 2 : w * 0.34, h, 28);
  // plinto recuado: bloco baixo de cantos discretos sob o corpo
  if (extra.plinto)
    return new RoundedBoxGeometry(w, h, d, 4, Math.min(extra.raio ?? 1.5, h * 0.4));
  // pés: cilindros afinados na ponta
  if (w <= 10 && Math.abs(w - d) <= 1 && h > w * 2)
    return new THREE.CylinderGeometry(extra.inverte ? w / 3 : w / 2, extra.inverte ? w / 2 : w / 3, h, 32);
  // tampos e assentos: cantos bem arredondados em planta
  if (h <= 6 && w >= 35 && d >= 25) {
    const redondo = ["mesa lateral", "mesa de centro", "banqueta"].includes(peça);
    const b = Math.min(4, h * 0.45); // bevel proporcional: painel de 2 cm sai com 2 cm
    const r = Math.max(0.5, (redondo ? Math.min(w, d) * 0.5 - 0.1 : Math.min(6, Math.min(w, d) * 0.18)) - b);
    const x = w / 2 - b, z = d / 2 - b, f = new THREE.Shape();
    f.absarc(x - r, z - r, r, 0, Math.PI / 2);
    f.absarc(-x + r, z - r, r, Math.PI / 2, Math.PI);
    f.absarc(-x + r, -z + r, r, Math.PI, Math.PI * 1.5);
    f.absarc(x - r, -z + r, r, Math.PI * 1.5, Math.PI * 2);
    const geo = new THREE.ExtrudeGeometry(f, { depth: h - 2 * b, bevelThickness: b, bevelSize: b, bevelSegments: 5, curveSegments: 32 });
    geo.rotateX(Math.PI / 2).center();
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / w + 0.5, uv.getY(i) / d + 0.5);
    return geo;
  }
  return new RoundedBoxGeometry(w, h, d, 6, Math.min(Math.min(w, h, d) * 0.45, extra.raio ?? (["sofá", "poltrona"].includes(peça) ? 6 : 1.2)));
}

function Cena({ blocos, config, auto, zoom }) {
  const alvo = useRef(null);
  const cena = useRef(null);

  useEffect(() => {
    const el = alvo.current;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    el.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const estudio = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = estudio.texture;
    scene.environmentIntensity = 0.7;
    const camera = new THREE.PerspectiveCamera(28, 1, 1, 3000);
    camera.position.set(-420, 220, 820);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableZoom = controls.enablePan = false;
    controls.autoRotateSpeed = 3;
    renderer.domElement.style.touchAction = "pan-y";
    const sol = new THREE.DirectionalLight("#fff2df", 1.8);
    sol.position.set(200, 500, 300);
    sol.castShadow = true;
    Object.assign(sol.shadow.camera, { left: -350, right: 350, top: 350, bottom: -350, far: 1500 });
    sol.shadow.mapSize.set(1024, 1024);
    const chao = new THREE.Mesh(new THREE.PlaneGeometry(1200, 1200), new THREE.ShadowMaterial({ opacity: 0.22 }));
    chao.rotation.x = -Math.PI / 2;
    chao.receiveShadow = true;
    const movel = new THREE.Group();
    scene.add(new THREE.HemisphereLight("#ffffff", "#8a7560", 0.4), sol, chao, movel);
    const ajustar = new ResizeObserver(() => {
      renderer.setSize(el.clientWidth, el.clientHeight);
      camera.aspect = el.clientWidth / el.clientHeight;
      camera.updateProjectionMatrix();
    });
    ajustar.observe(el);
    renderer.setAnimationLoop(() => { controls.update(); renderer.render(scene, camera); });
    cena.current = { camera, controls, movel, chao };
    return () => {
      ajustar.disconnect();
      renderer.setAnimationLoop(null);
      controls.dispose();
      estudio.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  const chave = JSON.stringify([blocos, config]);
  useEffect(() => {
    const { movel, chao } = cena.current;
    const { peça, madeira, entalhe, brilho, ferragem, tecido } = config;
    const liso = textura(MADEIRAS[madeira]);
    const talhado = textura(MADEIRAS[madeira], ENTALHES[entalhe]);
    const material = (map) => new THREE.MeshPhysicalMaterial({
      map, bumpMap: map, bumpScale: 0.6, roughness: Math.max(0.28, BRILHOS[brilho]),
      clearcoat: 1 - BRILHOS[brilho], clearcoatRoughness: 0.25,
    });
    // veio ao longo da peça vertical (pernas, montantes, portas altas)
    const vertical = (tex) => { const v = tex.clone(); v.center.set(0.5, 0.5); v.rotation = Math.PI / 2; v.needsUpdate = true; return v; };
    const lisoV = vertical(liso), talhadoV = vertical(talhado);
    const mats = [material(liso), material(talhado), new THREE.MeshStandardMaterial({ color: FERRAGENS[ferragem][0], metalness: 1, roughness: 0.28 }),
      material(lisoV), material(talhadoV)];
    const vidro = new THREE.MeshPhysicalMaterial({ color: "#cfe8e4", transparent: true, opacity: 0.35, roughness: 0.05, metalness: 0, envMapIntensity: 1.5, side: THREE.DoubleSide });
    const espelho = new THREE.MeshStandardMaterial({ color: "#e8f0f0", metalness: 1, roughness: 0.06, envMapIntensity: 1.6 });
    mats.push(vidro, espelho);
    // estofado fosco com brilho de fibra (sheen), sem verniz nem entalhe
    const boucle = texturaTecido(TECIDOS[tecido] || TECIDOS.linho);
    const estofado = new THREE.MeshPhysicalMaterial({
      map: boucle, bumpMap: boucle, bumpScale: 0.8, roughness: 1, metalness: 0,
      sheen: 0.7, sheenRoughness: 0.85, sheenColor: new THREE.Color((TECIDOS[tecido] || TECIDOS.linho)[0]),
    });
    mats.push(estofado);
    for (const [w, h, d, x, y, z, extra = {}] of blocos) {
      const grande = [w, h, d].sort((p, q) => q - p)[1] >= 28;
      const dePe = h > w * 1.35 && h >= 45; // veio vertical
      const peçaMesh = new THREE.Mesh(geometria([w, h, d], peça, extra), extra.vidro ? vidro : extra.espelho ? espelho : mats[extra.ferragem ? 2 : extra.tecido ? 7 : (grande || extra.frente) ? (dePe ? 4 : 1) : dePe ? 3 : 0]);
      peçaMesh.rotation.set(extra.rx || 0, 0, extra.rz || 0);
      peçaMesh.position.set(x, -y, z);
      peçaMesh.castShadow = peçaMesh.receiveShadow = true;
      movel.add(peçaMesh);
    }
    chao.position.y = -Math.max(...blocos.map(([, h, , , y]) => y + h / 2));
    return () => {
      movel.children.forEach((m) => m.geometry.dispose());
      movel.clear();
      mats.forEach((m) => m.dispose());
      liso.dispose();
      talhado.dispose();
      lisoV.dispose();
      talhadoV.dispose();
      boucle.dispose();
    };
  }, [chave]);

  useEffect(() => {
    const { camera, controls } = cena.current;
    controls.autoRotate = auto;
    camera.zoom = zoom;
    camera.updateProjectionMatrix();
  }, [auto, zoom]);

  return <div ref={alvo} className="absolute inset-0" />;
}

// medidas de referência em cm: [largura, altura, profundidade]
const MEDIDAS = {
  "mesa de centro vazada": [120, 38, 60], "rack curvo": [160, 55, 42], "buffet retrô": [180, 75, 45], "aparador fino": [120, 80, 35],
  "escrivaninha inclinada": [160, 76, 70], "mesa de centro": [110, 40, 60], "mesa lateral": [50, 55, 50], escrivaninha: [130, 76, 60],
  poltrona: [82, 82, 80], banqueta: [38, 68, 38], cama: [158, 105, 210], "criado-mudo": [50, 55, 40], cômoda: [120, 85, 45],
  "guarda-roupa": [180, 220, 60], rack: [180, 50, 40], baú: [100, 50, 45], sofá: [200, 82, 92], "banco de jardim": [150, 85, 60],
  "aparador com nichos": [140, 80, 40], penteadeira: [110, 140, 45], cabideiro: [50, 175, 50], cavalete: [180, 76, 90],
  prateleiras: [100, 75, 24], mesa: [160, 76, 90], banco: [120, 45, 35], cadeira: [45, 88, 52], estante: [90, 180, 32], aparador: [150, 80, 40],
};

// modelos já estão em cm: escala proporcional única para caber na cena.
// tamanho mexe só na largura, altura só na altura — sem esticar a peça.
function proporcionar(blocos, [L, A], f, a) {
  const k = 320 / Math.max(L, A * 1.3);
  return blocos.map(([w, h, d, x, y, z, extra]) => [
    w * k * f, h * k * a, d * k, x * k * f, y * k * a, z * k,
    extra?.aro ? { aro: extra.aro * k, raio: extra.raio * k }
      : extra && (extra.curva || extra.raio || extra.espessura)
        ? { ...extra, curva: extra.curva && extra.curva * k * f, raio: extra.raio && extra.raio * k, espessura: extra.espessura && extra.espessura * k }
        : extra,
  ]);
}

const FUNDOS = { claro: "#EDE9E1", areia: "#D8C7AA", verde: "#38463A", noite: "#1F1914", branco: "#FFFFFF", grafite: "#4B4B4B", barro: "#A4654A", céu: "#B9CAD1" };

function Opcoes({ titulo, lista, valor, mudar, cores }) {
  return (
    <fieldset>
      <legend className="mb-2 font-titulo text-xl">{titulo}</legend>
      <div className="flex flex-wrap gap-2">
        {Object.keys(lista).map((nome) => (
          <button key={nome} type="button" aria-pressed={valor === nome} onClick={() => mudar(nome)}
            className={`flex items-center gap-2 rounded-full border-2 border-cerne px-3 py-1.5 capitalize ${valor === nome ? "bg-cerne text-linho" : ""}`}>
            {cores && <span className="h-4 w-4 rounded-full border border-linho" style={{ background: cores[nome][0] }} />}
            {nome}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

// incorporado: quando embutido na seção "Monte sua peça" do App.jsx,
// o cabeçalho e o respiro externo vêm de lá — aqui fica só o configurador.
export default function Vitrine3D({ incorporado = false } = {}) {
  const [c, setC] = useState({ peça: "mesa de centro vazada", madeira: "nogueira", tamanho: "médio", pés: "clássicos", entalhe: "liso", brilho: "fosco", fundo: "claro", altura: "padrão", ferragem: "latão", tecido: "linho" });
  const [zoom, setZoom] = useState(1);
  const [auto, setAuto] = useState(false);
  const mudar = (chave) => (valor) => setC((atual) => ({ ...atual, [chave]: valor }));

  const f = TAMANHOS[c.tamanho];
  const a = ALTURAS[c.altura];
  const [L, A, P] = MEDIDAS[c.peça];
  const blocos = proporcionar(MODELOS[c.peça](PES[c.pés]), MEDIDAS[c.peça], f, a);
  const sortear = () => {
    const um = (o) => Object.keys(o)[Math.floor(Math.random() * Object.keys(o).length)];
    setC((atual) => ({ ...atual, peça: um(MODELOS), madeira: um(MADEIRAS), entalhe: um(ENTALHES), pés: um(PES), ferragem: um(FERRAGENS), tecido: um(TECIDOS) }));
  };
  const estofada = ["sofá", "poltrona", "cama", "banqueta", "banco"].includes(c.peça);
  const msg = `Olá! Quero um orçamento: ${c.peça}, madeira ${c.madeira}${estofada ? `, tecido ${c.tecido}` : ""}, tamanho ${c.tamanho}, pés/laterais ${c.pés}, entalhe ${c.entalhe}, acabamento ${c.brilho}, altura ${c.altura}, ferragem ${c.ferragem}.`;

  return (
    <section id="vitrine" style={{ scrollMarginTop: "3rem" }} className={incorporado ? "bg-linho px-5 py-10 text-cerne md:px-10" : "bg-linho px-5 py-24 text-cerne md:px-12"}>
      {!incorporado && <h2 className="font-titulo text-4xl md:text-6xl">Monte sua peça</h2>}
      <div className={`${incorporado ? "" : "mt-10 "}grid gap-10 lg:grid-cols-[3fr_2fr]`}>
        <div className="self-start lg:sticky lg:top-16">
          <div onPointerDown={() => setAuto(false)} className="relative h-[32rem] cursor-grab overflow-hidden rounded-3xl active:cursor-grabbing" style={{ background: FUNDOS[c.fundo] }}>
            <Cena blocos={blocos} config={c} auto={auto} zoom={zoom} />
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-4">
            <label className="flex items-center gap-2">Zoom
              <input type="range" min="0.7" max="1.3" step="0.05" value={zoom} onChange={(e) => setZoom(Number(e.target.value))} />
            </label>
            <button type="button" onClick={() => setAuto(!auto)} className="rounded-full border-2 border-cerne px-3 py-1">{auto ? "Parar" : "Girar sozinho"}</button>
            <button type="button" onClick={sortear} className="rounded-full border-2 border-cerne px-3 py-1">Surpreenda-me</button>
            <span className="text-sm">{Math.round(L * f)} × {Math.round(P)} × {Math.round(A * a)} cm (L × P × A). Imagem ilustrativa.</span>
          </div>
        </div>

        <div className="space-y-6">
          <Opcoes titulo="Peça" lista={MODELOS} valor={c.peça} mudar={mudar("peça")} />
          <Opcoes titulo="Madeira e cor" lista={MADEIRAS} cores={MADEIRAS} valor={c.madeira} mudar={mudar("madeira")} />
          {estofada && <Opcoes titulo="Tecido do estofado" lista={TECIDOS} cores={TECIDOS} valor={c.tecido} mudar={mudar("tecido")} />}
          <Opcoes titulo="Tamanho" lista={TAMANHOS} valor={c.tamanho} mudar={mudar("tamanho")} />
          <Opcoes titulo="Pés e laterais" lista={PES} valor={c.pés} mudar={mudar("pés")} />
          <Opcoes titulo="Altura" lista={ALTURAS} valor={c.altura} mudar={mudar("altura")} />
          <Opcoes titulo="Ferragens" lista={FERRAGENS} cores={FERRAGENS} valor={c.ferragem} mudar={mudar("ferragem")} />
          <Opcoes titulo="Entalhe" lista={ENTALHES} valor={c.entalhe} mudar={mudar("entalhe")} />
          <Opcoes titulo="Acabamento" lista={BRILHOS} valor={c.brilho} mudar={mudar("brilho")} />
          <Opcoes titulo="Fundo" lista={FUNDOS} valor={c.fundo} mudar={mudar("fundo")} />
          <a href={`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}`} target="_blank" rel="noreferrer"
            className="inline-block rounded-full bg-latao px-7 py-3 font-medium">Pedir orçamento desta peça</a>
        </div>
      </div>
    </section>
  );
}
