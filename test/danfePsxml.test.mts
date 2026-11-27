// DANFE da cópia editada (.psxml): sai só do XML original guardado dentro
// dela, igual ao do .xml da mesma nota; a cópia de importação continua sem
// DANFE, com o motivo; os botões do aviso "Nota já conferida" dizem o que
// abrem. NF-e inventada test/janela/fixtures/t24-dois-itens-cest.xml (dois
// itens com CEST). A montagem na janela e a busca ficam no test:janela
// (danfePsxml.cjs).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { before, describe, it } from 'node:test';
import { lerDanfe, motivoNaoSuportado } from '../src/danfe/dados.ts';
import {
  BOTAO_ABRIR_CONFERIDO,
  botaoFicarConferido,
} from '../src/nfe/avisos.ts';
import {
  ehCopiaImportacao,
  MOTIVO_SEM_DANFE_IMPORTACAO,
} from '../src/nfe/importacao.ts';
import {
  lerArquivo,
  lerDocumento,
  localizarOriginal,
} from '../src/nfe/parser.ts';
import { ligarDomMinimo } from './apoioDom.mts';

const FIXTURES = path.join(import.meta.dirname, 'janela', 'fixtures');
const xml = (nome: string) => readFileSync(path.join(FIXTURES, nome), 'utf8');
const danfe = (texto: string) =>
  lerDanfe(localizarOriginal(lerDocumento(texto)).original);

/**
 * Um .psxml como o app grava: o XML original dentro de <original>, com
 * anotações, ordem e título de coluna (nada disso pode chegar ao DANFE).
 */
function psxmlDe(texto: string): string {
  const semDeclaracao = texto.replace(/^\s*<\?xml[^?]*\?>\s*/, '');
  return `<?xml version="1.0" encoding="UTF-8"?>
<psCopiaEditada xmlns="urn:psparafusos:ps-xml-reader" versao="2">
  <aviso>Cópia de uso interno. Não é NF-e e não tem validade fiscal.</aviso>
  <original>
    ${semDeclaracao}
  </original>
  <anotacoes titulo="Anotação inventada">
    <anotacao nItem="1">ANOTACAO INVENTADA QUE NAO VAI PARA O DANFE</anotacao>
    <anotacao nItem="2">OUTRA ANOTACAO INVENTADA</anotacao>
  </anotacoes>
  <ordem criterio="xProd" direcao="desc"/>
</psCopiaEditada>
`;
}

describe('DANFE da cópia editada (.psxml)', () => {
  before(ligarDomMinimo);

  it('os dados do DANFE do .psxml são os mesmos do .xml da nota', () => {
    const texto = xml('t24-dois-itens-cest.xml');
    const copia = psxmlDe(texto);
    assert.equal(lerArquivo(copia).copiaEditada, true);
    const doXml = danfe(texto);
    const doPsxml = danfe(copia);
    assert.deepEqual(doPsxml, doXml);
    assert.equal(motivoNaoSuportado(doPsxml), null);
    assert.equal(doPsxml.itens.length, 2);
    assert.doesNotMatch(JSON.stringify(doPsxml), /ANOTACAO INVENTADA/);
  });

  it('o original sem DANFE no app dá, no .psxml, o mesmo motivo do .xml', () => {
    const contingencia = xml('t24-dois-itens-cest.xml').replace(
      '<tpEmis>1</tpEmis>',
      '<tpEmis>9</tpEmis>',
    );
    const doXml = motivoNaoSuportado(danfe(contingencia));
    assert.ok(doXml, 'o tipo de emissão 9 devia ficar sem DANFE');
    assert.equal(motivoNaoSuportado(danfe(psxmlDe(contingencia))), doXml);
  });

  it('a cópia de importação continua sem DANFE, com o motivo', () => {
    const importacao = `<?xml version="1.0" encoding="UTF-8"?>\n<?ps-reader copia="importacao" versao="1"?>\n${xml('t24-dois-itens-cest.xml').replace(/^\s*<\?xml[^?]*\?>\s*/, '')}`;
    assert.equal(ehCopiaImportacao(importacao), true);
    assert.equal(lerArquivo(importacao).copiaImportacao, true);
    assert.match(MOTIVO_SEM_DANFE_IMPORTACAO, /sistema de gestão/);
    assert.match(MOTIVO_SEM_DANFE_IMPORTACAO, /não representa a nota/);
    assert.doesNotMatch(MOTIVO_SEM_DANFE_IMPORTACAO, /—|–/);
  });
});

describe('aviso "Nota já conferida"', () => {
  it('os botões dizem o que abrem', () => {
    assert.equal(BOTAO_ABRIR_CONFERIDO, 'Abrir a conferência salva (.psxml)');
    assert.equal(botaoFicarConferido(false), 'Ficar neste XML');
    assert.equal(botaoFicarConferido(true), 'Ficar nesta conferência');
  });
});
