{
const $ = i => document.getElementById(i), LOCAL = 'etq01';
const h = (t, p, ...f) => { const e = document.createElement(t); for (const k in p || {}) k === 'class' ? e.className = p[k] : k.startsWith('on') ? e.addEventListener(k.slice(2), p[k]) : k in e && k !== 'list' ? e[k] = p[k] : e.setAttribute(k, p[k]); e.append(...f.flat().filter(x => x != null && x !== false)); return e; };
const guarda = (k, v) => { try { v === undefined ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const pega = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const rs = v => v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const mil = v => v.toLocaleString('pt-BR');
const dia = d => { const [a, m, x] = d.split('-'); return `${x}/${m}/${a.slice(2)}`; };
const doDia = t => { const d = new Date(t), z = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`; };
const quando = t => { const d = new Date(t); return dia(doDia(t)) + (d.getHours() || d.getMinutes() ? ' às ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : ''); };
const ch = c => String(c).replace(/^0+/, ''), igual = (a, b) => Math.abs(a - b) < .005;
const sem = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
const MOT = { preco: 'Preço diferente', ruim: 'Etiqueta ruim', sem: 'Sem etiqueta' };

// ---------- dados ----------
let produtos = new Map(), ordem = [], dataPreco = '2026-12-23', indice = null;
const base = new Map(), nuvem = new Map(), fila = new Map(Object.entries(pega(LOCAL + 'fila') || {}));
let aba = 'conferir', atual = null, filtro = '', nImp = 30, nFalta = 30;

function lerCsv(txt, sep) {
  const L = []; let l = [], c = '', q = false; txt = txt.replace(/^\ufeff/, '');
  for (let i = 0; i < txt.length; i++) {
    const x = txt[i];
    if (q) { if (x === '"') { if (txt[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += x; }
    else if (x === '"' && c === '') q = true;
    else if (x === sep) { l.push(c); c = ''; }
    else if (x === '\n') { l.push(c.replace(/\r$/, '')); L.push(l); l = []; c = ''; }
    else c += x;
  }
  if (c || l.length) { l.push(c); L.push(l); }
  return L;
}
function usarCatalogo(linhas, data) {
  produtos = new Map(); ordem = [];
  for (const [c, n, k, p, alt, et, v] of linhas) { const o = { c, k: ch(c), n, un: k, p: +p, alt, et, v: v === '1', b: sem(n + ' ' + (et || '')) }; if (!o.k || !(o.p > 0)) continue; produtos.set(o.k, o); ordem.push(o); }
  dataPreco = data; indice = LeitorEtiqueta.indice(ordem.map(o => o.c));
}
const reg = k => { const r = fila.get(k) || nuvem.get(k) || base.get(k); return r && r.st !== 'nada' ? r : null; };
// motivo da impressão, ou null se a etiqueta está em ordem
function precisa(o, r = reg(o.k)) {
  if (!r) return null;
  if (r.st === 'pedir') return r.m || 'preco';
  if ((r.st === 'ok' || r.st === 'impressa') && r.e != null && !igual(r.e, o.p)) return 'preco';
  return null;
}
const paraImprimir = () => { const a = []; for (const o of ordem) { const r = reg(o.k), m = r && precisa(o, r); if (m) a.push({ o, r, m }); } return a.sort((a, b) => a.r.t - b.r.t); };

function gravar(pares, msg) {
  const antes = pares.map(([k]) => [k, reg(k)]);
  for (const [k, r] of pares) fila.set(k, { e: null, m: '', q: 1, o: '', p: $('quem').value.trim(), t: Date.now(), ...r });
  guarda(LOCAL + 'fila', Object.fromEntries(fila)); desenhar(); enviar();
  if (msg) avisar(msg, () => { for (const [k, r] of antes) fila.set(k, r ? { ...r } : { st: 'nada', e: null, m: '', q: 1, o: '', p: '', t: Date.now() }); guarda(LOCAL + 'fila', Object.fromEntries(fila)); desenhar(); enviar(); if (atual) mostrar(atual); });
}
let tt; function avisar(m, desf) { const t = $('toast'); t.firstElementChild.textContent = m; t.lastElementChild.hidden = !desf; t.lastElementChild.onclick = () => { t.hidden = true; desf(); }; t.hidden = false; clearTimeout(tt); tt = setTimeout(() => t.hidden = true, 7000); }

// ---------- lista deste aparelho ----------
// Fora do Claude não há banco de dados: as marcações ficam guardadas no navegador de cada aparelho.
const enviar = () => {};
function estado() {
  const a = $('aviso'); let ok = true; try { localStorage.setItem(LOCAL + 'x', '1'); localStorage.removeItem(LOCAL + 'x'); } catch { ok = false; }
  a.textContent = ok ? '' : 'Este navegador não está guardando as marcações. Saia do modo anônimo antes de conferir.'; a.hidden = ok;
}
const baixar = { save({ filename, data }) { const u = URL.createObjectURL(data instanceof Blob ? data : new Blob([data])), l = h('a', { href: u, download: filename }); document.body.append(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); } };

// ---------- código de barras ----------
function barras(c) {
  const ok = d => { let s = 0; for (let i = d.length - 2, p = 3; i >= 0; i--, p = 4 - p) s += d[i] * p; return (10 - s % 10) % 10 === +d.at(-1); };
  let f = 'CODE128', t = c;
  if (c.length === 8 && ok(c)) f = 'EAN8'; else if (c.length > 10 && c.length < 14 && ok(c.padStart(13, '0'))) { f = 'EAN13'; t = c.padStart(13, '0'); }
  const o = {}; try { JsBarcode(o, t, { format: f, flat: true }); return o.encodings.map(x => x.data).join(''); } catch { return ''; }
}
function trechos(b) { const a = []; for (let i = 0; i < b.length;) { let j = i; while (b[j] === b[i]) j++; if (b[i] === '1') a.push([i, j - i]); i = j; } return a; }
function desenho(c) {
  const b = barras(c), s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS(s.namespaceURI, 'path');
  s.setAttribute('viewBox', `0 0 ${b.length + 14} 10`); s.setAttribute('preserveAspectRatio', 'none'); s.setAttribute('shape-rendering', 'crispEdges'); s.setAttribute('role', 'img'); s.setAttribute('aria-label', 'Código de barras ' + c);
  p.setAttribute('d', trechos(b).map(([x, w]) => `M${x + 7} 0h${w}v10h-${w}z`).join('')); p.setAttribute('fill', '#17140a'); s.append(p); return s;
}
const etiqueta = o => h('div', { class: 'etq' }, h('div', { class: 'n' }, o.et || o.n), h('div', { class: 'r' }, h('div', { class: 'cb' }, desenho(o.c), h('span', {}, o.c)), h('div', { class: 'pr' }, h('small', {}, 'R$'), rs(o.p))));

// ---------- conferir ----------
const linha = (o, extra) => h('button', { class: 'linha', type: 'button', onclick: () => abrir(o) }, h('b', {}, o.n), h('i', {}, rs(o.p)), h('small', {}, extra || o.c));
const vendo = v => { $('conferir').classList.toggle('vendo', v); if (v) scrollTo(0, 0); };
function abrir(o) { ir('conferir'); $('busca').value = ''; $('achados').replaceChildren(); mostrar(o); vendo(true); }
function proximo() { mostrar(null); vendo(false); if (fluxo) { $('cam').scrollIntoView({ block: 'center' }); $('video').play().catch(() => {}); laco(); } else if (innerWidth < 800) scrollTo(0, 0); else $('busca').focus(); }

function mostrar(o) {
  atual = o; const d = $('prod');
  if (!o) {
    const l = ordem.filter(x => x.v && !reg(x.k)).slice(0, 7);
    return d.replaceChildren(h('div', {}, h('h2', {}, 'Próximos a conferir'), h('p', { class: 'mut' }, 'Os mais vendidos que ainda não foram conferidos.')), h('div', {}, l.map(x => linha(x))));
  }
  const r = reg(o.k), m = r && precisa(o, r), kids = [h('div', {}, h('h2', {}, 'O preço certo é este'), o.et && o.et !== o.n && h('p', { class: 'mut' }, o.n)), etiqueta(o)];
  const inf = [`Preço do sistema em ${dia(dataPreco)}` + (o.un === 'KG' ? ', por kg' : '')]; if (o.alt) inf.push(`mudança registrada em ${dia(o.alt)}`);
  kids.push(h('p', { class: 'mut' }, inf.join(' · ')));
  if (r) {
    const q = `${quando(r.t)}${r.p ? ', por ' + r.p : ''}`;
    if (m && r.st === 'pedir') kids.push(h('div', { class: 'nota' }, h('b', {}, 'Já está na lista de impressão. '), `${MOT[m]}${m === 'preco' && r.e != null ? `: a etiqueta marcava ${rs(r.e)}` : ''}. Pedida em ${q}.`));
    else if (m) kids.push(h('div', { class: 'nota' }, h('b', { class: 'ver' }, 'O preço mudou depois da conferência. '), `A etiqueta tinha ${rs(r.e)} em ${q}.`));
    else kids.push(h('div', { class: 'nota' }, r.st === 'impressa' ? `Etiqueta impressa em ${q}.` : r.st === 'retirar' ? 'Há uma etiqueta antiga deste produto para retirar.' : `Etiqueta conferida em ${q}: estava certa.`));
    if (r.o) kids.push(h('div', { class: 'nota' }, h('b', {}, 'Anotação: '), r.o));
  }
  const f = h('div', { class: 'pilha' });
  const perg = () => f.replaceChildren(h('h3', {}, 'E a etiqueta da prateleira?'), h('div', { class: 'op' },
    h('button', { class: 'b', onclick: () => { gravar([[o.k, { st: 'ok', e: o.p }]], 'Etiqueta certa, anotado.'); proximo(); } }, 'Está igual'),
    h('button', { class: 'b a', onclick: pedir }, m ? 'Mudar o pedido' : 'Pedir etiqueta')), h('button', { class: 'b s m', style: 'justify-self:start', onclick: proximo }, fluxo ? 'Escanear outro' : 'Voltar'));
  const pedir = () => {
    let mot = r?.m || 'preco', q = r?.st === 'pedir' ? r.q : 1;
    const val = h('input', { class: 'in', id: 'valor', inputMode: 'decimal', placeholder: 'Ex.: 12,99', autocomplete: 'off' }), cv = h('label', { class: 'c' }, 'Quanto a etiqueta marca? (opcional)', val), out = h('output', {}, q), chs = h('div', { class: 'ch' });
    const pinta = () => { chs.replaceChildren(...Object.entries(MOT).map(([k, t]) => h('button', { type: 'button', 'aria-pressed': k === mot, onclick: () => { mot = k; pinta(); } }, t))); cv.hidden = mot !== 'preco'; };
    pinta();
    f.replaceChildren(h('h3', {}, 'Por que imprimir outra?'), chs, cv, h('div', { class: 'fx' }, h('b', {}, 'Quantas etiquetas'), h('span', { class: 'qt' }, h('button', { type: 'button', 'aria-label': 'Menos', onclick: () => out.value = q = Math.max(1, q - 1) }, '−'), out, h('button', { type: 'button', 'aria-label': 'Mais', onclick: () => out.value = q = Math.min(20, q + 1) }, '+'))),
      h('div', { class: 'op' }, h('button', { class: 'b', onclick: () => {
        const e = parseFloat(val.value.replace(/\./g, val.value.includes(',') ? '' : '.').replace(',', '.'));
        if (mot === 'preco' && e > 0 && igual(e, o.p)) { val.setCustomValidity('Esse valor é igual ao do sistema. Escolha outro motivo ou toque em “Está igual”.'); val.reportValidity(); val.oninput = () => val.setCustomValidity(''); return; }
        gravar([[o.k, { st: 'pedir', m: mot, q, e: mot === 'preco' ? (e > 0 ? e : null) : mot === 'ruim' ? o.p : null }]], 'Pedido enviado para a lista de impressão.'); proximo();
      } }, 'Enviar para impressão'), h('button', { class: 'b s', onclick: perg }, 'Cancelar')));
  };
  perg(); kids.push(f); d.replaceChildren(...kids.filter(Boolean));
}

function naoAchei(c) {
  atual = null; const nome = h('input', { class: 'in', id: 'nomenovo', placeholder: 'Nome do produto', autocomplete: 'off' }), k = ch(c);
  const kg = c.length === 13 && c[0] === '2' ? [...new Set([c.slice(1, 5), c.slice(1, 6), c.slice(1, 7)].map(x => ch(x)))].map(x => produtos.get(x)).filter(Boolean) : [];
  $('prod').replaceChildren(h('div', {}, h('h2', {}, 'Código sem cadastro na lista'), h('p', {}, `${c} não está nos preços de ${dia(dataPreco)}.`)),
    kg.length ? h('div', {}, h('p', { class: 'mut' }, 'Parece etiqueta de balança. Pode ser:'), kg.map(x => linha(x))) : '',
    h('label', { class: 'c' }, 'Anote o nome para verificar no sistema', nome),
    h('div', { class: 'op' }, h('button', { class: 'b', onclick: () => { gravar([[k, { st: 'sem', o: nome.value.trim() }]], 'Anotado em Andamento.'); proximo(); } }, 'Anotar'), h('button', { class: 'b s', onclick: proximo }, 'Voltar')));
  $('busca').value = ''; vendo(true);
}
const lido = c => { c = c.trim(); const o = produtos.get(ch(c)); o ? abrir(o) : naoAchei(c); };

function buscar(q) {
  q = q.trim(); if (!q) return [];
  if (/^\d+$/.test(q)) { const x = produtos.get(ch(q)); return [...(x ? [x] : []), ...(q.length > 3 ? ordem.filter(o => o !== x && o.c.includes(q)) : [])].slice(0, 12); }
  const t = sem(q).split(/\s+/), a = []; for (const o of ordem) if (t.every(x => o.b.includes(x)) && a.push(o) > 13) break; return a;
}
$('busca').addEventListener('input', e => { const l = buscar(e.target.value); $('achados').replaceChildren(...(l.length ? l.map(o => linha(o)) : e.target.value.trim().length > 2 ? [h('p', { class: 'mut' }, 'Nenhum produto com esse nome ou código.')] : [])); });
$('busca').addEventListener('keydown', e => { if (e.key !== 'Enter') return; const q = e.target.value.trim(), l = buscar(q); if (/^\d{1,14}$/.test(q)) { e.target.value = ''; $('achados').replaceChildren(); lido(q); } else if (l.length) abrir(l[0]); });
$('quem').value = pega(LOCAL + 'quem') || ''; $('quem').addEventListener('change', e => guarda(LOCAL + 'quem', e.target.value.trim()));

// ---------- câmera ----------
let fluxo = null, rodando = false, nativo = null, som = null, votos = new Map(), ultimo = '', vez = 0;
const tela = document.createElement('canvas'), ctx = tela.getContext('2d', { willReadFrequently: true });
const script = u => new Promise((ok, no) => { const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = no; document.head.append(s); });
let motor; function preparar() { // leitor do próprio navegador ou, sem ele, o ZBar
  return motor ||= (async () => {
    try { const f = await BarcodeDetector.getSupportedFormats(), q = ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128'].filter(x => f.includes(x)); if (q.includes('ean_13')) { nativo = new BarcodeDetector({ formats: q }); return async () => (await nativo.detect(tela)).map(r => [r.format, r.rawValue]); } } catch {}
    try { await script('https://cdn.jsdelivr.net/npm/@undecaf/zbar-wasm@0.11.0/dist/inlined/index.js'); await zbarWasm.scanImageData(new ImageData(8, 8)); return async im => (await zbarWasm.scanImageData(im)).map(s => [s.typeName.replace('ZBAR_', ''), s.decode()]); } catch {}
    return async () => [];
  })();
}
function escolher(l) { for (const [f, c] of l) { if (!/^\d+$/.test(c)) continue; if (produtos.has(ch(c))) return c; if (/ean|upc/i.test(f) && c.length > 7) { if (c === ultimo) return c; ultimo = c; } } return null; }
const cinza = im => { const d = im.data, o = new Uint8Array(im.width * im.height); for (let i = 0, j = 0; j < o.length; i += 4, j++) o[j] = (d[i] * 77 + d[i + 1] * 151 + d[i + 2] * 28) >> 8; return o; };
async function laco() {
  if (rodando) return; rodando = true; votos.clear(); ultimo = ''; const v = $('video'), le = await preparar();
  while (fluxo && !atual && aba === 'conferir') {
    if (v.readyState > 1 && v.videoWidth) {
      const bx = $('cam').getBoundingClientRect(), ar = bx.width / bx.height, W = v.videoWidth, H = v.videoHeight, cw = Math.min(W, H * ar), hh = Math.min(H, W / ar) * .62, e = Math.min(1, 1280 / cw);
      tela.width = cw * e | 0; tela.height = hh * e | 0; ctx.drawImage(v, (W - cw) / 2, (H - hh) / 2, cw, hh, 0, 0, tela.width, tela.height);
      const im = ctx.getImageData(0, 0, tela.width, tela.height); let c = null;
      try { c = escolher(await le(im)); } catch {}
      if (!c) { for (const [k, n] of votos) n < .5 ? votos.delete(k) : votos.set(k, n * .75); const g = cinza(im), L = LeitorEtiqueta; vez++ % 2 ? L.votar(g, tela.width, tela.height, indice, 26, votos) : L.votar(...L.metade(g, tela.width, tela.height), indice, 26, votos); c = L.vencedor(votos); }
      if (c && fluxo) { rodando = false; apito(); return lido(c); }
    }
    await new Promise(r => setTimeout(r, 60));
  }
  rodando = false;
}
function apito() { navigator.vibrate?.(60); try { const o = som.createOscillator(), g = som.createGain(); o.frequency.value = 1500; g.gain.value = .12; o.connect(g).connect(som.destination); o.start(); o.stop(som.currentTime + .09); } catch {} }
function fechar() { fluxo?.getTracks().forEach(t => t.stop()); fluxo = null; $('video').srcObject = null; $('video').hidden = $('mira').hidden = $('luz').hidden = $('fechar').hidden = true; $('ini').hidden = false; }
$('abrir').onclick = async () => {
  const b = $('abrir'); b.disabled = true; try { som ||= new AudioContext(); } catch {}
  try {
    fluxo = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } } });
    const v = $('video'), t = fluxo.getVideoTracks()[0], c = t.getCapabilities?.() || {}; v.srcObject = fluxo; v.hidden = $('mira').hidden = $('fechar').hidden = false; $('ini').hidden = true;
    if (c.focusMode?.includes('continuous')) t.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }).catch(() => {});
    $('luz').hidden = !c.torch; let on = false; $('luz').onclick = () => t.applyConstraints({ advanced: [{ torch: on = !on }] }).catch(() => {});
    t.onended = fechar; await v.play().catch(() => {}); if (atual) mostrar(null); laco();
  } catch (e) {
    fechar(); $('camtxt').textContent = e.name === 'NotFoundError' ? 'Este aparelho não tem câmera. Use a busca abaixo.' : 'A câmera não abriu. Se você acabou de permitir, toque de novo. Confira se o navegador tem permissão para usar a câmera, ou use “Ler de uma foto”.';
  }
  b.disabled = false;
};
$('fechar').onclick = fechar;
document.addEventListener('visibilitychange', () => { if (document.hidden && fluxo) fechar(); });
$('foto').addEventListener('change', async e => {
  const f = e.target.files[0], m = $('fotomsg'); e.target.value = ''; if (!f) return; m.textContent = 'Lendo a foto…';
  try {
    const b = await createImageBitmap(f), le = await preparar(); let c = null; ultimo = '';
    for (const [lim, corte] of [[1900, 1], [1100, 1], [1500, .6]]) {
      const w = b.width * corte, y = b.height * corte, k = Math.min(1, lim / Math.max(w, y)); tela.width = w * k | 0; tela.height = y * k | 0;
      ctx.drawImage(b, (b.width - w) / 2, (b.height - y) / 2, w, y, 0, 0, tela.width, tela.height); const im = ctx.getImageData(0, 0, tela.width, tela.height);
      try { const l = await le(im); c = escolher(l) || escolher(l); } catch {}
      c ||= LeitorEtiqueta.ler(cinza(im), tela.width, tela.height, indice); if (c) break;
    }
    if (c) { m.textContent = ''; apito(); lido(c); } else m.textContent = 'Não consegui ler. Chegue mais perto do código, sem reflexo, ou digite o número.';
  } catch { m.textContent = 'Não consegui abrir essa foto.'; }
});

// ---------- imprimir ----------
function visiveis() { return paraImprimir().filter(x => !filtro || x.m === filtro); }
function telaImprimir() {
  const t = paraImprimir(), l = visiveis(), et = l.reduce((s, x) => s + (x.r.q || 1), 0);
  $('imptit').textContent = t.length ? `${mil(et)} ${et > 1 ? 'etiquetas' : 'etiqueta'} para imprimir` : 'Nenhuma etiqueta para imprimir';
  $('impsub').textContent = t.length ? 'Na ordem em que foram pedidas. Leia os códigos da tela com o leitor do computador, copie todos de uma vez ou baixe o PDF.' : 'Os pedidos feitos em Conferir aparecem aqui.';
  $('filtros').replaceChildren(...(t.length ? [['', 'Todas', t.length], ...Object.entries(MOT).map(([k, n]) => [k, n, t.filter(x => x.m === k).length])] : []).filter(x => x[2]).map(([k, n, q]) => h('button', { type: 'button', 'aria-pressed': k === filtro, onclick: () => { filtro = k; nImp = 30; telaImprimir(); } }, `${n} ${q}`)));
  $('copiar').hidden = $('todas').hidden = !l.length; $('pdf').hidden = !l.length; $('mandar').hidden = !l.length || !navigator.share;
  $('todas').textContent = `Marcar ${l.length > 1 ? 'as ' + l.length : 'esta'} como impressas`; $('todas').onclick = () => { $('todas').textContent = 'Confirmar: já imprimi'; $('todas').onclick = () => { gravar(l.map(x => [x.o.k, feita(x)]), `${l.length} marcadas como impressas.`); }; };
  $('lista').replaceChildren(...l.slice(0, nImp).map(x => { const { o, r, m } = x;
    const de = m === 'preco' ? (r.e != null ? ['A etiqueta marca ', h('s', {}, rs(r.e)), ' e o certo é ', h('b', {}, rs(o.p)), '.'] : ['Preço diferente do sistema.']) : [MOT[m] + '.'];
    return h('article', { class: 'imp' }, etiqueta(o), h('p', {}, de, r.q > 1 ? h('b', {}, ` ${r.q} etiquetas.`) : '', r.o ? ' ' + r.o + '.' : ''), h('p', { class: 'mut' }, (r.st === 'pedir' ? 'Pedida em ' : 'Conferida em ') + quando(r.t) + (r.p ? ' por ' + r.p : '')),
      h('div', { class: 'fx' }, h('button', { class: 'b m', onclick: () => gravar([[o.k, feita(x)]], 'Marcada como impressa.') }, 'Impressa'), h('button', { class: 'b s m', onclick: () => gravar([[o.k, { st: 'ok', e: o.p }]], 'Tirada da lista.') }, 'Não precisa'))); }));
  $('mais').hidden = l.length <= nImp;
  const ret = [], imp = [], hoje = doDia(Date.now()); for (const o of ordem) { const r = reg(o.k); if (r?.st === 'retirar') ret.push([o, r]); else if (r?.st === 'impressa' && doDia(r.t) === hoje && !precisa(o, r)) imp.push([o, r]); }
  const item = (o, tx, bt, fn) => h('div', { class: 'item' }, h('div', {}, h('b', {}, o.n), h('p', { class: 'mut' }, tx)), h('button', { class: 'b s m', onclick: fn }, bt));
  const sec = (id, n, tit, l) => { $(id).hidden = !n; $(id).firstElementChild.textContent = tit; $(id).lastElementChild.replaceChildren(...l); };
  sec('dret', ret.length, `Etiquetas antigas para retirar da prateleira (${ret.length})`, ret.sort((a, b) => a[1].t - b[1].t).map(([o, r]) => item(o, r.o, 'Já retirei', () => gravar([[o.k, { st: 'ok', e: o.p }]], 'Anotado.'))));
  sec('dimp', imp.length, `Impressas hoje (${imp.length})`, imp.sort((a, b) => b[1].t - a[1].t).map(([o, r]) => item(o, `R$ ${rs(o.p)} · ${o.c}`, 'Voltar para a lista', () => gravar([[o.k, { st: 'pedir', m: 'ruim', e: o.p, q: r.q }]], 'De volta à lista.'))));
}
const feita = x => ({ st: 'impressa', e: x.o.p, q: x.r.q || 1, o: x.r.o || '' });
$('mais').onclick = () => { nImp += 60; telaImprimir(); };
$('copiar').onclick = async () => { const l = visiveis(); try { await navigator.clipboard.writeText(l.flatMap(x => Array(x.r.q || 1).fill(x.o.c)).join('\n')); avisar(`${l.length} códigos copiados, um por linha.`); } catch { avisar('Não deu para copiar neste navegador.'); } };
$('mandar').onclick = async () => { const l = visiveis(); try { await navigator.share({ title: 'Etiquetas para imprimir', text: `Etiquetas para imprimir (${l.length})\n` + l.map(x => `${x.o.c} - ${x.o.et || x.o.n} - R$ ${rs(x.o.p)}${x.r.q > 1 ? ` (${x.r.q}x)` : ''}`).join('\n') }); } catch {} };
$('pdf').onclick = async () => {
  const b = $('pdf'), l = visiveis().flatMap(x => Array(x.r.q || 1).fill(x.o)); b.disabled = true; b.textContent = 'Montando o PDF…';
  try {
    if (!window.jspdf) await script('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js');
    const d = new jspdf.jsPDF({ unit: 'mm', format: 'a4' }), W = 97, H = 31;
    l.forEach((o, i) => {
      const n = i % 18; if (i && !n) d.addPage(); const x = 8 + (n % 2) * W, y = 9 + (n >> 1) * H;
      d.setDrawColor(170); d.setLineWidth(.15); d.rect(x, y, W, H); d.setTextColor(0); d.setFont('helvetica', 'bold'); d.setFontSize(10.5);
      d.text(d.splitTextToSize(o.et || o.n, W - 8).slice(0, 2), x + 4, y + 5.6);
      const c = barras(o.c), u = Math.min(.36, 42 / c.length); d.setFillColor(0); for (const [a, w] of trechos(c)) d.rect(x + 5 + a * u, y + 13, w * u, 10.5, 'F');
      d.setFont('helvetica', 'normal'); d.setFontSize(9); d.text(o.c, x + 5 + c.length * u / 2, y + 27.4, { align: 'center' });
      d.setFont('helvetica', 'bold'); d.setFontSize(28); d.text(rs(o.p), x + W - 4, y + 26, { align: 'right' }); const lp = d.getTextWidth(rs(o.p)); d.setFontSize(10); d.text('R$', x + W - 5.5 - lp, y + 19.4, { align: 'right' });
    });
    await baixar.save({ filename: `etiquetas-${doDia(Date.now())}.pdf`, data: d.output('blob') });
  } catch (e) { if (e?.code !== 'declined') avisar('Não deu para baixar o PDF aqui. Abra a página no navegador do computador.'); }
  b.disabled = false; b.textContent = 'Baixar etiquetas em PDF';
};

// ---------- andamento ----------
function telaAndamento() {
  const v = ordem.filter(o => o.v), f = v.filter(o => reg(o.k)).length, falta = v.filter(o => !reg(o.k)), hj = doDia(Date.now()); let n = 0; for (const o of ordem) { const r = reg(o.k); if (r && doDia(r.t) === hj) n++; }
  $('feitos').textContent = mil(f); $('feitostxt').textContent = `de ${mil(v.length)} produtos que tiveram venda na loja nos últimos 90 dias já foram conferidos.`; $('barra').style.width = 100 * f / (v.length || 1) + '%'; $('hoje').textContent = `Hoje: ${mil(n)} ${n === 1 ? 'produto conferido' : 'produtos conferidos'}.`;
  $('faltam').replaceChildren(...falta.slice(0, nFalta).map(o => linha(o))); $('faltamais').hidden = falta.length <= nFalta;
  const s = []; const vistos = new Set([...base.keys(), ...nuvem.keys(), ...fila.keys()]); for (const k of vistos) { const r = reg(k); if (r?.st === 'sem' && !produtos.has(k)) s.push([k, r]); }
  $('semcad').replaceChildren(...(s.length ? [h('h3', {}, `Códigos sem cadastro na lista (${s.length})`), h('p', { class: 'mut' }, 'Verifique no sistema se o código está certo ou se falta cadastrar.'), ...s.map(([k, r]) => h('div', { class: 'item' }, h('div', {}, h('b', {}, r.o || 'Sem nome'), h('p', { class: 'mut' }, k + (r.e ? ` · a etiqueta marca ${rs(r.e)}` : ''))), h('button', { class: 'b s m', onclick: () => gravar([[k, { st: 'nada' }]], 'Tirado da lista.') }, 'Resolvido')))] : []));
}
$('faltamais').onclick = () => { nFalta += 60; telaAndamento(); };
$('csv').addEventListener('change', async e => {
  const f = e.target.files[0], m = $('csvmsg'); e.target.value = ''; if (!f) return;
  try {
    let t = await f.text(); if (t.includes('\ufffd')) t = new TextDecoder('windows-1252').decode(await f.arrayBuffer());
    const L = lerCsv(t, ';'), c = L.shift().map(x => x.trim()), i = n => c.indexOf(n), [ib, ip, iu, iv, iq] = ['codigo_barras', 'produto', 'unidade', 'preco_loja_01', 'vendido_90d_loja_01'].map(i);
    if (ib < 0 || ip < 0 || iv < 0) throw 'O arquivo precisa ter as colunas codigo_barras, produto e preco_loja_01, separadas por ponto e vírgula.';
    const nu = x => parseFloat((x || '').replace(/\./g, '').replace(',', '.')), data = (f.name.match(/20\d{6}/) || [''])[0].replace(/(....)(..)(..)/, '$1-$2-$3') || doDia(Date.now()), out = []; let mud = 0, nov = 0, et = 0;
    if (data < dataPreco) throw `Este arquivo é de ${dia(data)}, mais antigo que os preços em uso (${dia(dataPreco)}).`;
    for (const l of L) {
      const b = (l[ib] || '').replace(/[^\d]/g, ''), p = nu(l[iv]); if (!b || !(p > .02) || p > 1e5) continue;
      const a = produtos.get(ch(b)); let alt = a?.alt || ''; if (!a) nov++; else if (!igual(a.p, p)) { mud++; alt = data; const r = reg(a.k); if (r && r.e != null && !igual(r.e, p) && !precisa(a, r)) et++; }
      out.push([b, l[ip].replace(/;/g, ','), iu < 0 ? 'UN' : l[iu] === 'KG' ? 'KG' : 'UN', p.toFixed(2), alt, a?.et || '', iq < 0 ? (a?.v ? '1' : '0') : nu(l[iq]) > 0 ? '1' : '0']);
    }
    if (out.length < 100) throw 'Achei poucos produtos com preço nesse arquivo. Confira se é o CSV certo.';
    m.replaceChildren(h('div', { class: 'nota pilha' }, h('p', {}, h('b', {}, `${mil(out.length)} produtos, preços de ${dia(data)}. `), `${mil(mud)} ${mud === 1 ? 'preço mudou' : 'preços mudaram'} e ${mil(nov)} ${nov === 1 ? 'produto é novo' : 'produtos são novos'}. ${mil(et)} ${et === 1 ? 'etiqueta já conferida vai' : 'etiquetas já conferidas vão'} para a lista de impressão.`),
      h('div', { class: 'fx' }, h('button', { class: 'b m', onclick: ev => aplicar(out, data, m, ev.target) }, 'Usar estes preços'), h('button', { class: 'b s m', onclick: () => m.replaceChildren() }, 'Cancelar'))));
  } catch (er) { m.replaceChildren(h('p', { class: 'ver' }, typeof er === 'string' ? er : 'Não consegui ler esse arquivo.')); }
});
async function aplicar(out, data, m, b) {
  b.disabled = true; b.textContent = 'Salvando…'; const txt = out.map(l => l.map(x => /["\n]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x).join(';') + '\n').join('');
  guarda(LOCAL + 'cat', { data, txt });
  usarCatalogo(out, data); desenhar();
  m.replaceChildren(h('div', { class: 'nota pilha' }, h('p', {}, h('b', {}, `Preços de ${dia(data)} em uso neste aparelho. `), 'Para os outros aparelhos também receberem, baixe o arquivo abaixo e troque o produtos.csv no GitHub.'),
    h('div', {}, h('button', { class: 'b m', onclick: () => baixar.save({ filename: 'produtos.csv', data: `codigo;produto;un;preco;alterado;etiqueta;vende;${data}
${txt}` }) }, 'Baixar produtos.csv'))));
}

// ---------- telas ----------
function desenhar() {
  const n = paraImprimir().reduce((s, x) => s + (x.r.q || 1), 0); $('nimp').textContent = mil(n);
  $('sub').textContent = `Preços de ${dia(dataPreco)} · ${mil(ordem.length)} produtos`;
  if (aba === 'imprimir') telaImprimir(); else if (aba === 'andamento') telaAndamento(); else if (!atual && !$('nomenovo')) mostrar(null); estado();
}
function ir(a) { if (a === aba) return; if (fluxo && a !== 'conferir') fechar(); aba = a; for (const s of ['conferir', 'imprimir', 'andamento']) $(s).hidden = s !== a; document.querySelectorAll('nav button').forEach(b => b.dataset.aba === a ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')); if (location.hash.slice(1) !== a) history.replaceState(null, '', '#' + a); scrollTo(0, 0); desenhar(); }
document.querySelectorAll('nav button').forEach(b => b.onclick = () => ir(b.dataset.aba));
addEventListener('hashchange', () => { const a = location.hash.slice(1); if (['conferir', 'imprimir', 'andamento'].includes(a)) ir(a); });

async function iniciar(s) {
  try {
    const [a, b] = await Promise.all(['produtos.csv', 'conferidos.csv'].map(async u => { const r = await fetch(u); if (!r.ok) throw u; return lerCsv(await r.text(), ';'); }));
    const cab = a.shift(), g = pega(LOCAL + 'cat'); b.shift(); if (/^\d{4}-\d\d-\d\d$/.test(cab[7])) dataPreco = cab[7];
    if (g && g.data > dataPreco) usarCatalogo(lerCsv(g.txt, ';'), g.data); else { usarCatalogo(a, dataPreco); guarda(LOCAL + 'cat'); } b.forEach(([c, e, st, m, q, o, d], i) => { const [y, mo, x] = d.split('-').map(Number); base.set(ch(c), { e: e ? +e : null, st, m, q: +q, o, p: '', t: +new Date(y, mo - 1, x) + i }); });
  } catch { $('sub').textContent = 'Não consegui carregar os preços. Atualize a página.'; return; }
  const alvo = s?.aba || location.hash.slice(1); if (['imprimir', 'andamento'].includes(alvo)) ir(alvo);
  desenhar(); if (s?.k && produtos.get(s.k)) { mostrar(produtos.get(s.k)); vendo(true); } if (s?.q) { $('busca').value = s.q; $('busca').dispatchEvent(new Event('input')); }
  if (matchMedia('(pointer:fine)').matches && aba === 'conferir') $('busca').focus({ preventScroll: true });
}
iniciar();
}
