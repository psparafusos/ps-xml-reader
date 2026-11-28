// Casos do test:janela para o cartão "Documentos de referência" da tela
// inicial e o detalhe de cada arquivo (src/detalheDocumento.ts): os quatro
// itens (com o cadastro do sistema de gestão) em 680, 1366 e 1920 (quatro
// colunas ou duas por duas, nunca três e uma), o detalhe de cada item (abre
// pelo clique na coluna e pelo Enter, Esc fecha e devolve o foco, "Usado
// por", dados selecionáveis, as ações do rodapé), o "Ligar a coluna" do
// cadastro e a linha "Código da casa" das Ferramentas do painel. Cadastro e
// nota inventados; o diálogo de arquivo do Windows é trocado por respostas
// fixas. Nenhum passo aciona Copiar. Com PS_JANELA_CAPTURAS, grava a tela
// inicial nas três larguras e o detalhe do cadastro.
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const FIXTURES = path.join(__dirname, '..', 'fixtures', 'cadastro');
const ID = 'codigoCasa';

async function casosArquivosInicio(ctx) {
  const {
    caso,
    avaliar,
    aguardar,
    confere,
    espera,
    janela,
    dados,
    tmp,
    capturar,
    abrirNota,
    irParaConferencia,
    inicio,
    carregarPlanilhaST,
  } = ctx;
  const { dialog } = require('electron');
  const arqCadastro = path.join(dados, 'documentos', 'cadastro.json');

  const detalhe = `document.querySelector('dialog.painel--detalhe-doc[open]')`;
  const linha = (tipo) =>
    `document.querySelector('#documentos-lista > .docs-linha[data-tipo="${tipo}"]')`;

  function tecla(keyCode) {
    janela().webContents.focus();
    janela().webContents.sendInputEvent({ type: 'keyDown', keyCode });
    // O Enter só ativa o botão com o caractere, como no teclado de verdade.
    if (keyCode === 'Enter')
      janela().webContents.sendInputEvent({ type: 'char', keyCode: '\r' });
    janela().webContents.sendInputEvent({ type: 'keyUp', keyCode });
  }

  /** Roda `fn` com o diálogo de arquivo respondendo o cadastro inventado. */
  async function comCadastro(fn) {
    const original = dialog.showOpenDialog;
    dialog.showOpenDialog = async () => ({
      canceled: false,
      filePaths: [path.join(FIXTURES, 'cadastro.json')],
    });
    try {
      await fn();
    } finally {
      dialog.showOpenDialog = original;
    }
  }

  /** O perfil ativo sem a coluna Código da casa (ou com ela, depois da Descrição). */
  async function colunaCasa(ligada) {
    const config = (await avaliar('window.psApi.perfis()')).config;
    const colunas = config.colunas.filter((c) => c.id !== ID);
    if (ligada) {
      const i = colunas.findIndex((c) => c.id === 'descricao');
      colunas.splice(i + 1, 0, { id: ID, visivel: true });
    }
    const r = await avaliar(
      `window.psApi.gravarConfigConferencia(${JSON.stringify({ ...config, colunas })})`,
    );
    confere(r.status === 'ok', `perfil: ${JSON.stringify(r)}`);
    // Quem grava pela API não recebe o aviso da mudança: a janela recebe
    // como se o perfil tivesse mudado em outra janela.
    janela().webContents.send('perfis-mudou', r.estado);
    await espera(300);
  }

  /** Lê o detalhe aberto: tipo, título, pastilha, dados, "Usado por" e o rodapé. */
  const lerDetalhe = () =>
    avaliar(`(() => {
      const d = ${detalhe};
      if (!d) return null;
      const cab = d.querySelector('.painel__cabecalho');
      const x = cab?.querySelector('button[aria-label="Fechar"]');
      const titulo = document.getElementById(d.getAttribute('aria-labelledby'));
      const botoes = [...d.querySelectorAll('.detalhe-doc__rodape button')];
      return {
        tipo: d.dataset.tipo,
        titulo: titulo?.textContent ?? '',
        xNoCanto: !!x && x.textContent.trim() === '',
        situacao: d.querySelector('.detalhe-doc__situacao')?.innerText.replace(/\\s+/g, ' ').trim() ?? '',
        dados: [...d.querySelectorAll('.detalhe-doc__dado')].map((x) => x.querySelector('dt').textContent + ': ' + x.querySelector('dd').textContent),
        dadoSeleciona: [...d.querySelectorAll('.detalhe-doc__dado dd')].every((x) => getComputedStyle(x).userSelect === 'text'),
        rotuloSeleciona: [...d.querySelectorAll('.detalhe-doc__dado dt')].some((x) => getComputedStyle(x).userSelect === 'text'),
        texto: d.querySelector('.detalhe-doc__texto')?.textContent ?? '',
        uso: [...d.querySelectorAll('.detalhe-doc__chip')].map((x) => x.textContent),
        coluna: d.querySelector('.detalhe-doc__coluna')?.innerText.replace(/\\s+/g, ' ').trim() ?? null,
        rodape: botoes.map((b) => b.textContent.trim()),
        removerAEsquerda: botoes.length > 1 && botoes[0].textContent.trim() === 'Remover'
          && botoes[0].classList.contains('botao--perigo')
          && botoes.slice(1).every((b) => b.getBoundingClientRect().left > botoes[0].getBoundingClientRect().right),
        foco: document.activeElement?.textContent.trim() ?? '',
      };
    })()`);

  /** Clica no rodapé do detalhe o botão com o texto. */
  const noRodape = (texto) =>
    avaliar(`(() => {
      const b = [...${detalhe}.querySelectorAll('.detalhe-doc__rodape button')].find((x) => x.textContent.trim() === ${JSON.stringify(texto)});
      if (!b) return false;
      b.click();
      return true;
    })()`);

  const esperaFechar = () =>
    aguardar(`!${detalhe}`, 5000, 'o detalhe não fechou');

  /** Botão da confirmação aberta por cima do detalhe. */
  const naPergunta = (texto) =>
    avaliar(`(() => {
      const b = [...document.querySelectorAll('dialog.caixa-dialogo[open] button')].find((x) => x.textContent.trim() === ${JSON.stringify(texto)});
      if (!b) return false;
      b.click();
      return true;
    })()`);

  /** Como os itens do cartão ficam: quantos por linha e a largura de cada um. */
  const grade = () =>
    avaliar(`(() => {
      const ls = [...document.querySelectorAll('#documentos-lista > .docs-linha')];
      const lista = document.getElementById('documentos-lista').getBoundingClientRect();
      const tops = [];
      const porLinha = [];
      for (const l of ls) {
        const t = l.getBoundingClientRect().top;
        const i = tops.findIndex((x) => Math.abs(x - t) < 4);
        if (i < 0) { tops.push(t); porLinha.push(1); } else porLinha[i]++;
      }
      // Nomes da mesma linha da grade na mesma altura.
      const desalinhado = ls.some((l) => {
        const t = l.getBoundingClientRect().top;
        const n = l.querySelector('.docs-linha__nome').getBoundingClientRect().top;
        return ls.some((o) => Math.abs(o.getBoundingClientRect().top - t) < 4
          && Math.abs(o.querySelector('.docs-linha__nome').getBoundingClientRect().top - n) > 1);
      });
      return {
        tipos: ls.map((l) => l.dataset.tipo),
        porLinha,
        desalinhado,
        larguras: ls.map((l) => Math.round(l.getBoundingClientRect().width)),
        lista: Math.round(lista.width),
        rolaDeLado: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
      };
    })()`);

  const TAMANHOS = [
    [680, 560],
    [1366, 768],
    [1920, 1040],
  ];

  /** Confere a grade nas três larguras e grava a captura de cada uma. */
  async function tresLarguras(nome) {
    const [largura, altura] = janela().getContentSize();
    try {
      for (const [w, h] of TAMANHOS) {
        janela().setContentSize(w, h);
        await espera(500);
        const g = await grade();
        confere(
          g.tipos.join(' ') === 'st tipi combustiveis cadastro',
          `${w}: itens ${g.tipos.join(' ')}`,
        );
        const quatro = g.porLinha.join('+') === '4';
        confere(
          quatro || g.porLinha.join('+') === '2+2',
          `${w}: itens por linha ${g.porLinha.join('+')}`,
        );
        // Quatro só com 220 px ou mais por coluna; duas por duas só quando
        // quatro não cabem.
        if (quatro)
          confere(
            Math.min(...g.larguras) >= 219,
            `${w}: coluna estreita ${g.larguras}`,
          );
        else confere(g.lista / 4 < 220, `${w}: cabiam quatro (${g.lista} px)`);
        if (w === 680) confere(!quatro, '680: quatro colunas');
        if (w === 1920) confere(quatro, '1920: não ficou em quatro colunas');
        confere(!g.rolaDeLado, `${w}: a página rola de lado`);
        confere(!g.desalinhado, `${w}: nomes desalinhados na mesma linha`);
        await avaliar(
          `document.getElementById('documentos-lista').scrollIntoView({ block: 'nearest' }); document.activeElement?.blur(); true`,
        );
        await capturar(`${nome}-${w}.png`);
      }
    } finally {
      janela().setContentSize(largura, altura);
      await espera(300);
    }
  }

  await caso(
    'Documentos de referência na tela inicial: quatro itens com o cadastro, em 680, 1366 e 1920 (quatro colunas ou duas por duas)',
    async () => {
      await avaliar('window.psApi.removerCadastro()');
      await avaliar(
        'window.psApi.gravarPreferenciasDocumentos({ colunaCodigoCasaPerguntada: true })',
      );
      await inicio();
      await aguardar(`!!${linha('cadastro')}`, 10000, 'sem o item do cadastro');
      // O rodapé mostra a versão do app (package.json), nunca a do Electron.
      const { version } = JSON.parse(
        fs.readFileSync(
          path.join(__dirname, '..', '..', 'package.json'),
          'utf8',
        ),
      );
      const rodape = await avaliar(
        `document.getElementById('versao').textContent`,
      );
      confere(
        rodape === `versão ${version}` &&
          !rodape.includes(process.versions.electron),
        `versão no rodapé: ${rodape}`,
      );
      const texto = await avaliar(`${linha('cadastro')}.innerText`);
      confere(
        texto.includes('Cadastro do sistema de gestão') &&
          texto.includes('Opcional, não carregado'),
        `item do cadastro: ${texto}`,
      );
      confere(
        await avaliar(
          `${linha('cadastro')}.querySelector('.docs-linha__acao button')?.textContent.trim() === 'Carregar'`,
        ),
        'sem o Carregar no item do cadastro',
      );
      // Todos os itens com a seta.
      confere(
        await avaliar(
          `[...document.querySelectorAll('#documentos-lista .docs-linha__abrir')].every((b) => !!b.querySelector('.docs-linha__seta'))`,
        ),
        'item sem a seta',
      );
      await tresLarguras('inicio-documentos');

      // Carregar pelo item: estado ok e a data da extração.
      await comCadastro(async () => {
        await avaliar(
          `${linha('cadastro')}.querySelector('.docs-linha__acao button').click()`,
        );
        await aguardar(
          `${linha('cadastro')}?.classList.contains('docs-linha--ok')`,
          30000,
          'o cadastro não ficou carregado no item',
        );
      });
      const carregado = await avaliar(`${linha('cadastro')}.innerText`);
      confere(
        carregado.includes('Extraído em 14/11/2026') &&
          !carregado.includes('Carregar'),
        `item carregado: ${carregado}`,
      );
      await tresLarguras('inicio-documentos-cadastro');
    },
  );

  await caso(
    'Detalhe de cada item: abre pelo clique na coluna e pelo Enter, Esc fecha e devolve o foco, "Usado por" e as ações',
    async () => {
      await carregarPlanilhaST();
      await inicio();
      const esperado = {
        st: {
          titulo: 'Planilha de ST',
          uso: ['ST, MVA e CFOP'],
        },
        tipi: { titulo: 'TIPI', uso: ['ST, MVA e CFOP'] },
        combustiveis: {
          titulo: 'Combustíveis',
          uso: ['ST, MVA e CFOP nos lubrificantes'],
        },
        cadastro: {
          titulo: 'Cadastro do sistema de gestão',
          uso: ['Coluna Código da casa', 'XML de importação'],
        },
      };
      // Nenhum diálogo de arquivo de verdade: se algum Enter chegar ao
      // Carregar, a resposta é "cancelado".
      const original = dialog.showOpenDialog;
      dialog.showOpenDialog = async () => ({ canceled: true, filePaths: [] });
      try {
        await percorrer(esperado);
      } finally {
        dialog.showOpenDialog = original;
      }
      async function percorrer(esperado) {
        for (const [tipo, e] of Object.entries(esperado)) {
          // Clique na coluna, fora do botão: a coluna inteira abre.
          await avaliar(`${linha(tipo)}.click(); true`);
          await aguardar(
            `${detalhe}?.dataset.tipo === '${tipo}'`,
            5000,
            `o detalhe de ${tipo} não abriu pelo clique`,
          );
          const d = await lerDetalhe();
          confere(d.titulo.startsWith(e.titulo), `${tipo}: título ${d.titulo}`);
          confere(d.xNoCanto, `${tipo}: sem o X só com ícone`);
          confere(
            JSON.stringify(d.uso) === JSON.stringify(e.uso),
            `${tipo}: usado por ${JSON.stringify(d.uso)}`,
          );
          tecla('Escape');
          await esperaFechar();
          confere(
            await avaliar(
              `document.activeElement === ${linha(tipo)}.querySelector('.docs-linha__abrir')`,
            ),
            `${tipo}: o foco não voltou ao item`,
          );
          // Pelo teclado: Enter no item.
          tecla('Enter');
          await aguardar(
            `${detalhe}?.dataset.tipo === '${tipo}'`,
            5000,
            `o detalhe de ${tipo} não abriu pelo Enter`,
          );
          tecla('Escape');
          await esperaFechar();
        }
      }

      // Planilha de ST carregada: dados selecionáveis, Remover à esquerda,
      // relatório, Trocar arquivo como principal e o foco nele.
      await avaliar(
        `${linha('st')}.querySelector('.docs-linha__abrir').click()`,
      );
      await aguardar(`!!${detalhe}`, 5000, 'o detalhe da ST não abriu');
      let d = await lerDetalhe();
      confere(d.situacao.includes('Carregad'), `ST: situação ${d.situacao}`);
      confere(
        ['Arquivo', 'Versão', 'Importado em', 'Lido'].every((r) =>
          d.dados.some((x) => x.startsWith(`${r}: `)),
        ) && d.dados.some((x) => x.includes('st-inventada.xlsx')),
        `ST: dados ${JSON.stringify(d.dados)}`,
      );
      confere(
        d.dadoSeleciona && !d.rotuloSeleciona,
        'ST: dados sem seleção ou rótulos selecionáveis',
      );
      confere(
        d.rodape.join('|') ===
          'Remover|Ver relatório da leitura|Trocar arquivo' &&
          d.removerAEsquerda,
        `ST: rodapé ${d.rodape.join('|')}`,
      );
      confere(d.foco === 'Trocar arquivo', `ST: foco em ${d.foco}`);
      await noRodape('Ver relatório da leitura');
      await aguardar(
        `!!${detalhe}?.querySelector('.detalhe-doc__relatorio')`,
        5000,
        'ST: o relatório não abriu',
      );
      confere(
        await avaliar(
          `${detalhe}.querySelector('[data-foco="relatorio"]').getAttribute('aria-expanded') === 'true'`,
        ),
        'ST: Ver relatório sem aria-expanded',
      );
      // Remover pergunta antes (foco no Cancelar); Cancelar não tira nada.
      await noRodape('Remover');
      await aguardar(
        `[...document.querySelectorAll('dialog.caixa-dialogo[open] .caixa-dialogo__titulo')].some((t) => t.textContent.startsWith('Remover Planilha de ST'))`,
        5000,
        'ST: a confirmação de Remover não apareceu',
      );
      confere(
        (await avaliar(`document.activeElement?.textContent.trim()`)) ===
          'Cancelar',
        'ST: a confirmação não começou no Cancelar',
      );
      await naPergunta('Cancelar');
      await espera(300);
      confere(
        (await avaliar('window.psApi.documentos()')).st !== null,
        'ST: o Cancelar tirou a planilha',
      );
      confere(!!(await lerDetalhe()), 'ST: o detalhe fechou com o Cancelar');
      tecla('Escape');
      await esperaFechar();

      // Arquivo que falta ou opcional: o que é, de onde vem, e só o Carregar.
      for (const tipo of ['tipi', 'combustiveis']) {
        if ((await avaliar('window.psApi.documentos()'))[tipo]) continue;
        await avaliar(`${linha(tipo)}.click(); true`);
        await aguardar(`!!${detalhe}`, 5000, `${tipo}: não abriu`);
        d = await lerDetalhe();
        confere(
          d.rodape.join('|') === 'Carregar' && d.dados.length === 0,
          `${tipo}: rodapé ${d.rodape.join('|')}`,
        );
        confere(
          tipo === 'tipi'
            ? d.texto.includes('Receita Federal')
            : d.texto.includes('CONFAZ'),
          `${tipo}: sem de onde vem (${d.texto})`,
        );
        tecla('Escape');
        await esperaFechar();
      }
    },
  );

  await caso(
    'Detalhe do cadastro: Carregar, coluna desligada no perfil, Ligar a coluna depois da Descrição, relatório e Remover',
    async () => {
      await avaliar('window.psApi.removerCadastro()');
      // A pergunta do primeiro cadastro já foi respondida (codigoCasa.cjs).
      await avaliar(
        'window.psApi.gravarPreferenciasDocumentos({ colunaCodigoCasaPerguntada: true })',
      );
      await colunaCasa(false);
      await inicio();
      await avaliar(`${linha('cadastro')}.click(); true`);
      await aguardar(`!!${detalhe}`, 5000, 'o detalhe do cadastro não abriu');
      let d = await lerDetalhe();
      confere(
        d.rodape.join('|') === 'Carregar' &&
          d.texto.includes('.json') &&
          d.coluna === null,
        `sem cadastro: ${JSON.stringify(d)}`,
      );
      await comCadastro(async () => {
        await noRodape('Carregar');
        await aguardar(
          `(${detalhe}?.querySelector('.detalhe-doc__situacao')?.innerText ?? '').includes('Carregado')`,
          30000,
          'o detalhe não mostrou o cadastro carregado',
        );
      });
      await espera(300);
      d = await lerDetalhe();
      confere(
        d.dados.includes('Extraído em: 14/11/2026 às 12:30') &&
          d.dados.some((x) => x.startsWith('Importado em: ')) &&
          d.dados.some((x) => x.startsWith('Lido: ') && x.includes('produtos')),
        `dados: ${JSON.stringify(d.dados)}`,
      );
      confere(
        d.rodape.join('|') ===
          'Remover|Ver relatório da leitura|Trocar arquivo' &&
          d.removerAEsquerda,
        `rodapé: ${d.rodape.join('|')}`,
      );
      const perfil = (await avaliar('window.psApi.perfis()')).nomeAtivo;
      confere(
        d.coluna === `Desligada no perfil ${perfil} Ligar a coluna`,
        `coluna: ${d.coluna}`,
      );
      await capturar('detalhe-cadastro-coluna-desligada.png');
      await avaliar(
        `${detalhe}.querySelector('[data-foco="ligar-coluna"]').click()`,
      );
      await aguardar(
        `window.psApi.perfis().then((e) => e.config.colunas.some((c) => c.id === '${ID}' && c.visivel))`,
        10000,
        'a coluna não entrou no perfil',
      );
      const ids = (await avaliar('window.psApi.perfis()')).config.colunas.map(
        (c) => c.id,
      );
      confere(
        ids.indexOf(ID) === ids.indexOf('descricao') + 1,
        `ordem: ${ids.join(', ')}`,
      );
      await aguardar(
        `(${detalhe}?.querySelector('.detalhe-doc__coluna')?.innerText ?? '').includes('Ligada no perfil')`,
        5000,
        'o detalhe não mostrou a coluna ligada',
      );
      confere(
        !(await avaliar(
          `!!${detalhe}.querySelector('[data-foco="ligar-coluna"]')`,
        )),
        'o Ligar a coluna continuou com a coluna ligada',
      );
      await avaliar('document.activeElement?.blur(); true');
      await capturar('detalhe-cadastro.png');
      await noRodape('Ver relatório da leitura');
      await aguardar(
        `(${detalhe}?.querySelector('.detalhe-doc__relatorio')?.textContent ?? '').includes('Pontos de atenção')`,
        5000,
        'o relatório do cadastro não abriu',
      );
      // Remover: a mesma confirmação das Configurações; depois, opcional.
      await noRodape('Remover');
      await aguardar(
        `[...document.querySelectorAll('dialog.caixa-dialogo[open] .caixa-dialogo__titulo')].some((t) => t.textContent === 'Remover Cadastro do sistema de gestão?')`,
        5000,
        'a confirmação de Remover não apareceu',
      );
      await naPergunta('Remover');
      await aguardar(
        `(${detalhe}?.querySelector('.detalhe-doc__situacao')?.innerText ?? '').includes('Opcional, não carregado')`,
        10000,
        'o detalhe não voltou a opcional',
      );
      d = await lerDetalhe();
      confere(
        d.rodape.join('|') === 'Carregar' && d.coluna === null,
        `depois de remover: ${JSON.stringify(d)}`,
      );
      confere(!fs.existsSync(arqCadastro), 'o cadastro continua na pasta');
      tecla('Escape');
      await esperaFechar();
      confere(
        (await avaliar(`${linha('cadastro')}.innerText`)).includes(
          'Opcional, não carregado',
        ),
        'o item do cartão não voltou a opcional',
      );
    },
  );

  await caso(
    'Painel da Conferência: Código da casa nas Ferramentas (Carregue o cadastro, Coluna desligada, ligar, a situação) e a pendência em Precisa de você só com item sem código',
    async () => {
      await avaliar('window.psApi.removerCadastro()');
      await colunaCasa(false);
      const nota = path.join(tmp, 'arquivos-inicio-nota.xml');
      fs.writeFileSync(
        nota,
        fs
          .readFileSync(path.join(FIXTURES, 'nfe-1-alfa-matriz.xml'), 'utf8')
          .replace(
            '<dest><CNPJ>99999999000191</CNPJ>',
            '<dest><CNPJ>12345678000195</CNPJ>',
          ),
        'utf8',
      );
      const [largura, altura] = janela().getContentSize();
      janela().setContentSize(1920, 1040);
      try {
        await espera(400);
        await abrirNota(nota);
        await irParaConferencia();
        await avaliar(
          `document.querySelector('.conferencia__expandir')?.click(); true`,
        );
        const bloco = `document.querySelector('.conferencia__casa-ferramenta')`;
        const situacao = () => avaliar(`${bloco}?.dataset.casa ?? null`);
        /** Texto da pendência em "Precisa de você"; null quando não há. */
        const pendencia = () =>
          avaliar(`(() => {
            const b = document.querySelector('.conferencia__casa-pendencia');
            if (!b) return null;
            const secao = b.closest('section')?.querySelector('h3')?.textContent ?? '';
            return secao + ' | ' + b.innerText.replace(/\\s+/g, ' ').trim();
          })()`);
        await aguardar(
          `${bloco}?.dataset.casa === 'sem-cadastro'`,
          10000,
          `sem a linha "Carregue o cadastro" (${await situacao()})`,
        );
        confere(
          await avaliar(
            `${bloco}.closest('section')?.querySelector('h3')?.textContent === 'Ferramentas' && ${bloco}.querySelector('button').textContent.trim() === 'Carregue o cadastro'`,
          ),
          'a linha não está nas Ferramentas com "Carregue o cadastro"',
        );
        // Carregue o cadastro: abre o detalhe dele; Carregar ali.
        confere(
          (await pendencia()) === null,
          `pendência sem cadastro: ${await pendencia()}`,
        );
        await avaliar(`${bloco}.querySelector('button').click()`);
        await aguardar(
          `${detalhe}?.dataset.tipo === 'cadastro'`,
          5000,
          'o detalhe do cadastro não abriu pelo painel',
        );
        await comCadastro(async () => {
          await noRodape('Carregar');
          await aguardar(
            `(${detalhe}?.querySelector('.detalhe-doc__situacao')?.innerText ?? '').includes('Carregado')`,
            30000,
            'o cadastro não carregou pelo detalhe',
          );
        });
        tecla('Escape');
        await esperaFechar();
        await aguardar(
          `${bloco}?.dataset.casa === 'desligada'`,
          10000,
          `sem a linha "Coluna desligada, ligar" (${await situacao()})`,
        );
        confere(
          (await avaliar(
            `${bloco}.querySelector('button').textContent.trim()`,
          )) === 'Coluna desligada, ligar',
          'sem o botão "Coluna desligada, ligar"',
        );
        // O motor já respondeu (itens sem código), mas com a coluna
        // desligada a pendência não aparece.
        await espera(1500);
        confere(
          (await pendencia()) === null,
          `pendência com a coluna desligada: ${await pendencia()}`,
        );
        await avaliar(`${bloco}.querySelector('button').click()`);
        await aguardar(
          `${bloco}?.dataset.casa === 'ligada' && (${bloco}.querySelector('.conferencia__casa')?.innerText ?? '').includes('itens definidos')`,
          15000,
          `sem o contador (${await situacao()})`,
        );
        await aguardar(
          `!!document.querySelector('#nota td.col-${ID}')`,
          10000,
          'a coluna não apareceu na tabela',
        );
        // Ligada: a situação nas Ferramentas; em "Precisa de você", só a
        // pendência, sem o total (itens 3 e 5 da nota inventada).
        await aguardar(
          `(${bloco}.querySelector('.conferencia__casa')?.innerText ?? '').includes('Código da casa: 3 de 5 itens definidos')`,
          15000,
          `situação: ${await avaliar(`${bloco}.innerText`)}`,
        );
        await aguardar(
          `!!document.querySelector('.conferencia__casa-pendencia')`,
          10000,
          'sem a pendência com itens sem código',
        );
        const p = await pendencia();
        confere(
          p ===
            'Precisa de você | 2 itens sem código da casa Clique para ir ao próximo.',
          `pendência: ${p}`,
        );
        confere(
          (await avaliar(
            `document.querySelectorAll('.conferencia__casa').length`,
          )) === 1,
          'a situação aparece mais de uma vez',
        );
        await avaliar(
          `document.querySelector('.conferencia__casa-pendencia').click()`,
        );
        await espera(300);
        confere(
          (await avaliar(
            `document.activeElement?.dataset.codigoCasa ?? null`,
          )) === '3',
          'a pendência não levou ao item 3',
        );

        // Todos definidos (só o item 1, de confiança alta): a situação
        // continua nas Ferramentas e a pendência some.
        const so1 = path.join(tmp, 'arquivos-inicio-nota-item1.xml');
        fs.writeFileSync(
          so1,
          fs
            .readFileSync(nota, 'utf8')
            .replace(/<det nItem="(?!1")\d+">[\s\S]*?<\/det>/g, ''),
          'utf8',
        );
        await inicio();
        await abrirNota(so1);
        await irParaConferencia();
        await avaliar(
          `document.querySelector('.conferencia__expandir')?.click(); true`,
        );
        await aguardar(
          `(${bloco}?.querySelector('.conferencia__casa')?.innerText ?? '').includes('Código da casa: 1 de 1 item definido')`,
          15000,
          `situação com tudo definido: ${await avaliar(`${bloco}?.innerText ?? ''`)}`,
        );
        confere(
          (await pendencia()) === null,
          `pendência com tudo definido: ${await pendencia()}`,
        );
      } finally {
        janela().setContentSize(largura, altura);
        await avaliar('window.psApi.removerCadastro()').catch(() => null);
        await inicio().catch(() => null);
      }
    },
  );
}

module.exports = { casosArquivosInicio };
