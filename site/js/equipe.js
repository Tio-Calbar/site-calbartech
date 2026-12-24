/* CalbarTech: a equipe que monta a página conforme a rolagem.
   O conteúdo já está todo no HTML. Este arquivo só esconde o que ainda não chegou à tela e o revela com cinco
   agentes, que desenham a caixa, escrevem o texto, pintam o fundo e conferem o resultado.
   Ritmo: rolar mais rápido monta mais rápido. Se a pessoa parar, o que está à vista termina sozinho.
   Com "reduzir movimento" nada disso liga, e qualquer erro mostra a página inteira. */
(function () {
  'use strict';
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const raiz = document.documentElement,
    corpo = document.body;
  const TEXTOS =
    raiz.lang === 'en'
      ? {
          layout: 'Layout',
          texto: 'Copy',
          codigo: 'Code',
          cores: 'Color',
          revisao: 'QA',
          escrevendo: 'typing',
          montando: 'building',
          ajudando: 'helping',
          conferido: 'checked ✓',
          barra: '5 agents building',
          tudo: 'Show all'
        }
      : {
          layout: 'Layout',
          texto: 'Texto',
          codigo: 'Código',
          cores: 'Cores',
          revisao: 'Revisão',
          escrevendo: 'escrevendo',
          montando: 'montando',
          ajudando: 'ajudando',
          conferido: 'conferido ✓',
          barra: '5 agentes montando',
          tudo: 'Mostrar tudo'
        };

  /* ---------- O que é montado, e por quem. Um elemento fica com o primeiro tipo que servir ---------- */
  const TIPOS = [
    { nome: 'painel', dono: 'cores', dura: 420, seletor: '.obra, .fala, .pj-fala' },
    { nome: 'palco', dono: 'layout', dura: 620, caixa: true, seletor: '.obra .palco3d' },
    {
      nome: 'peca',
      dono: 'layout',
      dura: 520,
      caixa: true,
      seletor:
        '.obra__btn, .obra__quero, .oferta__link, .quem__foto, .faq details, .fala__texto ul, .campo, .form__fim, .cartoes img, .versoes img, .planos ul, .planos .btn, .pj-fala__links'
    },
    {
      nome: 'curto',
      dono: 'texto',
      dura: 300,
      escreve: true,
      seletor: '.estado, .obra dt, .trajeto dt, .linha b, .planos__valor, .nota'
    },
    {
      nome: 'texto',
      dono: 'texto',
      dura: 480,
      porLetra: 5,
      escreve: true,
      caixa: true,
      seletor: [
        '.obras > .container > .h2, .lead, .obra h3, .obra__texto > p, .obra dd, .section .h2, .oferta h3, .oferta p, .passos h3, .passos p',
        '.quem__texto > p, .trajeto dd, .fala__texto h2, .fala__texto > p, .cartoes h3, .cartoes p, .versoes h3, .versoes p, .linha h3, .linha p',
        '.escolhas h3, .escolhas p, .tres h3, .tres p, .planos h3, .pj-fala p'
      ].join(', ')
    }
  ];
  const FORA = '.viagem, .pj-topo, .cp-sheet, .desmonte'; // partes com animação própria
  const DO_CODIGO = '.feito, .obra dt, .obra dd:last-of-type, .linha p, .escolhas p'; // textos técnicos ficam com o agente Código
  const GRUPO = '.obra, .oferta > div, .quem, .cartoes article, .planos article, .feito-assim__grade'; // a Revisão confere quando tudo dentro fica pronto
  const TITULO_ACIMA = 'dt + dd, h3 + p, .h2 + p'; // o nome da caixa vai para a direita, para não cobrir o título
  const AGUARDANDO = 0,
    MONTANDO = 1,
    PRONTO = 2;

  const blocos = [];
  document
    .querySelectorAll(
      TIPOS.map((t) => {
        return t.seletor;
      }).join(', ')
    )
    .forEach((el) => {
      const tipo = TIPOS.find((t) => {
        return el.matches(t.seletor);
      });
      const pai = blocos.find((b) => {
        return b.el.contains(el) && b.tipo.nome !== 'painel';
      });
      if (pai || el.closest(FORA)) return;
      blocos.push({
        el,
        tipo,
        estado: AGUARDANDO,
        feito: 0,
        espera: 0,
        agente: null,
        dono: el.matches(DO_CODIGO) ? 'codigo' : tipo.dono,
        dura: Math.min(1250, tipo.dura + (tipo.porLetra || 0) * el.textContent.length),
        painel: blocos.find((b) => {
          return b.tipo.nome === 'painel' && b.el.contains(el);
        }),
        grupo: el.closest(GRUPO)
      });
    });
  if (!blocos.length) return;
  blocos.forEach((b) => {
    b.el.classList.add(b.tipo.nome === 'painel' ? 'eq-pintura' : 'eq-espera');
  });

  /* ---------- Camada com os agentes, e a barra com o botão de mostrar tudo ---------- */
  function criar(tag, classe, dentro) {
    const el = document.createElement(tag);
    el.className = classe;
    dentro.appendChild(el);
    return el;
  }
  corpo.classList.add('tem-equipe');
  const camada = criar('div', 'eq', corpo);
  camada.setAttribute('aria-hidden', 'true');

  // descanso: onde o agente livre espera, em frações da largura e da altura da tela
  const agentes = [
    { id: 'layout', cor: '#7FA6FF', descanso: [0.012, 0.72] },
    { id: 'texto', cor: '#22D3EE', descanso: [0.935, 0.6] },
    { id: 'codigo', cor: '#3BDD8E', descanso: [0.945, 0.69] },
    { id: 'cores', cor: '#FFD166', descanso: [0.93, 0.78] },
    { id: 'revisao', cor: '#FF8A95', descanso: [0.015, 0.84] }
  ];
  const porId = {};
  agentes.forEach((a) => {
    a.no = criar('div', 'eq-agente', camada);
    a.no.style.setProperty('--cor', a.cor);
    a.no.innerHTML = '<div><svg viewBox="0 0 18 20"><path d="M2 1.5 16 9l-6.2 1.7L6.6 17z"/></svg><b></b></div>';
    a.rotulo = a.no.querySelector('b');
    a.tarefas = [];
    porId[a.id] = a;
  });
  const revisao = porId.revisao;

  const barra = criar('div', 'eq-barra is-quieta', corpo);
  barra.textContent = TEXTOS.barra;
  const botao = criar('button', '', barra);
  botao.type = 'button';
  botao.textContent = TEXTOS.tudo;

  /* ---------- Escrever: o que falta fica transparente no lugar certo, então nada pula ---------- */
  function separarLetras(b) {
    const caminho = document.createTreeWalker(b.el, NodeFilter.SHOW_TEXT),
      nos = [];
    while (caminho.nextNode()) if (caminho.currentNode.data.trim()) nos.push(caminho.currentNode);
    b.letras = 0;
    b.trechos = nos.map((no) => {
      const trecho = { no, texto: no.data, inicio: b.letras, escritas: 0, falta: document.createElement('span') };
      trecho.falta.className = 'eq-falta';
      trecho.falta.textContent = no.data;
      no.data = '';
      no.after(trecho.falta);
      b.letras += trecho.texto.length;
      return trecho;
    });
  }
  function escrever(b, parte) {
    const total = Math.round(b.letras * parte);
    b.trechos.forEach((t) => {
      if (!t.no.isConnected) {
        t.falta.classList.remove('eq-falta');
        return;
      } // o tradutor do navegador trocou o texto: mostra o que falta
      const escritas = Math.max(0, Math.min(t.texto.length, total - t.inicio));
      if (escritas === t.escritas) return;
      t.escritas = escritas;
      t.no.data = t.texto.slice(0, escritas);
      t.falta.textContent = t.texto.slice(escritas);
    });
  }
  function juntarLetras(b) {
    b.trechos.forEach((t) => {
      if (!t.no.isConnected) {
        t.falta.classList.remove('eq-falta');
        return;
      }
      t.no.data = t.texto;
      t.falta.remove();
    });
    b.trechos = null;
  }

  /* ---------- Caixa azul em volta do que está sendo montado ---------- */
  function criarCaixa(b) {
    b.caixa = criar('div', `eq-caixa${b.el.matches(TITULO_ACIMA) ? ' is-direita' : ''}`, camada);
    b.caixa.innerHTML = '<span></span><i></i><i></i><i></i><i></i>';
  }
  function desenharCaixa(b, area, aberta) {
    const estilo = b.caixa.style,
      nome = b.caixa.firstChild,
      largura = area.width * aberta,
      altura = area.height * aberta;
    estilo.transform = `translate(${area.x - 5}px,${area.y - 4}px)`;
    estilo.width = `${largura + 10}px`;
    estilo.height = `${altura + 8}px`;
    if (aberta < 1) {
      nome.textContent = `${TEXTOS.layout} ${Math.round(largura)} × ${Math.round(altura)}`;
    } else if (!b.caixa.classList.contains('is-cheia')) {
      b.caixa.classList.add('is-cheia');
      nome.textContent = `${TEXTOS[b.agente.id]} · ${TEXTOS[b.agente.id !== b.dono ? 'ajudando' : b.tipo.escreve ? 'escrevendo' : 'montando']}`;
    }
  }
  function apagarCaixa(b) {
    const caixa = b.caixa;
    caixa.style.opacity = 0;
    setTimeout(() => {
      caixa.remove();
    }, 280);
  }

  /* ---------- Vida de um bloco: distribuir, abrir, avançar e concluir ---------- */
  function distribuir(b, espera) {
    let agente = porId[b.dono];
    if (agente.tarefas.length > 1) {
      // dono ocupado: ajuda quem tiver menos serviço (a Revisão só confere)
      agentes.forEach((a) => {
        if (a !== revisao && a.tarefas.length < agente.tarefas.length) agente = a;
      });
    }
    agente.tarefas.push(b);
    b.agente = agente;
    b.espera = espera;
    b.estado = MONTANDO;
  }
  function abrir(b) {
    b.aberto = true;
    if (b.tipo.escreve) separarLetras(b);
    if (b.tipo.caixa) criarCaixa(b);
    if (b.tipo.nome === 'palco') b.el.dispatchEvent(new CustomEvent('calbar:montar')); // as peças do aparelho 3D se encaixam (src/aparelhos.js)
    b.el.classList.remove('eq-espera');
  }
  // Mostra a parte que já ficou pronta e devolve o ponto em que o agente está trabalhando
  function avancar(b, area, tela) {
    const aberta = 1 - Math.pow(1 - Math.min(1, b.feito / 0.3), 3); // primeiro a caixa se abre
    const parte = Math.max(0, (b.feito - 0.24) / 0.76); // depois entra o conteúdo
    let mao = { x: area.x + area.width * aberta, y: area.y + area.height * aberta };
    if (b.caixa) desenharCaixa(b, area, aberta);
    if (b.tipo.nome === 'painel') {
      b.el.style.setProperty('--eq', `${b.feito * 100}%`);
      mao.x = area.x + area.width * b.feito;
      mao.y = Math.min(Math.max(area.y + 60, tela.topo + tela.altura * 0.6), area.y + area.height - 30);
    } else if (b.tipo.nome === 'peca') {
      b.el.style.clipPath = `inset(-4px ${(1 - parte) * 100}% -4px -4px)`;
      mao.x = area.x + area.width * Math.max(aberta * 0.5, parte);
      mao.y = area.y + area.height * 0.75;
    } else if (b.tipo.escreve) {
      b.pula = !b.pula; // escreve um quadro sim, outro não: metade do trabalho para o celular
      if (!b.pula) escrever(b, b.tipo.caixa ? parte : b.feito);
      if (b.ponta && (parte || !b.tipo.caixa)) mao = b.ponta;
    }
    return mao;
  }
  function concluir(b) {
    b.estado = PRONTO;
    b.el.classList.remove('eq-espera', 'eq-pintura');
    b.el.style.removeProperty('--eq');
    b.el.style.removeProperty('clip-path');
    if (b.trechos) juntarLetras(b);
    if (b.caixa) apagarCaixa(b);
    blocos.splice(blocos.indexOf(b), 1);
    if (!b.agente) return; // passou direto, sem ninguém montar
    b.agente.tarefas.splice(b.agente.tarefas.indexOf(b), 1);
    if (
      b.grupo &&
      !blocos.some((x) => {
        return x.grupo === b.grupo;
      })
    )
      revisao.confere = { el: b.el, ate: performance.now() + 1700 };
  }

  /* ---------- Quadro a quadro: primeiro mede tudo, depois muda a página ---------- */
  let antes = 0,
    topoAntes = scrollY,
    pedido = 0,
    ultimoServico = -Infinity;
  const ouvintes = new AbortController(),
    ALTURA_TOPO = parseInt(getComputedStyle(raiz).getPropertyValue('--header-h'), 10);

  function medir(b, tela) {
    const r = b.el.getBoundingClientRect();
    b.area = { x: r.left, y: r.top + tela.topo, width: r.width, height: r.height, topo: r.top, base: r.bottom };
    if (!b.trechos) return;
    const atual = b.trechos.find((t) => {
      return t.escritas < t.texto.length;
    });
    const linha = atual && atual.falta.getClientRects()[0];
    b.ponta = linha ? { x: linha.left, y: linha.top + linha.height * 0.6 + tela.topo } : null;
  }
  function podeComecar(b, tela) {
    if (b.estado !== AGUARDANDO) return false;
    if (b.painel && b.painel.estado !== PRONTO && b.painel.feito < 0.75) return false; // antes do texto, o fundo
    return b.area.topo <= tela.altura * (b.tipo.nome === 'painel' ? 1 : 0.92);
  }
  function montar(tela) {
    let novos = 0,
      trabalhando = false;
    blocos.forEach((b) => {
      medir(b, tela);
    });
    if (revisao.confere) revisao.confere.area = revisao.confere.el.getBoundingClientRect();

    blocos.slice().forEach((b) => {
      if (b.area.base < ALTURA_TOPO) {
        concluir(b);
        return;
      } // já saiu por cima: entrega pronto
      if (podeComecar(b, tela)) distribuir(b, Math.min(420, 75 * novos++));
      if (b.estado !== MONTANDO) return;
      trabalhando = true;
      b.espera -= tela.passou + tela.rolou * 1.5;
      if (b.espera > 0) return;
      if (!b.aberto) abrir(b);
      let ritmo = tela.passou / b.dura + tela.rolou / (tela.altura * 0.6);
      if (b.area.topo < tela.altura * 0.4) ritmo *= 2.2; // está saindo da área de leitura
      b.feito = Math.min(1, b.feito + ritmo);
      b.mao = avancar(b, b.area, tela);
      if (b.feito === 1) concluir(b);
    });
    return trabalhando;
  }

  // Leva o agente até o serviço dele, ou até a margem da tela. Devolve true enquanto ele se move
  function levar(a, tela) {
    const tarefa = a.tarefas[a.tarefas.length - 1];
    let alvo = tarefa && tarefa.mao,
      nome = TEXTOS[a.id];
    if (a.confere) {
      const area = a.confere.area;
      if (tela.agora > a.confere.ate || (area && area.bottom < ALTURA_TOPO)) a.confere = null;
      else if (area) {
        alvo = { x: area.left + Math.min(area.width, 260) * 0.8, y: area.top + tela.topo + area.height * 0.7 };
        nome += ` · ${TEXTOS.conferido}`;
      }
    }
    const livre = !alvo;
    if (livre) {
      if (!a.espera || a.espera.y < tela.topo + tela.altura * 0.45 || a.espera.y > tela.topo + tela.altura) {
        a.espera = { x: tela.largura * a.descanso[0], y: tela.topo + tela.altura * a.descanso[1] };
      }
      alvo = a.espera;
    } else a.espera = null;

    if (a.x === undefined) {
      a.x = tela.largura / 2;
      a.y = tela.topo + tela.altura * 1.1;
    }
    if (Math.abs(a.y - tela.topo - tela.altura / 2) > tela.altura * 1.2)
      a.y = a.y < tela.topo ? tela.topo - 40 : tela.topo + tela.altura + 40; // ficou longe: entra pela borda
    const passo = 1 - Math.exp(-(tela.passou + tela.rolou * 0.4) / (livre ? 190 : 65));
    a.x += (alvo.x - a.x) * passo;
    a.y += (alvo.y - a.y) * passo;
    a.no.style.transform = `translate3d(${a.x.toFixed(1)}px,${a.y.toFixed(1)}px,0)`;
    a.no.classList.toggle('is-livre', livre);
    a.no.classList.toggle('is-virado', a.x > tela.largura - (nome.length * 7.3 + 42)); // o nome não sai da tela
    if (a.rotulo.textContent !== nome) a.rotulo.textContent = nome;
    return Math.abs(alvo.x - a.x) + Math.abs(alvo.y - a.y) > 0.6;
  }

  function quadro(agora) {
    pedido = 0;
    if (ouvintes.signal.aborted) return;
    const tela = {
      agora,
      topo: scrollY,
      altura: innerHeight,
      largura: raiz.clientWidth,
      passou: antes ? Math.min(50, agora - antes) : 16,
      rolou: Math.min(innerHeight * 0.12, Math.abs(scrollY - topoAntes)) // com limite: um salto pelo menu também mostra a montagem
    };
    topoAntes = tela.topo;
    antes = 0;
    if (raiz.classList.contains('na-viagem') && tela.topo < tela.altura) return; // ainda no começo da abertura

    try {
      if (montar(tela)) ultimoServico = agora;
      const movendo =
        agentes.filter((a) => {
          return levar(a, tela);
        }).length > 0;
      const quieta = agora - ultimoServico > 1200;
      barra.classList.toggle('is-quieta', quieta);
      if (!blocos.length && !revisao.confere && !movendo) encerrar();
      else if (movendo || tela.rolou || revisao.confere || !quieta) {
        antes = agora;
        acordar();
      }
    } catch (erro) {
      mostrarTudo();
      throw erro;
    }
  }
  function acordar() {
    if (!pedido) pedido = requestAnimationFrame(quadro);
  }

  function encerrar() {
    ouvintes.abort();
    tradutor.disconnect();
    barra.remove();
    camada.classList.add('is-saindo');
    setTimeout(() => {
      camada.remove();
      corpo.classList.remove('tem-equipe');
    }, 350);
  }
  function mostrarTudo() {
    if (ouvintes.signal.aborted) return;
    blocos.slice().forEach(concluir);
    encerrar();
  }

  function ouvir(alvo, evento, acao) {
    alvo.addEventListener(evento, acao, { passive: true, signal: ouvintes.signal });
  }
  ouvir(window, 'scroll', acordar);
  ouvir(window, 'resize', acordar);
  ouvir(window, 'beforeprint', mostrarTudo);
  ouvir(botao, 'click', mostrarTudo);
  ouvir(document, 'calbar:movimento', () => {
    if (raiz.classList.contains('sem-movimento')) mostrarTudo();
  });
  // O tradutor do navegador troca os textos da página: ela fica pronta antes disso
  const tradutor = new MutationObserver(() => {
    if (/translated-(ltr|rtl)/.test(raiz.className)) mostrarTudo();
  });
  tradutor.observe(raiz, { attributes: true, attributeFilter: ['class'] });
  // Quem navega pelo teclado nunca para em algo invisível
  ouvir(document, 'focusin', (e) => {
    blocos
      .filter((b) => {
        return b.el.contains(e.target);
      })
      .forEach(concluir);
  });
  acordar();
})();
