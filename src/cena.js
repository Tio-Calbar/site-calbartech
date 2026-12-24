/* CalbarTech: viagem 3D do início.
   A rolagem da página leva a câmera por uma cidade de circuitos, com uma parada em cada projeto.
   A luz da cidade muda para a cor do projeto. Os textos são HTML normal, por cima da cena. */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { folha, caixa, placa as montarPlaca } from './pecas.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

const secao = document.querySelector('[data-viagem]');
if (secao) {
  try {
    iniciar(secao);
  } catch {
    desistir();
  }
}
// Sem 3D: a página volta ao formato simples, com a imagem estática.
function desistir() {
  const dentro =
    secao.classList.contains('is-3d') &&
    secao.getBoundingClientRect().top < 0 &&
    secao.getBoundingClientRect().bottom > 0;
  document.documentElement.classList.remove('tem-viagem', 'na-viagem');
  secao.classList.remove('is-3d');
  secao.querySelectorAll('canvas').forEach((c) => c.remove());
  secao.querySelectorAll('[data-parada]').forEach((e) => e.classList.toggle('is-ativa', e.dataset.parada === '0'));
  if (dentro) scrollTo({ top: secao.offsetTop, behavior: 'instant' });
}

function iniciar(secao) {
  const palco = secao.querySelector('[data-cena]');
  const base = palco.dataset.cena;
  const toque = matchMedia('(pointer: coarse)').matches;
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  // Níveis de nitidez: começa no melhor e só desce se o aparelho não der conta
  const niveis = (toque ? [2.1, 1.8, 1.6, 1.3] : [2, 1.5, 1.15, 0.8])
    .map((n) => Math.min(devicePixelRatio || 1, n))
    .filter((n, i, l) => l.indexOf(n) === i);
  let nivel = 0,
    escala = niveis[0];
  renderer.autoClear = false;
  renderer.toneMapping = THREE.NoToneMapping; // as telas dos projetos aparecem com a cor original

  // Mede o ritmo da tela antes de ligar o 3D: economia de bateria, por exemplo, trava em 30 quadros por segundo
  const ritmo = [];
  let medindo = true,
    antesMs = 0;
  requestAnimationFrame(function medir(ms) {
    if (antesMs) ritmo.push(ms - antesMs);
    antesMs = ms;
    if (medindo && ritmo.length < 90) requestAnimationFrame(medir);
  });

  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const C = (h) => new THREE.Color(h);
  // Números sorteados sempre iguais: a cidade é a mesma em toda visita
  let semente = 7;
  const sorte = (a = 0, b = 1) => {
    semente = (semente * 16807) % 2147483647;
    return a + (semente / 2147483647) * (b - a);
  };
  const suave = (t) => {
    t = Math.min(1, Math.max(0, t));
    return t * t * t * (t * (t * 6 - 15) + 10);
  };

  const cena = new THREE.Scene();
  const reflexo = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  cena.background = C(0x050a1c);
  cena.fog = new THREE.FogExp2(0x050a1c, 0.032);
  const camera = new THREE.PerspectiveCamera(42, 1, 0.5, 160);

  /* ---------- Cores: a da marca no começo e a de cada projeto nas paradas ---------- */
  const cores = [
    { luz: C(0x2f6bff), traco: C(0x22d3ee), nevoa: C(0x040a26) }, // CalbarTech
    { luz: C(0x16a56a), traco: C(0x3bdd8e), nevoa: C(0x031712) }, // Control Key
    { luz: C(0x6a4dff), traco: C(0xffa98f), nevoa: C(0x0f0930) }, // Captá
    { luz: C(0x8cab6a), traco: C(0xf0e6c8), nevoa: C(0x111b12) }, // La Galga
    { luz: C(0xf0861a), traco: C(0xffc766), nevoa: C(0x251303) }, // Calendário
    { luz: C(0x2456e0), traco: C(0x22d3ee), nevoa: C(0x051033) }, // Pauta
    { luz: C(0x2f6bff), traco: C(0x22d3ee), nevoa: C(0x040a26) } // final: a logo volta
  ];
  const luz = new THREE.DirectionalLight(0xffffff, 0.8);
  luz.position.set(-3, 9, 10);
  const lado = new THREE.DirectionalLight(0xffffff, 5);
  lado.position.set(12, 5, 2.5);
  const branca = new THREE.DirectionalLight(0xffffff, 0.1);
  branca.position.set(2, 6, 12);
  cena.add(luz, lado, branca);

  /* ---------- Torres com circuitos ---------- */
  function circuito() {
    const t = 512,
      c = document.createElement('canvas');
    c.width = c.height = t;
    const x = c.getContext('2d');
    x.fillStyle = '#000';
    x.fillRect(0, 0, t, t);
    x.lineJoin = 'round';
    for (let i = 0; i < 6; i++) {
      let px = Math.round(sorte(1, 15)) * 32,
        py = sorte(0, t);
      x.strokeStyle = `rgba(255,255,255,${sorte(0.35, 1).toFixed(2)})`;
      x.lineWidth = sorte() > 0.75 ? 5 : 2.5;
      x.beginPath();
      x.moveTo(px, py);
      for (let k = 0; k < 4; k++) {
        py += sorte(30, 110);
        x.lineTo(px, py);
        const d = (sorte() > 0.5 ? 1 : -1) * 32;
        px += d;
        py += 32;
        x.lineTo(px, py);
      }
      x.stroke();
      x.fillStyle = '#fff';
      x.beginPath();
      x.arc(px, py, 6, 0, 7);
      x.fill();
    }
    for (let i = 0; i < 15; i++) {
      // janelas
      x.fillStyle = `rgba(255,255,255,${sorte(0.15, 0.7).toFixed(2)})`;
      x.fillRect(Math.round(sorte(0, 15)) * 32 + 8, Math.round(sorte(0, 31)) * 16, sorte() > 0.6 ? 34 : 14, 5);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 4;
    return tex;
  }
  const tempo = { value: 0 };
  // A cidade cobre a tela inteira: no lugar do mapa de reflexo, que pesa, uma luz ambiente fixa com o mesmo resultado
  const LUZ_SIMPLES = 'totalEmissiveRadiance += diffuseColor.rgb * 0.02 + 0.0008;';
  const matTorre = new THREE.MeshStandardMaterial({
    color: 0x5a6076,
    roughness: 0.7,
    metalness: 0.1,
    emissive: 0xffffff,
    emissiveMap: circuito()
  });
  matTorre.onBeforeCompile = (s) => {
    // pulso de luz que sobe pelos traços
    s.uniforms.uT = tempo;
    s.fragmentShader = `uniform float uT;\n${s.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
       float onda = fract(vEmissiveMapUv.y * 0.35 - uT * 0.12 + floor(vEmissiveMapUv.x * 2.0) * 0.37);
       totalEmissiveRadiance *= vColor * (0.32 + 2.4 * smoothstep(0.86, 0.99, onda)); ${LUZ_SIMPLES}`
    )}`;
  };
  const matDetalhe = new THREE.MeshStandardMaterial({ color: 0x6a7088, roughness: 0.65, metalness: 0.1 });
  const cidade = new THREE.Group();
  const miolo = new THREE.Group();
  cena.add(cidade, miolo);
  matDetalhe.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', LUZ_SIMPLES);
  };
  const PASSO = 19,
    PARADAS = 6; // 5 projetos e o final
  {
    const modelos = [
      [3.2, 34, 3.2],
      [4.6, 42, 4.2],
      [2.6, 48, 2.8],
      [6, 38, 5]
    ].map(([l, a, p]) => {
      const g = new THREE.BoxGeometry(l, a, p, 1, 1, 1),
        uv = g.attributes.uv,
        n = g.attributes.normal;
      for (let i = 0; i < uv.count; i++) {
        const larg = Math.abs(n.getX(i)) > 0.5 ? p : l;
        if (Math.abs(n.getY(i)) > 0.5) uv.setXY(i, (uv.getX(i) * l) / 5, (uv.getY(i) * p) / 5);
        else uv.setXY(i, (uv.getX(i) * larg) / 5, (uv.getY(i) * a) / 5);
      }
      return { g, l, a, p, lista: [] };
    });
    const detalhes = [],
      baixos = [];
    const fim = -PASSO * PARADAS - 46;
    for (const s of [-1, 1]) {
      for (let fila = 0; fila < 3; fila++) {
        for (let z = 26; z > fim; z -= sorte(6, 10.5)) {
          const m = modelos[Math.floor(sorte(0, 4))];
          const x = s * (9.4 + fila * 8 + sorte(-1, 1.6)),
            topo = sorte(1, 15) + fila * 4;
          const pos = V(x, topo - m.a / 2, z + sorte(-1, 1));
          m.lista.push(pos);
          if (fila === 0)
            for (let k = 0; k < (toque ? 5 : 9); k++) {
              const y = topo - sorte(0.4, 20),
                face = sorte() > 0.35;
              detalhes.push(
                face
                  ? [
                      x - s * (m.l / 2 + 0.05),
                      y,
                      pos.z + sorte(-m.p / 2.6, m.p / 2.6),
                      0.3,
                      sorte(0.25, 2.4),
                      sorte(0.3, 1.1)
                    ]
                  : [
                      x + sorte(-m.l / 2.6, m.l / 2.6),
                      y,
                      pos.z + m.p / 2 + 0.05,
                      sorte(0.3, 1.2),
                      sorte(0.25, 2.4),
                      0.3
                    ]
              );
            }
        }
      }
    }
    // prédios baixos no meio, sob o caminho da câmera: preenchem a tela em pé do celular
    for (let i = 0; i < 22; i++) {
      const m = modelos[i % 4],
        z = -9 - i * 5.1 - sorte(0, 2);
      baixos.push([m, V(sorte(-5.5, 5.5), -sorte(3, 6.2) - m.a / 2, z)]);
    }
    // fundo da cidade, depois da última parada
    for (let i = 0; i < 16; i++) {
      const m = modelos[i % 4];
      m.lista.push(V(sorte(-30, 30), sorte(-2, 9) - m.a / 2, fim - sorte(2, 22)));
    }
    const o = new THREE.Object3D(),
      corTorre = C(0);
    for (const m of modelos) {
      const im = new THREE.InstancedMesh(m.g, matTorre, m.lista.length);
      m.lista.forEach((p, i) => {
        o.position.copy(p);
        o.rotation.y = Math.PI * Math.floor(sorte(0, 2));
        o.updateMatrix();
        im.setMatrixAt(i, o.matrix);
        im.setColorAt(i, corTorre.setScalar(sorte() > 0.8 ? 2.4 : sorte(0.4, 0.95)));
      });
      im.frustumCulled = false;
      cidade.add(im);
    }
    for (const m of modelos) {
      const l = baixos.filter((b) => b[0] === m),
        im = new THREE.InstancedMesh(m.g, matTorre, l.length);
      l.forEach(([, p], i) => {
        o.position.copy(p);
        o.rotation.y = 0;
        o.updateMatrix();
        im.setMatrixAt(i, o.matrix);
        im.setColorAt(i, corTorre.setScalar(sorte(0.6, 1.5)));
      });
      im.frustumCulled = false;
      miolo.add(im);
    }
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), matDetalhe, detalhes.length);
    o.rotation.set(0, 0, 0);
    detalhes.forEach((d, i) => {
      o.position.set(d[0], d[1], d[2]);
      o.scale.set(d[3], d[4], d[5]);
      o.updateMatrix();
      im.setMatrixAt(i, o.matrix);
    });
    im.frustumCulled = false;
    cidade.add(im);
  }

  /* ---------- Feixes de luz entre as torres ---------- */
  const matFeixe = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const matFeixe2 = new THREE.MeshBasicMaterial({ color: C(0xff3b4e).multiplyScalar(2.4) });
  const feixes = [];
  for (let i = 0; i < 18; i++) {
    // sempre atrás de uma parada, para não cobrir o aparelho
    const z = -PASSO * Math.floor(i / 2.5) - sorte(5, 8),
      y = (i % 2 ? 1 : -1) * sorte(3.4, 5.2);
    const a = V(-30, y + sorte(-1.2, 1.2), z + sorte(-3, 3)),
      b = V(30, y + sorte(-1.2, 1.2), z + sorte(-3, 3));
    const g = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.022, a.distanceTo(b), 6),
      i % 4 === 3 ? matFeixe2 : matFeixe
    );
    g.position.copy(a).lerp(b, 0.5);
    g.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize());
    const pulso = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 1.4, 4, 8), g.material);
    pulso.quaternion.copy(g.quaternion);
    cena.add(g, pulso);
    feixes.push({ a, b, g, pulso, v: sorte(0.08, 0.2), f: sorte() });
  }

  /* ---------- Naves pequenas com rastro de luz ---------- */
  const naves = [];
  const matRastro = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { cor: { value: C(0xffffff) } },
    vertexShader:
      'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    // max: na borda suavizada o vUv passa um pouco de zero, e pow de número negativo vira pixel inválido, que o brilho espalha em um retângulo preto
    fragmentShader:
      'varying vec2 vUv; uniform vec3 cor; void main(){ gl_FragColor = vec4(cor * pow(max(vUv.y, 0.0), 2.5), 1.0); }'
  });
  {
    const casco = new THREE.ConeGeometry(0.13, 0.95, 4),
      rastro = new THREE.CylinderGeometry(0.045, 0.004, 4.2, 6, 1, true);
    casco.scale(1, 1, 0.45);
    rastro.translate(0, -2.5, 0);
    const matCasco = new THREE.MeshStandardMaterial({
      color: 0x20263a,
      roughness: 0.4,
      metalness: 0.5,
      envMap: reflexo,
      envMapIntensity: 0.02
    });
    for (let i = 0; i < 12; i++) {
      const s = i % 2 ? 1 : -1,
        z = -PASSO * (i / 2) - sorte(6, 11),
        y = sorte(2.2, 6);
      const a = V(-s * 24, y, z + sorte(-5, 5)),
        b = V(s * 24, y + sorte(-2, 2), z + sorte(-5, 5));
      const n = new THREE.Group();
      n.add(new THREE.Mesh(casco, matCasco), new THREE.Mesh(rastro, matRastro));
      n.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize());
      cena.add(n);
      naves.push({ n, a, b, v: sorte(0.07, 0.15), f: sorte() });
    }
  }

  /* ---------- Névoa iluminada no fundo e poeira de luz ---------- */
  function bolinha(forte) {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const x = c.getContext('2d'),
      g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    // a faísca precisa sumir bem suave na borda
    if (forte)
      for (let i = 0; i < 12; i++) g.addColorStop(i / 12, `rgba(255,255,255,${((1 - i / 12) ** 4).toFixed(3)})`);
    else {
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(0.35, 'rgba(255,255,255,.42)');
    }
    g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }
  const clarao = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: bolinha(),
      transparent: true,
      opacity: 0.75,
      depthWrite: false,
      fog: false,
      blending: THREE.AdditiveBlending
    })
  );
  clarao.scale.set(70, 56, 1);
  clarao.renderOrder = -1;
  cena.add(clarao);
  const faisca = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: bolinha(true),
      color: C(0x7fe9ff).multiplyScalar(2),
      transparent: true,
      depthWrite: false,
      fog: false,
      blending: THREE.AdditiveBlending
    })
  );
  cena.add(faisca);
  const matPo = new THREE.PointsMaterial({
    size: 0.07,
    map: bolinha(),
    transparent: true,
    opacity: 0.8,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  {
    const n = toque ? 500 : 1100,
      p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      p[i * 3] = sorte(-9, 9);
      p[i * 3 + 1] = sorte(-6, 7);
      p[i * 3 + 2] = sorte(14, -PASSO * PARADAS - 12);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    cena.add(new THREE.Points(g, matPo));
  }

  /* ---------- Núcleo: a logo feita de cubos ---------- */
  const nucleo = new THREE.Group();
  const cubos = [];
  let malhaCubos;
  {
    const dentro = (poli, x, y) => {
      let d = false;
      for (let i = 0, j = poli.length - 1; i < poli.length; j = i++) {
        const [xi, yi] = poli[i],
          [xj, yj] = poli[j];
        if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) d = !d;
      }
      return d;
    };
    const partes = [
      [
        [
          [136, 0],
          [440, 0],
          [440, 87],
          [172, 87],
          [88, 172],
          [88, 268],
          [172, 352],
          [440, 352],
          [440, 440],
          [136, 440],
          [0, 304],
          [0, 136]
        ],
        C(0x1c4dff)
      ],
      [
        [
          [210, 180],
          [231, 149],
          [353, 231],
          [231, 312],
          [210, 281],
          [284, 231]
        ],
        C(0x18cbe8).multiplyScalar(1.5)
      ],
      [
        [
          [352, 289],
          [429, 289],
          [429, 327],
          [352, 327]
        ],
        C(0x18cbe8).multiplyScalar(1.5)
      ],
      [
        [
          [253, 474],
          [440, 474],
          [440, 494],
          [253, 494]
        ],
        C(0xff2a40).multiplyScalar(1.5)
      ]
    ];
    const P = 14.2,
      E = 3.9 / 440;
    for (let y = P / 2; y < 500; y += P)
      for (let x = P / 2; x < 440; x += P) {
        const parte = partes.find(([poli]) => dentro(poli, x, y));
        if (!parte) continue;
        for (let c = 0; c < 2; c++) {
          const casa = V((x - 220) * E, (235 - y) * E, (c - 0.5) * P * E);
          const ang = sorte(0, 6.28),
            r = sorte(3, 11);
          cubos.push({
            casa,
            longe: V(Math.cos(ang) * r, Math.sin(ang) * r * 0.75, sorte(-7, 9)),
            eixo: V(sorte(-1, 1), sorte(-1, 1), sorte(-1, 1)).normalize(),
            fase: sorte(0, 6.28),
            giro: Math.atan2(casa.y, casa.x),
            cor: parte[1],
            tam: P * E * sorte(0.78, 0.98),
            brilho: sorte(0.55, 1.35)
          });
        }
      }
    malhaCubos = new THREE.InstancedMesh(
      new RoundedBoxGeometry(1, 1, 1, 1, 0.1),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.35,
        metalness: 0.1,
        envMap: reflexo,
        envMapIntensity: 0.02
      }),
      cubos.length
    );
    malhaCubos.material.onBeforeCompile = (s) => {
      // os cubos têm luz própria, na cor de cada um
      s.fragmentShader = s.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        'totalEmissiveRadiance += vColor * 0.6;'
      );
    };
    cubos.forEach((c, i) => malhaCubos.setColorAt(i, c.cor.clone().multiplyScalar(c.brilho)));
    malhaCubos.frustumCulled = false;
    nucleo.add(malhaCubos);
    nucleo.position.set(0, 0.2, 0);
    cena.add(nucleo);
  }
  const brilhoNucleo = new THREE.PointLight(0x2f6bff, 34, 30, 1.7);
  brilhoNucleo.position.set(0, 1.2, -2.6);
  cena.add(brilhoNucleo);
  const oc = new THREE.Object3D(),
    corCubo = C(0);
  function moverCubos(t, abrir, sugar) {
    // abrir: espalha os cubos; sugar: puxa todos para o centro, girando
    for (let i = 0; i < cubos.length; i++) {
      const c = cubos[i];
      const k = suave(abrir * 1.35 - (c.fase / 6.28) * 0.35);
      oc.position.copy(c.casa).lerp(c.longe, k);
      // respiro: a soltura passa pela logo como uma onda macia, em vez de cada cubo tremer sozinho
      const resp = (0.5 + 0.5 * Math.sin(t * 0.7 + c.giro * 2 + c.fase * 0.3)) ** 4 * 0.1;
      oc.position.addScaledVector(c.casa, resp * (1 - k));
      oc.position.z += resp * 1.4 * (c.casa.z > 0 ? 1 : -1) * (1 - k);
      oc.setRotationFromAxisAngle(c.eixo, k * 4 + resp * 1.8);
      oc.scale.setScalar(c.tam * (1 + k * 0.7));
      if (sugar > 0) {
        const q = suave(sugar * 1.3 - (c.fase / 6.28) * 0.3),
          an = q * q * 3.4,
          co = Math.cos(an),
          se = Math.sin(an),
          px = oc.position.x,
          py = oc.position.y;
        oc.position.set((px * co - py * se) * (1 - q), (px * se + py * co) * (1 - q), oc.position.z * (1 - q));
        oc.scale.multiplyScalar(Math.max(0.0001, 1 - q * q));
      }
      oc.updateMatrix();
      malhaCubos.setMatrixAt(i, oc.matrix);
      // onda de brasa que dá a volta na logo
      const onda = Math.max(0, Math.cos(c.giro - t * 0.9)) ** 10;
      corCubo.copy(c.cor).multiplyScalar(c.brilho * (0.75 + onda * 2.6));
      corCubo.r += onda * 0.35;
      corCubo.g += onda * 0.75;
      malhaCubos.setColorAt(i, corCubo);
    }
    malhaCubos.instanceColor.needsUpdate = true;
    malhaCubos.instanceMatrix.needsUpdate = true;
  }

  /* ---------- Aparelhos com as telas reais ---------- */
  const metal = new THREE.MeshStandardMaterial({
    color: 0xb8c2da,
    roughness: 0.28,
    metalness: 0.85,
    envMap: reflexo,
    envMapIntensity: 0.6
  });
  const grafite = new THREE.MeshStandardMaterial({
    color: 0x141a2a,
    roughness: 0.35,
    metalness: 0.7,
    envMap: reflexo,
    envMapIntensity: 0.4
  });
  const carregador = new THREE.TextureLoader();
  const texturas = [];
  let faltam = 7;
  function tela(arquivo, l, a, raio) {
    const tex = carregador.load(`${base + arquivo}.webp`, chegou, undefined, () => {
      faltam = -1;
      medindo = false;
      desistir();
    });
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    texturas.push(tex);
    return new THREE.Mesh(folha(l, a, raio), new THREE.MeshBasicMaterial({ map: tex, fog: false, color: 0xf6f6f6 }));
  }
  const placa = (arquivo, l, a, borda, esp, raio, tipo) =>
    montarPlaca((x, y, r) => tela(arquivo, x, y, r), l, a, borda, esp, raio, tipo, { grafite, metal });

  const aparelhos = [null];
  {
    // Control Key
    const g = new THREE.Group();
    g.add(placa('controlkey', 3.5, 2.19, 0.13, 0.11, 0.2, 'tablet'));
    g.userData = { larg: 4.4, alt: 3.1 };
    aparelhos.push(g);
  }
  {
    // Captá
    const g = new THREE.Group(),
      p = placa('capta', 4.2, 2.625, 0.08, 0.12, 0.1, 'tela');
    p.position.y = 0.45;
    g.add(p, caixa(0.44, 1.3, 0.1, 0.04, metal, 0, -1.0, -0.14), caixa(1.6, 0.07, 1, 0.03, metal, 0, -1.62, -0.05));
    g.userData = { larg: 5, alt: 4 };
    aparelhos.push(g);
  }
  {
    // La Galga
    const g = new THREE.Group(),
      tampa = new THREE.Group(),
      p = placa('lagalga', 3.5, 2.1875, 0.08, 0.07, 0.12, 'tela');
    p.position.y = 1.2;
    tampa.add(p);
    tampa.position.set(0, -0.95, -0.6);
    tampa.rotation.x = -0.14;
    g.add(
      tampa,
      caixa(3.74, 0.11, 2.4, 0.05, metal, 0, -1.0, 0.62),
      caixa(3.2, 0.014, 1.1, 0.006, grafite, 0, -0.945, 0.28),
      caixa(1.15, 0.012, 0.66, 0.005, grafite, 0, -0.946, 1.32)
    );
    g.userData = { larg: 4.6, alt: 3.7 };
    aparelhos.push(g);
  }
  {
    // Calendário
    const g = new THREE.Group(),
      a = placa('calendario-mes', 3.6, 1.676, 0.08, 0.1, 0.1, 'tela'),
      b = placa('calendario', 1.05, 1.86, 0.045, 0.1, 0.15, 'celular');
    a.position.set(-0.35, 0.2, -0.3);
    b.position.set(1.65, -0.35, 0.55);
    b.rotation.y = -0.2;
    g.add(a, b);
    g.userData = { larg: 5, alt: 3.2 };
    aparelhos.push(g);
  }
  {
    // Pauta
    const g = new THREE.Group(),
      a = placa('pauta', 1.5, 2.66, 0.055, 0.12, 0.22, 'celular'),
      b = placa('pauta-perfil', 1.5, 2.66, 0.055, 0.12, 0.22, 'celular');
    a.position.set(-0.85, 0.15, 0.2);
    a.rotation.y = 0.16;
    b.position.set(0.95, -0.15, -0.35);
    b.rotation.y = -0.16;
    g.add(a, b);
    g.userData = { larg: 4.1, alt: 3.5 };
    aparelhos.push(g);
  }

  /* ---------- Trajeto da câmera ---------- */
  const lados = [0, 1, -1, 1, -1, 1, 0]; // lado da tela em que o aparelho aparece (o texto fica do outro)
  const paradas = [{ alvo: V(0, 0.2, 0) }];
  for (let i = 1; i < PARADAS; i++) {
    const p = V(lados[i] * 2.2, 0.4 * (i % 2 ? 1 : -1), -PASSO * i);
    aparelhos[i].position.copy(p);
    aparelhos[i].userData.y = p.y;
    cena.add(aparelhos[i]);
    paradas.push({ alvo: p });
  }
  paradas.push({ alvo: V(0, 0.2, -PASSO * PARADAS) });
  let retrato = false;
  function montarTrajeto() {
    const meia = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const caber = (l, a) =>
      Math.max(
        l / 2 / (meia * camera.aspect * (retrato ? 0.94 : larg < 1300 ? 0.46 : 0.52)),
        a / 2 / (meia * (retrato ? 0.46 : 0.66))
      );
    const deitado = !retrato && alt < 480; // celular deitado: logo à direita, abaixo do cabeçalho
    feixes.forEach((f, i) => {
      f.fora = !retrato && alt < 700 && i % 2 === 0;
    }); // tela baixa: sem feixe na altura do texto
    paradas.forEach((p, i) => {
      if (!i || i === PARADAS) {
        p.pos = V(0, 0.2, p.alvo.z + (retrato ? caber(6.2, 7.2) : 4.6 / 2 / (meia * 0.43)) * (alt < 700 ? 1.16 : 1));
        p.desvioX = deitado ? -0.2 : 0;
        p.desvioY = retrato ? 0.24 : deitado ? -0.09 : 0.165;
        return;
      }
      const u = aparelhos[i].userData;
      p.pos = p.alvo.clone().add(V(0, 0.25, caber(u.larg, u.alt)));
      p.desvioX = retrato ? 0 : -lados[i] * (larg < 1300 ? 0.235 : 0.215);
      p.desvioY = retrato ? 0.17 : deitado ? -0.07 : 0;
    });
  }
  const tmpA = V(0, 0, 0);
  const cor = { luz: C(0), traco: C(0), nevoa: C(0) };
  function posicionar(u, t) {
    // u: 0 é o começo, 1 a 5 são as paradas
    const i = Math.min(PARADAS - 1, Math.floor(u)),
      a = paradas[i],
      b = paradas[i + 1];
    const k = suave((u - i - 0.2) / 0.6); // fica parado perto de cada parada
    // desvia do aparelho que ficou para trás, passando ao lado dele
    const arco = Math.sin(Math.PI * k);
    camera.position.lerpVectors(a.pos, b.pos, k);
    camera.position.x += arco * (i ? -lados[i] * (retrato ? 2.3 : 3.4) : 0);
    camera.position.y += arco * (i ? 0.5 : -0.5);
    tmpA.copy(a.alvo).lerp(b.alvo, suave(k * 1.5));
    camera.position.x += mouse.ax * 0.45;
    camera.position.y -= mouse.ay * 0.28;
    camera.lookAt(tmpA);
    camera.rotateZ(arco * (i ? lados[i] * 0.09 : 0.05));
    const dx = THREE.MathUtils.lerp(a.desvioX, b.desvioX, k),
      dy = THREE.MathUtils.lerp(a.desvioY, b.desvioY, k);
    camera.setViewOffset(larg, alt, dx * larg, dy * alt, larg, alt);

    for (const n of ['luz', 'traco', 'nevoa']) cor[n].lerpColors(cores[i][n], cores[i + 1][n], k);
    const acesa = 0.12 + 0.88 * suave((u - 0.4) / 0.4) * (1 - 0.75 * suave((u - 5.3) / 0.6)); // na abertura e no final só a logo brilha
    luz.intensity = 0.8 * acesa;
    lado.intensity = 5 * acesa;
    luz.color.copy(cor.luz);
    lado.color.copy(cor.luz);
    matTorre.emissive.copy(cor.traco).multiplyScalar(1.4 * (0.35 + 0.65 * acesa));
    matFeixe.color.copy(cor.traco).multiplyScalar(2.2 * acesa);
    matPo.color.copy(cor.traco);
    clarao.material.color.copy(cor.luz).multiplyScalar(0.12 + 0.34 * acesa);
    clarao.position.set(camera.position.x * 0.5, 1, camera.position.z - 58);
    cena.fog.color.copy(cor.nevoa);
    cena.background.copy(cor.nevoa);

    // Começo: a logo é puxada para o centro e some. Final: os cubos voltam de longe e montam a logo.
    const noFim = u > 3,
      sugar = noFim ? 0 : suave((u - 0.06) / 0.36),
      volta = suave((u - 5.38) / 0.5);
    nucleo.visible = noFim ? u > 5.2 : sugar < 1;
    nucleo.position.z = noFim ? -PASSO * PARADAS : 0;
    if (nucleo.visible) {
      moverCubos(t, noFim ? 1 - volta : 0, sugar);
      nucleo.scale.setScalar(noFim ? Math.max(0.001, suave((u - 5.2) / 0.25)) : 1);
      nucleo.rotation.y = Math.sin(t * 0.35) * 0.32 + mouse.ax * 0.2;
      nucleo.rotation.x = Math.sin(t * 0.27) * 0.08;
    }
    brilhoNucleo.position.z = nucleo.position.z - 2.6;
    brilhoNucleo.intensity = 34 * (noFim ? volta : 1 - sugar);
    const estouro = noFim ? 0 : Math.max(0, 1 - Math.abs(u - 0.31) / 0.1);
    faisca.visible = estouro > 0;
    faisca.scale.setScalar(0.4 + estouro * 4.6);
    faisca.material.opacity = estouro * estouro;
    faisca.position.set(0, 0.2, 0);

    for (let n = 1; n < PARADAS; n++) {
      const d = u - n,
        g = aparelhos[n];
      g.visible = Math.abs(d) < 0.82;
      if (!g.visible) continue;
      const perto = suave(1 - Math.abs(d) * 1.35);
      g.scale.setScalar(suave((0.82 - Math.abs(d)) / 0.3) || 0.001);
      g.rotation.y = -lados[n] * (0.2 + (1 - perto) * 1.15) + Math.sin(t * 0.5 + n) * 0.025 + mouse.ax * 0.06;
      g.rotation.x = Math.sin(t * 0.42 + n) * 0.02;
      g.position.y = g.userData.y + Math.sin(t * 0.8 + n) * 0.05 - (1 - perto) * 1.2;
    }
    // o que chega perto demais da câmera afina até sumir, para não cobrir o aparelho
    const longe = (o) => {
      const e = suave((camera.position.z - o.position.z - 8) / 5);
      o.visible = e > 0.01;
      return Math.max(e, 0.01);
    };
    for (const f of feixes) {
      f.pulso.position.copy(f.a).lerp(f.b, (t * f.v + f.f) % 1);
      const e = longe(f.g);
      if (f.fora) f.g.visible = false;
      f.g.scale.set(e, 1, e);
      f.pulso.visible = f.g.visible;
      f.pulso.scale.setScalar(e);
    }
    for (const v of naves) {
      v.n.position.copy(v.a).lerp(v.b, (t * v.v + v.f) % 1);
      v.n.scale.setScalar(longe(v.n));
    }
    matRastro.uniforms.cor.value.copy(cor.traco).multiplyScalar(2.6 * acesa);
  }

  /* ---------- Textos por cima ---------- */
  const textos = [...secao.querySelectorAll('[data-parada]')];
  const marcas = [...secao.querySelectorAll('[data-ir]')];
  let ativa = -1;
  function atualizarTextos(u) {
    const n = Math.round(u),
      perto = Math.abs(u - n) < 0.3 ? n : -1;
    if (perto !== ativa) {
      ativa = perto;
      textos.forEach((e) => e.classList.toggle('is-ativa', +e.dataset.parada === ativa));
    }
    marcas.forEach((m) => {
      const s = +m.dataset.ir === n;
      if ((m.getAttribute('aria-current') === 'step') !== s)
        s ? m.setAttribute('aria-current', 'step') : m.removeAttribute('aria-current');
    });
  }

  /* ---------- Imagem final ---------- */
  const medias = [];
  let larg = 1,
    alt = 1,
    alvoU = 0,
    atualU = 0,
    inicio = 0,
    visivel = true,
    pedido = 0,
    ultimo = 0,
    soma = 0,
    conta = 0,
    ajustar = true,
    limite = toque ? 0.0365 : 0.022, // no celular, 30 quadros firmes valem mais que perder nitidez
    impulso = 0,
    perdido = false;
  let relogio = 0; // tempo da animação: para quando a pessoa aperta "Pausar movimento"
  const parado = () => document.documentElement.classList.contains('sem-movimento');
  const mouse = { x: 0, y: 0, ax: 0, ay: 0 };
  // A cena é desenhada uma vez com bordas suaves; o brilho sai de uma cópia menor; e um passo só junta tudo na tela
  const alvo = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: toque ? 2 : 4 });
  const brilho = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.55, 0.55, 1);
  // Trava de segurança: um pixel inválido (NaN ou infinito) nunca chega ao brilho nem à tela, em nenhuma placa de vídeo
  const LIMPO = 'vec3 limpo(vec3 c){ return c.r + c.g + c.b < 1e4 ? max(c, vec3(0.0)) : vec3(0.0); }\n';
  const filtro = brilho.materialHighPassFilter;
  filtro.fragmentShader = filtro.fragmentShader
    .replace('void main()', `${LIMPO}void main()`)
    .replace(
      'vec4 texel = texture2D( tDiffuse, vUv );',
      'vec4 texel = texture2D(tDiffuse, vUv); texel.rgb = limpo(texel.rgb);'
    );
  const quadroCheio = new FullScreenQuad();
  const passar = (material, destino) => {
    quadroCheio.material = material;
    renderer.setRenderTarget(destino);
    quadroCheio.render(renderer);
  };
  function calcularBrilho() {
    brilho.highPassUniforms.tDiffuse.value = alvo.texture;
    brilho.highPassUniforms.luminosityThreshold.value = brilho.threshold;
    passar(brilho.materialHighPassFilter, brilho.renderTargetBright);
    let entrada = brilho.renderTargetBright;
    for (let i = 0; i < brilho.nMips; i++) {
      const m = brilho.separableBlurMaterials[i],
        h = brilho.renderTargetsHorizontal[i],
        v = brilho.renderTargetsVertical[i];
      m.uniforms.colorTexture.value = entrada.texture;
      m.uniforms.direction.value = UnrealBloomPass.BlurDirectionX;
      passar(m, h);
      m.uniforms.colorTexture.value = h.texture;
      m.uniforms.direction.value = UnrealBloomPass.BlurDirectionY;
      passar(m, v);
      entrada = v;
    }
    brilho.compositeMaterial.uniforms.bloomStrength.value = brilho.strength;
    brilho.compositeMaterial.uniforms.bloomRadius.value = brilho.radius;
    passar(brilho.compositeMaterial, brilho.renderTargetsHorizontal[0]);
  }
  // Desfoque de velocidade: as bordas esticam quando a câmera acelera e ficam nítidas quando ela para
  const juntar = (comDesfoque) =>
    new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      defines: comDesfoque ? { DESFOQUE: '', N: toque ? 8 : 14 } : {},
      uniforms: {
        tCena: { value: alvo.texture },
        tBrilho: { value: brilho.renderTargetsHorizontal[0].texture },
        forca: { value: 0 }
      },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `varying vec2 vUv; uniform sampler2D tCena, tBrilho; uniform float forca;
      ${LIMPO}
      vec3 cor(vec2 p){ vec4 b = texture2D(tBrilho, p); return limpo(texture2D(tCena, p).rgb) + b.rgb * b.a; }
      void main(){
        #ifdef DESFOQUE
          vec2 d = vUv - 0.5; float borda = smoothstep(0.08, 0.6, length(d));
          float r = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
          vec3 c = vec3(0.0);
          vec2 passo = d * forca * borda;
          for (int i = 0; i < N; i++) c += min(limpo(texture2D(tCena, vUv - passo * (float(i) + r) / float(N)).rgb), 4.0);
          c /= float(N);
          for (int i = 0; i < 3; i++) { vec4 b = texture2D(tBrilho, vUv - passo * (float(i) + 0.5) / 3.0); c += b.rgb * b.a / 3.0; } // o brilho já é macio
          gl_FragColor = vec4(c, 1.0);
        #else
          gl_FragColor = vec4(cor(vUv), 1.0);
        #endif
        #include <colorspace_fragment>
      }`
    });
  const nitido = juntar(false),
    desfocado = juntar(true);
  let forca = 0;
  function desenhar() {
    renderer.setRenderTarget(alvo);
    renderer.clear();
    renderer.render(cena, camera);
    calcularBrilho();
    desfocado.uniforms.forca.value = forca;
    passar(forca > 0 ? desfocado : nitido, null);
  }

  function encaixar() {
    const l = palco.clientWidth,
      a = palco.clientHeight;
    if (!l || !a) return;
    larg = l;
    alt = a;
    retrato = l / a < 1;
    renderer.setPixelRatio(escala);
    renderer.setSize(l, a, false);
    const pl = Math.floor(l * escala),
      pa = Math.floor(a * escala);
    // o brilho é borrado por natureza: fica sempre no mesmo tamanho, sem pesar mais quando a nitidez sobe
    const eb = Math.min(escala, toque ? 1.6 : 1.5);
    alvo.setSize(pl, pa);
    brilho.setSize(Math.floor(l * eb), Math.floor(a * eb));
    camera.aspect = l / a;
    camera.updateProjectionMatrix();
    miolo.visible = retrato;
    cidade.scale.x = retrato ? 0.64 : 1; // no celular as torres chegam mais perto do centro
    montarTrajeto();
  }
  let altSecao = 0;
  function lerRolagem() {
    let r = secao.getBoundingClientRect();
    const total = r.height - palco.clientHeight;
    // girou o celular ou mudou o tamanho da janela no meio da viagem: volta para o mesmo projeto
    if (altSecao && Math.abs(r.height - altSecao) > 2 && alvoU > 0 && alvoU < PARADAS) {
      scrollTo({ top: secao.offsetTop + (total * alvoU) / (PARADAS + 0.25), behavior: 'instant' });
      r = secao.getBoundingClientRect();
    }
    altSecao = r.height;
    alvoU = total > 0 ? Math.min(1, Math.max(0, -r.top / total)) * (PARADAS + 0.25) : 0;
    alvoU = Math.min(PARADAS, alvoU);
  }
  function quadro(ms) {
    pedido = 0;
    if (perdido) return;
    if (!inicio) inicio = ms;
    const t = (ms - inicio) / 1000,
      dt = Math.min(0.1, (ms - ultimo) / 1000 || 0.016);
    if (!parado()) relogio += dt;
    // aparelho lento: desce um nível de nitidez por vez. Se nem o menor resolver, fica com o mais nítido entre os que rendem igual
    if (t > 1.5 && ajustar && ++conta > 4) {
      soma += dt;
      if (conta === 34) {
        const media = soma / 30;
        soma = conta = 0;
        medias[nivel] = media;
        if (media > limite) {
          if (nivel < niveis.length - 1) nivel++;
          else {
            const melhor = Math.min(...medias.filter(Boolean));
            nivel = medias.findIndex((m) => m && m <= melhor * 1.1);
            ajustar = false;
          }
          if (escala !== niveis[nivel]) {
            escala = niveis[nivel];
            encaixar();
          }
        }
      }
    }
    ultimo = ms;
    lerRolagem();
    const passo = 1 - Math.exp(-dt * 6);
    atualU += (alvoU - atualU) * passo;
    const zAntes = camera.position.z;
    mouse.ax += (mouse.x - mouse.ax) * passo * 0.6;
    mouse.ay += (mouse.y - mouse.ay) * passo * 0.6;
    tempo.value = relogio;
    posicionar(atualU, relogio);
    const vel = Math.min(1, Math.abs(camera.position.z - zAntes) / dt / 34);
    impulso += (vel - impulso) * (1 - Math.exp(-dt * 9));
    forca = impulso > 0.03 ? impulso * 0.22 : 0;
    atualizarTextos(atualU);
    desenhar();
    // pausada, a cena só é redesenhada enquanto a câmera ainda acompanha a rolagem
    if (visivel && !(parado() && Math.abs(alvoU - atualU) < 0.0005)) acordar();
  }
  function acordar() {
    if (visivel && !pedido) pedido = requestAnimationFrame(quadro);
  }
  function chegou() {
    if (faltam < 0 || --faltam) return;
    medindo = false;
    // só vale se os intervalos forem regulares: engasgo de carregamento não conta como limite do sistema
    ritmo.sort((a, b) => a - b);
    const n = ritmo.length,
      base = ritmo[n >> 1] || 0;
    if (n > 9 && base > 31 && base < 36 && ritmo[n >> 2] > 30 && ritmo[(n * 3) >> 2] < 37)
      limite = Math.max(limite, (base * 1.25) / 1000);
    encaixar();
    texturas.forEach((x) => renderer.initTexture(x));
    aparelhos.forEach((a) => a && (a.visible = true));
    lerRolagem();
    atualU = alvoU;
    posicionar(atualU, 0);
    // desenha um quadro escondido com tudo ligado, para a primeira rolagem não engasgar
    [faisca, nucleo, ...aparelhos.filter(Boolean), ...naves.map((v) => v.n)].forEach((o) => {
      o.visible = true;
    });
    forca = 0.001;
    desenhar();
    forca = 0;
    desenhar();
    palco.appendChild(renderer.domElement);
    renderer.domElement.addEventListener('webglcontextlost', () => {
      visivel = false;
      perdido = true;
      desistir();
    });
    atualizarTextos(atualU); // antes de ligar o 3D, para o texto da abertura não piscar
    secao.classList.add('is-3d');
    new ResizeObserver(() => {
      encaixar();
      if (inicio && !perdido) desenhar();
    }).observe(palco);
    new IntersectionObserver((l) => {
      visivel = l[l.length - 1].isIntersecting && !perdido;
      ultimo = 0;
      acordar();
    }).observe(secao);
    document.addEventListener('calbar:movimento', () => {
      ultimo = 0;
      acordar();
    });
    addEventListener(
      'scroll',
      () => {
        if (parado()) acordar();
      },
      { passive: true }
    );
    marcas.forEach((m) =>
      m.addEventListener('click', () => {
        const total = secao.offsetHeight - palco.clientHeight;
        scrollTo({ top: secao.offsetTop + (total * +m.dataset.ir) / (PARADAS + 0.25), behavior: 'smooth' });
      })
    );
    if (!toque)
      addEventListener(
        'pointermove',
        (e) => {
          mouse.x = (e.clientX / innerWidth) * 2 - 1;
          mouse.y = (e.clientY / innerHeight) * 2 - 1;
        },
        { passive: true }
      );
  }
}
