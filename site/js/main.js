/* CalbarTech: comportamento comum do site (menu, idioma, checagem do 3D, vídeo e botão de pausar) */
(function () {
  'use strict';

  const root = document.documentElement;
  root.classList.add('js');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasIO = 'IntersectionObserver' in window;
  const desktop = window.matchMedia('(min-width: 1100px)'); // a partir daqui o menu cabe todo no topo

  /* ---------- 3D: só em aparelho que aguenta e para quem não pediu menos movimento nem economia de dados ---------- */
  // Usado por home.js e projeto.js. Sem placa de vídeo, o navegador desenha o 3D pelo processador e a página trava:
  // nesse caso ficam as imagens paradas.
  window.calbarTem3D = function () {
    if (reduceMotion || (navigator.connection && navigator.connection.saveData)) return false;
    try {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return false;
      const info = gl.getExtension('WEBGL_debug_renderer_info');
      const placa = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
      const solta = gl.getExtension('WEBGL_lose_context');
      if (solta) solta.loseContext(); // era só um teste: devolve a vaga ao navegador
      return !/swiftshader|llvmpipe|softpipe|basic render/i.test(placa);
    } catch {
      return false;
    }
  };

  /* ---------- Menu do celular (ícone de três linhas) ---------- */
  const toggle = document.querySelector('.menu-toggle');
  const nav = document.getElementById('menu');
  if (toggle && nav) {
    const setMenu = function (open) {
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? toggle.dataset.labelClose : toggle.dataset.labelOpen);
      nav.classList.toggle('is-open', open);
      // com o menu aberto, o teclado e o leitor de tela não alcançam a página de trás
      document.querySelectorAll('body > :not(.header, script)').forEach((e) => {
        e.inert = open;
      });
    };
    toggle.addEventListener('click', () => {
      setMenu(toggle.getAttribute('aria-expanded') !== 'true');
    });
    nav.addEventListener('click', (e) => {
      if (e.target.closest('a')) setMenu(false);
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) {
        setMenu(false);
        toggle.focus();
      }
    });
    // O menu vem antes do botão no HTML: do botão, o Tab entra no primeiro item
    toggle.addEventListener('keydown', (e) => {
      if (e.key !== 'Tab' || e.shiftKey || !nav.classList.contains('is-open')) return;
      e.preventDefault();
      nav.querySelector('a').focus();
    });
    if (desktop.addEventListener)
      desktop.addEventListener('change', () => {
        setMenu(false);
      });
  }

  /* ---------- Submenu "Portfólio" ---------- */
  // Computador: abre ao passar o mouse ou clicar. Celular: já vem aberto, recuado na lista.
  const subToggle = document.querySelector('.nav__sub-toggle');
  const subItem = subToggle && subToggle.closest('.nav__has-sub');
  if (subToggle && subItem) {
    const setSub = function (open) {
      subToggle.setAttribute('aria-expanded', String(open));
    };
    const resetSub = function () {
      setSub(!desktop.matches);
    };
    resetSub();
    if (desktop.addEventListener) desktop.addEventListener('change', resetSub);

    subToggle.addEventListener('click', (e) => {
      // Com mouse no computador o menu já abriu ao passar por cima: o clique só garante aberto.
      if (desktop.matches && e.detail > 0) setSub(true);
      else setSub(subToggle.getAttribute('aria-expanded') !== 'true');
    });
    subItem.addEventListener('mouseenter', () => {
      if (desktop.matches) setSub(true);
    });
    subItem.addEventListener('mouseleave', () => {
      if (desktop.matches) setSub(false);
    });
    // Fecha ao clicar fora ou ao sair com o Tab (só no computador)
    document.addEventListener('click', (e) => {
      if (desktop.matches && !subItem.contains(e.target)) setSub(false);
    });
    subItem.addEventListener('focusout', (e) => {
      if (desktop.matches && !subItem.contains(e.relatedTarget)) setSub(false);
    });
    subItem.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && desktop.matches && subToggle.getAttribute('aria-expanded') === 'true') {
        e.stopPropagation();
        setSub(false);
        subToggle.focus();
      }
    });
  }

  /* ---------- Seção atual: destaca o menu e ajusta o seletor PT | EN ---------- */
  const langLinks = document.querySelectorAll('[data-lang-link]');
  const navLinks = document.querySelectorAll('.nav a[href^="#"]');
  const sections = document.querySelectorAll('main section[id]');

  langLinks.forEach((a) => {
    a.dataset.base = a.getAttribute('href').split('#')[0];
  });

  // Item do menu de cada seção. Portfólio acende o botão do submenu; seção sem item mantém aceso o anterior.
  function itemDoMenu(id) {
    if (id === 'portfolio') return subToggle;
    return Array.from(navLinks).find((a) => {
      return a.getAttribute('href') === `#${id}`;
    });
  }

  function setCurrent(id) {
    const ids = Array.from(sections, (s) => s.id);
    let item;
    for (let i = ids.indexOf(id); i >= 0 && !item; i--) item = itemDoMenu(ids[i]);
    navLinks.forEach((a) => {
      a.classList.toggle('is-active', a === item);
    });
    if (subToggle) subToggle.classList.toggle('is-active', subToggle === item);
    langLinks.forEach((a) => {
      a.setAttribute('href', a.dataset.base + (id && id !== 'inicio' ? `#${id}` : ''));
    });
  }
  // A seção atual é a última cujo topo já passou de 40% da altura da tela.
  function currentSection() {
    let id = 'inicio';
    const line = window.innerHeight * 0.4;
    sections.forEach((s) => {
      if (s.getBoundingClientRect().top <= line) id = s.id;
    });
    return id;
  }

  let ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      setCurrent(currentSection());
      ticking = false;
    });
  }

  if (sections.length) {
    setCurrent(currentSection());
    window.addEventListener('scroll', onScroll, { passive: true });
    // Garante a seção certa no momento do clique em PT | EN.
    langLinks.forEach((a) => {
      a.addEventListener('click', () => {
        setCurrent(currentSection());
      });
    });
  }

  /* ---------- Vídeo do Control Key: só carrega e toca quando aparece na tela ---------- */
  const video = document.querySelector('[data-autoplay-video]');
  let parado = false,
    naTela = false; // parado: a pessoa apertou "Pausar movimento"
  function tocar() {
    video.play().catch((e) => {
      if (e.name === 'NotAllowedError') video.controls = true; // o aparelho não deixa tocar sozinho: mostra o botão de play
    });
  }
  if (video && (reduceMotion || !hasIO)) video.controls = true;
  else if (video) {
    new IntersectionObserver(
      (l) => {
        naTela = l[l.length - 1].isIntersecting;
        if (naTela && !parado) tocar();
        else video.pause();
      },
      { threshold: 0.25 }
    ).observe(video);
  }

  /* ---------- Botões "Pausar movimento": abertura, vídeo, aparelhos 3D e agentes ---------- */
  const pausas = document.querySelectorAll('[data-pausa]');
  if (!reduceMotion) {
    pausas.forEach((pausa) => {
      pausa.hidden = false;
      pausa.addEventListener('click', () => {
        parado = !parado;
        if (video && parado) video.pause();
        else if (video && naTela) tocar();
        root.classList.toggle('sem-movimento', parado);
        document.dispatchEvent(new Event('calbar:movimento'));
        pausas.forEach((b) => {
          b.textContent = parado ? b.dataset.continuar : b.dataset.pausar;
        });
      });
    });
  }
})();
