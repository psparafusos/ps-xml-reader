// Casos do test:janela da etapa 2 da inspeção da interface (01/12): cada
// caso pega de volta um defeito da lista da etapa 1 (itens A1 a A16 e B2).
// Os estilos de mouse em cima, pressionado e foco são os do próprio CSS,
// ligados pelo protocolo de depuração do Chromium (CSS.forcePseudoState),
// sem clicar em nada. Com PS_JANELA_CAPTURAS (uma pasta), grava as
// capturas "depois" (etapa2-*.png). Dados inventados; nenhum passo aciona
// Copiar.
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const PRETO = 'rgb(22, 22, 22)';
const CAMPO_BORDA = 'rgb(203, 197, 184)';
const FIX_IMP = path.join(__dirname, '..', 'fixtures', 'importacao');

async function casosInspecaoEtapa2(ctx) {
  const {
    caso,
    avaliar,
    aguardar,
    confere,
    espera,
    janela,
    abrirNota,
    irParaConferencia,
    inicio,
    capturar,
    tmp,
    carregarPlanilhaST,
  } = ctx;
  const wc = () => janela().webContents;
  const dbg = () => {
    const d = wc().debugger;
    if (!d.isAttached()) d.attach('1.3');
    return d;
  };
  const quadros = () =>
    avaliar(
      `new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(true))))`,
    );

  /** Tamanho da janela (e da página ampliada, para 125%) durante `fn`. */
  async function emTamanho(w, h, zoom, fn) {
    const [lw, lh] = janela().getContentSize();
    janela().setContentSize(Math.round(w * zoom), Math.round(h * zoom));
    wc().setZoomFactor(zoom);
    await espera(400);
    await quadros();
    try {
      await fn();
    } finally {
      wc().setZoomFactor(1);
      janela().setContentSize(lw, lh);
      await espera(300);
    }
  }

  /** Nós com estado forçado, para soltar depois. */
  let forcados = [];
  async function forcar(seletor, estados) {
    const d = dbg();
    await d.sendCommand('DOM.enable');
    await d.sendCommand('CSS.enable');
    const { root } = await d.sendCommand('DOM.getDocument', { depth: 0 });
    const { nodeId } = await d.sendCommand('DOM.querySelector', {
      nodeId: root.nodeId,
      selector: seletor,
    });
    confere(nodeId, `não achou ${seletor}`);
    await d.sendCommand('CSS.forcePseudoState', {
      nodeId,
      forcedPseudoClasses: estados,
    });
    forcados.push(nodeId);
  }
  async function soltar() {
    for (const nodeId of forcados)
      await dbg()
        .sendCommand('CSS.forcePseudoState', {
          nodeId,
          forcedPseudoClasses: [],
        })
        .catch(() => null);
    forcados = [];
  }

  /** Estilo calculado e tamanho da primeira peça de `seletor`. */
  const estilo = (seletor) =>
    avaliar(`(() => {
      const e = document.querySelector(${JSON.stringify(seletor)});
      if (!e) return null;
      const s = getComputedStyle(e);
      const r = e.getBoundingClientRect();
      return {
        w: Math.round(r.width * 10) / 10,
        h: Math.round(r.height * 10) / 10,
        fundo: s.backgroundColor,
        borda: s.borderTopColor + ' ' + s.borderTopWidth,
        bordaCor: s.borderTopColor,
        bordaLargura: s.borderTopWidth,
        raio: s.borderTopLeftRadius,
        sombra: s.boxShadow,
        cor: s.color,
        sublinhado: s.textDecorationColor,
        contorno: s.outlineStyle + ' ' + s.outlineWidth,
        afastamento: s.outlineOffset,
        opacidade: s.opacity,
        cursor: s.cursor,
      };
    })()`);

  /** O estilo de `seletor` com os estados forçados. */
  async function comEstado(seletor, estados) {
    await forcar(seletor, estados);
    await quadros();
    const e = await estilo(seletor);
    await soltar();
    return e;
  }
  const FOCO = ['focus', 'focus-visible'];
  const visual = (e) =>
    [e.fundo, e.borda, e.sombra, e.cor, e.sublinhado].join(' | ');

  /** Foco pelo teclado com o contorno do app, por dentro ou por fora. */
  async function focoDoApp(seletor, afastamento, onde) {
    const normal = await estilo(seletor);
    const f = await comEstado(seletor, FOCO);
    confere(f, `${onde}: não achou ${seletor}`);
    confere(
      f.contorno === 'solid 3px',
      `${onde}: ${seletor} sem o contorno de 3 px (${f.contorno})`,
    );
    confere(
      f.afastamento === afastamento,
      `${onde}: ${seletor} afastado ${f.afastamento}, esperado ${afastamento}`,
    );
    confere(
      f.fundo === normal.fundo && f.w === normal.w && f.h === normal.h,
      `${onde}: ${seletor} com segunda marca no foco (fundo ${normal.fundo} > ${f.fundo}, ${normal.w}x${normal.h} > ${f.w}x${f.h})`,
    );
  }

  /** Pressionado diferente do mouse em cima. */
  async function pressionado(seletor, onde) {
    const h = await comEstado(seletor, ['hover']);
    const a = await comEstado(seletor, ['hover', 'active']);
    confere(h && a, `${onde}: não achou ${seletor}`);
    confere(
      visual(h) !== visual(a),
      `${onde}: ${seletor} pressionado igual ao mouse em cima (${visual(h)})`,
    );
  }

  /** Campo de texto em repouso e no foco pela regra. */
  async function campoDaRegra(seletor, onde) {
    const r = await estilo(seletor);
    confere(r, `${onde}: não achou ${seletor}`);
    confere(
      r.bordaCor === CAMPO_BORDA &&
        r.bordaLargura === '1px' &&
        r.raio === '6px',
      `${onde}: ${seletor} em repouso com ${r.borda}, raio ${r.raio}`,
    );
    const f = await comEstado(seletor, FOCO);
    confere(
      f.bordaCor === PRETO &&
        /0px 0px 0px 1px/.test(f.sombra) &&
        f.contorno.startsWith('none') &&
        f.fundo === r.fundo,
      `${onde}: ${seletor} no foco com ${f.borda}, ${f.sombra}, ${f.contorno}, fundo ${f.fundo}`,
    );
  }

  const arquivoNota = path.join(tmp, 'etapa2-nota-inventada.xml');
  fs.copyFileSync(
    path.join(__dirname, 'fixtures', 't15-frete-cif.xml'),
    arquivoNota,
  );

  async function abrirConfiguracoes(aba) {
    if (
      !(await avaliar(
        `!!document.querySelector('dialog.painel--config[open]')`,
      ))
    ) {
      const botao = (await avaliar(`!document.getElementById('vazio').hidden`))
        ? '#inicio-perfil .perfil-rapido__botao'
        : '#btn-perfil';
      await avaliar(`document.querySelector('${botao}').click(); true`);
      await aguardar(
        `!!document.querySelector('#menu-perfil:not([hidden]) .perfil-rapido__opcao--config')`,
      );
      await avaliar(
        `document.querySelector('#menu-perfil .perfil-rapido__opcao--config').click(); true`,
      );
      await aguardar(`!!document.querySelector('dialog.painel--config[open]')`);
    }
    await avaliar(`document.getElementById('config-aba-${aba}').click(); true`);
    await espera(300);
  }
  const fecharDialogos = () =>
    avaliar(`(() => {
      for (const d of [...document.querySelectorAll('dialog[open]')].reverse())
        d.dispatchEvent(new Event('cancel', { cancelable: true }));
      return true;
    })()`);

  // ---------- foco e estados ----------

  await caso(
    'Etapa 2, A1: item do menu do Salvar e do perfil com o contorno por dentro no foco, sem o fundo do mouse em cima',
    async () => {
      await abrirNota(arquivoNota);
      await avaliar(`document.getElementById('btn-salvar-mais').click(); true`);
      await aguardar(`!document.getElementById('menu-salvar').hidden`);
      await focoDoApp(
        '#menu-salvar .menu-app__item:not(:disabled)',
        '-3px',
        'menu do Salvar',
      );
      await forcar('#menu-salvar .menu-app__item:not(:disabled)', FOCO);
      await capturar('etapa2-A1-menu-salvar-foco-1366.png');
      await soltar();
      await avaliar(`document.getElementById('btn-salvar-mais').click(); true`);
      await avaliar(`document.getElementById('btn-perfil').click(); true`);
      await aguardar(`!document.getElementById('menu-perfil').hidden`);
      await focoDoApp('#menu-perfil .menu-app__item', '-3px', 'menu do perfil');
      await avaliar(`document.getElementById('btn-perfil').click(); true`);
    },
  );

  await caso(
    'Etapa 2, A2: tela inicial com o afastamento do foco pelos tokens (documentos por dentro, notas recentes por fora)',
    async () => {
      await abrirNota(arquivoNota);
      await inicio();
      await focoDoApp('.docs-linha__abrir', '-3px', 'documentos de referência');
      await focoDoApp('button.recentes__abrir', '2px', 'notas recentes');
      await forcar('.docs-linha__abrir', FOCO);
      await capturar('etapa2-A2-docs-foco-1366.png');
      await soltar();
    },
  );

  await caso(
    'Etapa 2, A3: filtro escolhido das Decisões lembradas com a mesma largura do não escolhido, sem mover os vizinhos',
    async () => {
      await abrirConfiguracoes('decisoes');
      const r = await avaliar(`(() => {
        const fs = [...document.querySelectorAll('.config__filtro')];
        const medir = () => fs.map((f) => { const r = f.getBoundingClientRect(); return [Math.round(r.left * 10), Math.round(r.width * 10)].join(':'); }).join(' ');
        const antes = fs.map((f) => f.getAttribute('aria-pressed'));
        const diferencas = [];
        for (const f of fs) {
          fs.forEach((x) => x.setAttribute('aria-pressed', String(x === f)));
          const com = medir();
          fs.forEach((x) => x.setAttribute('aria-pressed', 'false'));
          const sem = medir();
          if (com !== sem) diferencas.push(f.textContent + ': ' + com + ' / ' + sem);
        }
        fs.forEach((f, i) => f.setAttribute('aria-pressed', antes[i]));
        return { n: fs.length, diferencas };
      })()`);
      confere(r.n >= 2, `filtros: ${r.n}`);
      confere(
        r.diferencas.length === 0,
        `o escolhido muda de largura: ${r.diferencas.join(' | ')}`,
      );
      await capturar('etapa2-A3-filtros-1366.png');
      await fecharDialogos();
    },
  );

  await caso(
    'Etapa 2, A4: campos de texto com a borda e o raio da regra e foco só com borda preta e anel; tokens de foco das pastilhas fora',
    async () => {
      const sobra = await avaliar(
        `['--foco-pastilha-cor', '--foco-pastilha-espessura', '--foco-pastilha-afastamento'].filter((t) => getComputedStyle(document.documentElement).getPropertyValue(t).trim() !== '')`,
      );
      confere(sobra.length === 0, `tokens que deviam ter saído: ${sobra}`);
      await abrirNota(arquivoNota);
      await avaliar(
        `document.getElementById('btn-modo-formato').click(); true`,
      );
      await aguardar(`!!document.getElementById('formato-busca')`);
      await campoDaRegra('#formato-busca', 'Formato original');
      await capturar('etapa2-A4-formato-original-1366.png');
      await avaliar(`document.getElementById('btn-modo-xml').click(); true`);
      await aguardar(`!!document.getElementById('leitor-xml-busca')`);
      await campoDaRegra('#leitor-xml-busca', '.XML');
      await capturar('etapa2-A4-xml-1366.png');
      await avaliar(
        `document.getElementById('btn-modo-documento').click(); true`,
      );
      // Caixa com campo: Salvar cópia (cancelada).
      await avaliar(`document.getElementById('btn-salvar-mais').click(); true`);
      await aguardar(`!document.getElementById('menu-salvar').hidden`);
      await avaliar(
        `document.getElementById('btn-salvar-copia').click(); true`,
      );
      await aguardar(
        `!!document.querySelector('dialog.caixa-dialogo[open] .caixa-dialogo__campo')`,
      );
      await avaliar(`document.activeElement?.blur(); true`);
      await campoDaRegra(
        'dialog.caixa-dialogo[open] .caixa-dialogo__campo',
        'Salvar cópia',
      );
      await fecharDialogos();
      await abrirConfiguracoes('geral');
      await campoDaRegra(
        'dialog.painel--config .config__entrada',
        'Configurações',
      );
      await fecharDialogos();
    },
  );

  await caso(
    'Etapa 2, A5: pressionado diferente do mouse em cima nos botões da tela inicial, da barra, do painel e das Configurações',
    async () => {
      await abrirNota(arquivoNota);
      await inicio();
      for (const s of [
        '#btn-abrir',
        '#btn-trocar-destino',
        '#inicio-perfil .perfil-rapido__botao',
        'button.recentes__abrir',
      ])
        await pressionado(s, 'tela inicial');
      await forcar('#btn-abrir', ['hover', 'active']);
      await capturar('etapa2-A5-abrir-pressionado-1366.png');
      await soltar();
      await abrirNota(arquivoNota);
      for (const s of [
        '#btn-inicio',
        '#btn-salvar',
        '#btn-salvar-mais',
        '#btn-perfil',
      ])
        await pressionado(s, 'barra');
      await forcar('#btn-inicio', ['hover', 'active']);
      await capturar('etapa2-A5-barra-pressionado-1366.png');
      await soltar();
      await avaliar(`document.getElementById('btn-salvar-mais').click(); true`);
      await aguardar(`!document.getElementById('menu-salvar').hidden`);
      await pressionado(
        '#menu-salvar .menu-app__item:not(:disabled)',
        'menu do Salvar',
      );
      await avaliar(`document.getElementById('btn-salvar-mais').click(); true`);
      await irParaConferencia();
      for (const s of [
        '#btn-ordenar',
        '.conferencia__recolher, .conferencia__expandir',
      ])
        await pressionado(s, 'Conferência');
      await abrirConfiguracoes('decisoes');
      for (const s of [
        '.config__aba:not([aria-selected="true"])',
        '.config__filtro:not([aria-pressed="true"])',
        'dialog.painel--config .painel__fechar',
      ])
        await pressionado(s, 'Configurações');
      await abrirConfiguracoes('geral');
      await pressionado('dialog.painel--config .seletor-menu', 'Configurações');
      await fecharDialogos();
      // Botão perigoso: Remover do detalhe da planilha ST (sem clicar).
      await carregarPlanilhaST();
      await inicio();
      await avaliar(
        `[...document.querySelectorAll('.docs-linha__abrir')].find((b) => b.textContent.includes('ST'))?.click(); true`,
      );
      await aguardar(
        `!!document.querySelector('dialog.painel--detalhe-doc[open]')`,
      );
      await pressionado(
        'dialog.painel--detalhe-doc .botao--perigo',
        'detalhe do documento',
      );
      await forcar('dialog.painel--detalhe-doc .botao--perigo', [
        'hover',
        'active',
      ]);
      await capturar('etapa2-A5-remover-pressionado-1366.png');
      await soltar();
      await fecharDialogos();
    },
  );

  await caso(
    'Etapa 2, A6: desabilitado com opacidade 0,45, cursor not-allowed e a mesma cor do normal (ladrilho da Leitura e link)',
    async () => {
      await abrirNota(arquivoNota);
      const r = await avaliar(`(() => {
        const ds = document.querySelector('.leitura__ladrilho[aria-disabled="true"]');
        const ok = document.querySelector('.leitura__ladrilho:not([aria-disabled="true"]):not([aria-pressed="true"])');
        if (!ds || !ok) return null;
        const a = getComputedStyle(ds), b = getComputedStyle(ok);
        return { op: a.opacity, cursor: a.cursor, cor: a.color, corNormal: b.color };
      })()`);
      confere(r, 'sem ladrilho apagado (Lado a lado com uma folha)');
      confere(
        r.op === '0.45' && r.cursor === 'not-allowed' && r.cor === r.corNormal,
        `ladrilho apagado: ${JSON.stringify(r)}`,
      );
      await capturar('etapa2-A6-ladrilho-1366.png');
      await inicio();
      const l = await avaliar(`(() => {
        const b = document.getElementById('btn-trocar-destino');
        const normal = getComputedStyle(b).color;
        b.disabled = true;
        const s = getComputedStyle(b);
        const r = { op: s.opacity, cursor: s.cursor, cor: s.color, normal };
        b.disabled = false;
        return r;
      })()`);
      confere(
        l.op === '0.45' && l.cursor === 'not-allowed' && l.cor === l.normal,
        `link desabilitado: ${JSON.stringify(l)}`,
      );
    },
  );

  await caso(
    'Etapa 2, A8: contorno de foco inteiro (seletor de folha e áreas que rolam por dentro, folga de rolagem nas áreas)',
    async () => {
      await abrirNota(arquivoNota);
      await irParaConferencia();
      await avaliar(
        `document.querySelector('.conferencia__expandir')?.click(); true`,
      );
      await espera(300);
      await focoDoApp('.folha-pdf .seletor__opcao', '-3px', 'seletor de folha');
      await forcar('.folha-pdf .seletor__opcao', FOCO);
      await capturar('etapa2-A8-folha-foco-1366.png');
      await soltar();
      await focoDoApp('#area-documento', '-3px', 'área do documento');
      const folga = await avaliar(`(() => {
        const f = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--folga-foco')) || 5;
        const sel = ['html', '.area-documento', '.conferencia__corpo'];
        return sel.map((s) => [s, getComputedStyle(document.querySelector(s)).scrollPaddingBottom]);
      })()`);
      confere(
        folga.every(([, v]) => v === '5px'),
        `folga de rolagem: ${JSON.stringify(folga)}`,
      );
      await abrirConfiguracoes('geral');
      confere(
        (await avaliar(
          `getComputedStyle(document.querySelector('.config__conteudo')).scrollPaddingBottom`,
        )) === '5px',
        'Configurações sem a folga de rolagem',
      );
      await fecharDialogos();
    },
  );

  await caso(
    'Etapa 2, A9: uma marca só no foco (botão flutuante do painel sem mudar de tamanho, campo da caixa sem fundo amarelo)',
    async () => {
      await abrirNota(arquivoNota);
      await irParaConferencia();
      await avaliar(
        `document.querySelector('.conferencia__recolher')?.click(); true`,
      );
      await aguardar(`!!document.querySelector('.conferencia__expandir')`);
      await espera(300);
      await focoDoApp('.conferencia__expandir', '2px', 'painel recolhido');
      await focoDoApp('.conferencia__icone-trilho', '2px', 'painel recolhido');
      await avaliar(
        `document.querySelector('.conferencia__expandir')?.click(); true`,
      );
    },
  );

  // ---------- janelas sobrepostas ----------

  /** O X da janela de cima: no canto da cabeça, 32 px, aria-label Fechar. */
  const xDaJanela = (sel) =>
    avaliar(`(() => {
      const d = document.querySelector(${JSON.stringify(sel)});
      const x = d?.querySelector(':scope > header > .painel__fechar, :scope > .caixa-dialogo__cabeca > .painel__fechar');
      if (!x) return null;
      const c = x.parentElement.getBoundingClientRect();
      const r = x.getBoundingClientRect();
      const t = d.querySelector('.caixa-dialogo__titulo')?.getBoundingClientRect();
      return {
        rotulo: x.getAttribute('aria-label'),
        w: Math.round(r.width),
        h: Math.round(r.height),
        canto: Math.round(c.right - r.right),
        cima: Math.round(r.top - c.top),
        sobreTitulo: !!t && t.right > r.left,
      };
    })()`);

  await caso(
    'Etapa 2, A10: caixa de pergunta com o X de 32 px no canto da cabeça, que fecha como o Esc',
    async () => {
      await abrirNota(arquivoNota);
      // "Lado a lado" apagado com uma folha só: a pergunta com OK.
      await avaliar(
        `document.querySelector('.leitura__ladrilho[aria-disabled="true"]').click(); true`,
      );
      await aguardar(`!!document.querySelector('dialog.caixa-dialogo[open]')`);
      const x = await xDaJanela('dialog.caixa-dialogo[open]');
      confere(
        x &&
          x.rotulo === 'Fechar' &&
          x.w === 32 &&
          x.h === 32 &&
          x.canto <= 16 &&
          x.cima <= 16 &&
          !x.sobreTitulo,
        `X da caixa: ${JSON.stringify(x)}`,
      );
      await capturar('etapa2-A10-caixa-x-1366.png');
      await emTamanho(680, 560, 1.25, () =>
        capturar('etapa2-A10-caixa-x-680-125.png'),
      );
      await avaliar(
        `document.querySelector('dialog.caixa-dialogo[open] .painel__fechar').click(); true`,
      );
      await aguardar(
        `!document.querySelector('dialog.caixa-dialogo[open]')`,
        5000,
        'o X não fechou a caixa',
      );
      // Salvar cópia: o X cancela (nada é gravado).
      await avaliar(`document.getElementById('btn-salvar-mais').click(); true`);
      await aguardar(`!document.getElementById('menu-salvar').hidden`);
      await avaliar(
        `document.getElementById('btn-salvar-copia').click(); true`,
      );
      await aguardar(
        `!!document.querySelector('dialog.caixa-dialogo[open] .caixa-dialogo__campo')`,
      );
      confere(
        await xDaJanela('dialog.caixa-dialogo[open]'),
        'Salvar cópia sem o X',
      );
      await avaliar(
        `document.querySelector('dialog.caixa-dialogo[open] .painel__fechar').click(); true`,
      );
      await aguardar(
        `!document.querySelector('dialog.caixa-dialogo[open]')`,
        5000,
        'o X não fechou o Salvar cópia',
      );
    },
  );

  await caso(
    'Etapa 2, A11: linha amarela de 4 px na cabeça das janelas sobrepostas e das caixas de pergunta',
    async () => {
      await abrirNota(arquivoNota);
      await avaliar(
        `document.querySelector('.leitura__ladrilho[aria-disabled="true"]').click(); true`,
      );
      await aguardar(`!!document.querySelector('dialog.caixa-dialogo[open]')`);
      const caixa = await avaliar(
        `getComputedStyle(document.querySelector('dialog.caixa-dialogo[open] .caixa-dialogo__cabeca')).borderBottomWidth`,
      );
      await fecharDialogos();
      await abrirConfiguracoes('geral');
      const painel = await avaliar(
        `getComputedStyle(document.querySelector('dialog.painel--config .painel__cabecalho')).borderBottomWidth`,
      );
      await capturar('etapa2-A11-configuracoes-1366.png');
      await fecharDialogos();
      const token = await avaliar(
        `getComputedStyle(document.documentElement).getPropertyValue('--bancada-faixa-linha').trim()`,
      );
      confere(
        caixa === '4px' && painel === '4px' && token === '4px',
        `linha amarela: caixa ${caixa}, painel ${painel}, token ${token}`,
      );
    },
  );

  // ---------- resumo da importação ----------

  await caso(
    'Etapa 2, A12 e A13: resumo da importação cabe em 680 x 560 a 125% com Cancelar e Gerar à mostra e a tabela com cabeçalho amarelo; X no quadro e no resumo',
    async () => {
      const { dialog } = require('electron');
      const perfisAntes = (await avaliar('window.psApi.perfis()')).config;
      const notaImp = path.join(tmp, 'etapa2-nfe-importacao.xml');
      fs.copyFileSync(path.join(FIX_IMP, 'nfe-importacao.xml'), notaImp);
      const original = dialog.showOpenDialog;
      dialog.showOpenDialog = async () => ({
        canceled: false,
        filePaths: [path.join(FIX_IMP, 'cadastro.json')],
      });
      try {
        const r = await avaliar('window.psApi.importarCadastro()');
        confere(r.status === 'ok', `cadastro: ${r.status}`);
      } finally {
        dialog.showOpenDialog = original;
      }
      try {
        // A pergunta do primeiro cadastro: mostrar a coluna.
        await aguardar(
          `[...document.querySelectorAll('dialog[open] .caixa-dialogo__botoes button')].some((b) => b.textContent.trim() === 'Mostrar a coluna')`,
          5000,
        )
          .then(() =>
            avaliar(
              `[...document.querySelectorAll('dialog[open] .caixa-dialogo__botoes button')].find((b) => b.textContent.trim() === 'Mostrar a coluna').click(); true`,
            ),
          )
          .catch(() => null);
        // A coluna Código da casa no perfil (como o teste do painel faz).
        {
          const colunas = perfisAntes.colunas.filter(
            (c) => c.id !== 'codigoCasa',
          );
          const i = colunas.findIndex((c) => c.id === 'descricao');
          colunas.splice(i + 1, 0, { id: 'codigoCasa', visivel: true });
          const g = await avaliar(
            `window.psApi.gravarConfigConferencia(${JSON.stringify({ ...perfisAntes, colunas })})`,
          );
          confere(g.status === 'ok', `perfil: ${JSON.stringify(g)}`);
          wc().send('perfis-mudou', g.estado);
          await espera(300);
        }
        await abrirNota(notaImp);
        await irParaConferencia();
        // Quadro do Código da casa: o X no canto.
        await aguardar(
          `!!document.querySelector('[aria-label^="Escolher o produto da casa do item"]')`,
          15000,
          'a coluna Código da casa não apareceu',
        );
        await avaliar(
          `document.querySelector('[aria-label^="Escolher o produto da casa do item"]').click(); true`,
        );
        await aguardar(`!!document.querySelector('dialog.casa-quadro[open]')`);
        confere(
          (await xDaJanela('dialog.casa-quadro[open]'))?.rotulo === 'Fechar',
          'quadro do Código da casa sem o X',
        );
        await capturar('etapa2-A10-quadro-x-1366.png');
        await fecharDialogos();
        // Resumo: a opção acende quando o motor responde.
        let pronto = false;
        for (let i = 0; i < 60 && !pronto; i++) {
          await avaliar(
            `document.getElementById('btn-salvar-mais').click(); true`,
          );
          await aguardar(`!document.getElementById('menu-salvar').hidden`);
          pronto = !(await avaliar(
            `document.getElementById('btn-gerar-importacao').disabled`,
          ));
          if (!pronto) {
            await avaliar(
              `document.getElementById('btn-salvar-mais').click(); true`,
            );
            await espera(250);
          }
        }
        confere(pronto, 'Gerar XML de importação não acendeu');
        await avaliar(
          `document.getElementById('btn-gerar-importacao').click(); true`,
        );
        await aguardar(
          `!!document.querySelector('dialog.caixa-importacao[open]')`,
        );
        confere(
          (await xDaJanela('dialog.caixa-importacao[open]'))?.rotulo ===
            'Fechar',
          'resumo da importação sem o X',
        );
        const cab = await avaliar(`(() => {
          const th = document.querySelector('dialog.caixa-importacao[open] .importacao__lista th');
          const s = getComputedStyle(th);
          const amarelo = getComputedStyle(document.documentElement).getPropertyValue('--ps-amarelo').trim();
          const sonda = document.createElement('i');
          sonda.style.color = amarelo;
          document.body.append(sonda);
          const esperado = getComputedStyle(sonda).color;
          sonda.remove();
          return { fundo: s.backgroundColor, esperado, cor: s.color, peso: s.fontWeight };
        })()`);
        confere(
          cab.fundo === cab.esperado && cab.cor === PRETO && cab.peso === '700',
          `cabeçalho da tabela: ${JSON.stringify(cab)}`,
        );
        await capturar('etapa2-A13-resumo-1366.png');
        const cabe = () =>
          avaliar(`(() => {
            const d = document.querySelector('dialog.caixa-importacao[open]');
            const r = d.getBoundingClientRect();
            const dentro = (e) => { const x = e.getBoundingClientRect(); return x.top >= r.top - 0.5 && x.bottom <= r.bottom + 0.5 && x.bottom <= innerHeight + 0.5; };
            const botoes = [...d.querySelectorAll('.caixa-dialogo__botoes button')];
            const corpo = d.querySelector('.caixa-dialogo__corpo');
            return {
              botoes: botoes.map((b) => b.textContent.trim() + ':' + dentro(b)),
              sobraDialogo: d.scrollHeight - d.clientHeight,
              corpoRola: corpo.scrollHeight > corpo.clientHeight + 1,
              lista: Math.round(d.querySelector('.importacao__rolagem').getBoundingClientRect().height),
              alturas: [Math.round(r.height), innerHeight],
            };
          })()`);
        let medida = null;
        await emTamanho(680, 560, 1.25, async () => {
          medida = await cabe();
          await capturar('etapa2-A12-resumo-680-125.png');
        });
        confere(
          medida.botoes.length === 2 &&
            medida.botoes.every((b) => b.endsWith(':true')) &&
            medida.sobraDialogo <= 1,
          `resumo em 680 x 560 a 125%: ${JSON.stringify(medida)}`,
        );
        await fecharDialogos();
      } finally {
        await fecharDialogos();
        await avaliar('window.psApi.removerCadastro()');
        const g = await avaliar(
          `window.psApi.gravarConfigConferencia(${JSON.stringify(perfisAntes)})`,
        );
        if (g?.estado) wc().send('perfis-mudou', g.estado);
        await espera(300);
      }
    },
  );

  // ---------- tela inicial ----------

  await caso(
    'Etapa 2, A15: tela inicial com o botão de perfil a 36 px da borda direita, como a marca à esquerda',
    async () => {
      await inicio();
      for (const [w, h, z] of [
        [680, 560, 1],
        [1366, 768, 1],
        [1366, 768, 1.25],
      ])
        await emTamanho(w, h, z, async () => {
          const m = await avaliar(`(() => {
            const p = document.querySelector('#inicio-perfil .perfil-rapido__botao').getBoundingClientRect();
            const marca = document.getElementById('marca-inicio').getBoundingClientRect();
            return { direita: Math.round(innerWidth - p.right), esquerda: Math.round(marca.left) };
          })()`);
          confere(
            m.direita === 36 && m.esquerda === 36,
            `${w}x${h} a ${z * 100}%: perfil a ${m.direita} px da direita, marca a ${m.esquerda} px da esquerda`,
          );
          if (w === 1366 && z === 1)
            await capturar('etapa2-A15-inicio-1366.png');
        });
    },
  );

  await caso(
    'Etapa 2, B2: na tela inicial a faixa preta com a marca fica presa no alto e só o conteúdo rola, pela roda e pelo Tab (680, 1024 e 1366, a 100% e a 125%)',
    async () => {
      // Notas recentes: a tela inicial fica mais alta que a janela baixa.
      await abrirNota(arquivoNota);
      await inicio();
      await dbg().sendCommand('Emulation.setFocusEmulationEnabled', {
        enabled: true,
      });
      const tecla = (keyCode, modifiers) => {
        wc().sendInputEvent({ type: 'keyDown', keyCode, modifiers });
        wc().sendInputEvent({ type: 'keyUp', keyCode, modifiers });
      };
      const cabecalho = () =>
        avaliar(`(() => {
          const f = document.querySelector('.inicio__faixa').getBoundingClientRect();
          const m = document.getElementById('marca-inicio').getBoundingClientRect();
          const p = document.querySelector('#inicio-perfil .perfil-rapido__botao').getBoundingClientRect();
          const e = document.activeElement;
          const r = e && e !== document.body ? e.getBoundingClientRect() : null;
          return {
            rolou: Math.round(scrollY),
            sobra: document.documentElement.scrollHeight - innerHeight,
            faixa: [Math.round(f.top), Math.round(f.height)],
            marca: Math.round(m.top),
            perfil: Math.round(p.top + p.height / 2),
            foco: r && !e.closest('.inicio__faixa') ? [e.className, Math.round(r.top), Math.round(r.bottom)] : null,
            fundoFaixa: Math.round(f.bottom),
          };
        })()`);
      const presa = (c, onde) => {
        confere(
          c.faixa[0] === 36 &&
            c.faixa[1] === 76 &&
            c.marca === 0 &&
            c.perfil === 72,
          `${onde}: a faixa saiu do lugar: ${JSON.stringify(c)}`,
        );
      };
      for (const [w, h, z] of [
        [680, 560, 1],
        [1024, 768, 1],
        [1366, 768, 1],
        [680, 560, 1.25],
        [1024, 768, 1.25],
        [1366, 768, 1.25],
      ])
        await emTamanho(w, h, z, async () => {
          const onde = `${w}x${h} a ${z * 100}%`;
          await avaliar(
            `window.scrollTo(0, 0); document.activeElement?.blur(); true`,
          );
          await quadros();
          const antes = await cabecalho();
          confere(
            antes.sobra > 0,
            `${onde}: a tela inicial não rola (${antes.sobra})`,
          );
          presa(antes, `${onde}, no alto`);
          // Roda do mouse no meio do conteúdo.
          const [cw, ch] = janela().getContentSize();
          wc().sendInputEvent({
            type: 'mouseWheel',
            x: Math.round(cw / 2),
            y: Math.round(ch * 0.75),
            deltaX: 0,
            deltaY: -2000,
            canScroll: true,
          });
          await espera(400);
          await quadros();
          const roda = await cabecalho();
          confere(roda.rolou > 0, `${onde}: a roda não rolou a página`);
          presa(roda, `${onde}, pela roda`);
          if (w === 1366 && z === 1.25)
            await capturar('etapa2-B2-inicio-rolada-roda-1366-125.png');
          if (w === 680 && z === 1)
            await capturar('etapa2-B2-inicio-rolada-roda-680.png');
          // Tab do alto até o fim e Shift+Tab de volta: a faixa não sai e o
          // foco nunca fica por baixo dela.
          await avaliar(
            `window.scrollTo(0, 0); document.activeElement?.blur(); true`,
          );
          // O Tab só precisa rolar se algum controle está abaixo da dobra.
          const abaixo = await avaliar(
            `[...document.querySelectorAll('#vazio button, #vazio a[href]')].some((e) => e.getClientRects().length && e.getBoundingClientRect().bottom > innerHeight)`,
          );
          let rolouPeloTab = false;
          for (const [mods, n] of [
            [undefined, 25],
            [['shift'], 25],
          ])
            for (let i = 0; i < n; i++) {
              tecla('Tab', mods);
              await espera(60);
              const c = await cabecalho();
              presa(c, `${onde}, pelo Tab`);
              if (c.rolou > 0) rolouPeloTab = true;
              if (c.foco)
                confere(
                  c.foco[1] >= c.fundoFaixa,
                  `${onde}: foco por baixo da faixa: ${JSON.stringify(c.foco)} (pé da faixa em ${c.fundoFaixa})`,
                );
            }
          confere(rolouPeloTab || !abaixo, `${onde}: o Tab não rolou a página`);
          if (w === 1366 && z === 1.25)
            await capturar('etapa2-B2-inicio-rolada-tab-1366-125.png');
          await avaliar(
            `window.scrollTo(0, 0); document.activeElement?.blur(); true`,
          );
        });
    },
  );

  // ---------- fontes e menu ----------

  /** Valor calculado de um token (cor ou sombra) num elemento de sonda. */
  const token = (prop, nome) =>
    avaliar(`(() => {
      const i = document.createElement('i');
      i.style.${prop} = 'var(${nome})';
      document.body.append(i);
      const v = getComputedStyle(i)[${JSON.stringify(prop)}];
      i.remove();
      return v;
    })()`);

  await caso(
    'Etapa 2, A14: menu do Salvar e do perfil no modelo do menu suspenso (borda clara, raio 12, sombra do cartão, 14 px) e o perfil escolhido marcado na cor do ok',
    async () => {
      await abrirNota(arquivoNota);
      await avaliar(`document.getElementById('btn-perfil').click(); true`);
      await aguardar(`!document.getElementById('menu-perfil').hidden`);
      const sombra = await token('boxShadow', '--sombra-cartao');
      const borda = await token('color', '--cartao-borda');
      const ok = await token('color', '--cor-ok');
      const m = await avaliar(`(() => {
        const out = {};
        for (const id of ['menu-perfil', 'menu-salvar']) {
          const e = document.getElementById(id);
          const s = getComputedStyle(e);
          out[id] = { borda: s.borderTopWidth + ' ' + s.borderTopStyle + ' ' + s.borderTopColor, raio: s.borderTopLeftRadius, sombra: s.boxShadow, fonte: s.fontSize };
        }
        const t = document.querySelector('#menu-perfil .menu-app__titulo');
        out.titulo = t ? getComputedStyle(t).fontWeight : null;
        const marca = document.querySelector('#menu-perfil .perfil-rapido__opcao[aria-checked="true"] > .icone:last-child');
        out.marca = marca ? getComputedStyle(marca).color : null;
        return out;
      })()`);
      for (const id of ['menu-perfil', 'menu-salvar'])
        confere(
          m[id].borda === `1px solid ${borda}` &&
            m[id].raio === '12px' &&
            m[id].sombra === sombra &&
            m[id].fonte === '14px',
          `${id}: ${JSON.stringify(m[id])} (borda ${borda}, sombra ${sombra})`,
        );
      confere(
        m.titulo === null || m.titulo === '700',
        `título do menu com peso ${m.titulo}`,
      );
      confere(
        m.marca === ok,
        `marca do perfil escolhido em ${m.marca}, esperado ${ok}`,
      );
      await capturar('etapa2-A14-menu-perfil-1366.png');
      await avaliar(`document.getElementById('btn-perfil').click(); true`);
      await avaliar(`document.getElementById('btn-salvar-mais').click(); true`);
      await aguardar(`!document.getElementById('menu-salvar').hidden`);
      await capturar('etapa2-A14-menu-salvar-1366.png');
      await avaliar(`document.getElementById('btn-salvar-mais').click(); true`);
    },
  );

  /** Textos da interface com fonte ou peso fora da escala (sem o papel). */
  const foraDaEscala = () =>
    avaliar(`(() => {
      const escala = ['11px', '12px', '14px', '16px', '20px', '28px', '40px'];
      const pesos = ['400', '600', '700'];
      const achados = new Set();
      for (const e of document.querySelectorAll('body *')) {
        if (e.closest('#danfe, .danfe, .folha, .docfiscal, svg, [hidden]')) continue;
        if (![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
        const r = e.getBoundingClientRect();
        // Texto só para o leitor de tela (1 px, recortado) não conta.
        if (r.width <= 1 || r.height <= 1) continue;
        const s = getComputedStyle(e);
        if (s.visibility === 'hidden' || s.display === 'none') continue;
        if (!escala.includes(s.fontSize) || !pesos.includes(s.fontWeight))
          achados.add(e.tagName.toLowerCase() + '.' + [...e.classList].join('.') + ' ' + s.fontSize + ' ' + s.fontWeight);
      }
      return [...achados];
    })()`);

  await caso(
    'Etapa 2, A16: textos da interface na escala de fontes (11, 12, 14, 16, 20, 28, 40) e pesos 400, 600 e 700, na tela inicial, no Documento, no Formato original, no .XML e nos menus',
    async () => {
      const achados = [];
      await abrirNota(arquivoNota);
      await inicio();
      achados.push(...(await foraDaEscala()).map((a) => `tela inicial: ${a}`));
      await abrirNota(arquivoNota);
      achados.push(...(await foraDaEscala()).map((a) => `Documento: ${a}`));
      await capturar('etapa2-A16-documento-1366.png');
      await avaliar(`document.getElementById('btn-salvar-mais').click(); true`);
      await aguardar(`!document.getElementById('menu-salvar').hidden`);
      achados.push(
        ...(await foraDaEscala()).map((a) => `menu do Salvar: ${a}`),
      );
      await avaliar(`document.getElementById('btn-salvar-mais').click(); true`);
      await avaliar(
        `document.getElementById('btn-modo-formato').click(); true`,
      );
      await aguardar(`!!document.getElementById('formato-busca')`);
      achados.push(
        ...(await foraDaEscala()).map((a) => `Formato original: ${a}`),
      );
      await capturar('etapa2-A16-formato-original-1366.png');
      await avaliar(`document.getElementById('btn-modo-xml').click(); true`);
      await aguardar(`!!document.getElementById('leitor-xml-busca')`);
      achados.push(...(await foraDaEscala()).map((a) => `.XML: ${a}`));
      await capturar('etapa2-A16-xml-1366.png');
      await avaliar(
        `document.getElementById('btn-modo-documento').click(); true`,
      );
      confere(achados.length === 0, `fora da escala: ${achados.join(' | ')}`);
    },
  );

  // ---------- barra com documento aberto entre 1024 e 1100 ----------

  /** Barra da nota: uma linha só, nada sobreposto, nada fora da janela. */
  const medirBarra = () =>
    avaliar(`(() => {
      const barra = document.getElementById('barra').getBoundingClientRect();
      const ids = ['btn-aba-psxml', 'btn-aba-xml', 'btn-inicio', 'btn-abrir-outro', 'btn-imprimir', 'btn-salvar', 'btn-salvar-mais', 'btn-perfil'];
      const pecas = ids.map((id) => {
        const e = document.getElementById(id);
        const r = e.getBoundingClientRect();
        // Linhas do texto: cada pedaço de texto do botão numa linha só.
        const linhas = Math.max(0, ...[...e.querySelectorAll('span')].filter((x) => x.textContent.trim() && x.getClientRects().length).map((x) => x.getClientRects().length));
        return { id, l: r.left, r: r.right, t: r.top, b: r.bottom, h: Math.round(r.height), linhas };
      });
      const sobre = [];
      for (let i = 0; i < pecas.length; i++)
        for (let j = i + 1; j < pecas.length; j++) {
          const a = pecas[i], b = pecas[j];
          const w = Math.min(a.r, b.r) - Math.max(a.l, b.l);
          const h = Math.min(a.b, b.b) - Math.max(a.t, b.t);
          if (w > 0.5 && h > 0.5) sobre.push(a.id + ' x ' + b.id + ' (' + Math.round(w) + ' px)');
        }
      const nome = document.getElementById('perfil-nome');
      const botaoPerfil = document.getElementById('btn-perfil').getBoundingClientRect();
      const n = nome.getBoundingClientRect();
      return {
        largura: innerWidth,
        barra: Math.round(barra.height),
        sobre,
        fora: pecas.filter((p) => p.l < -0.5 || p.r > innerWidth + 0.5).map((p) => p.id + ' ' + Math.round(p.l) + '..' + Math.round(p.r)),
        quebra: pecas.filter((p) => p.linhas > 1).map((p) => p.id + ' ' + p.linhas + ' linhas'),
        botoes: pecas.filter((p) => !p.id.startsWith('btn-aba')).map((p) => p.id + ' ' + p.h),
        nome: { linhas: nome.getClientRects().length, dentro: n.left >= botaoPerfil.left - 0.5 && n.right <= botaoPerfil.right + 0.5, reticencias: nome.scrollWidth > nome.clientWidth },
      };
    })()`);

  await caso(
    'Etapa 2, barra da nota com documento aberto em 1024, 1060 e 1100 px de largura útil, a 100% e a 125%: uma linha só, nada sobreposto, nada quebrando linha e nada fora da janela, com o nome do perfil curto e longo',
    async () => {
      await abrirNota(arquivoNota);
      const pasta = process.env.PS_JANELA_CAPTURAS;
      const problemas = [];
      for (const z of [1, 1.25])
        for (const w of [1024, 1060, 1100])
          for (const longo of [false, true])
            await emTamanho(w, 768, z, async () => {
              const original = await avaliar(
                `document.getElementById('perfil-nome').textContent`,
              );
              // Nome longo inventado (o maior que o botão mostra é 180 px).
              if (longo)
                await avaliar(
                  `document.getElementById('perfil-nome').textContent = 'Recebimento e Conferência da Loja'; true`,
                );
              await quadros();
              const m = await medirBarra();
              const onde = `${w} px a ${z * 100}%${longo ? ', nome longo' : ''}`;
              if (m.barra !== 76)
                problemas.push(`${onde}: barra com ${m.barra} px`);
              if (m.sobre.length)
                problemas.push(`${onde}: sobrepostos ${m.sobre.join(', ')}`);
              if (m.fora.length)
                problemas.push(`${onde}: fora da janela ${m.fora.join(', ')}`);
              if (m.quebra.length)
                problemas.push(`${onde}: quebra ${m.quebra.join(', ')}`);
              if (m.botoes.some((b) => !b.endsWith(' 38')))
                problemas.push(`${onde}: botões ${m.botoes.join(', ')}`);
              if (m.nome.linhas !== 1 || !m.nome.dentro)
                problemas.push(
                  `${onde}: nome do perfil ${JSON.stringify(m.nome)}`,
                );
              if (pasta) {
                janela().webContents.invalidate();
                await espera(250);
                const img = await janela().webContents.capturePage(
                  {
                    x: 0,
                    y: 0,
                    width: Math.round(w * z),
                    height: Math.round(124 * z),
                  },
                  { stayHidden: true },
                );
                fs.writeFileSync(
                  path.join(
                    pasta,
                    `etapa2-barra-${w}-${z * 100}${longo ? '-nome-longo' : ''}.png`,
                  ),
                  img.toPNG(),
                );
              }
              if (longo)
                await avaliar(
                  `document.getElementById('perfil-nome').textContent = ${JSON.stringify(original)}; true`,
                );
            });
      confere(problemas.length === 0, problemas.join(' | '));
    },
  );
}

module.exports = { casosInspecaoEtapa2 };
