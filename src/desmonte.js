/* CalbarTech: conforme a página rola, o aparelho se abre e a tela vira o código que está por trás dela.
   Cada etapa é um item da lista [data-etapa]. A cena só usa o que já está no HTML: imagem, textos e código. */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { folha, caixa, placa } from './pecas.js';
import { pintarCodigo, pintarPlaca } from './codigo.js';

const raiz = document.documentElement;
document.querySelectorAll('[data-desmonte]').forEach((sec) => {
  if (!raiz.classList.contains('tem-aparelhos')) return;
  const porteiro = new IntersectionObserver(
    (l) => {
      if (!l.some((e) => e.isIntersecting)) return;
      porteiro.disconnect();
      preparar(sec).catch(() => sec.classList.add('falhou')); // sem 3D, a lista com os códigos aparece inteira
    },
    { rootMargin: '150% 0px' }
  );
  porteiro.observe(sec);
});

const limite = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const suave = (v) => {
  v = limite(v);
  return v * v * (3 - 2 * v);
};
const mistura = (a, b, k) => a + (b - a) * k;

async function preparar(sec) {
  const tela = sec.querySelector('[data-desmonte-tela]');
  tela.loading = 'eager';
  await Promise.all([
    tela.decode(),
    document.fonts.load('500 40px "JetBrains Mono"'),
    document.fonts.load('600 40px Sora')
  ]);

  const palco = sec.querySelector('.desmonte__palco'),
    etapas = [...sec.querySelectorAll('[data-etapa]')],
    N = etapas.length;
  const toque = matchMedia('(pointer: coarse)').matches;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.setClearColor(0, 0);
  renderer.domElement.setAttribute('aria-hidden', 'true');
  palco.append(renderer.domElement);
  const niveis = (toque ? [2.5, 2, 1.5] : [2, 1.5, 1])
    .map((n) => Math.min(devicePixelRatio || 1, n))
    .filter((n, i, l) => l.indexOf(n) === i);
  let nivel = 0;
  const nitidez = Math.min(renderer.capabilities.getMaxAnisotropy(), 16);
  const reflexo = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.03).texture;
  const metal = new THREE.MeshStandardMaterial({
    color: 0xb4bfda,
    roughness: 0.26,
    metalness: 1,
    envMap: reflexo,
    envMapIntensity: 1.1
  });
  const grafite = new THREE.MeshStandardMaterial({
    color: 0x141a2a,
    roughness: 0.35,
    metalness: 0.7,
    envMap: reflexo,
    envMapIntensity: 0.5
  });
  const textura = (fonte) => {
    const t = new THREE.Texture(fonte);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = nitidez;
    t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.needsUpdate = true;
    return t;
  };

  const cena = new THREE.Scene(),
    mundo = new THREE.Group(),
    camera = new THREE.PerspectiveCamera(28, 1, 1, 80);
  cena.add(mundo);

  /* ---------- O aparelho, em partes que se afastam ---------- */
  const tablet = sec.dataset.desmonte === 'tablet';
  const LT = 4.2,
    AT = (LT * tela.naturalHeight) / tela.naturalWidth;
  const mapaTela = textura(tela),
    matTela = new THREE.MeshBasicMaterial({ map: mapaTela, transparent: true });
  const aparelho = new THREE.Group();
  const corpo = placa(
    (l, a, r) => new THREE.Mesh(folha(l, a, r), matTela),
    LT,
    AT,
    tablet ? 0.15 : 0.08,
    0.12,
    tablet ? 0.22 : 0.1,
    tablet ? 'tablet' : 'tela',
    { grafite, metal }
  );
  const vidro = corpo.children[1]; // a tela sai do corpo na abertura
  const costas = new THREE.Group();
  corpo.children.filter((m) => m !== vidro).forEach((m) => costas.add(m));
  if (!tablet)
    costas.add(caixa(0.44, 1.3, 0.1, 0.04, metal, 0, -1.45, -0.14), caixa(1.6, 0.07, 1, 0.03, metal, 0, -2.07, -0.05));
  const miolo = new THREE.Mesh(
    folha(LT * 0.96, AT * 0.94, 0.08),
    new THREE.MeshBasicMaterial({ map: textura(pintarPlaca(sec.dataset.chips.split(','), sec.dataset.luz)) })
  );
  aparelho.add(costas, miolo, vidro);
  mundo.add(aparelho);
  const zVidro = vidro.position.z;

  // Pedaços da tela real: [x, y, largura, altura, avanço], em partes de 1
  const pecas = JSON.parse(sec.dataset.pecas).map(([x, y, l, a, z]) => {
    const m = new THREE.Mesh(
      folha(l * LT, a * AT, Math.min(0.05, a * AT * 0.2), [x, 1 - y - a, x + l, 1 - y]),
      new THREE.MeshBasicMaterial({ map: mapaTela, side: THREE.DoubleSide })
    );
    m.position.set((x + l / 2 - 0.5) * LT, (0.5 - y - a / 2) * AT, 0);
    m.userData.z = z;
    vidro.add(m);
    return m;
  });

  /* ---------- Folhas de código: cada azulejo sai da tela, vira no ar e pousa como código ---------- */
  const LC = 4.4,
    AC = LC * 0.625,
    GX = toque ? 20 : 28,
    GY = toque ? 13 : 18;
  const azulejo = new THREE.InstancedBufferGeometry();
  {
    const p = new THREE.PlaneGeometry(1, 1);
    azulejo.index = p.index;
    azulejo.attributes.position = p.attributes.position;
    const cel = new Float32Array(GX * GY * 3);
    let n = 5;
    for (let i = 0; i < GX * GY; i++) {
      cel[i * 3] = i % GX;
      cel[i * 3 + 1] = Math.floor(i / GX);
      n = (n * 16807) % 2147483647;
      cel[i * 3 + 2] = n / 2147483647;
    }
    azulejo.setAttribute('cel', new THREE.InstancedBufferAttribute(cel, 3));
    azulejo.instanceCount = GX * GY;
  }
  const folhas = [];
  etapas.forEach((li, i) => {
    const pre = li.querySelector('pre');
    if (!pre) return;
    const mapa = textura(pintarCodigo(pre.textContent, pre.dataset.lingua, pre.dataset.arquivo, li.dataset.luz));
    const inteira = new THREE.Mesh(folha(LC, AC, 0.11), new THREE.MeshBasicMaterial({ map: mapa, transparent: true }));
    const costa = new THREE.Mesh(
      folha(LC, AC, 0.11),
      new THREE.MeshBasicMaterial({ color: 0x0b0f24, side: THREE.BackSide })
    );
    inteira.add(costa);
    const mat = new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      uniforms: {
        grade: { value: new THREE.Vector2(GX, GY) },
        tamA: { value: new THREE.Vector2(LT, AT) },
        tamB: { value: new THREE.Vector2(LC, AC) },
        m0: { value: new THREE.Matrix4() },
        m1: { value: new THREE.Matrix4() },
        k: { value: 0 },
        a: { value: mapaTela },
        b: { value: mapa },
        luz: { value: new THREE.Color(li.dataset.luz) },
        claro: { value: 1 }
      },
      vertexShader: `attribute vec3 cel; uniform vec2 grade, tamA, tamB; uniform mat4 m0, m1; uniform float k; varying vec2 vA, vB, vP; varying float vAng, vAr;
        void main(){
          vec2 c = (cel.xy + .5) / grade;
          float atraso = c.x * .5 + (1. - c.y) * .25 + cel.z * .25;
          float q = clamp(k * 1.9 - atraso * .9, 0., 1.); q = q * q * (3. - 2. * q);
          float h = sin(q * 3.14159265), g = q * 3.14159265;
          vec2 o = position.xy * (1. - .3 * h);
          vA = (cel.xy + position.xy + .5) / grade;
          vB = (cel.xy + vec2(.5 - position.x, position.y + .5)) / grade; vP = vB;
          vAng = g; vAr = h;
          vec3 da = vec3((c - .5) * tamA, 0.) + vec3(o.x * cos(g), o.y, o.x * sin(g)) * vec3(tamA / grade, tamA.x / grade.x);
          vec3 db = vec3((c - .5) * tamB, 0.) + vec3(o.x * cos(g), o.y, o.x * sin(g)) * vec3(tamB / grade, tamB.x / grade.x);
          vec3 w = mix((m0 * vec4(da, 1.)).xyz, (m1 * vec4(db, 1.)).xyz, q);
          w += h * vec3((cel.z - .5) * .9, sin(cel.z * 40.) * .35 + .18, .55 + cel.z * .8);
          gl_Position = q <= 0. ? vec4(0., 0., 9., 1.) : projectionMatrix * viewMatrix * vec4(w, 1.);
        }`,
      fragmentShader: `uniform sampler2D a, b; uniform vec3 luz; uniform float claro; varying vec2 vA, vB, vP; varying float vAng, vAr;
        void main(){
          vec3 c = vAng < 1.5707963 ? texture2D(a, vA).rgb : texture2D(b, vB).rgb;
          c = c * mix(1., .45 + .55 * abs(cos(vAng)), vAr) * claro + luz * vAr * .28;
          gl_FragColor = vec4(c, 1.);
          #include <colorspace_fragment>
        }`
    });
    const voo = new THREE.Mesh(azulejo, mat);
    voo.frustumCulled = false;
    cena.add(voo);
    mundo.add(inteira);
    folhas.push({ i, inteira, voo, u: mat.uniforms });
  });

  /* ---------- Poses por etapa ---------- */
  const ULT = N - 1;
  const poses = etapas.map((_, i) =>
    i === 0
      ? { x: 0, y: 0, z: 0, ry: -0.3, rx: 0.04, abre: 0, claro: 1 }
      : i === 1
        ? { x: -0.2, y: 0.05, z: -1.3, ry: -0.72, rx: 0.16, abre: 1, claro: 1 }
        : i === ULT
          ? { x: 0, y: 0, z: 0, ry: Math.PI * 2 - 0.22, rx: 0.03, abre: 0, claro: 1 }
          : {
              x: 0.7 + 0.22 * (i - 2),
              y: 0.75 + 0.26 * (i - 2),
              z: -3.2 - 0.95 * (i - 2),
              ry: -0.6,
              rx: 0.06,
              abre: 0.12,
              claro: 0.62
            }
  );
  const monitorSobe = tablet ? 0 : 0.3;

  let perto1 = 0.55; // no computador a folha da vez chega mais perto, para o código ficar grande
  let S = 0,
    alvo = 0,
    tempo = 0,
    perto = false,
    pedido = 0,
    antes = 0,
    etapaAtual = -1,
    mx = 0,
    my = 0,
    px = 0,
    py = 0,
    soma = 0,
    quadros = 0,
    preso = null;
  function lerRolagem() {
    const r = sec.getBoundingClientRect(),
      curso = r.height - palco.clientHeight;
    const s = limite((topo() - r.top) / curso) * ULT,
      base = Math.min(ULT - 1, Math.floor(s));
    alvo = base + suave((s - base - 0.2) / 0.6); // cada etapa tem um tempo parado, para ler
    const agora = Math.round(alvo);
    if (agora !== etapaAtual) {
      etapaAtual = agora;
      etapas.forEach((e, i) => e.classList.toggle('is-ativa', i === agora));
      botoes.forEach((b, i) => {
        b.classList.toggle('is-ativo', i === agora);
        i === agora ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current');
      });
      sec.style.setProperty('--luz', etapas[agora].dataset.luz || sec.dataset.luz);
    }
  }
  const topo = () => parseFloat(getComputedStyle(preso || (preso = sec.querySelector('.desmonte__preso'))).top) || 0;
  const botoes = [...sec.querySelectorAll('[data-ir-etapa]')];
  botoes.forEach((b, i) =>
    b.addEventListener('click', () => {
      const r = sec.getBoundingClientRect();
      scrollTo({ top: scrollY + r.top - topo() + ((r.height - palco.clientHeight) * i) / ULT + 1, behavior: 'smooth' });
    })
  );

  function medir() {
    const l = palco.clientWidth,
      a = palco.clientHeight,
      deitada = l >= 960 || a < 420;

    renderer.setPixelRatio(niveis[nivel]);
    renderer.setSize(l, a, false);
    const meia = Math.tan((camera.fov * Math.PI) / 360),
      fx = deitada ? 0.6 : 1,
      fy = deitada ? 0.86 : 0.54;
    camera.aspect = l / a;
    camera.position.z = Math.max(4.5 / (2 * meia * fy), 5 / (2 * meia * camera.aspect * fx));
    const longe = Math.max(
      LC / (2 * meia * camera.aspect * (deitada ? 0.47 : 0.9)),
      AC / (2 * meia * (deitada ? 0.78 : 0.5))
    );
    perto1 = Math.max(0.4, camera.position.z - longe);
    camera.near = Math.max(1, Math.min(longe, camera.position.z - 5) * 0.6); // mais precisão para separar as camadas no celular
    poses[1].z = deitada ? -1.3 : -4.6;
    // no computador a cena fica à direita do texto; no celular, em cima dele
    if (deitada) camera.setViewOffset(l, a, -l * 0.2, 0, l, a);
    else camera.setViewOffset(l, a, 0, a * 0.2, l, a);
    camera.updateProjectionMatrix();
  }

  function desenhar() {
    const base = Math.min(ULT - 1, Math.floor(S)),
      k = S - base,
      A = poses[base],
      B = poses[base + 1],
      M = (n) => mistura(A[n], B[n], k);
    mundo.rotation.set(py * 0.05, Math.sin(tempo * 0.55) * 0.07 + px * 0.09, 0);
    aparelho.position.set(M('x'), M('y') + monitorSobe, M('z'));
    aparelho.rotation.set(M('rx'), M('ry'), 0);
    const abre = M('abre'),
      solto = base === 0 ? suave((k - 0.35) / 0.65) : base === 1 ? 1 - suave(k / 0.45) : 0;
    costas.position.set(abre * 0.25, 0, -abre * 1.9);
    vidro.position.set(-abre * 0.35, -abre * 0.12, zVidro + abre * 0.45);
    miolo.position.set(abre * 0.12, abre * 0.16, zVidro - 0.012 - abre * 0.85);
    miolo.visible = abre > 0.02;
    pecas.forEach((m, i) => {
      const e = suave(solto * 1.5 - (i / pecas.length) * 0.5);
      m.position.z = 0.004 + i * 0.0004 + m.userData.z * e;
      m.visible = e > 0;
    });
    const claro = M('claro');
    matTela.color.setScalar(claro);
    matTela.opacity = 1 - 0.84 * solto;
    matTela.depthWrite = solto < 0.02;
    miolo.material.color.setScalar(claro);
    pecas.forEach((m) => m.material.color.setScalar(claro));

    folhas.forEach((f) => {
      const volta = suave((S - (ULT - 1)) * 1.25 - (f.i - 2) * 0.06),
        q = Math.min(limite(S - (f.i - 1)), 1 - volta);
      const d = Math.max(0, Math.min(S, ULT - 1) - f.i),
        c = Math.min(1, d); // quantas folhas já passaram na frente
      f.inteira.position.set(
        0.5 * c + 0.22 * Math.max(0, d - 1),
        0.02 + 0.52 * c + 0.26 * Math.max(0, d - 1),
        perto1 - (perto1 + 1.2) * c - 0.95 * Math.max(0, d - 1)
      );
      f.inteira.rotation.set(0.02 + 0.04 * c, -0.2 - 0.36 * c, 0);
      const brilho = 1 - 0.5 * c;
      f.inteira.material.color.setScalar(brilho);
      f.u.claro.value = brilho;
      f.q = q;
      f.inteira.visible = q >= 1;
      f.voo.visible = q > 0 && q < 1;
    });
    mundo.updateMatrixWorld(true);
    folhas.forEach((f) => {
      if (f.voo.visible) {
        f.u.m0.value.copy(vidro.matrixWorld);
        f.u.m1.value.copy(f.inteira.matrixWorld);
        f.u.k.value = f.q;
      }
    });
    renderer.render(cena, camera);
  }

  const parado = () => raiz.classList.contains('sem-movimento');
  function quadro(ms) {
    pedido = 0;
    const d = antes ? Math.min(ms - antes, 60) : 16;
    antes = ms;
    if (!parado()) tempo += d / 1000;
    S += (alvo - S) * (1 - Math.exp(-d / 110)); // amortece a rolagem: sem trancos na roda do mouse
    if (Math.abs(alvo - S) < 0.0004) S = alvo;
    px += (mx - px) * 0.06;
    py += (my - py) * 0.06;
    desenhar();
    if (d < 60) {
      soma += d;
      if (++quadros === 60) {
        if (soma / 60 > 37 && nivel < niveis.length - 1) {
          nivel++;
          medir();
        }
        soma = quadros = 0;
      }
    }
    acordar();
  }
  function acordar() {
    if (pedido) return;
    if (!perto || document.hidden || (parado() && S === alvo)) {
      antes = 0;
      return;
    }
    pedido = requestAnimationFrame(quadro);
  }
  new IntersectionObserver((l) => {
    perto = l[l.length - 1].isIntersecting;
    if (perto) {
      lerRolagem();
      acordar();
    }
  }).observe(sec);
  addEventListener(
    'scroll',
    () => {
      if (perto) {
        lerRolagem();
        acordar();
      }
    },
    { passive: true }
  );
  if (!toque)
    palco.addEventListener('pointermove', (e) => {
      mx = (e.clientX / innerWidth) * 2 - 1;
      my = (e.clientY / innerHeight) * 2 - 1;
    });
  document.addEventListener('visibilitychange', acordar);
  document.addEventListener('calbar:movimento', acordar);
  renderer.domElement.addEventListener('webglcontextlost', () => {
    perto = false;
    sec.classList.add('falhou');
    renderer.domElement.remove();
  });
  medir();
  lerRolagem();
  S = alvo;
  desenhar();
  new ResizeObserver(() => {
    medir();
    lerRolagem();
    desenhar();
  }).observe(palco);
}
