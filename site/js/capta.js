/* CalbarTech: página do Captá
   1) a planilha vira sistema conforme a rolagem (etapas clicáveis e painel de números)
   2) quadro de Marketing para experimentar (arrastar, aprovar, calendário)
   3) jogo de um minuto (ranking ao vivo, recorde, som e atalhos)
   Tudo inventado: nenhum dado real de aluno, contato ou equipe. */
(function () {
  'use strict';

  const lang = (document.documentElement.lang || 'pt').slice(0, 2) === 'en' ? 'en' : 'pt';
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const el = (tag, cls, html) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html !== undefined && html !== null) e.innerHTML = html;
    return e;
  };
  const store = {
    get(k) {
      try {
        return window.localStorage.getItem(k);
      } catch {
        return null;
      }
    },
    set(k, v) {
      try {
        window.localStorage.setItem(k, v);
      } catch {
        /* navegador sem armazenamento: tudo bem */
      }
    }
  };
  function ping(node) {
    if (!node) return;
    node.classList.remove('is-ping');
    void node.offsetWidth;
    node.classList.add('is-ping');
  }
  function countTo(node, to, ms, suffix) {
    const from = Number(node.dataset.now !== undefined ? node.dataset.now : node.textContent.replace(/\D/g, '')) || 0;
    node.dataset.now = to;
    if (reduced || from === to) {
      node.textContent = to + (suffix || '');
      return;
    }
    const t0 = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - t0) / ms);
      const e = 1 - Math.pow(1 - p, 3);
      node.textContent = Math.round(from + (to - from) * e) + (suffix || '');
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  /* =========================================================
     Textos
     ========================================================= */
  const T = {
    pt: {
      lead: 'Contato',
      wpp: 'WhatsApp',
      call: 'Ligar',
      due: 'responder em',
      s: 's',
      temps: { q: 'Quente', m: 'Morno', f: 'Frio' },
      courses: ['Direito', 'Psicologia', 'Administração', 'Enfermagem', 'Pedagogia', 'Contábeis'],
      origins: ['Instagram', 'Site', 'Patrocinado', 'Lista escola', 'WhatsApp'],
      typing: 'digitando…',
      leadSays: 'resposta do contato',
      ask: 'Como terminou?',
      status: { ins: 'Inscrito', ret: 'Pediu retorno', conv: 'Em conversa', nao: 'Não atendeu' },
      replies: {
        ins: [
          'Quero me inscrever! Como faço?',
          'Pode me mandar o link da inscrição?',
          'Fechado, quero começar no próximo semestre!'
        ],
        ret: ['Agora não posso, me liga amanhã às 10h?', 'Tô no trabalho, fala comigo depois das 18h?'],
        conv: ['Ainda tô pensando… tem desconto?', 'Quanto tempo dura o curso?', 'As aulas são de noite?'],
        nao: ['(chamou, chamou… e ninguém atendeu)', '(caixa postal)']
      },
      ok: 'Certo! Registrado como',
      no: 'Quase: o certo era',
      combo: (n) => `Combo x${n}`,
      lost: 'Prazo estourado: o contato foi para outra vendedora.',
      feedContact: (n, how) => `você chamou <b>${n}</b> no ${how}`,
      feedStatus: (n, st) => `<b>${n}</b> → ${st}`,
      feedLost: (n) => `<b>${n}</b> passou do prazo`,
      feedPause: 'você está em pausa (fila congelada)',
      feedBot: (who, n) => `<b>${who}</b> atendeu ${n}`,
      pauseTitle: '3 atendimentos seguidos',
      pauseText: 'Que tal uma pausa rápida? No Captá, a fila e os prazos param junto.',
      pauseBtn: 'Pausar 5 s',
      goBtn: 'Seguir',
      pausing: (s) => `Em pausa · volta em ${s} s`,
      tiers: ['Nível C: vale treinar mais', 'Nível B: bom turno', 'Nível A: turno excelente'],
      endDone: 'atendidos',
      endIns: 'inscritos',
      endOk: 'registros certos',
      endAvg: 'tempo médio de resposta',
      place: (p) => `Você ficou em <b>${p}º lugar</b> no ranking do turno.`,
      record: 'Novo recorde neste navegador!',
      best: (n) => `Seu recorde: ${n} pontos`,
      again: 'Jogar de novo',
      want: 'Quero na minha equipe',
      share: 'Compartilhar resultado',
      shareText: (n, url) => `Fiz ${n} pontos no turno de vendedora do Captá. Duvida? Joga também: ${url}`,
      copied: 'Resultado copiado! É só colar onde quiser.',
      wantText: 'Olá! Joguei o turno do Captá e quero isso na minha equipe',
      points: 'pontos',
      me: 'Você',
      bots: ['Vendedora 1', 'Vendedora 2'],
      soundOn: 'Som ligado',
      soundOff: 'Som desligado',
      photo: (i, n) => `${i} de ${n}`
    },
    en: {
      lead: 'Lead',
      wpp: 'WhatsApp',
      call: 'Call',
      due: 'reply within',
      s: 's',
      temps: { q: 'Hot', m: 'Warm', f: 'Cold' },
      courses: ['Law', 'Psychology', 'Business', 'Nursing', 'Education', 'Accounting'],
      origins: ['Instagram', 'Website', 'Ads', 'School list', 'WhatsApp'],
      typing: 'typing…',
      leadSays: 'the lead replied',
      ask: 'How did it end?',
      status: { ins: 'Applied', ret: 'Call back', conv: 'In conversation', nao: 'No answer' },
      replies: {
        ins: [
          'I want to sign up! How do I do it?',
          'Can you send me the application link?',
          'Deal, I want to start next semester!'
        ],
        ret: ["Can't talk now, call me tomorrow at 10?", "I'm at work, can we talk after 6pm?"],
        conv: ['Still thinking… is there a discount?', 'How long is the course?', 'Are classes in the evening?'],
        nao: ['(it rang and rang… nobody picked up)', '(voicemail)']
      },
      ok: 'Right! Logged as',
      no: 'Almost: it was',
      combo: (n) => `Combo x${n}`,
      lost: 'Deadline missed: the lead went to another rep.',
      feedContact: (n, how) => `you reached <b>${n}</b> on ${how}`,
      feedStatus: (n, st) => `<b>${n}</b> → ${st}`,
      feedLost: (n) => `<b>${n}</b> missed the deadline`,
      feedPause: "you're on a break (queue frozen)",
      feedBot: (who, n) => `<b>${who}</b> handled ${n}`,
      pauseTitle: '3 calls in a row',
      pauseText: 'How about a quick break? In Captá, the queue and deadlines pause too.',
      pauseBtn: 'Pause 5 s',
      goBtn: 'Keep going',
      pausing: (s) => `On a break · back in ${s} s`,
      tiers: ['Level C: worth more practice', 'Level B: good shift', 'Level A: excellent shift'],
      endDone: 'handled',
      endIns: 'applied',
      endOk: 'logged right',
      endAvg: 'average response time',
      place: (p) => `You finished <b>${p === 1 ? '1st' : p === 2 ? '2nd' : '3rd'}</b> in the shift ranking.`,
      record: 'New record in this browser!',
      best: (n) => `Your record: ${n} points`,
      again: 'Play again',
      want: 'I want this for my team',
      share: 'Share result',
      shareText: (n, url) => `I scored ${n} points on the Captá sales shift. Think you can beat it? ${url}`,
      copied: 'Result copied! Paste it anywhere.',
      wantText: 'Hi! I played the Captá shift and want this for my team',
      points: 'points',
      me: 'You',
      bots: ['Rep 1', 'Rep 2'],
      soundOn: 'Sound on',
      soundOff: 'Sound off',
      photo: (i, n) => `${i} of ${n}`
    }
  }[lang];

  /* =========================================================
     1 · A planilha que vira sistema
     ========================================================= */
  const sheet = $('.cp-sheet');
  const fim = $('[data-apagado]');
  const xl = $('[data-cp-xl]');
  const stepLis = $$('[data-cp-steps] li');
  const bar = $('[data-cp-progress]');
  const metrics = {
    dup: $('[data-m="dup"]'),
    own: $('[data-m="own"]'),
    ready: $('[data-m="ready"]')
  };
  const PHASE_AT = [0.04, 0.22, 0.42, 0.63, 0.9]; // ponto da rolagem de cada etapa
  let shownPhase = -1;

  function setMetric(node, value, goodWhenZero) {
    if (!node) return;
    countTo(node, value, 450);
    ping(node);
    const good = goodWhenZero ? value === 0 : value > 0;
    node.parentElement.classList.toggle('is-good', good);
    node.parentElement.classList.toggle('is-bad', !good);
  }

  function setPhase(ph) {
    if (ph === shownPhase) return;
    shownPhase = ph;
    for (let k = 1; k <= 4; k++) xl.classList.toggle(`p${k}`, ph >= k);
    stepLis.forEach((li, i) => li.classList.toggle('is-on', reduced ? true : i === ph));
    sheet.classList.toggle('is-done', ph === 4);
    if (fim) fim.toggleAttribute('data-apagado', ph !== 4); // o monitor 3D só é desenhado quando aparece
    setMetric(metrics.dup, ph >= 1 ? 0 : 2, true);
    setMetric(metrics.own, ph >= 2 ? 0 : 4, true);
    setMetric(metrics.ready, ph >= 3 ? 5 : 0, false);
  }

  function sheetTotal() {
    return sheet.offsetHeight - sheet.firstElementChild.offsetHeight;
  }

  if (sheet && xl) {
    if (reduced) {
      setPhase(4);
    } else {
      let ticking = false;
      const update = () => {
        ticking = false;
        const p = Math.min(1, Math.max(0, -sheet.getBoundingClientRect().top / Math.max(1, sheetTotal())));
        const ph = p < 0.12 ? 0 : p < 0.32 ? 1 : p < 0.52 ? 2 : p < 0.74 ? 3 : 4;
        setPhase(ph);
        if (bar) bar.style.width = `${(p * 100).toFixed(1)}%`;
      };
      window.addEventListener(
        'scroll',
        () => {
          if (!ticking) {
            ticking = true;
            requestAnimationFrame(update);
          }
        },
        { passive: true }
      );
      window.addEventListener('resize', update);
      update();
    }
    // etapas clicáveis: rolam até a fase escolhida
    $$('[data-cp-go]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const k = Number(btn.dataset.cpGo);
        if (reduced) return;
        const top = sheet.getBoundingClientRect().top + window.scrollY + PHASE_AT[k] * sheetTotal();
        window.scrollTo({ top, behavior: 'smooth' });
      });
    });
  }

  /* =========================================================
     2 · Marketing: quadro para experimentar
     ========================================================= */
  const mk = $('[data-mk]');
  if (mk) {
    const M = {
      pt: {
        cols: ['Pendente', 'Em andamento', 'Aguardando aprovação', 'Entregue'],
        acao: ['Começar', 'Enviar para aprovação', 'Aprovar'],
        ajuste: 'Pedir ajuste',
        pedido: 'Ajuste pedido',
        ok: 'Aprovada',
        prazo: 'até',
        vazio: 'Nada aqui agora',
        regra: 'Só vai para Entregue depois de passar pela aprovação.',
        foi: (t, c) => `${t}: agora em ${c}`,
        mes: 'Janeiro de 2027',
        semana: ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta'],
        dia: (d) => `${d}/01`,
        canais: { ig: 'Instagram', st: 'Site', em: 'E-mail', vd: 'Vídeo', im: 'Impresso' },
        t: [
          'Carrossel das bolsas de verão',
          'E-mail para inscritos',
          'Cartaz da feira de profissões',
          'Tour em vídeo pelo campus',
          'Depoimento de formanda',
          'Página do vestibular',
          'Banner da pós-graduação',
          'Post de volta às aulas'
        ]
      },
      en: {
        cols: ['Pending', 'In progress', 'Awaiting approval', 'Delivered'],
        acao: ['Start', 'Send for approval', 'Approve'],
        ajuste: 'Ask for a change',
        pedido: 'Change requested',
        ok: 'Approved',
        prazo: 'due',
        vazio: 'Nothing here right now',
        regra: 'It only goes to Delivered after approval.',
        foi: (t, c) => `${t}: now in ${c}`,
        mes: 'January 2027',
        semana: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
        dia: (d) => `Jan ${d}`,
        canais: { ig: 'Instagram', st: 'Website', em: 'Email', vd: 'Video', im: 'Print' },
        t: [
          'Summer scholarship carousel',
          'Email to applicants',
          'Career fair poster',
          'Campus video tour',
          'Graduate testimonial',
          'Entrance exam page',
          'Postgraduate banner',
          'Back-to-school post'
        ]
      }
    }[lang];
    // canal: [cor da faixa, cor do texto]
    const COR = {
      ig: ['#E4572E', '#B23A14'],
      st: ['#2F6BFF', '#1F4FCB'],
      em: ['#1F9D68', '#14724A'],
      vd: ['#D99A00', '#8A5F00'],
      im: ['#8A5BD6', '#6A3DB5']
    };
    const INICIO = [
      ['ig', 'Nina', 12, 0],
      ['em', 'Nina', 11, 0],
      ['im', 'Teo', 20, 0],
      ['vd', 'Teo', 15, 1],
      ['vd', 'Lia', 14, 1],
      ['st', 'Lia', 8, 2],
      ['st', 'Teo', 19, 2],
      ['ig', 'Nina', 6, 3]
    ];
    const palco = $('[data-mk-palco]', mk);
    const fala = el('p', 'sr-only');
    fala.setAttribute('aria-live', 'polite');
    mk.append(fala);
    let tarefas,
      visao = 'quadro',
      demo = 0,
      passo = 0;
    const zerar = () => {
      tarefas = INICIO.map(([canal, quem, dia, col], id) => ({
        id,
        canal,
        quem,
        dia,
        col,
        titulo: M.t[id],
        ajuste: false
      }));
    };
    zerar();

    function cartao(t) {
      const c = el('li', 'mk__card');
      c.dataset.id = t.id;
      c.style.setProperty('--c', COR[t.canal][0]);
      c.style.setProperty('--t', COR[t.canal][1]);
      c.innerHTML = `<h4>${t.titulo}</h4><p class="mk__info"><b>${M.canais[t.canal]}</b><span>${t.quem}</span><span>${M.prazo} ${M.dia(t.dia)}</span></p>`;
      if (t.ajuste || t.col === 3)
        c.append(el('p', `mk__aviso${t.col === 3 ? ' mk__aviso--ok' : ''}`, t.col === 3 ? M.ok : M.pedido));
      if (t.col < 3) {
        const a = el('div', 'mk__acoes');
        const b = el('button', t.col === 2 ? 'is-ok' : '', M.acao[t.col]);
        b.type = 'button';
        b.addEventListener('click', () => {
          parar();
          mover(t, t.col + 1, true);
        });
        a.append(b);
        if (t.col === 2) {
          const v = el('button', '', M.ajuste);
          v.type = 'button';
          v.addEventListener('click', () => {
            parar();
            mover(t, 1, true);
          });
          a.append(v);
        }
        c.append(a);
      }
      c.addEventListener('pointerdown', (e) => pegar(e, t, c));
      return c;
    }
    function pintar() {
      const rolou = palco.firstChild ? palco.firstChild.scrollLeft : 0;
      palco.innerHTML = '';
      if (visao === 'quadro') {
        const q = el('div', 'mk__quadro');
        M.cols.forEach((nome, i) => {
          const meus = tarefas.filter((t) => t.col === i);
          const col = el('div', 'mk__col', `<h3>${nome} <span>${meus.length}</span></h3>`);
          col.dataset.col = i;
          const ul = el('ul', 'mk__lista');
          meus.forEach((t) => ul.append(cartao(t)));
          if (!meus.length) ul.append(el('li', 'mk__info', M.vazio));
          col.append(ul);
          q.append(col);
        });
        palco.append(q);
        q.scrollLeft = rolou;
        return;
      }
      const cal = el('div', 'mk__cal', `<h3>${M.mes}</h3>`);
      const ul = el('ul', 'mk__dias');
      M.semana.forEach((s) => ul.append(el('li', 'mk__semana', s)));
      for (let i = 0; i < 4; i++) ul.append(el('li', 'is-vazio')); // 1º de janeiro de 2027 cai em uma sexta
      for (let d = 1; d <= 29; d++) {
        if ((d + 3) % 7 > 4) continue; // fim de semana
        const doDia = tarefas.filter((t) => t.dia === d);
        const li = el('li', doDia.length ? '' : 'is-livre', `<span class="mk__dia">${d}</span>`);
        doDia.forEach((t) => {
          const ev = el('p', 'mk__evento', `${t.titulo}<small>${t.quem}, ${M.cols[t.col].toLowerCase()}</small>`);
          ev.style.setProperty('--c', COR[t.canal][0]);
          li.append(ev);
        });
        ul.append(li);
      }
      cal.append(ul);
      palco.append(cal);
    }
    const onde = () => new Map($$('.mk__card', palco).map((c) => [c.dataset.id, c.getBoundingClientRect()]));
    // cada cartão desliza de onde estava para o lugar novo
    function deslizar(antes) {
      if (reduced) return;
      $$('.mk__card', palco).forEach((c) => {
        const a = antes.get(c.dataset.id),
          d = c.getBoundingClientRect();
        if (!a || (Math.abs(a.left - d.left) < 1 && Math.abs(a.top - d.top) < 1)) return;
        c.animate(
          [
            { transform: `translate(${a.left - d.left}px,${a.top - d.top}px)`, zIndex: 3 },
            { transform: 'none', zIndex: 3 }
          ],
          { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' }
        );
      });
    }
    function mover(t, col, foco) {
      const antes = onde();
      t.ajuste = t.col === 2 && col < 2;
      t.col = col;
      tarefas = tarefas.filter((x) => x !== t);
      tarefas.unshift(t);
      pintar();
      deslizar(antes);
      if (!foco) return;
      fala.textContent = M.foi(t.titulo, M.cols[col]);
      const novo = $(`.mk__card[data-id="${t.id}"]`, palco),
        q = palco.firstChild;
      if (q.scrollWidth > q.clientWidth + 4)
        q.scrollTo({
          left: novo.closest('.mk__col').offsetLeft - q.offsetLeft - 24,
          behavior: reduced ? 'auto' : 'smooth'
        });
      const b = $('button', novo);
      if (b) b.focus({ preventScroll: true });
    }
    // arrastar com o mouse; no toque, os botões do cartão fazem o mesmo
    function pegar(e, t, c) {
      if (e.pointerType === 'touch' || e.button !== 0 || e.target.closest('button')) return;
      const x0 = e.clientX,
        y0 = e.clientY;
      let solto = false,
        alvo = null;
      parar();
      const ir = (ev) => {
        const dx = ev.clientX - x0,
          dy = ev.clientY - y0;
        if (!solto && Math.hypot(dx, dy) < 6) return;
        solto = true;
        c.classList.add('is-solto');
        c.style.transform = `translate(${dx}px,${dy}px) rotate(2deg)`;
        const sob = document.elementFromPoint(ev.clientX, ev.clientY);
        const col = sob && sob.closest('.mk__col');
        if (col !== alvo) {
          if (alvo) alvo.classList.remove('is-alvo');
          alvo = col;
          if (alvo) alvo.classList.add('is-alvo');
        }
      };
      const largar = (ev) => {
        window.removeEventListener('pointermove', ir);
        window.removeEventListener('pointerup', largar);
        window.removeEventListener('pointercancel', largar);
        if (!solto) return;
        const para = alvo && ev.type === 'pointerup' ? +alvo.dataset.col : t.col;
        const barrado = para === 3 && t.col < 2;
        if (para !== t.col && !barrado) {
          mover(t, para, false);
          fala.textContent = M.foi(t.titulo, M.cols[para]);
          return;
        }
        const antes = onde();
        pintar();
        deslizar(antes);
        if (barrado) {
          fala.textContent = M.regra;
          $(`.mk__card[data-id="${t.id}"]`, palco).append(el('p', 'mk__aviso', M.regra));
        }
      };
      window.addEventListener('pointermove', ir);
      window.addEventListener('pointerup', largar);
      window.addEventListener('pointercancel', largar);
    }
    // demonstração curta, até a pessoa mexer: começar, enviar, aprovar, pedir ajuste
    const ROTEIRO = [
      [5, 3],
      [3, 2],
      [1, 1],
      [6, 1],
      [3, 3]
    ];
    let mexeu = false;
    function parar() {
      mexeu = true;
      clearInterval(demo);
      demo = 0;
    }
    $$('[data-mk-aba]', mk).forEach((b) =>
      b.addEventListener('click', () => {
        parar();
        visao = b.dataset.mkAba;
        pintar();
        $$('[data-mk-aba]', mk).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      })
    );
    $('[data-mk-zera]', mk).addEventListener('click', () => {
      parar();
      const antes = onde();
      zerar();
      pintar();
      if (visao === 'quadro') deslizar(antes);
    });
    pintar();
    if (!reduced && 'IntersectionObserver' in window) {
      new IntersectionObserver(
        (l) => {
          clearInterval(demo);
          demo = 0;
          if (mexeu || !l[l.length - 1].isIntersecting || passo >= ROTEIRO.length) return;
          demo = setInterval(() => {
            if (
              document.documentElement.classList.contains('sem-movimento') ||
              mk.matches(':hover') ||
              mk.contains(document.activeElement)
            )
              return;
            const [id, col] = ROTEIRO[passo++];
            mover(
              tarefas.find((t) => t.id === id),
              col,
              false
            );
            if (passo >= ROTEIRO.length) clearInterval(demo);
          }, 2200);
        },
        { threshold: 0.45 }
      ).observe(mk);
    }
  }

  /* =========================================================
     3 · Jogo: você é a vendedora
     ========================================================= */
  const game = $('[data-cp-game]');
  if (game) {
    const stage = $('[data-g-stage]', game);
    const clock = $('[data-g-clock]', game);
    const timebar = $('[data-g-timebar]', game);
    const feed = $('[data-g-feed]', game);
    const rankEl = $('[data-g-rank]', game);
    const bestEl = $('[data-g-best]', game);
    const soundBtn = $('[data-g-sound]', game);
    const out = {
      done: $('[data-g-done]', game),
      ins: $('[data-g-ins]', game),
      ok: $('[data-g-ok]', game),
      lost: $('[data-g-lost]', game)
    };
    const PRAZO = { q: 7, m: 10, f: 13 };
    const ORDER = ['ins', 'ret', 'conv', 'nao'];
    const TOTAL = 60;
    let st = null,
      timer = 0;

    const pick = (a) => a[Math.floor(Math.random() * a.length)];
    const fmt = (s) => {
      s = Math.max(0, Math.ceil(s));
      return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
    };
    const getBest = () => Number(store.get('capta-recorde')) || 0;
    function paintBest() {
      const b = getBest();
      if (bestEl) bestEl.textContent = b ? T.best(b) : '';
    }
    paintBest();

    /* ---- som (desligado até a pessoa ligar) ---- */
    let soundOn = store.get('capta-som') === '1';
    let audio = null;
    function paintSound() {
      soundBtn.textContent = soundOn ? T.soundOn : T.soundOff;
      soundBtn.setAttribute('aria-pressed', String(soundOn));
    }
    function beep(notes) {
      if (!soundOn) return;
      try {
        audio = audio || new (window.AudioContext || window.webkitAudioContext)();
        let t = audio.currentTime;
        notes.forEach(([freq, dur]) => {
          const o = audio.createOscillator();
          const g = audio.createGain();
          o.type = 'sine';
          o.frequency.value = freq;
          g.gain.setValueAtTime(0.0001, t);
          g.gain.exponentialRampToValueAtTime(0.12, t + 0.01);
          g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
          o.connect(g);
          g.connect(audio.destination);
          o.start(t);
          o.stop(t + dur + 0.02);
          t += dur * 0.85;
        });
      } catch {
        /* sem áudio: segue em silêncio */
      }
    }
    const SND = {
      lead: [[660, 0.08]],
      ok: [
        [660, 0.09],
        [880, 0.14]
      ],
      no: [[300, 0.18]],
      lost: [
        [440, 0.1],
        [330, 0.1],
        [247, 0.18]
      ],
      end: [
        [523, 0.1],
        [659, 0.1],
        [784, 0.22]
      ]
    };
    if (soundBtn) {
      paintSound();
      soundBtn.addEventListener('click', () => {
        soundOn = !soundOn;
        store.set('capta-som', soundOn ? '1' : '0');
        paintSound();
        beep(SND.ok);
      });
    }

    /* ---- painel ---- */
    function paintStats() {
      const vals = {
        done: st.done,
        ins: st.ins,
        lost: st.lost,
        ok: st.done ? `${Math.round((st.right / st.done) * 100)}%` : '0%'
      };
      Object.keys(out).forEach((k) => {
        if (out[k].textContent !== String(vals[k])) {
          out[k].textContent = vals[k];
          ping(out[k]);
        }
      });
    }
    function log(html) {
      const li = el('li', '', `${fmt(TOTAL - st.left)} · ${html}`);
      feed.prepend(li);
      while (feed.children.length > 5) feed.lastChild.remove();
    }
    function placeOf() {
      const all = [{ me: true, score: st.score }].concat(st.bots.map((b) => ({ score: b.score })));
      all.sort((a, b) => b.score - a.score || (a.me ? -1 : 1));
      return all.findIndex((x) => x.me) + 1;
    }
    function paintRank() {
      const rows = [{ name: T.me, score: st ? st.score : 0, me: true }].concat(
        (st ? st.bots : [{ score: 0 }, { score: 0 }]).map((b, i) => ({ name: T.bots[i], score: b.score }))
      );
      rows.sort((a, b) => b.score - a.score || (a.me ? -1 : 1));
      const myPlace = rows.findIndex((r) => r.me) + 1;
      rankEl.innerHTML = '';
      rows.forEach((r, i) => {
        const li = el('li', r.me ? 'is-me' : '');
        li.append(el('i', '', `${i + 1}º`), el('span', '', r.name), el('b', '', String(r.score)));
        if (r.me && st && st.lastPlace && myPlace < st.lastPlace) li.classList.add('is-up');
        rankEl.append(li);
      });
      if (st) st.lastPlace = myPlace;
    }
    paintRank();

    /* ---- teclado: o botão usado some, e o foco passa para o próximo ---- */
    let foco = false;
    function guardarFoco() {
      foco = stage.contains(document.activeElement);
    }
    function seguirFoco() {
      const b = $('button', stage);
      if (foco && b && document.activeElement === document.body) b.focus({ preventScroll: true });
    }

    /* ---- leads ---- */
    function newLead() {
      st.n++;
      const temp = pick(['q', 'q', 'm', 'm', 'f']);
      const kind = pick(['ins', 'ins', 'ret', 'conv', 'conv', 'nao']);
      st.lead = {
        name: `${T.lead} 0${st.n}`,
        temp,
        kind,
        prazo: PRAZO[temp],
        left: PRAZO[temp],
        stage: 'wait',
        course: pick(T.courses),
        origin: pick(T.origins)
      };
      const L = st.lead;
      stage.innerHTML = '';
      const card = el('div', 'g-lead');
      card.innerHTML =
        `<div class="g-lead__top"><i class="cp-t cp-t--${temp}" style="display:inline-block">${T.temps[temp]}</i>` +
        `<span class="g-lead__name">${L.name}</span><span class="g-lead__phone">(00) 90000-00${st.n}</span></div>` +
        `<p class="g-lead__meta">${L.course} · ${L.origin}</p>` +
        `<div class="g-timer"><i></i></div><p class="g-timer__label" role="timer"></p>`;
      const row = el('div', 'g-row');
      const b1 = el('button', 'g-btn g-btn--wpp', T.wpp);
      b1.type = 'button';
      const b2 = el('button', 'g-btn g-btn--call', T.call);
      b2.type = 'button';
      b1.addEventListener('click', () => contact(T.wpp));
      b2.addEventListener('click', () => contact(T.call));
      row.append(b1, b2);
      card.append(row);
      stage.append(card);
      L.card = card;
      seguirFoco();
      paintLeadTimer();
      beep(SND.lead);
    }
    function paintLeadTimer() {
      const L = st.lead;
      if (!L || !L.card) return;
      const t = $('.g-timer', L.card);
      if (!t) return;
      t.firstChild.style.transform = `scaleX(${Math.max(0, L.left / L.prazo)})`;
      t.classList.toggle('is-low', L.left < 3);
      $('.g-timer__label', L.card).textContent = `${T.due} ${Math.ceil(L.left)} ${T.s}`;
    }

    function contact(how) {
      const L = st && st.lead;
      if (!L || L.stage !== 'wait') return;
      L.stage = 'reply';
      st.times.push(L.prazo - L.left);
      log(T.feedContact(L.name, how));
      const card = L.card;
      guardarFoco();
      $('.g-row', card).remove();
      $('.g-timer', card).remove();
      $('.g-timer__label', card).remove();
      const bub = el('div', 'g-bubble', `<small>${L.name}</small>${T.typing}`);
      card.append(bub);
      setTimeout(
        () => {
          if (!st.running || st.lead !== L) return;
          bub.innerHTML = `<small>${T.leadSays}</small>${pick(T.replies[L.kind])}`;
          card.append(el('p', 'g-ask', T.ask));
          const row = el('div', 'g-row');
          ORDER.forEach((k, i) => {
            const b = el('button', 'g-btn', T.status[k]);
            b.type = 'button';
            b.dataset.key = String(i + 1);
            b.addEventListener('click', () => register(k));
            row.append(b);
          });
          card.append(row);
          seguirFoco();
          L.stage = 'ask';
        },
        reduced ? 200 : 650
      );
    }

    function register(k) {
      const L = st && st.lead;
      if (!L || L.stage !== 'ask') return;
      L.stage = 'done';
      st.done++;
      st.streak++;
      const right = k === L.kind;
      let gain = 0;
      if (right) {
        st.right++;
        st.combo++;
        gain = 10 + (k === 'ins' ? 15 : 0) + (st.combo >= 2 ? 5 * (st.combo - 1) : 0);
        if (k === 'ins') st.ins++;
        beep(SND.ok);
      } else {
        st.combo = 0;
        beep(SND.no);
      }
      st.score += gain;
      log(T.feedStatus(L.name, T.status[k]));
      paintStats();
      paintRank();
      guardarFoco();
      $('.g-row', L.card).remove();
      const flash = el(
        'p',
        `g-flash ${right ? 'g-flash--ok' : 'g-flash--no'}`,
        `${right ? T.ok : T.no} “${T.status[L.kind]}”.${right ? ` +${gain}` : ''}`
      );
      if (right && st.combo >= 2) flash.append(el('span', 'g-combo', T.combo(st.combo)));
      L.card.append(flash);
      setTimeout(() => {
        if (!st.running) return;
        if (st.streak >= 3) {
          st.streak = 0;
          askPause();
        } else newLead();
      }, 900);
    }

    function askPause() {
      st.lead = null;
      stage.innerHTML = '';
      const m = el('div', 'g-modal');
      m.innerHTML = `<p class="cp-game__big">${T.pauseTitle}</p><p>${T.pauseText}</p>`;
      const row = el('div', 'g-row');
      const bp = el('button', 'g-btn g-btn--main', T.pauseBtn);
      bp.type = 'button';
      const bg = el('button', 'g-btn', T.goBtn);
      bg.type = 'button';
      bp.addEventListener('click', () => {
        st.paused = 5;
        log(T.feedPause);
        m.innerHTML = `<p data-pause role="timer">${T.pausing(5)}</p>`;
      });
      bg.addEventListener('click', newLead);
      row.append(bp, bg);
      m.append(row);
      stage.append(m);
      seguirFoco();
    }

    function botsTick() {
      st.bots.forEach((b, i) => {
        if (st.left > b.nextAt) return;
        const ins = Math.random() < 0.3;
        b.score += ins ? 25 : 10;
        b.n++;
        b.nextAt = st.left - (3.5 + Math.random() * 3.5);
        log(T.feedBot(T.bots[i], `${T.lead} 1${String(b.n).padStart(2, '0')}`));
        paintRank();
      });
    }

    function tick() {
      if (!st || !st.running) return;
      const dt = 0.1;
      if (st.paused > 0) {
        st.paused -= dt;
        const p = $('[data-pause]', stage);
        if (p) p.textContent = T.pausing(Math.ceil(st.paused));
        if (st.paused <= 0) {
          st.paused = 0;
          newLead();
        }
        return; // na pausa o relógio e o prazo param, como no Captá
      }
      st.left -= dt;
      clock.textContent = fmt(st.left);
      clock.classList.toggle('is-low', st.left <= 10);
      if (timebar) {
        timebar.style.transform = `scaleX(${Math.max(0, st.left / TOTAL)})`;
        timebar.classList.toggle('is-low', st.left <= 10);
      }
      botsTick();
      const L = st.lead;
      if (L && L.stage === 'wait') {
        L.left -= dt;
        paintLeadTimer();
        if (L.left <= 0) {
          L.stage = 'lost';
          st.lost++;
          st.combo = 0;
          st.score = Math.max(0, st.score - 5);
          log(T.feedLost(L.name));
          paintStats();
          paintRank();
          beep(SND.lost);
          guardarFoco();
          $('.g-row', L.card).remove();
          L.card.append(el('p', 'g-flash g-flash--no', T.lost));
          setTimeout(() => {
            if (st.running && st.lead === L) newLead();
          }, 1100);
        }
      }
      if (st.left <= 0) end();
    }

    function start() {
      st = {
        running: true,
        left: TOTAL,
        n: 20,
        done: 0,
        right: 0,
        ins: 0,
        lost: 0,
        streak: 0,
        combo: 0,
        score: 0,
        paused: 0,
        times: [],
        lead: null,
        lastPlace: 0,
        bots: [
          { score: 0, n: 0, nextAt: TOTAL - 4 },
          { score: 0, n: 40, nextAt: TOTAL - 6 }
        ]
      };
      feed.innerHTML = '';
      paintStats();
      paintRank();
      clock.textContent = '01:00';
      if (timebar) timebar.style.transform = 'scaleX(1)';
      clearInterval(timer);
      timer = setInterval(tick, 100);
      newLead();
      const first = $('.g-btn', stage);
      if (first) first.focus({ preventScroll: true });
    }

    function end() {
      st.running = false;
      clearInterval(timer);
      clock.textContent = '00:00';
      beep(SND.end);
      const score = st.score;
      const tier = score >= 180 ? 2 : score >= 90 ? 1 : 0;
      const avg = st.times.length ? `${(st.times.reduce((a, b) => a + b, 0) / st.times.length).toFixed(1)} s` : '-';
      const isRecord = score > getBest();
      if (isRecord) store.set('capta-recorde', String(score));
      paintBest();
      stage.innerHTML = '';
      const box = el('div', 'g-end');
      box.innerHTML =
        `<p class="g-end__score">${score} <small style="font-size:18px">${T.points}</small></p>` +
        `<p class="cp-game__big" style="margin-top:8px">${T.tiers[tier]}</p>` +
        `<p class="g-end__rank">${T.place(placeOf())}</p>${
          isRecord && score > 0 ? `<p class="g-end__record">${T.record}</p>` : ''
        }<div class="g-end__grid">` +
        `<div><b>${st.done}</b><span>${T.endDone}</span></div>` +
        `<div><b>${st.ins}</b><span>${T.endIns}</span></div>` +
        `<div><b>${st.done ? Math.round((st.right / st.done) * 100) : 0}%</b><span>${T.endOk}</span></div>` +
        `<div><b>${avg}</b><span>${T.endAvg}</span></div></div>`;
      const row = el('div', 'g-row');
      const again = el('button', 'g-btn', T.again);
      again.type = 'button';
      again.addEventListener('click', start);
      const share = el('button', 'g-btn', T.share);
      share.type = 'button';
      const msg = el('p', 'g-share-msg');
      share.addEventListener('click', () => shareResult(score, msg));
      const want = el('a', 'g-btn g-btn--main', T.want);
      want.href = `${document.querySelector('a[href^="https://wa.me/"]').href.split('?')[0]}?text=${encodeURIComponent(T.wantText)}`;
      want.target = '_blank';
      want.rel = 'noopener';
      want.style.textDecoration = 'none';
      want.style.display = 'inline-flex';
      want.style.alignItems = 'center';
      row.append(again, share, want);
      box.append(row, msg);
      stage.append(box);
      again.focus({ preventScroll: true });
    }

    function shareResult(score, msgEl) {
      const canon = document.querySelector('link[rel="canonical"]');
      const url = canon ? canon.href : 'https://calbartech.com.br/capta';
      const text = T.shareText(score, url);
      // no celular abre o "compartilhar" do aparelho; no computador copia o texto
      if (navigator.share && window.matchMedia('(pointer: coarse)').matches) {
        navigator.share({ text }).catch(() => {});
        return;
      }
      const done = () => {
        msgEl.textContent = T.copied;
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, () => fallbackCopy(text, done));
      } else fallbackCopy(text, done);
    }
    function fallbackCopy(text, done) {
      const ta = el('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'absolute';
      ta.style.left = '-9999px';
      document.body.append(ta);
      ta.select();
      try {
        document.execCommand('copy');
        done();
      } catch {
        /* sem cópia */
      }
      ta.remove();
    }

    $('[data-g-start]', game).addEventListener('click', start);

    // atalhos de teclado só durante o turno
    document.addEventListener('keydown', (e) => {
      if (!st || !st.running || e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = (e.target.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea') return;
      const key = e.key.toLowerCase();
      const L = st.lead;
      if (!L) return;
      if (L.stage === 'wait' && (key === 'w' || key === 'l')) {
        e.preventDefault();
        contact(key === 'w' ? T.wpp : T.call);
      } else if (L.stage === 'ask' && /^[1-4]$/.test(key)) {
        e.preventDefault();
        register(ORDER[Number(key) - 1]);
      }
    });

    // pausa o jogo se a aba ficar escondida
    document.addEventListener('visibilitychange', () => {
      if (!st || !st.running) return;
      clearInterval(timer);
      if (!document.hidden) timer = setInterval(tick, 100);
    });
  }
})();
