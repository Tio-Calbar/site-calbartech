/* CalbarTech: peças dos aparelhos 3D, usadas na viagem do início e nos aparelhos do portfólio. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export function contorno(l, a, raio) {
  const f = new THREE.Shape(),
    x = -l / 2,
    y = -a / 2,
    P = Math.PI;
  f.moveTo(x + raio, y);
  f.lineTo(x + l - raio, y);
  f.absarc(x + l - raio, y + raio, raio, -P / 2, 0);
  f.lineTo(x + l, y + a - raio);
  f.absarc(x + l - raio, y + a - raio, raio, 0, P / 2);
  f.lineTo(x + raio, y + a);
  f.absarc(x + raio, y + a - raio, raio, P / 2, P);
  f.lineTo(x, y + raio);
  f.absarc(x + raio, y + raio, raio, P, P * 1.5);
  return f;
}

// Folha da tela, com canto redondo. recorte: parte da imagem que aparece, de 0 a 1 [esquerda, base, direita, topo]
export function folha(l, a, raio, recorte = [0, 0, 1, 1]) {
  const x = -l / 2,
    y = -a / 2,
    [e, b, d, t] = recorte;
  const g = new THREE.ShapeGeometry(contorno(l, a, raio), 8),
    p = g.attributes.position,
    uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++)
    uv.setXY(i, e + ((d - e) * (p.getX(i) - x)) / l, b + ((t - b) * (p.getY(i) - y)) / a);
  return g;
}

export const caixa = (l, a, p, r, mat, x, y, z) => {
  const m = new THREE.Mesh(new RoundedBoxGeometry(l, a, p, 4, r), mat);
  m.position.set(x, y, z);
  return m;
};

// Corpo com canto redondo de verdade: frente escura e lateral de metal, que pega o filete de luz.
// fazerTela(largura, altura, raio) devolve o que aparece na tela.
export function placa(fazerTela, l, a, borda, esp, raio, tipo, { grafite, metal }) {
  const g = new THREE.Group(),
    ch = 0.018,
    L = l + borda * 2,
    A = a + borda * 2;
  const corpo = new THREE.ExtrudeGeometry(contorno(L - ch * 2, A - ch * 2, raio - ch), {
    depth: esp - ch * 2,
    bevelEnabled: true,
    bevelThickness: ch,
    bevelSize: ch,
    bevelSegments: 3,
    curveSegments: 14
  });
  corpo.translate(0, 0, -esp / 2 + ch);
  const t = fazerTela(l, a, Math.max(0.02, raio - borda));
  t.position.z = esp / 2 + 0.004;
  g.add(new THREE.Mesh(corpo, [grafite, metal]), t);
  const lente = (x, y, r) => {
    const m = new THREE.Mesh(
      new THREE.CircleGeometry(r, 20),
      new THREE.MeshBasicMaterial({ color: 0x31406e, fog: false })
    );
    m.position.set(x, y, esp / 2 + 0.006);
    g.add(m);
  };
  if (tipo === 'celular')
    g.add(
      caixa(0.03, 0.34, 0.05, 0.012, metal, L / 2 + 0.008, A * 0.16, 0),
      caixa(0.03, 0.2, 0.05, 0.012, metal, -L / 2 - 0.008, A * 0.24, 0),
      caixa(0.03, 0.2, 0.05, 0.012, metal, -L / 2 - 0.008, A * 0.12, 0)
    );
  if (tipo === 'tablet') {
    lente(0, A / 2 - borda / 2, 0.026);
    g.add(caixa(0.3, 0.03, 0.05, 0.012, metal, L * 0.36, A / 2 + 0.008, 0));
  }
  if (tipo === 'tela') lente(0, A / 2 - borda / 2, 0.018);
  return g;
}
