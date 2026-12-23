/* Leitor das etiquetas de prateleira da loja.
   As etiquetas saem em Code 128, de ponta-cabeça e com o FIM cortado na borda esquerda.
   Um leitor comum precisa desse fim e desiste. Aqui a leitura parte do início do código,
   aproveita os símbolos inteiros e confere o resultado com o cadastro. */
(function (g) {
  const P = ('212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232').split(' ');
  // distâncias entre bordas do mesmo tipo: não mudam quando a tinta engorda ou afina as barras
  const E = P.map(p => { const w = [...p].map(Number); return [w[0] + w[1], w[1] + w[2], w[2] + w[3], w[3] + w[4], w[4] + w[5], w[0] + w[2] + w[4]]; });

  const LIM = { min: 6, f: .06, sim: 1.8, ini: 1.1 };

  // bordas de uma linha de cinza, com posição em subpixel. [posição, 1 = começa barra]
  function bordas(a) {
    const n = a.length, ext = []; let lo = a[0], hi = a[0], pl = 0, ph = 0, dir = 0, mx = 0, mn = 255;
    for (let i = 0; i < n; i++) { if (a[i] > mx) mx = a[i]; if (a[i] < mn) mn = a[i]; }
    const h = Math.max(LIM.min, (mx - mn) * LIM.f);
    for (let i = 1; i < n; i++) {
      const x = a[i];
      if (dir >= 0) { if (x > hi) { hi = x; ph = i; } else if (hi - x > h) { ext.push([ph, hi]); dir = -1; lo = x; pl = i; continue; } }
      if (dir <= 0) { if (x < lo) { lo = x; pl = i; } else if (x - lo > h) { ext.push([pl, lo]); dir = 1; hi = x; ph = i; } }
    }
    const e = [];
    for (let k = 1; k < ext.length; k++) {
      const [p, u] = ext[k - 1], [q, v] = ext[k], m = (u + v) / 2; let i = p;
      while (i < q && (u > v ? a[i + 1] > m : a[i + 1] < m)) i++;
      const d = a[i + 1] - a[i]; e.push([i + (d ? (m - a[i]) / d : .5), u > v ? 1 : 0]);
    }
    return e;
  }

  // compara 6 larguras com a tabela; devolve [símbolo, erro]
  function simbolo(z, t, de, ate) {
    const q = t / 11, m = [z[0] + z[1], z[1] + z[2], z[2] + z[3], z[3] + z[4], z[4] + z[5], z[0] + z[2] + z[4]];
    let b = 1e9, bi = -1;
    for (let c = de; c < ate; c++) { const r = E[c]; let d = .35 * (m[5] / q - r[5]) ** 2; for (let k = 0; k < 5 && d < b; k++) d += (m[k] / q - r[k]) ** 2; if (d < b) { b = d; bi = c; } }
    return [bi, b];
  }

  // acha os inícios de Code 128 (A, B ou C) e lê os símbolos até a parte cortada
  function lerBordas(e) {
    const out = [], x = k => e[k][0];
    for (let i = 0; i + 12 < e.length; i++) {
      if (!e[i][1]) continue;
      const w = k => { const z = []; for (let j = k; j < k + 6; j++) z.push(x(j + 1) - x(j)); return z; };
      let T = x(i + 6) - x(i), u = T / 11; if (u < 1) continue;
      const [s0, e0] = simbolo(w(i), T, 103, 106); if (e0 > LIM.ini) continue;
      if (i && x(i) - x(i - 1) < 4 * u) continue;
      let v = [], err = 0;
      for (let j = i + 6; j + 6 < e.length; j += 6) {
        const t = x(j + 6) - x(j); if (Math.abs(t / 11 / u - 1) > .2) break;
        const [s, b] = simbolo(w(j), t, 0, 103); if (b > LIM.sim) break;
        v.push(s); err += b; u = u * .5 + t / 22;
      }
      if (v.length >= 2) out.push({ ini: s0, v, err: err / v.length });
    }
    return out;
  }

  function digitos(r) {
    let modo = r.ini === 105 ? 'C' : 'B', s = '';
    for (const x of r.v) {
      if (modo === 'C') { if (x < 100) s += String(x).padStart(2, '0'); else if (x === 100 || x === 101) modo = 'B'; else break; }
      else if (x === 99) modo = 'C'; else if (x > 15 && x < 26) s += x - 16; else break;
    }
    return s;
  }
  const verif = d => { let s = 0; for (let i = 0; i < 12; i++) s += +d[i] * (i % 2 ? 3 : 1); return (10 - s % 10) % 10; };

  function indice(codigos) {
    const m = new Map();
    for (const c of codigos) if (/^\d{12,14}$/.test(c)) { const k = c.slice(0, 10); (m.get(k) || m.set(k, []).get(k)).push(c); }
    return m;
  }
  // devolve [código, peso]: peso 2 quando os 12 primeiros números batem com um único produto
  function casar(s, ix, q) {
    if (s.length < 10) return null;
    const l = (ix.get(s.slice(0, 10)) || []).filter(c => { const n = Math.min(12, s.length, c.length); return c.slice(0, n) === s.slice(0, n); });
    if (l.length === 1) return [l[0], s.length >= 12 ? 2 : 1];
    // fora do cadastro: só com a sequência perfeita (6 pares e a troca para número avulso)
    if (!l.length && q.ini === 105 && q.v.length > 6 && q.v[6] === 100 && q.err < .5 && /^78[59]/.test(s)) return [s.slice(0, 12) + verif(s), .5];
    return null;
  }

  // soma os votos de cada linha lida; px: cinza de 8 bits, w*h
  function votar(px, w, h, ix, linhas, votos) {
    const a = new Float32Array(w), r = new Float32Array(w);
    for (let t = 0; t < linhas; t++) {
      const k = t % 2 ? -(t + 1) / 2 : t / 2, y = Math.round(h / 2 + k * (h - 6) / linhas);
      if (y < 2 || y > h - 3) continue;
      for (const inc of [0, .1, -.1]) {
        for (let x = 0; x < w; x++) { let yy = y + Math.round((x - w / 2) * inc); yy = yy < 1 ? 1 : yy > h - 2 ? h - 2 : yy; const o = yy * w + x; a[x] = (px[o - w] + 2 * px[o] + px[o + w]) / 4; }
        for (const vira of [1, 0]) {
          let s = a; if (vira) { for (let x = 0; x < w; x++) r[x] = a[w - 1 - x]; s = r; }
          for (const q of lerBordas(bordas(s))) { const c = casar(digitos(q), ix, q); if (c) votos.set(c[0], (votos.get(c[0]) || 0) + c[1]); }
        }
      }
    }
    return votos;
  }
  // só aceita um vencedor com votos de sobra sobre o segundo
  function vencedor(votos, minimo) {
    let a = 0, b = 0, c = null;
    for (const [k, n] of votos) if (n > a) { b = a; a = n; c = k; } else if (n > b) b = n;
    return a >= (minimo || 6) && a >= 2.5 * b ? c : null;
  }
  const metade = (px, w, h) => { const W = w >> 1, H = h >> 1, o = new Uint8Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = 2 * y * w + 2 * x; o[y * W + x] = (px[i] + px[i + 1] + px[i + w] + px[i + w + 1]) >> 2; } return [o, W, H]; };
  // foto parada: tenta no tamanho original e na metade
  function ler(px, w, h, ix, linhas) {
    const v = new Map(); votar(...metade(px, w, h), ix, linhas || 120, v);
    return vencedor(v) || vencedor(votar(px, w, h, ix, linhas || 120, v));
  }
  g.LeitorEtiqueta = { LIM, indice, ler, votar, vencedor, metade, lerBordas, bordas, digitos, verif };
})(typeof window === 'undefined' ? globalThis : window);
