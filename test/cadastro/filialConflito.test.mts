// Motor de casamento: o vínculo de outra filial contra o código de barras da
// nota, e o aviso de código reaproveitado pela compra do dono do vínculo.
// Cadastro inventado aqui mesmo: uma matriz e uma filial da mesma raiz.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  prepararCadastro,
  sugerirNota,
  type ItemNota,
  type SugestaoItem,
} from '../../src/cadastro/casamento.ts';
import { estadoCodigoCasa } from '../../src/cadastro/codigoCasa.ts';
import { validarCadastro } from '../../src/cadastro/formato.ts';

const MATRIZ = '66666666000191';
const FILIAL = '66666666000272';

const produto = (
  codigo: string,
  descricao: string,
  extra: Record<string, unknown> = {},
) => ({ codigo, descricao, unidade: 'UN', ativo: true, ...extra });

const r = validarCadastro({
  meta: { versao: 1, origem: 'teste', extraido_em: '2026-11-01' },
  fornecedores: [
    { cnpj_cpf: MATRIZ, nome: 'FORNECEDOR INVENTADO MATRIZ', ativo: true },
    { cnpj_cpf: FILIAL, nome: 'FORNECEDOR INVENTADO FILIAL', ativo: true },
  ],
  produtos: [
    produto('10', 'PARAFUSO SEXTAVADO 1/4 ANTIGO'),
    produto('11', 'PARAFUSO SEXTAVADO 1/4', {
      codigo_barras: '7890000010114',
    }),
    produto('12', 'BROCA ACO RAPIDO 8MM ANTIGA', { ativo: false }),
    produto('13', 'BROCA ACO RAPIDO 8MM', { codigo_barras: '7890000010138' }),
    produto('14', 'LIXA DAGUA GRAO 120'),
    produto('15', 'LIXA FERRO GRAO 120', { codigo_barras: '7890000010152' }),
    produto('16', 'FITA ISOLANTE 20M'),
    produto('17', 'FITA ISOLANTE 10M'),
    produto('18', 'ARRUELA LISA 3/8'),
    produto('19', 'ARRUELA PRESSAO 3/8', { codigo_barras: '7890000010190' }),
    produto('20', 'CHAVE DE FENDA 1/4', { codigo_barras: '7890000010206' }),
    produto('21', 'CHAVE PHILIPS 1/4'),
    produto('22', 'TRENA 5M', { codigo_barras: '7890000010176' }),
    produto('23', 'TRENA 5M EMBORRACHADA'),
    produto('24', 'TRENA 3M'),
    produto('30', 'SERRA COPO 40MM', { reaproveitado_em: '2026-06-30' }),
    produto('31', 'SERRA COPO 50MM', { reaproveitado_em: '2026-06-30' }),
  ],
  vinculos: [
    { fornecedor: FILIAL, codigo_fornecedor: 'FX-10', produto: '10' },
    { fornecedor: FILIAL, codigo_fornecedor: 'FX-12', produto: '12' },
    { fornecedor: FILIAL, codigo_fornecedor: 'FX-14', produto: '14' },
    { fornecedor: FILIAL, codigo_fornecedor: 'FX-17', produto: '17' },
    { fornecedor: FILIAL, codigo_fornecedor: '00123', produto: '18' },
    { fornecedor: FILIAL, codigo_fornecedor: 'FX-20', produto: '20' },
    { fornecedor: FILIAL, codigo_fornecedor: 'FX-24', produto: '24' },
    { fornecedor: FILIAL, codigo_fornecedor: 'FX-30', produto: '30' },
    { fornecedor: FILIAL, codigo_fornecedor: 'FX-31', produto: '31' },
    { fornecedor: MATRIZ, codigo_fornecedor: 'MX-21', produto: '21' },
    // A matriz gravou vínculos pelo GTIN do item (caminho d).
    { fornecedor: MATRIZ, codigo_fornecedor: '7890000010169', produto: '16' },
    { fornecedor: MATRIZ, codigo_fornecedor: '7890000010176', produto: '23' },
  ],
  fatores: [
    // Produto 30: a filial, dona do vínculo, comprou antes do reaproveitamento;
    // a matriz comprou depois, na mesma unidade da nota.
    {
      fornecedor: FILIAL,
      produto: '30',
      unidade_compra: 'CX',
      fator: 10,
      ultima_entrada: '2019-09-26',
    },
    {
      fornecedor: FILIAL,
      produto: '30',
      unidade_compra: 'PCT',
      fator: 5,
      ultima_entrada: '2018-02-10',
    },
    {
      fornecedor: MATRIZ,
      produto: '30',
      unidade_compra: 'UN',
      fator: 1,
      ultima_entrada: '2026-08-01',
    },
    // Produto 31: o contrário. A filial comprou depois; a matriz, antes.
    {
      fornecedor: FILIAL,
      produto: '31',
      unidade_compra: 'CX',
      fator: 10,
      ultima_entrada: '2026-07-15',
    },
    {
      fornecedor: MATRIZ,
      produto: '31',
      unidade_compra: 'UN',
      fator: 1,
      ultima_entrada: '2019-09-26',
    },
  ],
});
if (!r.ok) throw new Error(`cadastro inventado inválido: ${r.erros.join(' ')}`);
const ind = prepararCadastro(r.cadastro);

let n = 0;
function sug(p: Partial<ItemNota>, emitente = MATRIZ): SugestaoItem {
  return sugerirNota(ind, {
    cnpjEmitente: emitente,
    itens: [
      {
        nItem: ++n,
        cProd: '',
        cEAN: 'SEM GTIN',
        xProd: 'ITEM',
        NCM: '',
        uCom: 'UN',
        ...p,
      },
    ],
  }).itens[0];
}
const tipos = (s: SugestaoItem) => s.avisos.map((a) => a.tipo);
const codigos = (s: SugestaoItem) => s.candidatos.map((c) => c.codigo);

describe('vínculo de outra filial contra o código de barras da nota', () => {
  it('filial (b) num produto e cEAN de outro produto (e): ambíguo com os dois', () => {
    const s = sug({ cProd: 'FX-10', cEAN: '7890000010114' });
    assert.equal(s.caminho, 'vinculo-raiz');
    assert.equal(s.ambiguo, true);
    assert.equal(s.codigo, null);
    assert.equal(s.confianca, 'nenhuma');
    assert.equal(s.fator, null);
    assert.deepEqual(codigos(s), ['10', '11']);
    assert.equal(s.candidatos[0].caminho, undefined);
    assert.equal(s.candidatos[0].fornecedor, FILIAL);
    assert.equal(s.candidatos[1].caminho, 'cean');
    assert.equal(s.candidatos[1].fornecedor, null);
    assert.deepEqual(tipos(s), ['conflito-filial-cean']);
    assert.equal(
      s.avisos[0].texto,
      'O vínculo de outra filial do fornecedor aponta o produto 10; o código de barras da nota aponta o produto 11.',
    );
  });

  it('GTIN-14 com zero na frente também conta como o código de barras do produto', () => {
    const s = sug({ cProd: 'FX-10', cEAN: '07890000010114' });
    assert.deepEqual(codigos(s), ['10', '11']);
  });

  it('filial apontando um inativo: ambíguo, com o aviso de só um ativo', () => {
    const s = sug({ cProd: 'FX-12', cEAN: '7890000010138' });
    assert.equal(s.ambiguo, true);
    assert.deepEqual(codigos(s), ['12', '13']);
    assert.deepEqual(tipos(s), ['conflito-filial-cean', 'ambiguo-um-ativo']);
    assert.equal(s.avisos[1].texto, 'Dos 2 produtos, só o 13 está ativo.');
  });

  it('filial certa e cEAN errado do fornecedor: vira ambíguo, nunca sugestão errada', () => {
    // O 14 é o certo; o fornecedor mandou o código de barras do 15.
    const s = sug({ cProd: 'FX-14', cEAN: '7890000010152' });
    assert.equal(s.ambiguo, true);
    assert.equal(s.codigo, null);
    assert.ok(codigos(s).includes('14'), 'o certo continua na lista');
    // Na tela, o item pede a escolha; nada fica definido sozinho.
    const e = estadoCodigoCasa(null, null, s, 'UN');
    assert.equal(e.situacao, 'ambiguo');
    assert.equal(e.escolha, null);
    assert.equal(e.precisaDeVoce, true);
  });

  it('cEAN vinculado pelo GTIN no emitente (d): ambíguo, com o fornecedor do vínculo', () => {
    const s = sug({ cProd: 'FX-17', cEAN: '7890000010169' });
    assert.deepEqual(codigos(s), ['17', '16']);
    assert.equal(s.candidatos[1].caminho, 'cean-vinculo-emitente');
    assert.equal(s.candidatos[1].fornecedor, MATRIZ);
    assert.match(
      s.avisos[0].texto,
      /aponta o produto 17; o código de barras da nota aponta o produto 16\.$/,
    );
  });

  it('(d) e (e) com produtos diferentes: os três na lista e o aviso no plural', () => {
    const s = sug({ cProd: 'FX-24', cEAN: '7890000010176' });
    assert.deepEqual(codigos(s), ['24', '22', '23']);
    assert.deepEqual(
      s.candidatos.map((c) => c.caminho ?? null),
      [null, 'cean', 'cean-vinculo-emitente'],
    );
    assert.match(s.avisos[0].texto, /aponta os produtos 22 e 23\.$/);
  });

  it('código na raiz sem zeros (c na raiz) também confere com o cEAN', () => {
    const s = sug({ cProd: '123', cEAN: '7890000010190' });
    assert.equal(s.caminho, 'codigo-raiz');
    assert.equal(s.ambiguo, true);
    assert.deepEqual(codigos(s), ['18', '19']);
  });

  it('cEAN do mesmo produto da filial: continua a sugestão da filial', () => {
    const s = sug({ cProd: 'FX-20', cEAN: '7890000010206' });
    assert.equal(s.caminho, 'vinculo-raiz');
    assert.equal(s.codigo, '20');
    assert.equal(s.confianca, 'media');
    assert.deepEqual(codigos(s), ['20']);
    assert.deepEqual(s.avisos, []);
  });

  it('sem cEAN, ou cEAN que não está no cadastro: continua a sugestão da filial', () => {
    assert.equal(sug({ cProd: 'FX-10' }).codigo, '10');
    assert.equal(sug({ cProd: 'FX-10', cEAN: '7890000099999' }).codigo, '10');
  });

  it('vínculo do próprio emitente (a) não entra na regra', () => {
    const s = sug({ cProd: 'MX-21', cEAN: '7890000010114' });
    assert.equal(s.caminho, 'vinculo-emitente');
    assert.equal(s.codigo, '21');
    assert.equal(s.ambiguo, false);
  });

  it('na filial, o mesmo cProd é vínculo do emitente: a regra não age', () => {
    const s = sug({ cProd: 'FX-10', cEAN: '7890000010114' }, FILIAL);
    assert.equal(s.caminho, 'vinculo-emitente');
    assert.equal(s.codigo, '10');
  });
});

describe('código reaproveitado: a compra do dono do vínculo', () => {
  it('vínculo da filial antigo, compra recente só da matriz: aviso e confiança rebaixada', () => {
    const s = sug({ cProd: 'FX-30' });
    assert.equal(s.codigo, '30');
    assert.equal(s.candidatos[0].fornecedor, FILIAL);
    // O fator escolhido continua o da matriz (mesma unidade da nota).
    assert.equal(s.fator?.fornecedor, MATRIZ);
    assert.deepEqual(tipos(s), ['reaproveitado']);
    assert.equal(s.confianca, 'baixa');
    assert.equal(
      s.avisos[0].texto,
      'Código reaproveitado em 30/06/2026 e a última compra da filial do vínculo é de 26/09/2019: o vínculo pode ser da mercadoria antiga.',
    );
  });

  it('a filial comprou depois do reaproveitamento: sem aviso, mesmo com a matriz antiga', () => {
    const s = sug({ cProd: 'FX-31' });
    assert.equal(s.codigo, '31');
    assert.equal(s.fator?.fornecedor, MATRIZ);
    assert.deepEqual(s.avisos, []);
    assert.equal(s.confianca, 'media');
  });
});
