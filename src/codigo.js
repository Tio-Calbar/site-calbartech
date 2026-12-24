/* CalbarTech: desenha as janelas de código e a placa de circuito usadas quando o aparelho se desmonta.
   O texto vem do próprio HTML da página: quem usa leitor de tela ou está sem 3D lê o mesmo código. */
const PALAVRAS = {
  dart: 'int if return null final const bool for in true false',
  kotlin: 'fun val var if return null else object override suspend in true false for by',
  sql: 'create function policy on for select insert update to using returns perform into from where and or not in is null limit order by set with as begin end if then else authenticated language security definer'
};
const COR = {
  base: '#D7DDF5',
  fraca: '#7C86AE',
  texto: '#A5E8B4',
  numero: '#FFC58A',
  chave: '#A79FFF',
  tipo: '#7FE0F2',
  funcao: '#8DB8FF',
  certo: '#4BE08F'
};

function pedacos(linha, lingua) {
  if (lingua === 'terminal') {
    if (/^\$/.test(linha)) return [[linha, COR.base]];
    const m = linha.match(/^(\s*✓)(.*)$/);
    return m
      ? [
          [m[1], COR.certo],
          [m[2], COR.base]
        ]
      : [[linha, COR.fraca]];
  }
  const chaves = new Set(PALAVRAS[lingua].split(' ')),
    saida = [];
  const regra =
    /(\/\/.*$|--.*$)|('[^']*'|"[^"]*"|`[^`]*`)|(\b\d+\b)|([A-Za-zÀ-ú_][\wÀ-ú]*)(?=(\s*\()?)|(\s+|[^\sA-Za-zÀ-ú_\d]+?)/g;
  for (const m of linha.matchAll(regra)) {
    const [t, nota, texto, numero, nome, chama] = m;
    const cor = nota
      ? COR.fraca
      : texto
        ? COR.texto
        : numero
          ? COR.numero
          : nome
            ? chaves.has(lingua === 'sql' ? nome.toLowerCase() : nome)
              ? COR.chave
              : chama
                ? COR.funcao
                : /^[A-ZÀ-Ú]/.test(nome)
                  ? COR.tipo
                  : COR.base
            : COR.base;
    saida.push([t, cor]);
  }
  return saida;
}

function redondo(x, l, a, r) {
  x.beginPath();
  x.moveTo(r, 0);
  x.arcTo(l, 0, l, a, r);
  x.arcTo(l, a, 0, a, r);
  x.arcTo(0, a, 0, 0, r);
  x.arcTo(0, 0, l, 0, r);
  x.closePath();
}

export function pintarCodigo(texto, lingua, arquivo, luz, L = 1600, A = 1000) {
  const c = document.createElement('canvas');
  c.width = L;
  c.height = A;
  const x = c.getContext('2d'),
    barra = 92,
    linhas = texto.replace(/\s+$/, '').split('\n');
  const fundo = x.createLinearGradient(0, 0, L, A);
  fundo.addColorStop(0, '#141A38');
  fundo.addColorStop(1, '#0B0F24');
  x.fillStyle = fundo;
  x.fillRect(0, 0, L, A);
  x.fillStyle = 'rgba(255,255,255,.055)';
  x.fillRect(0, 0, L, barra);
  x.fillStyle = luz;
  x.fillRect(0, barra - 5, L, 5);
  x.font = '500 34px "JetBrains Mono", monospace';
  x.textBaseline = 'middle';
  x.fillStyle = luz;
  x.beginPath();
  x.arc(56, barra / 2 - 2, 12, 0, 7);
  x.fill();
  x.fillStyle = '#C9D1F2';
  x.fillText(arquivo, 88, barra / 2);
  const maior = Math.max(...linhas.map((l) => l.length)),
    margem = 60;
  const corpo = Math.min(56, (L - margem * 2) / (maior * 0.6), (A - barra - 84) / (linhas.length * 1.5));
  x.font = `500 ${corpo}px "JetBrains Mono", monospace`;
  const alto = corpo * 1.5,
    largo = x.measureText('M').width;
  let y = barra + (A - barra - alto * linhas.length) / 2 + alto / 2;
  for (const l of linhas) {
    let px = margem;
    for (const [t, cor] of pedacos(l, lingua)) {
      x.fillStyle = cor;
      x.fillText(t, px, y);
      px += t.length * largo;
    }
    y += alto;
  }
  x.strokeStyle = luz;
  x.globalAlpha = 0.55;
  x.lineWidth = 6;
  redondo(x, L, A, 40);
  x.stroke();
  return c;
}

// O miolo do aparelho: uma placa com os nomes das tecnologias nos chips
export function pintarPlaca(nomes, luz, L = 1280, A = 800) {
  const c = document.createElement('canvas');
  c.width = L;
  c.height = A;
  const x = c.getContext('2d');
  x.fillStyle = '#0A1030';
  x.fillRect(0, 0, L, A);
  let n = 11;
  const sorte = () => (n = (n * 16807) % 2147483647) / 2147483647;
  const chips = nomes.map((nome, i) => {
    const colunas = nomes.length > 3 ? 2 : nomes.length,
      linha = Math.floor(i / colunas),
      coluna = i % colunas,
      fileiras = Math.ceil(nomes.length / colunas);
    const w = nomes.length > 3 ? 420 : 330,
      h = 190;
    return { nome, x: ((coluna + 0.5) * L) / colunas - w / 2, y: ((linha + 0.5) * A) / fileiras - h / 2, w, h };
  });
  x.lineWidth = 4;
  x.lineCap = 'round';
  x.lineJoin = 'round';
  chips.forEach((q) => {
    for (let i = 0; i < 9; i++)
      for (const lado of [-1, 1]) {
        const px = q.x + 28 + (i * (q.w - 56)) / 8,
          py = lado < 0 ? q.y : q.y + q.h,
          d = 34 + sorte() * 120,
          vai = (sorte() - 0.5) * 220;
        x.strokeStyle = i % 3 ? 'rgba(96,130,255,.42)' : luz;
        x.beginPath();
        x.moveTo(px, py);
        x.lineTo(px, py + lado * d);
        x.lineTo(px + vai, py + lado * (d + Math.abs(vai) * 0.5));
        x.stroke();
        x.fillStyle = x.strokeStyle;
        x.beginPath();
        x.arc(px + vai, py + lado * (d + Math.abs(vai) * 0.5), 7, 0, 7);
        x.fill();
      }
  });
  chips.forEach((q) => {
    x.save();
    x.translate(q.x, q.y);
    redondo(x, q.w, q.h, 20);
    x.fillStyle = '#1A2350';
    x.fill();
    x.strokeStyle = luz;
    x.lineWidth = 5;
    x.stroke();
    x.fillStyle = '#fff';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.font = `600 ${Math.min(54, (q.w - 50) / (q.nome.length * 0.6))}px "Sora Variable", Sora, sans-serif`;
    x.fillText(q.nome, q.w / 2, q.h / 2 + 3);
    x.restore();
  });
  return c;
}
