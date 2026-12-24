/* CalbarTech: página inicial (carrega a abertura 3D e cuida do formulário de contato) */
(function () {
  'use strict';

  /* ---------- Viagem 3D da abertura ---------- */
  const raiz = document.documentElement;
  const viagem = document.querySelector('[data-viagem]');
  if (viagem && innerHeight >= 320 && window.calbarTem3D()) {
    raiz.classList.add('tem-viagem', 'tem-aparelhos');
    if (viagem.getBoundingClientRect().bottom > innerHeight * 0.4) raiz.classList.add('na-viagem');
    const s = document.createElement('script');
    s.src =
      viagem.querySelector('[data-cena]').dataset.cena.replace('assets/cena/', 'js/cena.js') +
      new URL(document.querySelector('script[src*="js/home.js"]').src).search; // mesma versão da página
    s.onerror = function () {
      raiz.classList.remove('tem-viagem', 'na-viagem', 'tem-aparelhos');
    };
    // primeiro a imagem da abertura, depois o 3D: em internet lenta a página aparece bem antes
    const capa = viagem.querySelector('picture img');
    const chamar = function () {
      if (!s.parentNode) document.body.appendChild(s);
    };
    if (!capa || capa.complete) chamar();
    else {
      capa.addEventListener('load', chamar, { once: true });
      capa.addEventListener('error', chamar, { once: true });
    }
    viagem.querySelector('[data-pular]').addEventListener('click', (e) => {
      e.preventDefault();
      document.getElementById('portfolio').scrollIntoView({ behavior: 'instant' });
      history.replaceState(null, '', '#portfolio');
    });
    new IntersectionObserver(
      (l) => {
        raiz.classList.toggle('na-viagem', raiz.classList.contains('tem-viagem') && l[l.length - 1].isIntersecting);
      },
      { rootMargin: '0px 0px -60% 0px' }
    ).observe(viagem);
  }

  /* ---------- Botão flutuante do WhatsApp: some enquanto a abertura está à vista, com ou sem 3D ---------- */
  if (viagem) {
    raiz.classList.toggle('na-capa', viagem.getBoundingClientRect().bottom > innerHeight * 0.4);
    new IntersectionObserver(
      (l) => {
        raiz.classList.toggle('na-capa', l[l.length - 1].isIntersecting);
      },
      { rootMargin: '0px 0px -60% 0px' }
    ).observe(viagem);
  }

  /* ---------- Formulário ---------- */
  const form = document.getElementById('form-contato');
  if (!form) return;
  // Links "Quero algo assim": já deixam o assunto e a primeira frase prontos
  document.querySelectorAll('[data-assunto]').forEach((a) => {
    a.addEventListener('click', () => {
      form.elements.assunto.selectedIndex = +a.dataset.assunto;
      const m = form.elements.mensagem;
      if (!m.value.trim() || m.value === m.dataset.sugestao) m.value = m.dataset.sugestao = a.dataset.frase || ''; // nunca apaga o que a pessoa escreveu
    });
  });
  const en = document.documentElement.lang === 'en';
  const T = en
    ? {
        nome: 'Please tell me your name.',
        email: 'Check the email: something is missing, like name@company.com.',
        msg: 'Tell me a little about what you need.',
        enviando: 'Sending…',
        enviar: 'Send message',
        ok: 'Message sent. I will reply to your email soon.',
        demora: 'Still sending. It is taking longer than usual.',
        duvida: 'I got no confirmation. Your message may have arrived, but to be sure, ',
        falha: 'Your message was not sent. Try again, or ',
        zap: 'send it on WhatsApp',
        previa: 'This is a preview: sending will be turned on when the site goes live.'
      }
    : {
        nome: 'Escreva o seu nome.',
        email: 'Confira o e-mail: falta alguma parte, como nome@empresa.com.',
        msg: 'Conte um pouco do que você precisa.',
        enviando: 'Enviando…',
        enviar: 'Enviar mensagem',
        ok: 'Mensagem enviada. Respondo em breve no seu e-mail.',
        demora: 'Ainda enviando. Está demorando mais que o normal.',
        duvida: 'Não recebi a confirmação. A mensagem pode ter chegado, mas, para garantir, ',
        falha: 'A mensagem não foi enviada. Tente de novo ou ',
        zap: 'mande pelo WhatsApp',
        previa: 'Esta é uma prévia: o envio será ligado quando o site for ao ar.'
      };
  const ZAP = `${document.querySelector('a[href^="https://wa.me/"]').href.split('?')[0]}?text=`; // o número fica só em ferramentas/dados.py
  const aviso = form.querySelector('.form__aviso');
  const botao = form.querySelector('button[type="submit"]');
  const c = { nome: form.elements.nome, email: form.elements.email, msg: form.elements.mensagem };
  form.noValidate = true;

  function conferir(k) {
    const campo = c[k],
      v = campo.value.trim();
    const ok = k === 'email' ? /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) : v.length > 1;
    const e = document.getElementById(`e-${k}`);
    campo.setAttribute('aria-invalid', String(!ok));
    e.textContent = ok ? '' : T[k];
    e.hidden = ok;
    return ok;
  }
  Object.keys(c).forEach((k) => {
    c[k].addEventListener('input', () => {
      if (c[k].getAttribute('aria-invalid') === 'true') conferir(k);
    });
  });
  function avisar(texto, zap, certo) {
    aviso.classList.toggle('is-certo', !!certo);
    aviso.textContent = texto;
    if (zap) {
      const a = document.createElement('a');
      a.href = ZAP + encodeURIComponent(`${c.nome.value.trim()}: ${c.msg.value.trim()}`);
      a.target = '_blank';
      a.rel = 'noopener';
      a.textContent = T.zap;
      aviso.append(a, '.');
    }
    aviso.hidden = false;
  }

  form.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const ruins = Object.keys(c).filter((k) => {
      return !conferir(k);
    });
    if (ruins.length) {
      c[ruins[0]].focus();
      return;
    }
    if (form.dataset.previa !== undefined) {
      avisar(T.previa);
      return;
    }
    const dados = {};
    new FormData(form).forEach((v, k) => {
      if (k !== 'redirect') dados[k] = String(v).trim();
    });
    if (dados.botcheck) {
      avisar(T.ok, false, true);
      return;
    } // robô: finge que enviou
    botao.disabled = true;
    botao.textContent = T.enviando;
    aviso.hidden = true;
    const corta = new AbortController();
    const inicio = Date.now();
    let recusou = false;
    const demora = setTimeout(() => {
      avisar(T.demora);
    }, 5000);
    const limite = setTimeout(() => {
      corta.abort();
    }, 30000);
    fetch(form.action, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(dados),
      signal: corta.signal
    })
      .then((r) => {
        return r.json().then((j) => {
          if (!r.ok || String(j.success) !== 'true') {
            recusou = true;
            throw new Error(j.message || r.status);
          }
        });
      })
      .then(() => {
        form.reset();
        avisar(T.ok, false, true);
      })
      .catch(() => {
        avisar(!recusou && Date.now() - inicio > 15000 ? T.duvida : T.falha, true);
      }) // sem resposta depois de muito tempo não quer dizer que falhou
      .finally(() => {
        clearTimeout(demora);
        clearTimeout(limite);
        botao.disabled = false;
        botao.textContent = T.enviar;
      });
  });
})();
