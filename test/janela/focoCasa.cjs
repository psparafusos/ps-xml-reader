// Casos do test:janela para o foco e a seleção (regras de tokens.css e da
// folha comum app.css):
// - nenhum controle com o contorno nativo do navegador (outline auto);
// - pelo Tab, o foco aparece: contorno de 3 px, afastado 2 px (ou por
//   dentro), preto ou branco;
// - no clique do mouse, nenhum contorno;
// - campo de texto sem contorno: no foco, só a borda preta e o anel de 1 px;
// - menu das Configurações: o item escolhido tem a mesma largura e altura
//   do não escolhido, nenhum rótulo quebra linha e os itens não saem do
//   lugar quando a escolha muda (em 680, 1024, 1366 e 1920 de largura).
// Percorre pelo Tab as Configurações (todas as abas), a Conferência de uma
// NF-e inventada, o Editar colunas, o Formato original e o leitor de um XML
// inventado e a tela inicial (nesta, só contorno nativo e contorno da cor do
// fundo). O foco da janela oculta vem da emulação de foco do Chromium. Com PS_JANELA_CAPTURAS (uma pasta),
// grava capturas recortadas de cada defeito (foco-*.png).
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const FIXTURES = path.join(__dirname, 'fixtures');
const PRETO = 'rgb(22, 22, 22)';
const BRANCO = 'rgb(255, 255, 255)';
const LARGURAS = [
  [680, 800],
  [1024, 768],
  [1366, 768],
  [1920, 1080],
];

/**
 * Descrição, no navegador, do elemento com o foco: o que é, se é campo de
 * texto e o estilo calculado do contorno, da borda e do anel.
 */
const DESCREVER = `((e) => {
  if (!e || e === document.body) return null;
  const cs = getComputedStyle(e);
  const naoTexto = ['checkbox', 'radio', 'range', 'button', 'submit', 'reset', 'file', 'color', 'image', 'hidden'];
  const campo = e.tagName === 'TEXTAREA' || (e.tagName === 'INPUT' && !naoTexto.includes(e.type));
  const r = e.getBoundingClientRect();
  return {
    nome: e.tagName.toLowerCase() + (e.type && e.tagName === 'INPUT' ? '[' + e.type + ']' : '') +
      (e.id ? '#' + e.id : '') + (e.classList.length ? '.' + [...e.classList].join('.') : ''),
    texto: (e.getAttribute('aria-label') || e.textContent || e.value || '').replace(/\\s+/g, ' ').trim().slice(0, 40),
    campo,
    invalido: e.getAttribute('aria-invalid') === 'true',
    fv: e.matches(':focus-visible'),
    os: cs.outlineStyle,
    ow: cs.outlineWidth,
    oo: cs.outlineOffset,
    oc: cs.outlineColor,
    bc: cs.borderTopColor,
    bs: cs.boxShadow,
    // Fundo onde o contorno é desenhado: o do próprio elemento (contorno por
    // dentro) ou o primeiro fundo opaco dos ancestrais (por fora).
    fundo: (() => {
      let x = parseFloat(cs.outlineOffset) < 0 ? e : e.parentElement;
      while (x) {
        const c = getComputedStyle(x).backgroundColor;
        if (c && c !== 'transparent' && !/^rgba\\(.*, 0\\)$/.test(c)) return c;
        x = x.parentElement;
      }
      return 'rgb(255, 255, 255)';
    })(),
    visivel: r.width > 0 && r.height > 0,
  };
})(document.activeElement)`;

/** Falhas da regra de foco num elemento descrito por DESCREVER. */
function foraDaRegra(d, { teclado }) {
  const f = [];
  if (d.os === 'auto') f.push('contorno nativo (outline auto)');
  if (d.campo) {
    if (d.os !== 'none' && d.ow !== '0px')
      f.push(`campo com contorno (${d.os} ${d.ow})`);
    if (!d.invalido && d.bc !== PRETO)
      f.push(`campo sem a borda preta no foco (${d.bc})`);
    if (!/0px 0px 0px 1px/.test(d.bs))
      f.push(`campo sem o anel de 1 px (${d.bs})`);
    return f;
  }
  if (!teclado) {
    if (d.os !== 'none' && d.ow !== '0px')
      f.push(`contorno no clique do mouse (${d.os} ${d.ow})`);
    return f;
  }
  if (!d.fv) f.push('não casa :focus-visible pelo Tab');
  if (d.os !== 'solid' || d.ow !== '3px')
    f.push(`foco pelo Tab sem o contorno de 3 px (${d.os} ${d.ow})`);
  else {
    if (!['2px', '-3px'].includes(d.oo))
      f.push(`afastamento ${d.oo} (2 px por fora ou por dentro)`);
    if (![PRETO, BRANCO].includes(d.oc)) f.push(`cor ${d.oc}`);
    else if (d.oc === d.fundo)
      f.push(
        `contorno da cor do fundo (${d.oc} sobre ${d.fundo}, afastamento ${d.oo})`,
      );
  }
  return f;
}

async function casosFocoCasa(ctx) {
  const { caso, avaliar, aguardar, confere, espera, janela, abrirNota, notas } =
    ctx;
  const pasta = process.env.PS_JANELA_CAPTURAS;
  const wc = () => janela().webContents;

  function tecla(keyCode) {
    wc().sendInputEvent({ type: 'keyDown', keyCode });
    wc().sendInputEvent({ type: 'keyUp', keyCode });
  }

  /** Clique de mouse de verdade no meio do elemento. */
  async function clicar(seletor) {
    const r = await avaliar(`(() => {
      const e = document.querySelector(${JSON.stringify(seletor)});
      if (!e) return null;
      e.scrollIntoView({ block: 'nearest' });
      const r = e.getBoundingClientRect();
      return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };
    })()`);
    if (!r) throw new Error(`não achou ${seletor}`);
    for (const type of ['mouseDown', 'mouseUp'])
      wc().sendInputEvent({
        type,
        x: r.x,
        y: r.y,
        button: 'left',
        clickCount: 1,
      });
    // A tela pode desenhar de novo e devolver o foco por script (o rádio
    // grava o perfil): confere depois disso.
    await espera(600);
  }

  /** Captura recortada em volta do elemento (com PS_JANELA_CAPTURAS). */
  async function capturarEm(nome, seletor, folga = 24) {
    if (!pasta) return;
    await avaliar(
      `new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(true))))`,
    );
    const r = await avaliar(`(() => {
      const e = ${seletor ? `document.querySelector(${JSON.stringify(seletor)})` : 'document.activeElement'};
      if (!e) return null;
      const r = e.getBoundingClientRect();
      return { x: r.left, y: r.top, w: r.width, h: r.height, vw: innerWidth, vh: innerHeight };
    })()`);
    let rect;
    if (r) {
      const x = Math.max(0, Math.floor(r.x - folga));
      const y = Math.max(0, Math.floor(r.y - folga));
      rect = {
        x,
        y,
        width: Math.min(r.vw - x, Math.ceil(r.w + 2 * folga)),
        height: Math.min(r.vh - y, Math.ceil(r.h + 2 * folga)),
      };
    }
    wc().invalidate();
    await espera(300);
    const img = await wc().capturePage(rect, { stayHidden: true });
    fs.writeFileSync(path.join(pasta, nome), img.toPNG());
  }

  async function abrirConfiguracoes() {
    await avaliar(`document.getElementById('btn-perfil').click()`);
    await aguardar(
      `!!document.querySelector('#menu-perfil:not([hidden]) .perfil-rapido__opcao--config')`,
      15000,
      'o menu do perfil não abriu',
    );
    await avaliar(
      `document.querySelector('#menu-perfil .perfil-rapido__opcao--config').click()`,
    );
    await aguardar(
      `!!document.querySelector('dialog.painel--config[open] .config__aba')`,
      15000,
      'as Configurações não abriram',
    );
  }

  /**
   * Escolhe uma aba das Configurações: pela posição (número) ou pelo nome do
   * id (config-aba-<nome>), que não muda quando entra uma aba nova.
   */
  async function escolherAba(aba) {
    const alvo =
      typeof aba === 'number'
        ? `document.querySelectorAll('dialog.painel--config .config__aba')[${aba}]`
        : `document.getElementById('config-aba-${aba}')`;
    await avaliar(`${alvo}.click()`);
    await espera(250);
  }

  /**
   * Percorre pelo Tab os controles dentro de `raiz` (um seletor), a partir
   * do primeiro, e devolve a descrição de cada um. Para quando o foco sai da
   * raiz ou volta a um elemento já visto.
   */
  async function percorrer(raiz, maximo = 160) {
    // Um Tab antes deixa o navegador no modo teclado; o foco vai então para
    // o primeiro controle da raiz.
    tecla('Tab');
    await espera(50);
    await avaliar(`(() => {
      const r = document.querySelector(${JSON.stringify(raiz)});
      const alvo = [...r.querySelectorAll('button, input, textarea, select, a[href], [tabindex]')]
        .find((e) => e.tabIndex >= 0 && !e.disabled && e.getClientRects().length);
      alvo?.focus();
      return !!alvo;
    })()`);
    const vistos = [];
    const marcas = new Set();
    for (let i = 0; i < maximo; i++) {
      await espera(40);
      const marca = await avaliar(`(() => {
        const e = document.activeElement;
        if (!e || !document.querySelector(${JSON.stringify(raiz)})?.contains(e)) return null;
        e.__focoMarca ??= Math.random().toString(36).slice(2);
        return e.__focoMarca;
      })()`);
      if (!marca || marcas.has(marca)) break;
      marcas.add(marca);
      const d = await avaliar(DESCREVER);
      if (d && d.visivel) vistos.push(d);
      tecla('Tab');
    }
    return vistos;
  }

  /** Junta as falhas de uma lista de controles percorridos. */
  function falhas(lista, opcoes) {
    const saida = [];
    for (const d of lista) {
      const f = foraDaRegra(d, opcoes);
      if (f.length) saida.push(`${d.nome} "${d.texto}": ${f.join('; ')}`);
    }
    return saida;
  }

  function relatar(onde, lista) {
    const f = falhas(lista, { teclado: true });
    console.log(
      `  ${onde}: ${lista.length} controles pelo Tab, ${f.length} fora da regra`,
    );
    for (const x of f) console.log(`    - ${x}`);
    return f;
  }

  async function tamanho(w, h) {
    janela().setContentSize(w, h);
    await aguardar(`innerWidth === ${w}`, 10000, `a janela não ficou com ${w}`);
    await espera(300);
  }

  const [larguraOriginal, alturaOriginal] = janela().getContentSize();

  // A janela do teste nunca aparece nem pega o foco do sistema, e sem isso
  // :focus e :focus-visible não casam. A emulação de foco do Chromium (pelo
  // depurador interno do Electron, sem porta) faz a página agir como focada.
  let emulando = false;
  try {
    if (!wc().debugger.isAttached()) {
      wc().debugger.attach('1.3');
      emulando = true;
    }
    await wc().debugger.sendCommand('Emulation.setFocusEmulationEnabled', {
      enabled: true,
    });
  } catch (erro) {
    console.log(`  (emulação de foco indisponível: ${String(erro)})`);
  }

  // 1 e 3: nenhum contorno nativo; pelo Tab, o contorno do app; campo só com
  // borda e anel. Configurações, aba por aba.
  await caso('foco: Configurações pelo Tab (rádio, abas, campos)', async () => {
    await tamanho(1920, 1080);
    try {
      await abrirConfiguracoes();
      const todas = [];
      const n = await avaliar(
        `document.querySelectorAll('dialog.painel--config .config__aba').length`,
      );
      for (let i = 0; i < n; i++) {
        await escolherAba(i);
        const nome = await avaliar(
          `document.querySelectorAll('dialog.painel--config .config__aba')[${i}].textContent.trim()`,
        );
        const lista = await percorrer(
          'dialog.painel--config .config__conteudo',
        );
        todas.push(...relatar(`Configurações, ${nome}`, lista));
      }
      // Rádio "A NF-e abre em" (aba Ferramentas), pelo teclado.
      await escolherAba('ferramentas');
      tecla('Tab');
      await avaliar(
        `document.querySelector('dialog.painel--config .config__radio:checked')?.focus(); true`,
      );
      await capturarEm('foco-1-radio-teclado.png', null, 40);
      const radio = await avaliar(DESCREVER);
      confere(
        radio && radio.nome.includes('radio'),
        'o rádio não pegou o foco',
      );
      todas.push(
        ...falhas([radio], { teclado: true }).map((x) => `rádio: ${x}`),
      );
      // Menu das abas pelo Tab, com o item escolhido.
      const abas = await percorrer('dialog.painel--config .config__abas', 12);
      todas.push(...relatar('Configurações, menu das abas', abas));
      tecla('Tab');
      await avaliar(
        `document.querySelector('dialog.painel--config .config__aba[aria-selected="true"]').focus(); true`,
      );
      await capturarEm('foco-2-menu-escolhido-teclado.png', '.config__abas', 8);
      // Campo de busca das Decisões lembradas: pelo teclado e pelo clique.
      await escolherAba('decisoes');
      const busca = 'dialog.painel--config input[type="search"]';
      if (await avaliar(`!!document.querySelector('${busca}')`)) {
        tecla('Tab');
        await avaliar(`document.querySelector('${busca}').focus(); true`);
        await capturarEm('foco-3-campo-teclado.png', busca);
        todas.push(
          ...falhas([await avaliar(DESCREVER)], { teclado: true }).map(
            (x) => `busca pelo Tab: ${x}`,
          ),
        );
        await avaliar(`document.activeElement.blur(); true`);
        await clicar(busca);
        await capturarEm('foco-3-campo-clique.png', busca);
        todas.push(
          ...falhas([await avaliar(DESCREVER)], { teclado: false }).map(
            (x) => `busca no clique: ${x}`,
          ),
        );
      }
      confere(todas.length === 0, `fora da regra:\n${todas.join('\n')}`);
    } finally {
      await tamanho(larguraOriginal, alturaOriginal);
    }
  });

  // 4: no clique do mouse, nenhum contorno (aba, rádio, caixa de marcar,
  // botão).
  await caso('foco: clique do mouse não desenha contorno', async () => {
    await tamanho(1920, 1080);
    try {
      await abrirConfiguracoes();
      const todas = [];
      await escolherAba('ferramentas');
      const abrirEmAntes = await avaliar(
        `document.querySelector('dialog.painel--config .config__radio:checked')?.value ?? null`,
      );
      const alvos = [
        ['perfis', '#config-aba-perfis', 'aba'],
        ['ferramentas', '.config__radio:not(:checked)', 'rádio'],
        [
          'perfis',
          '.config__conteudo input[type="checkbox"]',
          'caixa de marcar',
        ],
        ['geral', '.config__conteudo .botao', 'botão'],
      ];
      for (const [aba, sel, nome] of alvos) {
        await escolherAba(aba);
        const seletor = `dialog.painel--config ${sel}`;
        if (!(await avaliar(`!!document.querySelector('${seletor}')`))) {
          console.log(`  (sem ${nome} nesta tela)`);
          continue;
        }
        await avaliar(`document.activeElement?.blur(); true`);
        await clicar(seletor);
        const d = await avaliar(DESCREVER);
        if (!d) continue;
        if (nome === 'aba' || nome === 'rádio')
          await capturarEm(
            `foco-4-clique-${nome === 'aba' ? 'aba' : 'radio'}.png`,
            null,
            30,
          );
        todas.push(
          ...falhas([d], { teclado: false }).map((x) => `${nome}: ${x}`),
        );
      }
      // O clique no rádio grava o perfil: volta como estava.
      await escolherAba('ferramentas');
      await avaliar(`(() => {
        const r = document.querySelector('dialog.painel--config .config__radio[value=${JSON.stringify(String(abrirEmAntes))}]');
        if (r && !r.checked) r.click();
        return true;
      })()`);
      await espera(300);
      confere(todas.length === 0, `fora da regra:\n${todas.join('\n')}`);
    } finally {
      await tamanho(larguraOriginal, alturaOriginal);
    }
  });

  // 1 e 3 na nota: a Conferência e o Editar colunas pelo Tab.
  await caso('foco: Conferência e Editar colunas pelo Tab', async () => {
    await tamanho(1920, 1080);
    try {
      const nota = path.join(notas, 'foco-t15-frete-cif.xml');
      fs.copyFileSync(path.join(FIXTURES, 't15-frete-cif.xml'), nota);
      await abrirNota(nota);
      await avaliar(`document.getElementById('btn-aba-psxml').click()`);
      await aguardar(
        `!!document.querySelector('#nota .anotacao__campo')`,
        30000,
        'a Conferência não apareceu',
      );
      await espera(500);
      const todas = [];
      const conf = await percorrer('body', 200);
      todas.push(...relatar('Conferência', conf));
      // Aba escolhida da barra preta, pelo teclado.
      tecla('Tab');
      await avaliar(`document.getElementById('btn-aba-psxml').focus(); true`);
      await espera(600);
      await capturarEm('foco-barra-aba-teclado.png', null, 16);
      // Campo de anotação: pelo teclado e pelo clique.
      tecla('Tab');
      await avaliar(
        `document.querySelector('#nota .anotacao__campo').focus(); true`,
      );
      await capturarEm('foco-3-anotacao-teclado.png', null, 16);
      await avaliar(`document.activeElement.blur(); true`);
      await clicar('#nota .anotacao__campo');
      await capturarEm('foco-3-anotacao-clique.png', null, 16);
      todas.push(
        ...falhas([await avaliar(DESCREVER)], { teclado: false }).map(
          (x) => `anotação no clique: ${x}`,
        ),
      );
      await avaliar(`document.activeElement.blur(); true`);
      // Editar colunas.
      await avaliar(`document.getElementById('btn-editar-colunas').click()`);
      await aguardar(
        `!!document.querySelector('dialog[open] #campos-busca')`,
        15000,
        'o Editar colunas não abriu',
      );
      const editor = await percorrer('dialog[open]', 160);
      todas.push(...relatar('Editar colunas', editor));
      await clicar('#campos-busca');
      await capturarEm('foco-3-busca-colunas-clique.png', '#campos-busca');
      todas.push(
        ...falhas([await avaliar(DESCREVER)], { teclado: false }).map(
          (x) => `busca do editor no clique: ${x}`,
        ),
      );
      confere(todas.length === 0, `fora da regra:\n${todas.join('\n')}`);
    } finally {
      await tamanho(larguraOriginal, alturaOriginal);
    }
  });

  // 3 e 4 no XML que não é nota: Formato original e leitor de XML, com o
  // campo de busca de cada um pelo Tab e pelo clique.
  await caso('foco: Formato original e leitor de XML', async () => {
    await tamanho(1920, 1080);
    try {
      const xml = path.join(notas, 'foco-catalogo-inventado.xml');
      fs.writeFileSync(
        xml,
        '<?xml version="1.0" encoding="UTF-8"?><catalogo><item codigo="A1">Parafuso inventado</item><item codigo="B2">Porca inventada</item></catalogo>',
      );
      ctx.abrir(xml);
      await aguardar(
        `(() => { const f = document.getElementById('formato-original'); return !!f && !f.hidden; })()`,
        15000,
        'o Formato original não abriu',
      );
      await espera(300);
      const todas = [];
      const formato = await percorrer('#formato-original', 60);
      todas.push(...relatar('Formato original', formato));
      const campoFormato = '#formato-original input[type="search"]';
      if (await avaliar(`!!document.querySelector('${campoFormato}')`)) {
        await avaliar(`document.activeElement?.blur(); true`);
        await clicar(campoFormato);
        await capturarEm('foco-4-campo-formato-clique.png', campoFormato);
        todas.push(
          ...falhas([await avaliar(DESCREVER)], { teclado: false }).map(
            (x) => `busca do Formato original no clique: ${x}`,
          ),
        );
      }
      await avaliar(`document.getElementById('btn-modo-xml')?.click(); true`);
      await aguardar(
        `(() => { const s = document.querySelector('.leitor-xml'); return !!s && !s.hidden; })()`,
        15000,
        'o leitor de XML não abriu',
      );
      await espera(300);
      const leitor = await percorrer('.leitor-xml', 60);
      todas.push(...relatar('Leitor de XML', leitor));
      await avaliar(`document.activeElement?.blur(); true`);
      await clicar('#leitor-xml-busca');
      await capturarEm('foco-4-campo-leitor-clique.png', '#leitor-xml-busca');
      todas.push(
        ...falhas([await avaliar(DESCREVER)], { teclado: false }).map(
          (x) => `busca do leitor no clique: ${x}`,
        ),
      );
      confere(todas.length === 0, `fora da regra:\n${todas.join('\n')}`);
    } finally {
      await tamanho(larguraOriginal, alturaOriginal);
    }
  });

  // Tela inicial (só confere, sem mudar nada nela): pelo Tab, nenhum
  // contorno nativo e nenhum contorno da cor do fundo (preto sobre a faixa
  // preta).
  await caso('foco: tela inicial pelo Tab', async () => {
    await tamanho(1920, 1080);
    try {
      await ctx.inicio();
      const lista = await percorrer('body', 80);
      // Só o que a regra geral pode estragar: contorno nativo e contorno da
      // cor do fundo. Os afastamentos próprios da tela inicial (docs-linha e
      // recentes) ficam para a sessão que cuida dela.
      const f = relatar('Tela inicial', lista).filter((x) =>
        /nativo|cor do fundo/.test(x),
      );
      await capturarEm('foco-tela-inicial-primeiro.png', 'body', 0);
      confere(f.length === 0, `fora da regra:\n${f.join('\n')}`);
    } finally {
      await tamanho(larguraOriginal, alturaOriginal);
    }
  });

  // 2 e 5: menu das Configurações. O item escolhido não muda de tamanho,
  // nenhum rótulo quebra linha e os itens ficam no lugar, em cada largura.
  await caso(
    'foco: menu das Configurações sem pular (680 a 1920)',
    async () => {
      try {
        const todas = [];
        for (const [w, h] of LARGURAS) {
          await tamanho(w, h);
          await abrirConfiguracoes();
          const n = await avaliar(
            `document.querySelectorAll('dialog.painel--config .config__aba').length`,
          );
          let referencia = null;
          for (let i = 0; i < n; i++) {
            await escolherAba(i);
            const m =
              await avaliar(`[...document.querySelectorAll('dialog.painel--config .config__aba')].map((b) => {
            const r = b.getBoundingClientRect();
            const s = b.querySelector('span') ?? b;
            const lh = parseFloat(getComputedStyle(s).lineHeight) || 20;
            return {
              texto: b.textContent.trim(),
              escolhido: b.getAttribute('aria-selected') === 'true',
              x: Math.round(r.left), y: Math.round(r.top),
              w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10,
              linhas: Math.round(s.getBoundingClientRect().height / lh),
              cabe: b.scrollWidth <= b.clientWidth,
            };
          })`);
            const esc = m.find((x) => x.escolhido);
            for (const x of m) {
              if (x.linhas !== 1)
                todas.push(
                  `${w}: "${x.texto}" em ${x.linhas} linhas (escolhido: ${esc.texto})`,
                );
              if (!x.cabe) todas.push(`${w}: "${x.texto}" não cabe no item`);
              // Todos da mesma altura; em coluna (largura de 900 para cima),
              // também da mesma largura.
              if (x.h !== esc.h || (w > 900 && x.w !== esc.w))
                todas.push(
                  `${w}: "${x.texto}" ${x.w}x${x.h} e o escolhido "${esc.texto}" ${esc.w}x${esc.h}`,
                );
            }
            const pos = JSON.stringify(m.map((x) => [x.x, x.y, x.w, x.h]));
            if (referencia === null) referencia = pos;
            else if (pos !== referencia)
              todas.push(
                `${w}: os itens mudaram de lugar com "${esc.texto}" escolhido`,
              );
            if (esc.texto === 'Documentos de referência') {
              await avaliar(`document.activeElement?.blur(); true`);
              await capturarEm(`foco-5-menu-${w}.png`, '.config__abas', 8);
            }
          }
          await avaliar(`(() => {
          const d = document.querySelector('dialog.painel--config[open]');
          d?.dispatchEvent(new Event('cancel', { cancelable: true }));
          if (d?.open) d.close();
          return true;
        })()`);
          await espera(200);
        }
        const unicas = [...new Set(todas)];
        for (const x of unicas) console.log(`    - ${x}`);
        confere(
          unicas.length === 0,
          `menu fora da regra:\n${unicas.join('\n')}`,
        );
      } finally {
        await tamanho(larguraOriginal, alturaOriginal);
      }
    },
  );

  try {
    await wc().debugger.sendCommand('Emulation.setFocusEmulationEnabled', {
      enabled: false,
    });
    if (emulando) wc().debugger.detach();
  } catch {
    // já desligada
  }
}

module.exports = { casosFocoCasa, foraDaRegra };
