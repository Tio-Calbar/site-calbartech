/* CalbarTech: aparelhos do portfólio em 3D, sempre girando devagar de um lado para o outro.
   As telas vêm das imagens e do vídeo que já estão na página. Se o 3D falhar, eles continuam lá.
   Em geral um só desenhista 3D atende todos: cada aparelho é copiado para a tela do seu projeto.
   No Android cada aparelho desenha direto na própria tela, porque lá a cópia pode mostrar um quadro velho e piscar. */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { folha, caixa, placa } from './pecas.js';

const raiz = document.documentElement;
const palcos = [...document.querySelectorAll('[data-aparelho]')];
if (palcos.length && raiz.classList.contains('tem-aparelhos')) {
  // Só prepara quando o portfólio está chegando, para não pesar na abertura
  const porteiro = new IntersectionObserver(
    (l) => {
      if (!l.some((e) => e.isIntersecting)) return;
      porteiro.disconnect();
      try {
        iniciar();
      } catch {
        desistir();
      }
    },
    { rootMargin: '120% 0px' }
  );
  palcos.forEach((p) => porteiro.observe(p));
}

function desistir() {
  raiz.classList.remove('tem-aparelhos');
  palcos.forEach((p) => {
    p.classList.remove('is-3d');
    p.querySelectorAll('canvas').forEach((c) => c.remove());
  });
}

function iniciar() {
  const toque = matchMedia('(pointer: coarse)').matches;
  const direto = /Android/i.test(navigator.userAgent);
  const lista = [],
    guardados = new WeakSet(); // guardados: desenhistas encerrados de propósito
  function soltar(renderer) {
    guardados.add(renderer);
    renderer.dispose();
    renderer.forceContextLoss();
  }
  function perdeu() {
    lista.forEach((ap) => {
      ap.perto = false;
      if (!guardados.has(ap.renderer)) soltar(ap.renderer);
    });
    olheiro.disconnect();
    desistir();
  }
  function criarDesenhista() {
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.toneMapping = THREE.NoToneMapping; // as telas aparecem com a cor original
    renderer.setClearColor(0, 0);
    renderer.setPixelRatio(1);
    renderer.setScissorTest(!direto);
    renderer.domElement.addEventListener('webglcontextlost', () => {
      if (!guardados.has(renderer)) perdeu();
    });
    const reflexo = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.03).texture;
    return {
      renderer,
      nitidez: Math.min(renderer.capabilities.getMaxAnisotropy(), 16),
      metal: new THREE.MeshStandardMaterial({
        color: 0xb4bfda,
        roughness: 0.26,
        metalness: 1,
        envMap: reflexo,
        envMapIntensity: 1.15
      }),
      grafite: new THREE.MeshStandardMaterial({
        color: 0x141a2a,
        roughness: 0.35,
        metalness: 0.7,
        envMap: reflexo,
        envMapIntensity: 0.5
      })
    };
  }
  let materiais = direto ? null : criarDesenhista(); // no Android, o do aparelho que está sendo montado
  const niveis = (toque ? [3, 2.2, 1.6] : [2, 1.5, 1])
    .map((n) => Math.min(devicePixelRatio || 1, n))
    .filter((n, i, l) => l.indexOf(n) === i);
  let nivel = 0;

  /* ---------- Telas ---------- */
  function textura(fonte, menor) {
    const t = fonte.tagName === 'VIDEO' ? new THREE.VideoTexture(fonte) : new THREE.Texture(fonte);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = materiais.nitidez;
    if (fonte.tagName === 'VIDEO') return t;
    t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    fonte.loading = 'eager';
    const pronta = () => {
      if (menor && fonte.naturalWidth > 1280) {
        // celular com muitas telas: guarda cada uma menor, para não encher a memória
        const c = document.createElement('canvas');
        c.width = 1280;
        c.height = Math.round((1280 * fonte.naturalHeight) / fonte.naturalWidth);
        const x = c.getContext('2d');
        x.imageSmoothingQuality = 'high';
        x.drawImage(fonte, 0, 0, c.width, c.height);
        t.image = c;
      }
      t.needsUpdate = true;
    };
    fonte.complete && fonte.naturalWidth ? pronta() : fonte.addEventListener('load', pronta, { once: true });
    return t;
  }
  const lamina = (mapa, l, a, raio, recorte) =>
    new THREE.Mesh(folha(l, a, raio, recorte), new THREE.MeshBasicMaterial({ map: mapa, transparent: true }));
  const imagem = (img, recorte) => (l, a, raio) => lamina(textura(img), l, a, raio, recorte);
  // Várias telas no mesmo aparelho: uma se dissolve na outra. Ficam todas no mesmo plano e a ordem de desenho decide quem
  // aparece: com distâncias mínimas entre elas, um celular com pouca precisão deixa a de trás atravessar
  function troca(imgs, ap) {
    return (l, a, raio) => {
      const g = new THREE.Group();
      ap.telas = imgs.map((img, i) => {
        const m = lamina(textura(img, toque && imgs.length > 2), l, a, raio);
        m.renderOrder = i;
        g.add(m);
        return m;
      });
      return g;
    };
  }
  // O vídeo do Control Key traz uma moldura desenhada: aqui aparece só o que está dentro dela
  function filme(video, ap) {
    const dentro = [178 / 1280, 1 - 620 / 720, 1103 / 1280, 1 - 46 / 720];
    return (l, a, raio) => {
      const g = new THREE.Group(),
        capa = new Image(),
        parada = lamina(textura(capa), l, a, raio, dentro),
        viva = lamina(textura(video), l, a, raio, dentro);
      capa.src = video.poster;
      viva.visible = false;
      // o vídeo entra com o primeiro quadro pronto, e a capa sai: nunca há duas imagens na mesma tela
      const temQuadro = () => viva.material.map.version > 0 || !('requestVideoFrameCallback' in video);
      ap.antes = () => {
        if (!viva.visible && video.readyState > 1 && video.currentTime > 0.05 && temQuadro()) {
          viva.visible = true;
          parada.visible = false;
        }
      };
      ap.capa = capa;
      g.add(parada, viva);
      return g;
    };
  }

  /* ---------- Aparelhos ---------- */
  const montar = {
    tablet(ap, el) {
      const g = new THREE.Group();
      const video = el.querySelector('video');
      g.add(
        placa(
          video ? filme(video, ap) : troca([...el.querySelectorAll('img')], ap),
          3.7,
          2.296,
          0.13,
          0.12,
          0.2,
          'tablet',
          materiais
        )
      );
      return { g, chao: -1.62, larg: 4.5, alt: 3.15, meio: -0.14, giros: [[g, 0.46, 0]] };
    },
    monitor(ap, el) {
      const g = new THREE.Group(),
        p = placa(troca([...el.querySelectorAll('img')], ap), 4.2, 2.625, 0.08, 0.12, 0.1, 'tela', materiais);
      p.position.y = 0.45;
      g.add(
        p,
        caixa(0.44, 1.3, 0.1, 0.04, materiais.metal, 0, -1.0, -0.14),
        caixa(1.6, 0.07, 1, 0.03, materiais.metal, 0, -1.62, -0.05)
      );
      return { g, chao: -1.66, larg: 4.75, alt: 3.95, meio: 0.08, giros: [[g, 0.44, 0]] };
    },
    notebook(ap, el) {
      const g = new THREE.Group(),
        pc = new THREE.Group(),
        tampa = new THREE.Group(),
        [grande, pequena] = el.querySelectorAll('img');
      const p = placa(imagem(grande), 3.5, 2.1875, 0.08, 0.07, 0.12, 'tela', materiais);
      p.position.y = 1.2;
      tampa.add(p);
      tampa.position.set(0, -0.95, -0.6);
      tampa.rotation.x = -0.14;
      const corpo = new THREE.Group();
      corpo.position.z = -0.62;
      pc.add(corpo); // gira em torno do próprio centro
      corpo.add(
        tampa,
        caixa(3.74, 0.11, 2.4, 0.05, materiais.metal, 0, -1.0, 0.62),
        caixa(3.2, 0.014, 1.1, 0.006, materiais.grafite, 0, -0.945, 0.28),
        caixa(1.15, 0.012, 0.66, 0.005, materiais.grafite, 0, -0.946, 1.32)
      );
      pc.position.set(-0.7, 0, -0.1);
      const fone = new THREE.Group();
      fone.add(placa(imagem(pequena), 0.92, 1.84, 0.045, 0.1, 0.15, 'celular', materiais));
      fone.position.set(2.25, -0.08, 0.6); // folga no giro inteiro: não encosta no notebook
      g.add(pc, fone);
      return {
        g,
        chao: -1.06,
        larg: 5.95,
        alt: 3.4,
        meio: 0.12,
        giros: [
          [pc, 0.36, 0],
          [fone, 0.5, 2.2]
        ]
      };
    },
    mural(ap, el) {
      const g = new THREE.Group(),
        [grande, pequena] = el.querySelectorAll('img');
      const a = placa(imagem(grande), 3.9, 1.816, 0.08, 0.1, 0.1, 'tela', materiais),
        b = placa(imagem(pequena), 1.05, 1.86, 0.045, 0.1, 0.15, 'celular', materiais);
      a.position.set(-0.3, 0.25, -0.4);
      b.position.set(1.6, -0.35, 0.75);
      g.add(a, b);
      return {
        g,
        chao: -1.5,
        larg: 4.7,
        alt: 3.1,
        meio: -0.12,
        giros: [
          [a, 0.4, 0],
          [b, 0.5, 2.2]
        ]
      };
    },
    celulares(ap, el) {
      const g = new THREE.Group(),
        [um, dois] = el.querySelectorAll('img');
      const a = placa(imagem(um), 1.5, 2.66, 0.055, 0.12, 0.22, 'celular', materiais),
        b = placa(imagem(dois), 1.5, 2.66, 0.055, 0.12, 0.22, 'celular', materiais);
      a.position.set(-1.0, 0.1, 0.15);
      b.position.set(1.0, -0.06, -0.15);
      g.add(a, b);
      return {
        g,
        chao: -1.62,
        larg: 4,
        alt: 3.2,
        meio: -0.1,
        giros: [
          [a, 0.5, 0],
          [b, 0.5, 1.4]
        ]
      };
    }
  };

  // Sombra macia no chão
  const mancha = document.createElement('canvas');
  mancha.width = mancha.height = 128;
  const pincel = mancha.getContext('2d'),
    degrade = pincel.createRadialGradient(64, 64, 0, 64, 64, 64);
  [
    [0, 0.5],
    [0.35, 0.32],
    [0.7, 0.08],
    [1, 0]
  ].forEach(([p, f]) => degrade.addColorStop(p, `rgba(2,5,16,${f})`));
  pincel.fillStyle = degrade;
  pincel.fillRect(0, 0, 128, 128);
  const sombra = new THREE.MeshBasicMaterial({
    map: new THREE.CanvasTexture(mancha),
    transparent: true,
    depthWrite: false
  });

  function preparar(el, i) {
    if (direto) materiais = criarDesenhista();
    const ap = {
      el,
      fase: i * 0.9,
      perto: false,
      telas: null,
      manual: el.dataset.manual !== undefined,
      escolhida: +el.dataset.tela || 0,
      mostrada3d: +el.dataset.tela || 0,
      volta: null,
      extra: 0,
      forca: +el.dataset.giro || 1
    };
    Object.assign(ap, montar[el.dataset.aparelho](ap, el));
    ap.renderer = materiais.renderer;
    ap.cena = new THREE.Scene();
    const chao = new THREE.Mesh(new THREE.PlaneGeometry(ap.larg * 1.08, 2.6), sombra);
    chao.rotation.x = -Math.PI / 2;
    chao.position.set(0, ap.chao, 0.1);
    chao.renderOrder = -1;
    ap.cena.add(chao, ap.g);
    ap.camera = new THREE.PerspectiveCamera(26, 1, 1, 60);
    ap.canvas = direto ? ap.renderer.domElement : document.createElement('canvas');
    ap.canvas.setAttribute('aria-hidden', 'true');
    ap.tinta = direto ? null : ap.canvas.getContext('2d');
    ap.legenda = el.parentElement.querySelector('[data-legenda]');
    el.append(ap.canvas);
    return ap;
  }

  /* ---------- Tamanho ---------- */
  function medir() {
    let L = 1,
      A = 1;
    lista.forEach((ap) => {
      const l = Math.max(1, Math.round(ap.el.clientWidth * niveis[nivel])),
        a = Math.max(1, Math.round(ap.el.clientHeight * niveis[nivel]));
      if (direto) {
        // longe da vista, a tela fica mínima para não ocupar a memória do celular
        const [w, h] = ap.perto ? [l, a] : [2, 2];
        if (ap.canvas.width !== w || ap.canvas.height !== h) ap.renderer.setSize(w, h, false);
      } else if (ap.canvas.width !== l || ap.canvas.height !== a) {
        ap.canvas.width = l;
        ap.canvas.height = a;
      }
      const c = ap.camera,
        meia = Math.tan((c.fov * Math.PI) / 360);
      c.aspect = l / a;
      const perto = +ap.el.dataset.perto || 1; // quem gira menos pode ficar maior no quadro
      const d = Math.max(ap.alt / 2 / meia, ap.larg / 2 / (meia * c.aspect)) * perto + 0.6;
      c.position.set(0, ap.meio + d * 0.1, d); // um pouco de cima, para ver a espessura
      c.lookAt(0, ap.meio, 0);
      c.near = Math.max(1, d - 4);
      c.far = d + 7; // justo em volta do aparelho: mais precisão para separar a tela do corpo
      c.updateProjectionMatrix();
      L = Math.max(L, l);
      A = Math.max(A, a);
    });
    if (!direto) {
      const { renderer } = materiais,
        t = renderer.getSize(new THREE.Vector2());
      if (t.x !== L || t.y !== A) renderer.setSize(L, A, false);
    }
    lista.forEach((ap) => {
      if (ap.perto) desenhar(ap);
    });
  }

  /* ---------- Montagem: na primeira vez que aparece, o aparelho chega em peças que se encaixam ---------- */
  const MONTA = 0.6; // segundos
  function separarPecas(ap) {
    ap.pecas = [];
    ap.giros.forEach(([o]) =>
      o.traverse((m) => {
        if (!m.isMesh) return;
        const { x, y } = m.position,
          n = ap.pecas.length;
        // tela para a frente, corpo para trás, e as peças pequenas para o lado em que já estão
        ap.pecas.push({
          m,
          casa: m.position.clone(),
          longe: new THREE.Vector3(x * 0.55, y * 0.5, m.material.map ? 1 : -0.7),
          atraso: Math.min(0.3, n * 0.05)
        });
      })
    );
  }
  function encaixar(ap) {
    const p = parado() ? 1 : Math.min(1, (tempo - ap.monta) / MONTA); // pausado: já aparece montado
    ap.pecas.forEach(({ m, casa, longe, atraso }) => {
      const k = Math.min(1, Math.max(0, (p - atraso) / (1 - atraso)));
      m.position.copy(casa).addScaledVector(longe, Math.pow(1 - k, 3));
    });
    ap.g.scale.setScalar(0.8 + 0.2 * (1 - Math.pow(1 - p, 3)));
    ap.abre = -0.7 * Math.pow(1 - p, 3);
    if (p === 1) {
      ap.monta = null;
      ap.abre = 0;
    }
  }
  palcos.forEach((el) =>
    el.addEventListener('calbar:montar', () => {
      const ap = lista.find((x) => x.el === el);
      if (!ap || !el.classList.contains('is-3d') || parado()) return; // ainda carregando: aparece direto, sem demora
      if (!ap.pecas) separarPecas(ap);
      ap.monta = tempo;
      if (ap.perto) desenhar(ap);
    })
  );

  /* ---------- Movimento ---------- */
  const VOLTA = 11,
    TELA = 6,
    DISSOLVE = 0.9,
    GIRO = 0.95; // segundos: ida e volta, tempo de cada tela, passagem entre elas, giro completo
  let tempo = 0,
    antes = 0,
    pedido = 0,
    soma = 0,
    quadros = 0,
    mediaAntes = 0,
    ajustando = true;
  function desenhar(ap) {
    ap.antes && ap.antes();
    if (ap.monta !== null && ap.monta !== undefined) encaixar(ap);
    // Troca de tela nas visitas: o aparelho dá uma volta e a tela nova já aparece quando ele chega de frente
    if (ap.volta) {
      const p = parado() ? 1 : Math.min(1, (tempo - ap.volta.em) / GIRO),
        k = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      ap.extra = ap.volta.de + (ap.volta.para - ap.volta.de) * k;
      ap.g.position.z = -1.5 * Math.sin(p * Math.PI);
      if (Math.cos(ap.extra) < 0 || p === 1) ap.mostrada3d = ap.escolhida;
      if (p === 1) {
        ap.volta = null;
        ap.extra = 0;
      }
    }
    ap.giros.forEach(([o, forca, atraso]) => {
      o.rotation.y =
        Math.sin((tempo * Math.PI * 2) / VOLTA + ap.fase + atraso) * forca * ap.forca + ap.extra + (ap.abre || 0);
    });
    if (ap.telas && ap.telas.length > 1) {
      const n = ap.telas.length,
        volta = tempo / TELA,
        atual = ap.manual ? ap.mostrada3d : Math.floor(volta) % n;
      const resto = ap.manual ? DISSOLVE : (volta % 1) * TELA;
      const entra = Math.min(1, resto / DISSOLVE),
        anterior = (atual + n - 1) % n,
        abrindo = !ap.manual && tempo < TELA;
      ap.telas.forEach((m, i) => {
        m.visible = i === atual || (i === anterior && entra < 1 && !abrindo);
        m.renderOrder = i === atual ? 2 : 1;
        m.material.opacity = i === atual && !abrindo ? entra : 1;
      });
      if (ap.legenda && ap.mostrada !== atual) {
        ap.mostrada = atual;
        ap.legenda.textContent = ap.el.querySelectorAll('img')[atual].dataset.nome;
      }
    }
    const { renderer } = ap;
    if (direto) {
      renderer.render(ap.cena, ap.camera);
      return;
    }
    const { width: l, height: a } = ap.canvas,
      topo = renderer.domElement.height - a;
    renderer.setViewport(0, topo, l, a);
    renderer.setScissor(0, topo, l, a);
    renderer.render(ap.cena, ap.camera);
    ap.tinta.clearRect(0, 0, l, a);
    ap.tinta.drawImage(renderer.domElement, 0, 0, l, a, 0, 0, l, a);
  }
  // data-manual: a página escolhe a tela, avisando pelo evento calbar:tela
  const ouvirEscolha = (ap) =>
    ap.manual &&
    ap.el.addEventListener('calbar:tela', (e) => {
      if (e.detail === ap.escolhida) return;
      const lado = e.detail > ap.escolhida ? -1 : 1;
      ap.escolhida = e.detail;
      if (parado() || !ap.perto) {
        ap.mostrada3d = e.detail;
        if (ap.perto) desenhar(ap);
        return;
      }
      // já está girando: termina a volta com a tela mais nova, sem girar de novo
      if (!ap.volta) ap.volta = { de: 0, para: lado * Math.PI * 2, em: tempo };
      else if (Math.cos(ap.extra) > 0 && ap.mostrada3d !== e.detail && Math.abs(ap.extra) > Math.PI)
        ap.volta = { de: ap.extra, para: ap.volta.para + Math.sign(ap.volta.para) * Math.PI * 2, em: tempo };
    });
  const parado = () => raiz.classList.contains('sem-movimento');
  function quadro(ms) {
    pedido = 0;
    const d = antes ? ms - antes : 0;
    antes = ms;
    tempo += Math.min(d, 50) / 1000;
    lista.forEach((ap) => {
      if (ap.perto && ap.el.dataset.apagado === undefined) desenhar(ap);
    });
    // aparelho lento (menos de 27 quadros por segundo): desce a nitidez um nível. Se não render mais, volta e fica
    if (ajustando && d && d < 250) {
      soma += d;
      if (++quadros === 60) {
        const media = soma / 60;
        if (mediaAntes && media > mediaAntes * 0.9) {
          nivel--;
          ajustando = false;
          medir();
        } else if (media > 37 && nivel < niveis.length - 1) {
          mediaAntes = media;
          nivel++;
          medir();
        } else mediaAntes = 0;
        soma = quadros = 0;
      }
    }
    acordar();
  }
  function acordar() {
    if (pedido) return;
    if (parado() || document.hidden || !lista.some((ap) => ap.perto)) {
      antes = 0;
      return;
    }
    pedido = requestAnimationFrame(quadro);
  }

  const olheiro = new IntersectionObserver(
    (l) => {
      l.forEach((e) => {
        const ap = lista.find((x) => x.el === e.target);
        if (!ap) return;
        ap.perto = e.isIntersecting;
        if (ap.perto && !direto) desenhar(ap);
      });
      if (direto) medir(); // acerta o tamanho de quem chegou e de quem saiu, e desenha
      acordar();
    },
    { rootMargin: direto ? '35% 0px' : '10% 0px' }
  );
  const espera = (img) =>
    img.complete && img.naturalWidth
      ? Promise.resolve()
      : new Promise((ok, nao) => {
          img.addEventListener('load', ok, { once: true });
          img.addEventListener('error', nao, { once: true });
        });
  function mostrar(ap) {
    ouvirEscolha(ap);
    const imgs = ap.capa ? [ap.capa] : [...ap.el.querySelectorAll('img')];
    Promise.all(imgs.map(espera))
      .then(() => {
        if (!raiz.classList.contains('tem-aparelhos') || !lista.includes(ap)) return;
        if (direto) {
          ap.perto = true;
          medir();
        } else desenhar(ap);
        ap.el.classList.add('is-3d');
        olheiro.observe(ap.el);
      })
      .catch(() => ap.canvas.remove()); // imagem que falhou: fica a versão simples deste projeto
  }
  if (direto) {
    // Monta um aparelho por vez, quando está chegando. O navegador do celular aceita poucos desenhistas ao mesmo tempo:
    // com mais de três, encerra os que já ficaram longe, e eles são montados de novo se a pessoa voltar
    const chegada = new IntersectionObserver(
      (l) => {
        if (!raiz.classList.contains('tem-aparelhos')) return;
        l.forEach((e) => {
          const ap = lista.find((x) => x.el === e.target);
          if (!ap && e.isIntersecting)
            try {
              const novo = preparar(e.target, palcos.indexOf(e.target));
              lista.push(novo);
              mostrar(novo);
            } catch {
              perdeu();
            }
          if (ap) ap.longe = !e.isIntersecting;
        });
        lista
          .filter((ap) => ap.longe && !ap.manual)
          .slice(0, Math.max(0, lista.length - 3))
          .forEach(encerrar);
      },
      { rootMargin: '120% 0px' }
    );
    function encerrar(ap) {
      lista.splice(lista.indexOf(ap), 1);
      olheiro.unobserve(ap.el);
      ap.el.classList.remove('is-3d');
      ap.canvas.remove();
      sombra.map.dispose();
      sombra.dispose(); // a sombra é de todos: quem fica a envia de novo à placa
      ap.g.traverse((m) => m.material?.map?.dispose?.()); // o vídeo da página seguraria o desenhista encerrado
      soltar(ap.renderer);
    }
    palcos.forEach((p) => chegada.observe(p));
  } else {
    palcos.forEach((el, i) => lista.push(preparar(el, i)));
    medir();
    lista.forEach(mostrar);
  }
  const regua = new ResizeObserver(medir);
  palcos.forEach((p) => regua.observe(p));
  addEventListener('resize', medir);
  document.addEventListener('visibilitychange', acordar);
  document.addEventListener('calbar:movimento', () => {
    lista.forEach((ap) => {
      if (ap.perto) desenhar(ap);
    });
    acordar();
  });
}
