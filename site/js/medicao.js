/* CalbarTech: Google Analytics (GA4), que só carrega depois que a pessoa aceita os cookies */
(function () {
  'use strict';

  const ID = document.currentScript.dataset.ga4; // vem de ferramentas/dados.py
  const CHAVE = 'cookies-analytics'; // guarda a escolha neste navegador: 'sim' ou 'nao'
  // Nomes de classe sem "cookies": bloqueadores, como o do Brave, escondem os que têm
  const aviso = document.querySelector('.medicao');
  const abrir = document.querySelector('.footer__escolha');

  // Navegação privada pode bloquear o armazenamento: aí a escolha vale só para a página aberta
  function ler() {
    try {
      return localStorage.getItem(CHAVE);
    } catch {
      return null;
    }
  }
  function guardar(escolha) {
    try {
      localStorage.setItem(CHAVE, escolha);
    } catch {
      /* segue sem guardar */
    }
  }

  function ligar() {
    window[`ga-disable-${ID}`] = false;
    if (window.gtag) return; // a tag já está na página
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () {
      window.dataLayer.push(arguments);
    };
    window.gtag('js', new Date());
    // Só contagem de visitas: nada de publicidade
    window.gtag('config', ID, { allow_google_signals: false, allow_ad_personalization_signals: false });
    const tag = document.createElement('script');
    tag.async = true;
    tag.src = `https://www.googletagmanager.com/gtag/js?id=${ID}`;
    document.head.append(tag);
  }

  // Quem recusa ou muda de ideia: para a medição e apaga os cookies do Analytics
  function desligar() {
    window[`ga-disable-${ID}`] = true;
    document.cookie.split('; ').forEach((c) => {
      const nome = c.split('=')[0];
      if (!/^_ga(_|$)/.test(nome)) return;
      ['', `; domain=${location.hostname}`].forEach((dominio) => {
        document.cookie = `${nome}=; max-age=0; path=/${dominio}`;
      });
    });
  }

  aviso.addEventListener('click', (e) => {
    const botao = e.target.closest('button');
    if (!botao) return;
    const escolha = botao.value;
    guardar(escolha);
    if (escolha === 'sim') ligar();
    else desligar();
    aviso.hidden = true;
    abrir.focus({ preventScroll: true });
  });

  abrir.addEventListener('click', () => {
    aviso.hidden = false;
    aviso.focus();
  });

  const escolha = ler();
  if (escolha === 'sim') ligar();
  else if (escolha !== 'nao') {
    // Espera a pessoa começar a rolar, para não cobrir a abertura; página curta mostra na hora
    const mostrar = function () {
      if (window.scrollY < 200 && document.documentElement.scrollHeight > window.innerHeight + 400) return;
      window.removeEventListener('scroll', mostrar);
      if (ler() === null) aviso.hidden = false;
    };
    window.addEventListener('scroll', mostrar, { passive: true });
    mostrar();
  }
})();
