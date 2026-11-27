// Casos do test:janela para o DANFE da conferência salva (.psxml) e a busca,
// com a NF-e inventada test/janela/fixtures/t24-dois-itens-cest.xml (dois
// itens com CEST):
// - o XML abre no DANFE; Salvar grava o PDF; na Conferência, Salvar grava o
//   .psxml; o mesmo XML aberto de novo mostra "Nota já conferida" com os
//   botões novos; "Abrir a conferência salva (.psxml)" abre o .psxml numa
//   janela nova, onde a aba XML mostra a linha de origem e o DANFE, com o
//   mesmo HTML do DANFE do XML e o PDF com o mesmo nome;
// - a busca por "cest" dá 2 campos no Formato original, 2 elementos na
//   Árvore e 4 no Texto do .XML, e cada achado rola para um campo destacado.
// Com PS_JANELA_CAPTURAS, grava as capturas das duas janelas com o DANFE, do
// aviso e da busca nos três modos. Chamado por executar.cjs. Nenhum caso
// aciona Copiar.
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const FIXTURES = path.join(__dirname, 'fixtures');
const FIXTURE = 't24-dois-itens-cest.xml';
/** Nome base dos arquivos salvos (xFant FICTICIA, nNF 24). */
const BASE = 'FICTICIA_NF24';
const ORIGEM = 'XML original do fornecedor, guardado nesta conferência';
const ABRIR = 'Abrir a conferência salva (.psxml)';
const FICAR = 'Ficar neste XML';

/** O DANFE montado e à vista. */
const DANFE_PRONTO = `(() => { const d = document.getElementById('danfe'); return !!d && !d.hidden && d.querySelectorAll('.folha').length > 0; })()`;

/**
 * @param {object} c contexto de executar.cjs
 */
async function casosDanfePsxml(c) {
  const {
    caso,
    avaliar,
    aguardar,
    confere,
    abrir,
    notas,
    destino,
    visivel,
    abrirNota,
    irParaConferencia,
    inicio,
    capturar,
    pdfNoDestino,
    paginasDoPdf,
    apagarPdfs,
    espera,
  } = c;
  const { BrowserWindow } = require('electron');

  const xml = path.join(notas, FIXTURE);
  // Onde o Salvar grava: a pasta de destino, ou a pasta da sessão (a de um
  // .psxml aberto por duplo clique num caso anterior, nesta mesma janela).
  const psxmls = [destino, notas].map((d) =>
    path.join(d, `${BASE}_Conferencia.psxml`),
  );
  const psxmlGravado = () => psxmls.find((p) => fs.existsSync(p)) ?? null;

  /** Captura de uma janela qualquer do app (com PS_JANELA_CAPTURAS). */
  async function capturarJanela(w, nome) {
    const pasta = process.env.PS_JANELA_CAPTURAS;
    if (!pasta) return;
    await w.webContents.executeJavaScript(
      `new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(true))))`,
      true,
    );
    w.webContents.invalidate();
    await espera(300);
    const img = await w.webContents.capturePage(undefined, {
      stayHidden: true,
    });
    fs.writeFileSync(path.join(pasta, nome), img.toPNG());
  }

  /** Espera `js` dar verdadeiro na janela `w`. */
  async function aguardarEm(w, js, prazo, descricao) {
    const limite = Date.now() + prazo;
    while (Date.now() < limite) {
      if (await w.webContents.executeJavaScript(js, true).catch(() => false))
        return;
      await espera(100);
    }
    throw new Error(`não aconteceu em ${prazo} ms: ${descricao}`);
  }

  await caso(
    '.psxml: Nota já conferida abre a conferência salva, e o DANFE dela é igual ao do XML, com o PDF de mesmo nome',
    async () => {
      apagarPdfs();
      for (const p of psxmls) fs.rmSync(p, { force: true });
      fs.copyFileSync(path.join(FIXTURES, FIXTURE), xml);
      const janela = c.janela();

      // 1. O XML abre no DANFE (nenhum .psxml desta nota ainda).
      await abrirNota(xml, 'danfe');
      await aguardar(DANFE_PRONTO, 30000, 'o DANFE do XML não apareceu');
      const doXml = await avaliar(`(() => {
        const d = document.getElementById('danfe');
        return { html: d.innerHTML, folhas: d.querySelectorAll('.folha').length, texto: d.innerText };
      })()`);
      confere(
        doXml.texto.includes('PARAFUSO SEXTAVADO INVENTADO M8') &&
          doXml.texto.includes('PORCA SEXTAVADA INVENTADA M8'),
        'o DANFE do XML não tem os dois itens',
      );
      // Sem o aviso "Salvo" de um caso anterior por cima do DANFE.
      await aguardar(
        `document.getElementById('aviso')?.hidden !== false`,
        15000,
        'o aviso de sucesso não sumiu',
      );
      await capturar('danfe-janela-xml.png');
      await avaliar(`document.getElementById('btn-salvar').click()`);
      const pdfXml = await pdfNoDestino(`${BASE}_DANFE.pdf`);
      const paginasXml = paginasDoPdf(pdfXml).paginas;
      confere(
        paginasXml === doXml.folhas,
        `PDF do XML: ${paginasXml} páginas para ${doXml.folhas} folhas`,
      );
      fs.rmSync(pdfXml);

      // 2. Na Conferência, Salvar grava o .psxml na pasta em uso.
      await irParaConferencia();
      await avaliar(`document.getElementById('btn-salvar').click()`);
      await aguardar(
        `!document.getElementById('btn-salvar').disabled`,
        60000,
        'o Salvar do .psxml não terminou',
      );
      const limite = Date.now() + 30000;
      while (!psxmlGravado() && Date.now() < limite) await espera(100);
      confere(
        psxmlGravado(),
        `o .psxml não foi gravado em ${psxmls.join(' nem em ')}`,
      );
      await inicio();

      // 3. O mesmo XML de novo: "Nota já conferida", com os botões novos.
      const antes = new Set(BrowserWindow.getAllWindows());
      abrir(xml);
      await aguardar(visivel('danfe'), 30000, 'o XML não abriu no DANFE');
      await aguardar(
        `[...document.querySelectorAll('dialog[open] .caixa-dialogo__titulo')].some((t) => t.textContent === 'Nota já conferida')`,
        30000,
        'o aviso Nota já conferida não apareceu',
      );
      const aviso = await avaliar(`(() => {
        const d = document.querySelector('dialog[open]');
        return {
          texto: d.querySelector('.caixa-dialogo__texto')?.textContent ?? '',
          botoes: [...d.querySelectorAll('.caixa-dialogo__botoes button, footer button')].map((b) => b.textContent.trim()),
          todos: [...d.querySelectorAll('button')].map((b) => b.textContent.trim()),
          foco: document.activeElement?.textContent?.trim(),
        };
      })()`);
      confere(
        aviso.todos.includes(ABRIR) && aviso.todos.includes(FICAR),
        `botões do aviso: ${aviso.todos.join(', ')}`,
      );
      confere(
        !aviso.todos.some((b) =>
          /Abrir em nova janela|Continuar nesta nota/.test(b),
        ),
        `botões antigos no aviso: ${aviso.todos.join(', ')}`,
      );
      confere(aviso.foco === FICAR, `foco no aviso: ${aviso.foco}`);
      confere(
        aviso.texto.includes(`${BASE}_Conferencia.psxml`) &&
          /modificado em \d{2}\/\d{2}\/\d{4} \d{2}:\d{2}/.test(aviso.texto),
        `texto do aviso: ${aviso.texto}`,
      );
      await capturar('aviso-nota-ja-conferida.png');
      const clicou = await avaliar(`(() => {
        const b = [...document.querySelectorAll('dialog[open] button')]
          .find((x) => x.textContent.trim() === ${JSON.stringify(ABRIR)});
        if (!b) return false;
        b.click();
        return true;
      })()`);
      confere(clicou, 'sem o botão de abrir a conferência salva');

      // 4. A janela nova: o .psxml na Conferência.
      let nova = null;
      const limiteNova = Date.now() + 30000;
      while (!nova && Date.now() < limiteNova) {
        nova = BrowserWindow.getAllWindows().find((w) => !antes.has(w)) ?? null;
        await espera(100);
      }
      confere(nova, 'a conferência salva não abriu numa janela nova');
      const [w, h] = janela.getContentSize();
      nova.setContentSize(w, h);
      const naNova = (js) => nova.webContents.executeJavaScript(js, true);
      await aguardarEm(
        nova,
        visivel('nota'),
        30000,
        'a janela nova não abriu na Conferência',
      );
      await aguardarEm(
        nova,
        `!!document.querySelector('.conferencia__icone-trilho') && !document.querySelector('.conferencia__icone-trilho--carregando')`,
        30000,
        'os avisos da janela nova não terminaram',
      );
      await espera(600);
      const dialogosNova = await naNova(
        `[...document.querySelectorAll('dialog[open]')].map((d) => d.innerText.slice(0, 120))`,
      );
      confere(
        dialogosNova.length === 0,
        `diálogo na janela nova: ${dialogosNova.join(' | ')}`,
      );
      confere(
        (await naNova(`document.title`)).includes(`${BASE}_Conferencia.psxml`),
        'a janela nova não é a do .psxml',
      );

      // 5. Aba XML do .psxml: a linha de origem e o DANFE liberado.
      await naNova(`document.getElementById('btn-aba-xml').click()`);
      await aguardarEm(
        nova,
        `!!document.getElementById('btn-modo-documento')`,
        30000,
        'a aba XML do .psxml não abriu',
      );
      const leitura = await naNova(`(() => ({
        danfe: document.getElementById('btn-modo-documento').getAttribute('aria-disabled'),
        aviso: document.getElementById('leitura-aviso-documento')?.textContent ?? null,
        origem: document.getElementById('leitura-origem')?.textContent ?? null,
        selecao: (() => { const o = document.getElementById('leitura-origem'); return o ? getComputedStyle(o).userSelect : null; })(),
      }))()`);
      confere(
        leitura.danfe === null && leitura.aviso === null,
        `Documento do .psxml: ${JSON.stringify(leitura)}`,
      );
      confere(leitura.origem === ORIGEM, `linha de origem: ${leitura.origem}`);
      confere(
        leitura.selecao === 'none',
        `linha de origem selecionável: ${leitura.selecao}`,
      );
      await naNova(`document.getElementById('btn-modo-documento').click()`);
      await aguardarEm(
        nova,
        DANFE_PRONTO,
        30000,
        'o DANFE do .psxml não apareceu',
      );
      const doPsxml = await naNova(`(() => {
        const d = document.getElementById('danfe');
        return { html: d.innerHTML, folhas: d.querySelectorAll('.folha').length, texto: d.innerText };
      })()`);
      confere(
        doPsxml.html === doXml.html,
        `o DANFE do .psxml é diferente do DANFE do XML (${doPsxml.html.length} e ${doXml.html.length} caracteres)`,
      );
      await capturarJanela(nova, 'danfe-janela-psxml.png');

      // 6. Salvar PDF no DANFE do .psxml: o mesmo nome do DANFE do XML.
      await naNova(`document.getElementById('btn-salvar').click()`);
      const pdfPsxml = await pdfNoDestino(`${BASE}_DANFE.pdf`);
      confere(
        path.basename(pdfPsxml) === `${BASE}_DANFE.pdf`,
        `PDF do .psxml: ${path.basename(pdfPsxml)}`,
      );
      confere(
        paginasDoPdf(pdfPsxml).paginas === paginasXml,
        `páginas do PDF do .psxml: ${paginasDoPdf(pdfPsxml).paginas} (XML: ${paginasXml})`,
      );
      await aguardarEm(
        nova,
        `!document.getElementById('btn-salvar').disabled`,
        30000,
        'o Salvar da janela nova não terminou',
      );
      fs.rmSync(pdfPsxml);
      nova.destroy();

      // 7. No painel da Conferência do XML, o botão diz o mesmo.
      await irParaConferencia();
      const noPainel = await avaliar(
        `[...document.querySelectorAll('.conferencia__abrir')].map((b) => b.textContent.trim())`,
      );
      confere(
        noPainel.includes(ABRIR),
        `botão do painel: ${noPainel.join(', ')}`,
      );
      await inicio();
    },
  );

  // Busca nos três modos da aba XML, na janela do XML (o .psxml do caso
  // anterior faz o aviso aparecer; abrirNota fecha com Ficar neste XML).
  await caso(
    'Busca por "cest": 2 campos no Formato original, 2 elementos na Árvore e 4 no Texto, cada achado destacado',
    async () => {
      if (!fs.existsSync(xml))
        fs.copyFileSync(path.join(FIXTURES, FIXTURE), xml);
      await abrirNota(xml, 'danfe');

      // Formato original.
      await avaliar(`document.getElementById('btn-modo-formato').click()`);
      await aguardar(
        `(() => { const f = document.getElementById('formato-original'); return !!f && !f.hidden && f.querySelectorAll('.formato-original__campo-par').length > 0; })()`,
        30000,
        'o Formato original não abriu',
      );
      // Tudo recolhido antes: a busca abre o que estiver em volta.
      await avaliar(
        `[...document.querySelectorAll('#formato-original button')].find((b) => b.textContent === 'Recolher tudo').click()`,
      );
      await avaliar(`(() => {
        const c = document.getElementById('formato-busca');
        c.value = 'cest';
        c.dispatchEvent(new Event('input', { bubbles: true }));
        return true;
      })()`);
      await aguardar(
        `document.querySelector('.formato-original__contador').textContent === '1 de 2 campos'`,
        5000,
        'o contador do Formato original não deu 1 de 2 campos',
      );
      /** O achado atual: campo inteiro, com a tag CEST, à vista e destacado. */
      const achadoFormato = () =>
        avaliar(`(() => {
          const area = document.getElementById('formato-original').getBoundingClientRect();
          const todos = [...document.querySelectorAll('#formato-original .formato-original__achado')];
          const a = document.querySelector('#formato-original .formato-original__achado--atual');
          const caixa = a?.getBoundingClientRect();
          return {
            contador: document.querySelector('.formato-original__contador').textContent,
            total: todos.length,
            todosCampos: todos.every((e) => e.classList.contains('formato-original__campo-par')),
            campo: !!a && a.classList.contains('formato-original__campo-par'),
            tag: a?.querySelector('.formato-original__tag')?.textContent ?? null,
            valor: a?.querySelector('.formato-original__valor')?.textContent ?? null,
            visivel: !!caixa && caixa.height > 0 && caixa.top >= area.top && caixa.bottom <= area.bottom,
            fundo: a ? getComputedStyle(a).backgroundColor : null,
            contorno: a ? getComputedStyle(a).outlineStyle : null,
          };
        })()`);
      const f1 = await achadoFormato();
      confere(
        f1.total === 2 && f1.todosCampos,
        `achados no Formato original: ${JSON.stringify(f1)}`,
      );
      confere(
        f1.campo && f1.tag === 'CEST' && f1.visivel,
        `1º achado: ${JSON.stringify(f1)}`,
      );
      confere(
        f1.contorno === 'solid' && f1.fundo !== 'rgba(0, 0, 0, 0)',
        `1º achado sem destaque: ${JSON.stringify(f1)}`,
      );
      await capturar('busca-formato-original.png');
      await avaliar(
        `[...document.querySelectorAll('#formato-original button')].find((b) => b.textContent === 'Próximo').click()`,
      );
      const f2 = await achadoFormato();
      confere(
        f2.contador === '2 de 2 campos' &&
          f2.campo &&
          f2.tag === 'CEST' &&
          f2.visivel &&
          f2.valor !== f1.valor,
        `2º achado: ${JSON.stringify(f2)}`,
      );
      await avaliar(
        `[...document.querySelectorAll('#formato-original button')].find((b) => b.textContent === 'Próximo').click()`,
      );
      const f3 = await achadoFormato();
      confere(
        f3.contador === '1 de 2 campos' && f3.valor === f1.valor,
        `volta ao 1º: ${JSON.stringify(f3)}`,
      );

      // .XML, vista Árvore.
      await avaliar(`document.getElementById('btn-modo-xml').click()`);
      await aguardar(
        `(() => { const s = document.querySelector('.leitor-xml'); return !!s && !s.hidden && document.querySelectorAll('.leitor-xml__no').length > 0; })()`,
        30000,
        'o .XML não abriu',
      );
      const buscarNoLeitor = (termo) =>
        avaliar(`(() => {
          const campo = document.getElementById('leitor-xml-busca');
          campo.value = ${JSON.stringify(termo)};
          campo.dispatchEvent(new Event('input', { bubbles: true }));
          return true;
        })()`);
      const contadorLeitor = `document.querySelector('.leitor-xml__contador')?.textContent ?? ''`;
      const botaoLeitor = (rotulo) =>
        avaliar(`(() => {
          const b = [...document.querySelectorAll('.leitor-xml button')]
            .find((x) => x.textContent.trim() === ${JSON.stringify(rotulo)});
          if (!b) return false;
          b.click();
          return true;
        })()`);
      confere(await botaoLeitor('Árvore'), 'sem a vista Árvore');
      await buscarNoLeitor('cest');
      await aguardar(
        `/^1 de 2 elementos$/.test(${contadorLeitor})`,
        5000,
        'a Árvore não deu 1 de 2 elementos',
      );
      const noAtual = () =>
        avaliar(
          `document.querySelector('.leitor-xml__no--achado')?.innerText ?? ''`,
        );
      const n1 = await noAtual();
      confere(/<CEST>/.test(n1), `1º elemento: ${n1}`);
      await capturar('busca-xml-arvore.png');
      confere(await botaoLeitor('Próximo'), 'sem Próximo no .XML');
      await aguardar(
        `/^2 de 2 elementos$/.test(${contadorLeitor})`,
        5000,
        'a Árvore não foi a 2 de 2 elementos',
      );
      const n2 = await noAtual();
      confere(/<CEST>/.test(n2) && n2 !== n1, `2º elemento: ${n2}`);

      // .XML, vista Texto: as quatro marcações (abertura e fechamento).
      confere(await botaoLeitor('Texto'), 'sem a vista Texto');
      await aguardar(
        `/^\\d de 4 no texto$/.test(${contadorLeitor})`,
        5000,
        'o Texto não deu 4 no texto',
      );
      const vistos = new Set();
      for (let i = 0; i < 4; i++) {
        const t = await avaliar(`(() => {
          const a = document.querySelector('.lx-achado--atual');
          const linha = a?.closest('.leitor-xml__linha');
          return {
            contador: ${contadorLeitor},
            achado: a?.textContent ?? null,
            linha: linha?.querySelector('.leitor-xml__numero')?.textContent ?? null,
            codigo: linha?.querySelector('.leitor-xml__codigo')?.textContent ?? null,
          };
        })()`);
        confere(
          t.achado !== null && t.achado.toLowerCase() === 'cest',
          `achado ${i + 1} no texto: ${JSON.stringify(t)}`,
        );
        vistos.add(t.contador);
        if (i === 0) await capturar('busca-xml-texto.png');
        confere(await botaoLeitor('Próximo'), 'sem Próximo no Texto');
        await espera(150);
      }
      confere(vistos.size === 4, `contadores no texto: ${[...vistos]}`);
      await inicio();
    },
  );
}

module.exports = { casosDanfePsxml };
