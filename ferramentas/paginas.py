#!/usr/bin/env python3
"""Gera as páginas do Captá e do Control Key, em português e inglês, com o mesmo cabeçalho e rodapé das atuais.
Grava em paginas/. Uso: python3 ferramentas/paginas.py e depois python3 ferramentas/montar.py"""
import html, json, re, pathlib, urllib.parse
PAGINAS = pathlib.Path(__file__).resolve().parent.parent / 'paginas'
ZAP = 'https://wa.me/{{zap}}?text='  # {{zap}} e {{email}} vêm de dados.py, na hora de montar
EMAIL = '{{email}}'

# Trechos reais dos projetos, encurtados onde está "// …". Aparecem na parte "Por trás da tela".
LISTAS_DART = """int? listaTrello(Lead l, AjustesV2 a, /* … */) {
  if (!l.aberto || l.invalido) return null;
  if (fixoNaListaDois(l)) return 2;

  final base = baseCiclo(l);
  if (base == null) return 1;
  if (l.remarketingEm != null) return 4;
  // …
  final fu1 = ajustarJanela(
    base.add(Duration(hours: a.fu1Horas)),
    c.expediente,
  );
  return t.isBefore(fu1) ? 2 : 3;
}"""
FILA_SQL = """perform pg_advisory_xact_lock(
  hashtext('fila' || p_perfil::text));
-- …
with escolhidos as (
  select c.id from candidatos_fila(p_perfil) c
  order by c.prioritario desc,
    case c.temperatura
      when 'quente' then 0
      when 'morno' then 1 else 2 end
    -- …
  limit v_add)
update leads set na_fila_desde = now()
where id in (select id from escolhidos)
  and na_fila_desde is null;"""
ACESSO_SQL = """create policy leads_ler
  on public.leads
  for select to authenticated
  using (
    instituicao_id = minha_instituicao()
    and estou_ativo()
    and (
      sou_gestor()
      or dono_id = auth.uid()
    )
  );"""
VOZ_KT = """@Test
fun nomeEChave() {
    val r = InterpretadorVoz
        .interpretar("Maria Souza, chave 12")
    assertEquals("Maria Souza", r.nome)
    assertEquals(12, r.chave)
}

@Test
fun numeroComposto() {
    assertEquals(21, InterpretadorVoz
        .interpretar("Pedro chave vinte e um").chave)
}"""
RETIRADA_KT = """suspend fun registrarMovimentacao(
    numeroChave: Int,
    nomeFuncionario: String,
    tipo: String,
    // …
): ResultadoMovimentacao? = db.withTransaction {
    val chaveAtual = db.chaveDao()
        .buscarChavePorNumero(numeroChave)
        ?: return@withTransaction null
    // …
}"""
TURNO_KT = """// Esperado: o último que já assumiu hoje;
// se ninguém ainda, o último de ontem
val indiceEsperado = ativos
    .indexOfLast { it.inicioMinutos <= agoraMin }

if (indiceEsperado >= 0) {
    esperado = ativos[indiceEsperado]
    // …
} else {
    esperado = ativos.last()
    // …
}"""
MIGRA_KT = """val MIGRATION_4_5 = object : Migration(4, 5) {
    override fun migrate(db: SupportSQLiteDatabase) {
        // Colunas novas em tabelas existentes
        db.execSQL("ALTER TABLE `chaves` " +
            "ADD COLUMN `setorId` INTEGER")
        db.execSQL("ALTER TABLE `movimentacoes` " +
            "ADD COLUMN `entreguePor` TEXT")
        // …
    }
}"""
# Pedaços da tela que saltam para a frente: x, y, largura, altura (de 0 a 1) e avanço
PECAS_CP = [[0, 0, 1, .0625, .35], [.011, .078, .245, .04, .7], [.267, .075, .222, .046, .95],
    [.0195, .198, .2215, .133, .75], [.0195, .341, .2215, .133, 1], [.0195, .485, .2215, .158, .8], [.0195, .654, .2215, .133, 1.05],
    [.266, .198, .2215, .155, 1.1], [.266, .364, .2215, .155, .85], [.5125, .198, .2215, .133, .8], [.5125, .341, .2215, .133, 1.15], [.5125, .485, .2215, .093, .9], [.5125, .588, .2215, .133, 1.05],
    [.759, .198, .2215, .093, 1], [.759, .302, .2215, .132, 1.2], [.319, .884, .362, .077, 1.35]]
PECAS_CK = [[.031, .037, .17, .064, .5], [.613, .037, .254, .062, .8], [.885, .04, .09, .05, .55], [.031, .122, .804, .078, .7], [.844, .122, .125, .078, 1.1], [.031, .221, .572, .054, .9],
    [.031, .297, .938, .102, .7], [.031, .409, .938, .102, .95], [.031, .522, .938, .102, .75], [.031, .634, .938, .102, 1], [.031, .746, .938, .102, .8],
    [.031, .877, .23, .088, 1.05], [.272, .877, .23, .088, .9], [.512, .877, .457, .088, 1.3]]

def montar(en):
    t = (lambda pt, ing: ing) if en else (lambda pt, ing: pt)
    r = '../' if en else ''
    zap = lambda pt, ing: ZAP + urllib.parse.quote(t(pt, ing), safe='')
    novo = 'target="_blank" rel="noopener"'

    def img(src, alt, w=1920, h=1200, extra=''):
        return f'<img src="{r}assets/{src}" width="{w}" height="{h}" loading="lazy" decoding="async" alt="{alt}"{extra}>'

    def visita(tipo, id_, titulo, lead, passos, forma='', depois=''):
        """Aparelho 3D parado de um lado; os passos rolam do outro e trocam a tela."""
        telas = '\n            '.join(img(f, a, *(d or (1920, 1200)), extra=' data-menor' + (' class="is-atual"' if i == 0 else '')) for i, (f, a, d, _, _) in enumerate(passos))
        itens = '\n          '.join(
            f'<li class="visita__passo{" is-ativo" if i == 0 else ""}"><h3>{h}</h3><p>{p}</p><button type="button" class="ampliar" data-ampliar="{i}">{t("Ver a tela inteira", "See the full screen")}</button></li>'
            for i, (_, _, _, h, p) in enumerate(passos))
        return f'''
    <section class="pj-sec visita" id="{id_}" data-visita aria-labelledby="{id_}-t">
      <div class="container">
        <div class="pj-cab"><h2 class="h2" id="{id_}-t">{titulo}</h2><p class="lead">{lead}</p>{depois}</div>
        <div class="visita__grade">
          <div class="visita__aparelho">
            <div class="palco3d{forma}" data-aparelho="{tipo}" data-manual data-giro="0.55" data-perto="0.92">
            {telas}
            </div>
          </div>
          <ol class="visita__passos">
          {itens}
          </ol>
        </div>
      </div>
    </section>'''

    def desmonte(tipo, luz, chips, pecas, tela, alt, passos):
        """Conforme rola, o aparelho se abre e a tela vira o código que está por trás dela (src/desmonte.js).
        passos: (cor, título, texto, None ou (arquivo, linguagem, código))"""
        itens = []
        for i, (cor, h, p, cod) in enumerate(passos):
            pre = f'<pre data-arquivo="{cod[0]}" data-lingua="{cod[1]}" translate="no" tabindex="0"><code>{html.escape(cod[2], quote=False)}</code></pre>' if cod else ''
            itens.append(f'<li data-etapa data-luz="{cor}"{" class=\"is-ativa\"" if i == 0 else ""}><h3>{h}</h3><p>{p}</p>{pre}</li>')
        pontos = ''.join(f'<button type="button" data-ir-etapa{" class=\"is-ativo\" aria-current=\"step\"" if i == 0 else ""} aria-label="{h}"></button>' for i, (_, h, _, _) in enumerate(passos))
        w, a = (1920, 1202) if tipo == 'tablet' else (1920, 1200)
        return f'''
    <section class="desmonte" id="por-tras" data-desmonte="{tipo}" data-luz="{luz}" data-chips="{chips}" data-pecas="{json.dumps(pecas, separators=(',', ':'))}" style="--etapas:{len(passos)};--luz:{luz}" aria-labelledby="por-tras-t">
      <div class="desmonte__preso">
        <div class="desmonte__palco">{img(tela, alt, w, a, ' data-desmonte-tela data-menor')}</div>
        <div class="container desmonte__texto">
          <h2 id="por-tras-t">{t('Por trás da tela', 'Behind the screen')}</h2>
          <ol>
            {(chr(10) + "            ").join(itens)}
          </ol>
          <p class="desmonte__nota">{t('Trechos do código real do projeto.', 'Excerpts from the project’s real code, written in Portuguese.')}</p>
        </div>
        <div class="desmonte__pontos" role="group" aria-label="{t('Etapas', 'Steps')}">{pontos}</div>
      </div>
    </section>'''

    ampliada = f'''
    <dialog class="lupa" data-lupa aria-label="{t('Tela ampliada', 'Enlarged screen')}">
      <button type="button" class="lupa__fechar" data-lupa-fechar aria-label="{t('Fechar', 'Close')}">✕</button>
    </dialog>'''

    def duvidas(lista):
        itens = '\n          '.join(f'<details{" open" if i == 0 else ""}><summary>{p}</summary><p>{q}</p></details>' for i, (p, q) in enumerate(lista))
        return f'''
    <section class="pj-sec" id="duvidas">
      <div class="container pj-duas">
        <h2 class="h2">{t('Dúvidas', 'Questions')}</h2>
        <div class="faq">
          {itens}
        </div>
      </div>
    </section>'''

    def contato(titulo, texto, link):
        return f'''
    <section class="pj-fala" id="contato">
      <div class="container pj-fala__grade">
        <div><h2>{titulo}</h2><p>{texto}</p></div>
        <div class="pj-fala__links">
          <a class="btn btn--dark" href="{link}" {novo}>{t('Falar no WhatsApp', 'Chat on WhatsApp')}</a>
          <a href="./#contato">{t('Mandar uma mensagem pelo site', 'Send a message through the site')}</a>
          <a href="mailto:{EMAIL}">{EMAIL}</a>
        </div>
      </div>
    </section>'''

    fatos = lambda nome, l: f'''
    <section class="fatos" aria-label="{nome}">
      <ul class="container">
        ''' + '\n        '.join(f'<li><b>{a}</b><span>{b}</span></li>' for a, b in l) + '''
      </ul>
    </section>'''
    voltar = f'<a class="pj-volta" href="./#portfolio">{t("Voltar ao portfólio", "Back to the portfolio")}</a>'
    pausa = f'<button class="pj-pausa" type="button" data-pausa data-pausar="{t("Pausar movimento", "Pause motion")}" data-continuar="{t("Continuar movimento", "Resume motion")}" hidden>{t("Pausar movimento", "Pause motion")}</button>'

    # ------------------------------------------------------------------ Captá
    vend = t('Vendedora', 'Rep')
    def linha(n, lead, sujo, curso, curso_sujo, origem, origem_suja, quem, dono, temp, ruim=False, repetida=False):
        T = {'q': t('Quente', 'Hot'), 'm': t('Morno', 'Warm'), 'f': t('Frio', 'Cold')}
        cor = {1: '#A79FFF', 2: '#FFA98F', 3: '#3DD68C'}
        dois = lambda a, b: b if a is None else f'<span class="a">{a}</span><span class="b">{b}</span>'
        if repetida:
            return f'<div class="cp-r is-bad is-dup"><span class="cp-c cp-c--n">{n}</span><span class="cp-c">{sujo}</span><span class="cp-c">{curso_sujo}</span><span class="cp-c cp-c--o">{origem_suja}</span><span class="cp-c cp-c--who"><span class="a">{quem}</span></span></div>'
        etiqueta = f'<i class="cp-t cp-t--{temp}">{T[temp]}</i>{lead}'
        return (f'<div class="cp-r{" is-bad" if ruim else ""}"><span class="cp-c cp-c--n">{n}</span><span class="cp-c">{dois(sujo, etiqueta)}</span><span class="cp-c">{dois(curso_sujo, curso)}</span><span class="cp-c cp-c--o">{dois(origem_suja, origem)}</span>'
                f'<span class="cp-c cp-c--who"><span class="a">{quem}</span><span class="b"><i class="cp-own" style="--o:{cor[dono]}">{dono}</i>{vend} {dono}</span></span><span class="cp-acts"><i>WhatsApp</i><i>{t("Ligar", "Call")}</i></span></div>')
    C = t('Contato', 'Lead')
    direito, psico, adm, enf, ped = t('Direito', 'Law'), t('Psicologia', 'Psychology'), t('Administração', 'Business'), t('Enfermagem', 'Nursing'), t('Pedagogia', 'Education')
    site, lista = t('Site', 'Website'), t('Lista escola', 'School list')
    sem = t('sem registro', 'no record')
    linhas = '\n              '.join([
        linha(2, f'{C} 014', None, direito, None, 'Instagram', None, t('Vend. 1 e 2', 'Reps 1 and 2'), 1, 'q', ruim=True),
        linha(3, f'{C} 015', None, psico, None, site, None, f'{vend} 2', 2, 'm'),
        linha(4, f'{C} 016', None, adm, None, t('Patrocinado', 'Ads'), None, sem, 3, 'f', ruim=True),
        linha(5, '', f'{C} 014', '', direito.lower(), '', 'insta', f'{vend} 2', 0, 'q', repetida=True),
        linha(6, f'{C} 017', f'{C.lower()} 017', enf, enf.lower(), 'WhatsApp', 'whats', sem, 1, 'q'),
        linha(7, '', f'{C.upper()} 015', '', t('Psico', 'Psych'), '', site.lower(), sem, 0, 'q', repetida=True),
        linha(8, f'{C} 018', f'{C} 18', ped, None, lista, None, sem, 2, 'm'),
    ])
    etapas = [
        (t('Planilha', 'Spreadsheet'), t('O mesmo aluno aparece duas vezes e ninguém sabe quem já ligou.', 'The same student shows up twice, and nobody knows who has already called.')),
        (t('Limpeza', 'Cleanup'), t('Nomes e telefones são padronizados. Os repetidos viram um só.', 'Names and phone numbers are standardized. Duplicates become one.')),
        (t('Distribuição', 'Assignment'), t('Cada contato fica com uma vendedora. O banco de dados garante isso, mesmo com a equipe toda on-line.', 'Each lead goes to one rep. The database guarantees it, even with the whole team online.')),
        (t('Fila', 'Queue'), t('O contato chega com prazo, temperatura e WhatsApp a um clique.', 'Each lead arrives with a deadline, a temperature and WhatsApp one click away.')),
        ('Captá', t('A vendedora atende e a gestão acompanha ao vivo.', 'The rep takes the lead and management follows along live.')),
    ]
    passos = '\n              '.join(f'<li{" class=\"is-on\"" if i == 0 else ""}><button type="button" class="cp-step" data-cp-go="{i}"><b>{a}</b>{b}</button></li>' for i, (a, b) in enumerate(etapas))
    capta = f'''<main id="conteudo" class="pj pj--cp">
    <!-- ========== Início: a planilha vira o Captá conforme a rolagem ========== -->
    <section class="cp-sheet" id="inicio" aria-labelledby="cp-t">
      <div class="cp-sheet__sticky">
        <div class="container cp-sheet__layout">
          <div class="cp-sheet__text">
            {voltar}
            <p class="estado">{t('Em uso em uma faculdade do RS', 'In use at a college in southern Brazil')}</p>
            <h1 id="cp-t" translate="no">Captá Gestão</h1>
            <p class="pj-resumo">{t('A planilha de contatos de uma faculdade virou um sistema em tempo real.', 'A college’s contact spreadsheet became a real-time system.')}</p>
            <ol class="cp-steps" data-cp-steps>
              {passos}
            </ol>
            <a class="btn pj-btn cp-sheet__cta" href="#crm">{t('Ver o sistema por dentro', 'See inside the system')}</a>
          </div>
          <div class="cp-sheet__right">
            <div class="cp-xl" data-cp-xl aria-hidden="true">
              <div class="cp-xl__top">
                <span class="cp-xl__excel"><i class="cp-xl__x">X</i>{t('contatos_2026_final_v3.xlsx', 'leads_2026_final_v3.xlsx')}</span>
                <span class="cp-xl__app"><svg><use href="#capta-mark"/></svg><b>Captá</b> <em>{t('Expansão', 'Sales')}</em> <span class="cp-xl__online">{t('On-line', 'Online')}</span></span>
              </div>
              <div class="cp-xl__formula"><span>fx</span>{t('=CONT.SE(A:A;A2)', '=COUNTIF(A:A,A2)')}</div>
              <div class="cp-xl__grid">
              <div class="cp-r cp-r--head"><span class="cp-c cp-c--n"></span><span class="cp-c">{C}</span><span class="cp-c">{t('Curso', 'Course')}</span><span class="cp-c cp-c--o">{t('Origem', 'Source')}</span><span class="cp-c">{t('Quem ligou', 'Who called')}</span></div>
              {linhas}
              </div>
            </div>
            <div class="cp-final"><div class="palco3d palco3d--monitor" data-aparelho="monitor" data-giro="0.7" data-perto="0.9" data-apagado>{img('capta/exp-fila.webp', t('Tela da vendedora no Captá, com a fila do dia em quatro listas', 'Sales rep’s screen in Captá, with the day’s queue in four lists')).replace('loading="lazy" ', '')}</div></div>
            <ul class="cp-metrics" data-cp-metrics>
              <li class="is-bad"><b data-m="dup">2</b><span>{t('repetidos', 'duplicates')}</span></li>
              <li class="is-bad"><b data-m="own">4</b><span>{t('sem dono', 'unassigned')}</span></li>
              <li class="is-bad"><b data-m="ready">0</b><span>{t('na fila', 'in the queue')}</span></li>
            </ul>
          </div>
        </div>
        <div class="cp-sheet__bar" aria-hidden="true"><i data-cp-progress></i></div>
      </div>
    </section>
{fatos(t('O Captá em números', 'Captá in numbers'), [
        (t('2 dias', '2 days'), t('do primeiro código ao teste com a equipe', 'from the first code to the team’s first test')),
        (t('2 módulos', '2 modules'), t('em uso: CRM e Marketing', 'in use: CRM and Marketing')),
        ('304', t('testes automáticos no aplicativo', 'automated tests in the app')),
        (t('1 vendedora', '1 rep'), t('por contato, garantido pelo banco', 'per lead, guaranteed by the database'))])}
{visita('monitor', 'crm', t('CRM: do primeiro contato à matrícula', 'CRM: from first contact to enrollment'),
        t('É o módulo da equipe de vendas da faculdade, chamado de Expansão. As telas são do modo demonstração, com dados inventados.', 'This is the module for the college’s sales team. Screens come from demo mode, in Portuguese, with made-up data.'), [
        ('capta/exp-importar.webp', t('Importação de uma planilha com várias abas, com duplicados e números inválidos contados', 'Importing a spreadsheet with several tabs, with duplicates and invalid numbers counted'), None, t('A planilha entra inteira', 'The whole spreadsheet goes in'),
         t('A gestão arrasta o arquivo e o Captá lê todas as abas. Ele reconhece as colunas, une os repetidos, separa os números inválidos e mostra o resultado antes de gravar.', 'Management drops in the file and Captá reads every tab. It recognizes the columns, merges duplicates, sets invalid numbers aside and shows the result before saving.')),
        ('capta/exp-fila.webp', t('Fila da vendedora em quatro listas: Próximo da fila, Mensagens, Follow-up e Remarketing', 'Rep’s queue in four lists: next in line, messages, follow-up and remarketing'), None, t('Quatro listas dizem quem chamar agora', 'Four lists say who to call now'),
         t('Próximo da fila, Mensagens, Follow-up e Remarketing. O contato muda de lista sozinho conforme a conversa anda, e o que venceu ganha uma faixa laranja.', 'Next in line, Messages, Follow-up and Remarketing. Leads change lists on their own as the conversation moves, and anything overdue gets an orange stripe.')),
        ('capta/exp-lead.webp', t('Painel do contato com a mensagem sugerida e os atalhos do teclado', 'Lead panel with the suggested message and keyboard shortcuts'), None, t('A mensagem certa já vem pronta', 'The right message is ready to send'),
         t('Ao abrir o contato, o Captá sugere o texto para aquele momento e aquele curso. A vendedora envia no WhatsApp e registra a resposta com um clique ou pelo teclado.', 'When a lead is opened, Captá suggests the text for that moment and that course. The rep sends it on WhatsApp and records the reply with a click or a keyboard shortcut.')),
        ('capta/exp-gestao.webp', t('Visão do gestor com alertas, equipe ao vivo e pausas do dia', 'Manager view with alerts, live team and today’s breaks'), None, t('A gestão vê o que precisa de atenção', 'Management sees what needs attention'),
         t('Os follow-ups vencidos aparecem no topo, com a opção de redistribuir. Logo abaixo, quem está on-line ou em pausa, com quantos contatos em cada lista.', 'Overdue follow-ups show at the top, with the option to reassign. Right below, who is online or on a break, and how many leads are in each list.')),
        ('capta/exp-metricas.webp', t('Métricas com funil, objeções, origem e campanha', 'Metrics with funnel, objections, source and campaign'), None, t('Do anúncio à matrícula, em números', 'From ad to enrollment, in numbers'),
         t('Quantos foram abordados, responderam, avançaram e fecharam. As objeções mais comuns e o retorno de cada campanha ficam lado a lado.', 'How many were contacted, replied, moved forward and enrolled. The most common objections and the return on each campaign sit side by side.')),
        ('capta/exp-produtividade.webp', t('Produtividade com a linha do tempo do computador e das pausas de cada pessoa', 'Productivity with a timeline of computer use and breaks for each person'), None, t('O dia da equipe em uma linha do tempo', 'The team’s day on a timeline'),
         t('O tempo ativo no computador aparece ao lado das pausas registradas no Captá. Ranking, comissões e cliente oculto ficam nas abas ao lado.', 'Active computer time appears next to the breaks recorded in Captá. Ranking, commissions and mystery shopper are one tab away.')),
    ], ' palco3d--monitor', pausa)}

    <!-- ========== Marketing ========== -->
{visita('monitor', 'marketing', t('Marketing: da ideia à entrega aprovada', 'Marketing: from idea to approved delivery'),
        t('O segundo módulo em uso organiza a equipe de comunicação, com o mesmo login do CRM. As telas também são da demonstração.', 'The second module in use organizes the communications team, with the same login as the CRM. These screens are from the demo too.'), [
        ('capta/mkt-quadro.webp', t('Quadro do Marketing com campanha em destaque e quatro colunas', 'Marketing board with a featured campaign and four columns'), None, t('A campanha inteira em um quadro', 'The whole campaign on one board'),
         t('Pendente, em andamento, aguardando aprovação e entregue. Cada canal tem uma cor, e a campanha em destaque mostra quanto falta.', 'Pending, in progress, awaiting approval and delivered. Each channel has a color, and the featured campaign shows how much is left.')),
        ('capta/mkt-tarefa.webp', t('Tarefa aberta com canais, checklist, observações e linha do tempo', 'Open task with channels, checklist, notes and timeline'), None, t('Tudo sobre a tarefa no mesmo lugar', 'Everything about the task in one place'),
         t('Canais, responsáveis, prazo e data de publicação. O checklist muda conforme o canal, e a linha do tempo guarda quem fez cada coisa.', 'Channels, owners, deadline and publishing date. The checklist changes with the channel, and the timeline keeps track of who did what.')),
        ('capta/mkt-conversa.webp', t('Conversa do Marketing aberta ao lado do quadro', 'Marketing chat open next to the board'), None, t('A conversa fica junto do trabalho', 'The chat stays next to the work'),
         t('A equipe conversa em tempo real sem sair do quadro. Cada mensagem pode ser ligada a uma tarefa.', 'The team chats in real time without leaving the board. Each message can be linked to a task.')),
        ('capta/mkt-calendario.webp', t('Calendário do mês com prazos, publicações e reservas da sala', 'Monthly calendar with deadlines, publications and room bookings'), None, t('O mês inteiro de uma vez', 'The whole month at a glance'),
         t('Prazos, publicações, entregas e reservas da sala de gravação aparecem no mesmo calendário, por mês ou por semana.', 'Deadlines, publications, deliveries and recording room bookings share one calendar, by month or by week.')),
        ('capta/mkt-sala.webp', t('Agenda da sala de gravação com duas reservas', 'Recording room schedule with two bookings'), None, t('A sala de gravação sem choque de horário', 'A recording room with no clashes'),
         t('A reserva já inclui os equipamentos. O sistema deixa 45 minutos entre uma gravação e outra para organizar a sala.', 'Bookings include the equipment. The system keeps 45 minutes between recordings to reset the room.')),
    ], ' palco3d--monitor')}

    <!-- ========== Quadro para experimentar (js/capta.js) ========== -->
    <section class="pj-sec mkt" id="experimente" aria-labelledby="mkt-t">
      <div class="container">
        <div class="pj-cab"><h2 class="h2" id="mkt-t">{t('Agora mova uma tarefa você', 'Now move a task yourself')}</h2>
          <p class="lead">{t('Arraste um cartão ou use os botões dele. É uma versão simplificada do quadro, com tarefas e pessoas inventadas.', 'Drag a card or use its buttons. This is a simplified version of the board, with made-up tasks and people.')}</p></div>
        <div class="mk" data-mk>
          <div class="mk__topo">
            <span class="mk__marca"><svg aria-hidden="true"><use href="#capta-mark"/></svg><b>Captá</b> Marketing</span>
            <div class="mk__abas" role="group" aria-label="{t('Visão', 'View')}"><button type="button" data-mk-aba="quadro" aria-pressed="true">{t('Quadro', 'Board')}</button><button type="button" data-mk-aba="calendario" aria-pressed="false">{t('Calendário', 'Calendar')}</button></div>
            <button type="button" class="mk__zera" data-mk-zera>{t('Recomeçar', 'Start over')}</button>
          </div>
          <div data-mk-palco></div>
        </div>
        <ul class="tres">
          <li><h3>{t('Aprovação antes da entrega', 'Approval before delivery')}</h3><p>{t('Quem executa envia. Quem coordena aprova ou pede um ajuste, e a tarefa volta para a pessoa certa.', 'Whoever does the work submits it. The coordinator approves it or asks for a change, and the task goes back to the right person.')}</p></li>
          <li><h3>{t('Acesso por pessoa', 'Access per person')}</h3><p>{t('Ver, cadastrar, editar e aprovar são permissões separadas. Quem só acompanha não altera nada.', 'Viewing, creating, editing and approving are separate permissions. People who only follow along can’t change anything.')}</p></li>
          <li><h3>{t('Relatório pronto para a reunião', 'Reports ready for the meeting')}</h3><p>{t('O período escolhido sai em PDF ou planilha. As ideias que ainda não viraram tarefa ficam guardadas em um banco próprio.', 'The chosen period comes out as a PDF or a spreadsheet. Ideas that aren’t tasks yet are kept in their own bank.')}</p></li>
        </ul>
      </div>
    </section>

{desmonte('monitor', '#FFA98F', 'Flutter,Supabase,PostgreSQL,Cloudflare', PECAS_CP, 'capta/exp-fila.webp', t('Fila da vendedora no Captá', 'Rep’s queue in Captá'), [
        ('#FFA98F', t('Este é o Captá inteiro', 'This is Captá in one piece'), t('Continue rolando. A tela se abre e mostra como cada parte foi construída.', 'Keep scrolling. The screen opens up and shows how each part was built.'), None),
        ('#7FE0F2', t('Primeiro, as peças', 'First, the parts'), t('Cada cartão, botão e filtro é uma peça feita em Flutter. Atrás delas ficam os serviços que mantêm o sistema no ar.', 'Every card, button and filter is a part made in Flutter. Behind them are the services that keep the system running.'), None),
        ('#54C5F8', t('O contato acha a própria lista', 'Each lead finds its own list'), t('Esta regra em Dart olha a última conversa e decide entre primeiro contato, mensagem, follow-up e remarketing. Ninguém precisa arrumar a fila.', 'This Dart rule looks at the last conversation and picks between first contact, message, follow-up and remarketing. Nobody has to tidy the queue.'), ('regras_v2.dart', 'dart', LISTAS_DART)),
        ('#4BE08F', t('O banco escolhe quem vem primeiro', 'The database picks who comes first'), t('No PostgreSQL, o contato mais quente passa na frente. A trava do começo impede que a mesma fila seja abastecida duas vezes.', 'In PostgreSQL, the hottest lead goes first. The lock at the top keeps the same queue from being filled twice.'), ('abastecer_fila.sql', 'sql', FILA_SQL)),
        ('#FFC58A', t('Cada um recebe só o que é seu', 'Everyone gets only what is theirs'), t('A permissão mora no banco. A vendedora recebe os próprios contatos, e a gestão, os da própria faculdade. Nem mexendo na tela dá para ver os outros.', 'Permission lives in the database. Reps get their own leads, and management gets those of its own college. Even tampering with the screen won’t show the rest.'), ('permissoes.sql', 'sql', ACESSO_SQL)),
        ('#A79FFF', t('Conferido por testes', 'Checked by tests'), t('O aplicativo tem 304 testes automáticos. O banco do Marketing passou por 105 conferências, incluindo tentativas de fazer o que não pode.', 'The app has 304 automated tests. The Marketing database went through 105 checks, including attempts to do what isn’t allowed.'), (t('resumo dos testes', 'test summary'), 'terminal', t("""Aplicativo
✓ 304 testes passaram

Banco de dados do Marketing
✓ 105 de 105 conferências

✓ outra faculdade não lê nada
✓ quem só visualiza não escreve
✓ sem permissão, ninguém aprova
✓ ninguém muda o próprio papel""", """App
✓ 304 tests passed

Marketing database
✓ 105 of 105 checks

✓ another college reads nothing
✓ view-only users can't write
✓ no permission, no approval
✓ nobody changes their own role"""))),
        ('#FFA98F', t('E volta a ser uma tela só', 'And it’s one screen again'), t('Para a equipe, nada disso aparece. É abrir o navegador e trabalhar.', 'The team never sees any of this. They open the browser and get to work.'), None),
    ])}

    <!-- ========== Como foi construído ========== -->
    <section class="pj-sec" id="construcao">
      <div class="container">
        <div class="pj-cab"><h2 class="h2">{t('Como foi construído', 'How it was built')}</h2></div>
        <div class="feito-assim__grade">
          <ol class="linha">
            <li><b>{t('20 de outubro', 'October 20')}</b><h3>{t('Primeiro código', 'First code')}</h3><p>{t('A meta era ter três computadores ao vivo em dois dias.', 'The goal was three computers live within two days.')}</p></li>
            <li><b>{t('22 de outubro', 'October 22')}</b><h3>{t('Teste com a equipe', 'Test with the team')}</h3><p>{t('A equipe inteira na mesma fila, em tempo real.', 'The whole team on the same queue, in real time.')}</p></li>
            <li><b>{t('Primeiro dia de uso', 'First day in use')}</b><h3>{t('Correção no mesmo dia', 'Fixed the same day')}</h3><p>{t('A fila trazia contatos já atendidos. O ajuste saiu antes do fim do dia.', 'The queue was bringing back leads already contacted. The fix went out before the day ended.')}</p></li>
            <li><b>{t('Limite da hospedagem', 'Hosting limit')}</b><h3>{t('Mudança em um dia', 'Moved in one day')}</h3><p>{t('O plano grátis chegou ao limite, e o sistema passou para a Cloudflare.', 'The free plan hit its limit, and the system moved to Cloudflare.')}</p></li>
            <li><b>{t('16 de dezembro', 'December 16')}</b><h3>{t('Fila em quatro listas', 'A queue in four lists')}</h3><p>{t('A tela da vendedora foi refeita: o contato passa sozinho de uma lista para a outra.', 'The rep’s screen was rebuilt: leads move from one list to the next on their own.')}</p></li>
            <li><b>{t('20 a 23 de dezembro', 'December 20 to 23')}</b><h3>{t('Marketing em uso', 'Marketing in use')}</h3><p>{t('Primeiro o quadro e a aprovação. Depois a conversa, a sala de gravação e os relatórios.', 'First the board and approvals. Then the chat, the recording room and the reports.')}</p></li>
          </ol>
          <div class="escolhas">
            <h3>{t('A regra fica no banco, não na tela', 'Rules live in the database, not on screen')}</h3><p>{t('Duas pessoas nunca pegam o mesmo contato, mesmo clicando juntas. Quem garante é o PostgreSQL.', 'Two people never take the same lead, even if they click together. PostgreSQL guarantees it.')}</p>
            <h3>{t('Tela nova com tour guiado', 'New screens come with a guided tour')}</h3><p>{t('Quando algo muda, o próprio sistema mostra o caminho, passo a passo. A equipe aprende usando.', 'When something changes, the system itself shows the way, step by step. The team learns by using it.')}</p>
            <h3>{t('Pausa que congela o prazo', 'Breaks that freeze the deadline')}</h3><p>{t('A cada três atendimentos o sistema sugere uma pausa. A fila e os prazos param junto.', 'After every three leads the system suggests a break. The queue and the deadlines stop too.')}</p>
            <p class="feito">Flutter, Supabase, PostgreSQL {t('e', 'and')} Cloudflare, {t('com 40 versões do banco de dados desde outubro', 'with 40 database versions since October')}</p>
          </div>
        </div>
      </div>
    </section>
    <!-- ========== Jogo ========== -->
    <section class="pj-sec cp-game" id="jogo" aria-labelledby="cp-game-title">
      <div class="container">
        <div class="pj-cab"><h2 class="h2" id="cp-game-title">{t('Um minuto no lugar da vendedora', 'One minute as the sales rep')}</h2>
          <p class="lead">{t('Os contatos chegam com prazo. Chame, leia a resposta e registre como terminou, do jeito que a equipe faz todo dia.', 'Leads arrive with a deadline. Reach out, read the reply and record how it ended, just like the team does every day.')}</p></div>
        @@JOGO@@
      </div>
    </section>
{duvidas([
        (t('Precisa instalar alguma coisa?', 'Do I need to install anything?'), t('Não. O Captá abre no navegador, em qualquer computador.', 'No. Captá runs in the browser, on any computer.')),
        (t('Dá para usar as planilhas que já temos?', 'Can we use the spreadsheets we already have?'), t('Sim. Você arrasta o arquivo .xlsx ou .csv, confere a prévia e importa. Telefones e cursos são padronizados no caminho.', 'Yes. Drop in the .xlsx or .csv file, check the preview and import. Phone numbers and courses are standardized along the way.')),
        (t('Funciona com a equipe toda ao mesmo tempo?', 'Does it work with the whole team at once?'), t('Sim. Foi feito para isso: todos ao vivo, e cada contato com uma pessoa só.', 'Yes. That’s what it was made for: everyone live, and each lead with one person only.')),
        (t('Como ficam os dados dos alunos?', 'What about student data?'), t('Cada instituição vê só os próprios dados e cada vendedora só os próprios contatos. Nenhum dado real aparece nesta página.', 'Each institution sees only its own data, and each rep only their own leads. No real data appears on this page.')),
    ])}
{contato(t('Sua equipe ainda trabalha na planilha?', 'Is your team still working off a spreadsheet?'), t('Conte como é hoje. Eu mostro o Captá funcionando e digo o que dá para adaptar.', 'Tell me how it works today. I’ll show you Captá running and what can be adapted.'), zap('Olá! Quero ver o Captá funcionando', 'Hi! I want to see Captá in action'))}
{ampliada}
  </main>'''

    # ------------------------------------------------------------------ Control Key
    ck = lambda n: f'controlkey/{n}.webp'
    D = (1920, 1202)
    video = 'en' if en else 'pt'
    configs = [('boas-vindas', t('Boas-vindas, ou restaurar um backup', 'Welcome, or restore a backup')), ('passo-empresa', t('Nome da empresa e local do armário', 'Company name and cabinet location')), ('passo-armario', t('Quantas chaves e se têm reserva', 'How many keys, and whether there are spares')), ('passo-setores', t('Setores e cores', 'Departments and colors')),
               ('passo-porteiros', t('Porteiros e horário de cada turno', 'Guards and shift times')), ('passo-senha', t('Senha do Admin e código de recuperação', 'Admin password and recovery code')), ('passo-licenca', t('Plano grátis ou licença', 'Free plan or license')), ('passo-pronto', t('Pronto, com a dica para fixar o app', 'Done, with a tip to pin the app'))]
    controlkey = f'''<main id="conteudo" class="pj pj--ck">
    <section class="pj-topo" id="inicio">
      <div class="container pj-topo__grade">
        <div class="pj-topo__texto">
          {voltar}
          <p class="estado">{t('Versão 2.0, em uso na portaria de uma indústria', 'Version 2.0, in use at an industrial front desk')}</p>
          <h1 translate="no">Control Key</h1>
          <p class="pj-resumo">{t('Quem está com a chave 12? O tablet responde na hora.', 'Who has key 12? The tablet answers right away.')}</p>
          <p>{t('App Android para a portaria registrar cada retirada e devolução. Fica ao lado do armário e funciona sem internet.', 'An Android app for the front desk to record every pickup and return. It sits next to the cabinet and works offline.')}</p>
          <div class="pj-topo__botoes"><a class="btn pj-btn" href="{zap('Olá! Quero o Control Key na minha empresa', 'Hi! I’d like Control Key for my company')}" {novo}>{t('Quero o Control Key', 'I want Control Key')}</a><a class="btn pj-btn--linha" href="#por-dentro">{t('Ver por dentro', 'See inside')}</a></div>
        </div>
        <div>
          <div class="palco3d" data-aparelho="tablet">
            <video data-autoplay-video muted loop playsinline preload="none" poster="{r}assets/controlkey/controlkey-v2-poster-{video}.webp" width="1280" height="720" aria-label="{t('Vídeo com as novidades da versão 2.0 do Control Key', 'Video showing what’s new in Control Key 2.0')}"><source src="{r}assets/controlkey/controlkey-v2-{video}.mp4" type="video/mp4"></video>
          </div>
          {pausa}
        </div>
      </div>
    </section>
{fatos(t('O Control Key em números', 'Control Key in numbers'), [
        (t('2 minutos', '2 minutes'), t('para configurar', 'to set up')), (t('200 chaves', '200 keys'), t('em cada tablet', 'on each tablet')),
        (t('Sem internet', 'Offline'), t('no dia a dia', 'day to day')), (t('10 chaves', '10 keys'), t('grátis para começar', 'free to get started'))])}
{visita('tablet', 'por-dentro', t('Feito para a portaria não parar', 'Built so the front desk never stops'), t('Menos toques para quem entrega a chave. Mais controle para quem cuida da empresa.', 'Fewer taps for whoever hands out the key. More control for whoever runs the company.') + t('', ' Screens are in Portuguese.'), [
        (ck('tela-inicial'), t('Tela inicial com as chaves fora e os filtros por setor', 'Home screen with the keys that are out and department filters'), D, t('Quem está com qual chave', 'Who has which key'), t('A tela de descanso mostra só o que está fora: quem pegou, de qual setor e há quanto tempo. A busca aceita nome, número, local e voz.', 'The idle screen shows only what is out: who took it, from which department and how long ago. Search by name, number, place or voice.')),
        (ck('grade-chaves'), t('Grade de chaves coloridas por setor', 'Grid of keys colored by department'), D, t('O armário inteiro em uma grade', 'The whole cabinet in one grid'), t('Cada setor tem uma cor. Dá para ver o que está no armário, fora ou em manutenção, com chave principal e reserva. No modo daltonismo, cada setor ganha também um formato.', 'Each department has a color. You can see what is in the cabinet, out or under maintenance, with main and spare keys. In color-blind mode, each department also gets a shape.')),
        (ck('cadastro-voz'), t('Cadastro rápido com botão Toque e fale', 'Quick entry with a Tap and speak button'), D, t('“Maria Souza, chave 12”', '“Maria Souza, key 12”'), t('Chegou visitante? Basta tocar no microfone e falar o nome e a chave. O app preenche o cadastro, sem digitar na correria.', 'A visitor just arrived? Tap the microphone and say the name and the key. The app fills in the form, with no typing in a rush.')),
        (ck('confirmacao-desfazer'), t('Confirmação de retirada com botão Desfazer', 'Pickup confirmation with an Undo button'), D, t('Toque errado se desfaz na hora', 'A wrong tap is undone on the spot'), t('Cada retirada confirma com som, local, data e hora. O botão Desfazer fica alguns segundos na tela, e tudo entra no registro.', 'Every pickup is confirmed with a sound, place, date and time. Undo stays on screen for a few seconds, and everything goes into the log.')),
        (ck('troca-de-turno'), t('Os três momentos da troca de turno', 'The three moments of a shift change'), D, t('A troca de turno avisa sozinha', 'Shift changes announce themselves'), t('O app avisa 30 minutos antes. Se ninguém trocar, pergunta 30 minutos depois. Quem assume já vê as chaves que ficaram fora.', 'The app gives a 30-minute warning. If nobody switches, it asks again 30 minutes later. Whoever takes over sees the keys still out.')),
        (ck('admin-registro'), t('Registro de alterações no Admin', 'Change log in Admin'), (1920, 1200), t('Tudo o que mudou, com nome e horário', 'Every change, with a name and a time'), t('Quem cadastrou, apagou, desfez ou assumiu o turno. O Admin tem senha, relatórios em PDF e CSV e backup automático.', 'Who added, deleted, undid or took over a shift. Admin has a password, PDF and CSV reports and automatic backups.')),
    ])}

{desmonte('tablet', '#3BDD8E', 'Kotlin,Jetpack Compose,Room', PECAS_CK, ck('tela-inicial'), t('Tela inicial do Control Key', 'Control Key home screen'), [
        ('#3BDD8E', t('Este é o tablet da portaria', 'This is the front desk tablet'), t('Continue rolando. O aparelho se abre e mostra como cada parte foi construída.', 'Keep scrolling. The device opens up and shows how each part was built.'), None),
        ('#7FE0F2', t('Primeiro, as peças', 'First, the parts'), t('Cada chave, filtro e botão é uma peça feita com Jetpack Compose. Atrás delas, o banco de dados fica no próprio tablet, por isso funciona sem internet.', 'Every key, filter and button is a part made with Jetpack Compose. Behind them, the database lives on the tablet itself, which is why it works offline.'), None),
        ('#54C5F8', t('A fala vira cadastro', 'Speech becomes a record'), t('“Maria Souza, chave 12.” O app separa o nome do número e entende até “vinte e um” por extenso. Estes testes conferem isso.', '“Maria Souza, chave 12.” The app separates the name from the number and even understands spelled-out numbers like “vinte e um” (21). These tests check it.'), ('InterpretadorVozTest.kt', 'kotlin', VOZ_KT)),
        ('#FF9F6B', t('Ou grava tudo, ou não grava nada', 'It saves everything or nothing'), t('A chave, a pessoa e o histórico mudam juntos. Se algo falhar no meio, o registro volta ao que era.', 'The key, the person and the history change together. If anything fails halfway, the record goes back to what it was.'), ('ChaveRepository.kt', 'kotlin', RETIRADA_KT)),
        ('#FFD166', t('O turno sabe que horas são', 'The shift knows what time it is'), t('O app descobre quem deveria estar na portaria agora, mesmo quando o turno da noite atravessa a madrugada.', 'The app works out who should be at the desk right now, even when the night shift runs past midnight.'), ('Turnos.kt', 'kotlin', TURNO_KT)),
        ('#A79FFF', t('Atualizar sem perder o histórico', 'Updating without losing history'), t('A versão 2.0 só acrescentou colunas e tabelas ao banco que já existia. Um teste confere que nada se perde na passagem.', 'Version 2.0 only added columns and tables to the existing database. A test checks that nothing is lost along the way.'), ('Migracoes.kt', 'kotlin', MIGRA_KT)),
        ('#3BDD8E', t('E volta a ser um toque só', 'And it’s a single tap again'), t('Quem está na portaria não vê nada disso. Toca na chave, entrega e pronto.', 'The front desk never sees any of this. Tap the key, hand it over, done.'), None),
    ])}

    <section class="pj-sec pj-sec--claro" id="detalhes">
      <div class="container">
        <div class="pj-cab"><h2 class="h2">{t('Detalhes que nasceram do uso', 'Details that came from daily use')}</h2></div>
        <div class="cartoes">
          <article>{img(ck('devolucao-visitante'), t('Devolução de visitante, com opção de manter ou apagar o cadastro', 'Visitor return, with the option to keep or delete the record'), *D)}<h3>{t('Visitantes sem bagunça', 'Tidy visitor list')}</h3><p>{t('Na devolução, dá para manter quem sempre volta e apagar quem veio uma vez. Cadastro sem uso por 60 dias sai sozinho, e o histórico continua.', 'On return, keep the regulars and delete one-time visitors. Records unused for 60 days are removed automatically, and the history stays.')}</p></article>
          <article>{img(ck('personalizacao'), t('Ajustes de avisos, tempo de desfazer, som e voz', 'Settings for alerts, undo time, sound and voice'), *D)}<h3>{t('Do jeito de cada portaria', 'Fits each front desk')}</h3><p>{t('Aviso de turno, tempo do Desfazer, som, voz e modo daltonismo podem ser ligados, desligados ou ajustados.', 'Shift alerts, undo time, sound, voice and color-blind mode can be turned on, off or adjusted.')}</p></article>
          <article>{img(ck('etiquetas'), t('Gerador de etiquetas em folha A4', 'Label generator on an A4 sheet'), *D)}<h3>{t('Etiquetas prontas para o armário', 'Labels ready for the cabinet')}</h3><p>{t('O app gera um PDF em folha A4 com número, local e cor do setor. É só imprimir e colar nos ganchos.', 'The app creates an A4 PDF with the number, place and department color. Just print and stick them on the hooks.')}</p></article>
        </div>
      </div>
    </section>

    <section class="pj-sec" id="configuracao">
      <div class="container">
        <div class="pj-cab"><h2 class="h2">{t('Do zero ao armário funcionando em 2 minutos', 'From zero to a working cabinet in 2 minutes')}</h2><p class="lead">{t('Na primeira vez, o app pergunta só o essencial. Tudo pode ser mudado depois, no Admin.', 'The first time, the app asks only for the essentials. Everything can be changed later in Admin.')}</p></div>
      </div>
      <ol class="trilha" tabindex="0" aria-label="{t('Passos da configuração, role para o lado', 'Setup steps, scroll sideways')}">
        {''.join(f'<li>{img(ck(a), "", *D)}<p>{b}</p></li>' for a, b in configs)}
      </ol>
    </section>

    <section class="pj-sec pj-sec--claro" id="historia">
      <div class="container">
        <div class="pj-cab"><h2 class="h2">{t('Do caderno de papel à versão 2.0', 'From a paper notebook to version 2.0')}</h2><p class="lead">{t('Tudo começou com um armário de chaves controlado no papel. Cada versão resolveu o que a anterior mostrou no uso.', 'It all started with a key cabinet tracked on paper. Each version solved what the previous one revealed in use.')}</p></div>
        <ol class="versoes">
          <li>{img('controlkey/historia/v1-grade.webp', t('Primeira versão: chaves verdes no armário e vermelhas fora', 'First version: green keys in the cabinet, red ones out'), 1280, 800)}<h3>1.0</h3><p>{t('Verde está no armário, vermelho está fora. O teste de verdade foi em um tablet e em um celular reais.', 'Green is in the cabinet, red is out. The real test was on an actual tablet and phone.')}</p></li>
          <li>{img('controlkey/historia/v12-inicio.webp', t('Versão 1.2: lista de quem está com cada chave', 'Version 1.2: list of who has each key'), 1039, 584)}<h3>1.2</h3><p>{t('A tela inicial passa a mostrar quem está com cada chave e desde quando. Entram o Admin com senha e o backup automático.', 'The home screen starts showing who has each key and since when. A password-protected Admin and automatic backups come in.')}</p></li>
          <li>{img(ck('tela-inicial'), t('Versão 2.0: tela inicial com setores e cores', 'Version 2.0: home screen with departments and colors'), *D)}<h3>2.0</h3><p>{t('A primeira venda, para a portaria de uma indústria, pediu mais: setores com cores, troca de turno, voz e desfazer.', 'The first sale, to an industrial front desk, asked for more: colored departments, shift changes, voice and undo.')}</p></li>
        </ol>
        <p class="nota">{t('A tela da versão 1.0 foi recriada a partir do código original.', 'The version 1.0 screen was recreated from the original code.')}</p>
        <p class="feito">Kotlin, Jetpack Compose {t('e', 'and')} Room</p>
      </div>
    </section>

    <section class="pj-sec" id="planos">
      <div class="container">
        <div class="pj-cab"><h2 class="h2">{t('Comece grátis e cresça sem perder nada', 'Start free and grow without losing anything')}</h2><p class="lead">{t('Quando o armário passar de 10 chaves, o app avisa. Você ativa a licença e continua de onde parou.', 'When the cabinet goes past 10 keys, the app lets you know. Activate the license and carry on where you left off.')}</p></div>
        <div class="planos">
          <article><h3>{t('Grátis', 'Free')}</h3><p class="planos__valor">{t('R$ 0', '$0')}</p><ul><li>{t('Até 10 chaves', 'Up to 10 keys')}</li><li>{t('Retirada, devolução e histórico', 'Pickups, returns and history')}</li><li>{t('Funciona sem internet', 'Works offline')}</li></ul><a class="btn pj-btn--linha" href="{zap('Olá! Quero começar com o Control Key grátis', 'Hi! I’d like to start with Control Key for free')}" {novo}>{t('Começar grátis', 'Start for free')}</a></article>
          <article class="planos__cheio"><h3>{t('Licença', 'License')}</h3><p class="planos__valor">{t('Sob consulta', 'On request')}</p><ul><li>{t('Até 200 chaves', 'Up to 200 keys')}</li><li>{t('Porteiros, setores e relatórios em PDF', 'Guards, departments and PDF reports')}</li><li>{t('Os dados atuais continuam iguais', 'Current data stays the same')}</li><li>{t('Internet só na ativação, em um tablet', 'Internet only for activation, on one tablet')}</li></ul><a class="btn pj-btn" href="{zap('Olá! Quero uma licença do Control Key', 'Hi! I’d like a Control Key license')}" {novo}>{t('Pedir a licença', 'Request a license')}</a></article>
        </div>
      </div>
    </section>
{duvidas([
        (t('Precisa de internet?', 'Does it need internet?'), t('Não no dia a dia. A internet só é usada uma vez, para ativar a licença.', 'Not day to day. The internet is used only once, to activate the license.')),
        (t('Que aparelho eu preciso?', 'What device do I need?'), t('Um tablet Android, que fica na portaria ou perto do armário de chaves.', 'An Android tablet, kept at the front desk or near the key cabinet.')),
        (t('E se eu esquecer a senha do Admin?', 'What if I forget the Admin password?'), t('Na configuração, o app mostra um código de recuperação uma única vez. Com ele, você entra mesmo sem a senha.', 'During setup, the app shows a recovery code once. With it, you can get in even without the password.')),
        (t('Onde ficam os registros?', 'Where are the records kept?'), t('No próprio tablet, com backup automático. Dá para restaurar um backup, exportar em CSV para o Excel e gerar relatórios em PDF.', 'On the tablet itself, with automatic backups. You can restore a backup, export to CSV for Excel and create PDF reports.')),
        (t('Dá para impedir que saiam do app?', 'Can I stop people from leaving the app?'), t('Sim. Com o Fixar app do Android, ninguém sai do Control Key sem a senha do tablet.', 'Yes. With Android’s app pinning, nobody leaves Control Key without the tablet’s password.')),
    ])}
{contato(t('Quer o Control Key na sua portaria?', 'Want Control Key at your front desk?'), t('Conte quantas chaves você tem e como controla hoje. Eu ajudo a começar.', 'Tell me how many keys you have and how you track them today. I’ll help you get started.'), zap('Olá! Quero o Control Key na minha empresa', 'Hi! I’d like Control Key for my company'))}
{ampliada}
  </main>'''
    return {'capta': capta, 'controlkey': controlkey}

TITULOS = {
    ('capta', 0): ('Captá Gestão: CRM e Marketing para faculdades | CalbarTech', 'A planilha de contatos de uma faculdade virou um sistema em tempo real, com CRM e Marketing. Veja as telas e como foi construído.'),
    ('capta', 1): ('Captá Gestão: CRM and Marketing for colleges | CalbarTech', 'A college’s contact spreadsheet became a real-time system with CRM and Marketing. See the screens and how it was built.'),
    ('controlkey', 0): ('Control Key: controle de chaves no tablet | CalbarTech', 'App Android para a portaria saber quem está com cada chave. Até 200 chaves, busca por voz, troca de turno e relatórios, sem internet.'),
    ('controlkey', 1): ('Control Key: key tracking on a tablet | CalbarTech', 'Android app that tells the front desk who has each key. Up to 200 keys, voice search, shift changes and reports, all offline.'),
}

for en in (0, 1):
    paginas = montar(en)
    for nome, corpo in paginas.items():
        f = PAGINAS / ('en' if en else '') / f'{nome}.html'
        s = f.read_text(encoding='utf8')
        if '@@JOGO@@' in corpo:
            jogo = re.search(r'<div class="cp-game__box" data-cp-game>.*?</aside>\s*</div>', s, re.S).group(0)
            corpo = corpo.replace('@@JOGO@@', jogo)
        s = s[:s.index('<main')] + corpo + s[s.index('</main>') + 7:]
        tit, desc = TITULOS[nome, en]
        s = re.sub(r'<title>.*?</title>', f'<title>{tit}</title>', s)
        s = re.sub(r'(<meta name="description" content=")[^"]*', lambda m: m[1] + desc, s)
        s = re.sub(r'(<meta property="og:title" content=")[^"]*', lambda m: m[1] + tit.split(' | ')[0], s)
        s = re.sub(r'(<meta property="og:description" content=")[^"]*', lambda m: m[1] + desc, s)
        f.write_text(s, encoding='utf8', newline='\n')
        print(f, len(s))
