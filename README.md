# Site da CalbarTech

Código de [calbartech.com.br](https://calbartech.com.br): HTML, CSS e JavaScript sem framework, com a cena 3D em Three.js. Português e inglês.

## Pastas

| Pasta | O que tem |
|---|---|
| `paginas/` | Conteúdo de cada página |
| `modelos/` | Partes comuns: topo, menu, rodapé, ícones e botão do WhatsApp |
| `ferramentas/` | `dados.py` (contato, menu e textos comuns), `paginas.py` (textos do Captá e do Control Key) e `montar.py` |
| `src/` | Código do 3D: `cena.js` (abertura), `aparelhos.js` (aparelhos do portfólio) e `desmonte.js` (aparelho que se abre em código) |
| `site/` | Site pronto, publicado no Cloudflare Pages. O HTML daqui é gerado: não edite direto |

## Como mudar algo

Precisa de Python 3.12 ou mais novo e de Node 20 ou mais novo.

```bash
npm install
npm run cena     # só se mexer em src/
npm run montar   # monta o HTML e atualiza o ?v= do CSS e do JS
npm run lint     # confere o JavaScript e a formatação
npx serve site   # abre o site no computador
```

- **Telefone, e-mail ou menu:** `ferramentas/dados.py`.
- **Textos do Captá e do Control Key:** `ferramentas/paginas.py`. As outras páginas ficam em `paginas/`.
- **CSS e JS:** edite em `site/css/` e `site/js/` e rode `npm run montar`. O navegador guarda esses arquivos por um ano e só busca de novo quando o `?v=` muda.
- **Telas dos aparelhos:** salve a imagem nova com o mesmo nome e a mesma proporção em `site/assets/`.

## Como funciona

- **Abertura 3D:** a rolagem leva a câmera por uma parada em cada projeto. Aparelho sem 3D, com economia de dados ou com "reduzir movimento" vê uma imagem parada.
- **Aparelhos do portfólio:** cada bloco `data-aparelho` usa as imagens de dentro dele como tela.
- **Agentes que montam a página:** `js/equipe.js`. O texto já está todo no HTML; o código só revela no ritmo da rolagem.
- **Pausar movimento:** para a abertura, os aparelhos, o vídeo e os agentes.
- **Formulário:** entregue pelo Web3Forms. A `access_key` é pública e só envia mensagens para o e-mail cadastrado.
- **Google Analytics:** `js/medicao.js`. A tag do GA4 só carrega depois do aceite no aviso de cookies, e dá para mudar a escolha em "Preferências de cookies", no rodapé. As classes não têm "cookies" no nome porque bloqueadores, como o do Brave, escondem esses elementos. O ID da métrica fica em `ferramentas/dados.py`.
- **Segurança e cache:** `site/_headers`.
