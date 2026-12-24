"""O que se repete no site: contato, menu e textos comuns. Mude aqui e rode: python3 ferramentas/montar.py"""

ZAP = '5551980103049'
EMAIL = 'contato@calbartech.com.br'
GA4 = 'G-TYER25YFGL'  # ID da métrica no Google Analytics

# Submenu Portfólio: (endereço, cor, (nome, descrição) em português, (nome, descrição) em inglês)
PROJETOS = [
    ('controlkey', '#3BDD8E', ('Control Key', 'Chaves da portaria no tablet'), ('Control Key', 'Front desk keys on a tablet')),
    ('capta', '#FFA98F', ('Captá Gestão', 'CRM e Marketing para faculdades'), ('Captá Gestão', 'CRM and Marketing for colleges')),
    ('#la-galga', '#D8CBA4', ('La Galga', 'Comedouro montado pelo cliente'), ('La Galga', 'Feeders built by the customer')),
    ('#calendario', '#F2B45C', ('Calendário por Setor', 'Todos os setores no mesmo mural'), ('Department Calendar', 'Every department on one board')),
    ('#pauta', '#22D3EE', ('Pauta', 'Vagas jurídicas em um lugar só'), ('Pauta', 'Legal jobs in one place')),
]

TEXTOS = {
    'pt': {
        'menu': 'Menu principal', 'inicio': 'Início', 'servicos': 'Serviços', 'portfolio': 'Portfólio', 'como': 'Como funciona',
        'sobre': 'Sobre', 'contato': 'Contato', 'zap': 'Falar no WhatsApp', 'abrir': 'Abrir menu', 'fechar': 'Fechar menu',
        'idioma': 'Idioma', 'pagina-inicial': 'CalbarTech, página inicial', 'topo': 'CalbarTech, voltar ao início',
        'lema': 'SITES · APPS · AUTOMAÇÃO', 'telefone': '(51) 98010-3049',
        'privacidade': 'Política de privacidade', 'privacidade-url': 'privacidade',
        'cookies': 'Cookies', 'cookies-sim': 'Aceitar', 'cookies-nao': 'Recusar', 'cookies-mudar': 'Preferências de cookies',
        'cookies-texto': 'Posso usar cookies do Google Analytics para contar as visitas e melhorar o site? Eles só ligam se você aceitar.',
    },
    'en': {
        'menu': 'Main menu', 'inicio': 'Home', 'servicos': 'Services', 'portfolio': 'Portfolio', 'como': 'How it works',
        'sobre': 'About', 'contato': 'Contact', 'zap': 'Chat on WhatsApp', 'abrir': 'Open menu', 'fechar': 'Close menu',
        'idioma': 'Language', 'pagina-inicial': 'CalbarTech, home page', 'topo': 'CalbarTech, back to top',
        'lema': 'WEBSITES · APPS · AUTOMATION', 'telefone': '+55 51 98010-3049',
        'privacidade': 'Privacy policy', 'privacidade-url': 'privacy',
        'cookies': 'Cookies', 'cookies-sim': 'Accept', 'cookies-nao': 'Decline', 'cookies-mudar': 'Cookie preferences',
        'cookies-texto': 'May I use Google Analytics cookies to count visits and improve this website? They only turn on if you accept.',
    },
}

# Cada página: endereço em português e em inglês, estilos e mensagem que já vai escrita no WhatsApp.
# Sem mensagem, a página usa o topo simples, sem menu.
PAGINAS = {
    'index': ('', '', ['style', 'home', 'equipe'], ('Olá! Vim pelo site da CalbarTech', 'Hi! I found you on calbartech.com.br')),
    'capta': ('capta', 'capta', ['style', 'projeto', 'capta', 'equipe'], ('Olá! Vim pela página do Captá', 'Hi! I found the Captá page')),
    'controlkey': ('controlkey', 'controlkey', ['style', 'projeto', 'controlkey', 'equipe'], ('Olá! Vim pela página do Control Key', 'Hi! I found the Control Key page')),
    'privacidade': ('privacidade', 'privacy', ['style'], None),
    'obrigado': ('obrigado', 'thanks', ['style'], None),
    '404': ('', '', ['style'], None),
}
