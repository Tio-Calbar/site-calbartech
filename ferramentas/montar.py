#!/usr/bin/env python3
"""Monta o site: junta paginas/ (conteúdo) com modelos/ (menu, rodapé, ícones) e grava as páginas prontas em site/.
Também põe ?v= no CSS e no JS, para ninguém ver a página nova com o estilo antigo.
Uso: python3 ferramentas/montar.py"""
import hashlib, pathlib, re, urllib.parse
from dados import EMAIL, GA4, PAGINAS, PROJETOS, TEXTOS, ZAP

RAIZ = pathlib.Path(__file__).resolve().parent.parent
SITE, PAGINAS_DIR = RAIZ / 'site', RAIZ / 'paginas'
MODELOS = {m.stem: m.read_text(encoding='utf8').rstrip('\n') for m in (RAIZ / 'modelos').glob('*.html')}
VERSAO = hashlib.sha256(b''.join(f.read_bytes() for f in sorted([*SITE.glob('css/*.css'), *SITE.glob('js/*.js')]))).hexdigest()[:8]


def zap(mensagem):
    return f'https://wa.me/{ZAP}?text=' + urllib.parse.quote(mensagem, safe='!')


def projetos(nome, lingua, casa):
    """Itens do submenu Portfólio, com a página atual marcada."""
    linhas = []
    for alvo, cor, pt, en in PROJETOS:
        titulo, descricao = en if lingua == 'en' else pt
        endereco = casa + alvo if alvo[0] == '#' and nome != 'index' else alvo
        aqui = ' class="is-active" aria-current="page"' if alvo == nome else ''
        linhas.append(f'              <li><a href="{endereco}"{aqui}><i style="--c:{cor}"></i><span>{titulo}<small>{descricao}</small></span></a></li>')
    return '\n'.join(linhas)


def idiomas(nome, lingua):
    """Seletor PT | EN, que leva à mesma página no outro idioma."""
    pt, en, _, mensagem = PAGINAS[nome]
    if nome == '404':
        pt, en = '/', '/en/'
    elif lingua == 'pt':
        pt, en = pt or './', 'en/' + en
    else:
        pt, en = '../' + pt, en or './'
    troca = ' data-lang-link' if mensagem else ''
    linhas = [f'        <div class="lang" role="group" aria-label="{TEXTOS[lingua]["idioma"]}">']
    for endereco, codigo, sigla, atual in ((pt, 'pt-BR', 'PT', lingua == 'pt'), (en, 'en', 'EN', lingua == 'en')):
        estado = 'aria-current="true"' if atual else f'hreflang="{codigo}"'
        linhas.append(f'          <a href="{endereco}" lang="{codigo}" {estado}{troca}>{sigla}</a>')
    return '\n'.join(linhas) + '\n        </div>\n'


def montar(nome, lingua, texto):
    t = TEXTOS[lingua]
    _, _, estilos, mensagem = PAGINAS[nome]
    raiz = '/' if nome == '404' else '../' if lingua == 'en' else ''
    casa = '/' if nome == '404' else './'
    inicial = nome == 'index'
    extras = [MODELOS['simbolo-zap']] * bool(mensagem) + [MODELOS['simbolo-capta']] * (nome == 'capta')
    valores = {
        **MODELOS,
        'menu': '\n' + MODELOS['menu'] + '\n\n' if mensagem else '',
        'acoes': MODELOS['acoes'] + '\n' if mensagem else '',
        'projetos': projetos(nome, lingua, casa),
        'simbolos-extras': ''.join(s + '\n' for s in extras),
        'idiomas': idiomas(nome, lingua),
        'estilos': '\n'.join(f'  <link rel="stylesheet" href="{raiz}css/{e}.css">' for e in estilos),
        'zap-pagina': zap(mensagem[lingua == 'en']) if mensagem else '',
        'zap': ZAP, 'email': EMAIL, 'ga4': GA4, 'raiz': raiz, 'casa': casa, 'pasta': '/' if nome == '404' else '',
        'inicio': '#inicio' if inicial else casa,
        'ancora': '#' if inicial else casa + '#',
        'rotulo-inicio': t['pagina-inicial'],
        'rotulo-rodape': t['topo'] if inicial else t['pagina-inicial'],
        **{'t:' + chave: valor for chave, valor in t.items()},
    }
    while '{{' in texto:  # um modelo pode usar outro
        texto = re.sub(r'\{\{([\w:-]+)\}\}', lambda m: valores[m[1]], texto)
    return re.sub(r'((?:href|src)="(?:\.\./|/)?(?:css|js)/[\w.-]+\.(?:css|js))"', rf'\1?v={VERSAO}"', texto)


if __name__ == '__main__':
    for nome, (pt, en, *_) in PAGINAS.items():
        for lingua, arquivo in (('pt', nome), ('en', 'en/' + (en or nome))):
            origem = PAGINAS_DIR / f'{arquivo}.html'
            if not origem.exists():
                continue  # a página 404 é uma só, nos dois idiomas
            (SITE / f'{arquivo}.html').write_text(montar(nome, lingua, origem.read_text(encoding='utf8')), encoding='utf8', newline='\n')
            print(f'{arquivo}.html')
    print('versão', VERSAO)
