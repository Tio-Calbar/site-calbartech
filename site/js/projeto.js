/* CalbarTech: páginas de projeto (aparelhos em 3D, visita por passos, tela ampliada, títulos e números) */
(function () {
  'use strict';
  const raiz = document.documentElement;
  const calmo = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const aparelhos = document.querySelectorAll('[data-aparelho]');

  /* ---------- Celular: baixa as telas em 1280 px (o 3D já as usava nesse tamanho) ---------- */
  if (window.innerWidth < 960) {
    document.querySelectorAll('img[data-menor]').forEach((i) => {
      i.dataset.grande = i.src;
      i.src = i.src.replace('.webp', '-m.webp');
    });
  }

  /* ---------- 3D: só em aparelho que aguenta e para quem não pediu menos movimento ---------- */
  if (aparelhos.length && window.calbarTem3D()) {
    raiz.classList.add('tem-aparelhos');
    const s = document.createElement('script');
    s.src = document.querySelector('script[src*="js/projeto.js"]').getAttribute('src').replace('projeto.js', 'cena.js');
    s.onerror = function () {
      raiz.classList.remove('tem-aparelhos');
    };
    document.body.appendChild(s);
  }

  /* ---------- Visita: o passo que está à vista escolhe a tela do aparelho ---------- */
  const lupa = document.querySelector('[data-lupa]');
  document.querySelectorAll('[data-visita]').forEach((v) => {
    const palco = v.querySelector('[data-manual]'),
      telas = palco.querySelectorAll('img'),
      passos = v.querySelectorAll('.visita__passo');
    let atual = 0,
      pedido = false;
    function mostrar(i) {
      if (i === atual) return;
      atual = i;
      passos.forEach((p, k) => {
        p.classList.toggle('is-ativo', k === i);
      });
      telas.forEach((t, k) => {
        t.classList.toggle('is-atual', k === i);
      });
      palco.dataset.tela = i;
      palco.dispatchEvent(new CustomEvent('calbar:tela', { detail: i }));
    }
    function conferir() {
      pedido = false;
      // no celular o aparelho fica preso em cima: a linha de leitura desce
      const linha = innerHeight * (innerWidth < 960 ? 0.74 : 0.52);
      let melhor = 0,
        menor = Infinity;
      passos.forEach((p, k) => {
        const r = p.getBoundingClientRect(),
          d = Math.abs((r.top + r.bottom) / 2 - linha);
        if (d < menor) {
          menor = d;
          melhor = k;
        }
      });
      mostrar(melhor);
    }
    function pedir() {
      if (!pedido) {
        pedido = true;
        requestAnimationFrame(conferir);
      }
    }
    window.addEventListener('scroll', pedir, { passive: true });
    window.addEventListener('resize', pedir);
    conferir();
    v.querySelectorAll('[data-ampliar]').forEach((b) => {
      b.addEventListener('click', () => {
        const t = telas[+b.dataset.ampliar];
        if (!lupa || !lupa.showModal) {
          window.open(t.dataset.grande || t.src, '_blank', 'noopener');
          return;
        }
        const img = lupa.querySelector('img') || lupa.insertBefore(document.createElement('img'), lupa.firstChild);
        img.src = t.dataset.grande || t.src;
        img.alt = t.alt;
        lupa.showModal();
      });
    });
  });
  if (lupa) {
    lupa.addEventListener('click', (e) => {
      if (e.target === lupa || e.target.closest('[data-lupa-fechar]')) lupa.close();
    });
  }

  /* ---------- Títulos que sobem de trás de uma linha e números que rolam até o valor ---------- */
  if (!calmo && 'IntersectionObserver' in window) {
    const titulos = document.querySelectorAll('.pj h2.h2, .pj-fala h2'),
      numeros = document.querySelectorAll('.fatos b');
    titulos.forEach((h) => {
      let n = 0;
      h.innerHTML = h.textContent
        .trim()
        .split(/\s+/)
        .map((p) => {
          const s = document.createElement('span');
          s.textContent = p;
          return `<span class="sobe" style="--n:${n++}">${s.outerHTML}</span>`;
        })
        .join(' ');
      h.classList.add('por-palavra');
    });
    const rolar = function (b) {
      const no = b.firstChild,
        m = no && no.nodeValue && no.nodeValue.match(/\d+/);
      let t0 = 0;
      if (!m || +m[0] < 2) return;
      const antes = no.nodeValue.slice(0, m.index),
        depois = no.nodeValue.slice(m.index + m[0].length),
        fim = +m[0];
      requestAnimationFrame(function passo(t) {
        t0 = t0 || t;
        let k = Math.min(1, (t - t0) / 1100);
        k = 1 - Math.pow(1 - k, 4);
        no.nodeValue = antes + Math.round(fim * k) + depois;
        if (k < 1) requestAnimationFrame(passo);
      });
    };
    const olho = new IntersectionObserver(
      (l) => {
        l.forEach((e) => {
          if (!e.isIntersecting) return;
          olho.unobserve(e.target);
          if (e.target.tagName === 'B') rolar(e.target);
          else e.target.classList.add('chegou');
        });
      },
      { rootMargin: '0px 0px -12% 0px' }
    );
    titulos.forEach((h) => {
      olho.observe(h);
    });
    numeros.forEach((b) => {
      olho.observe(b);
    });
  }
})();
