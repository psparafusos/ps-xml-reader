import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { analisarItem, type ItemFiscal } from '../src/fiscal/analise.ts';
import { executarPlano, planoAplicar } from '../src/fiscal/entrada.ts';
import { lerTabelaST } from '../src/fiscal/st.ts';
import { lerXlsx } from '../src/fiscal/xlsx.ts';
import {
  baseSemProtocolos,
  decisaoDaLembrada,
  gravacoesAliquota,
  MOTIVO_SEM_FIDELIZACAO,
  previaItem,
  type DecisaoST,
} from '../src/previaST.ts';
import { xlsx } from './fiscal/fixtures/xlsx.mts';

// Planilha de ST inventada, no leiaute do Portal ST: Autopeças com dois
// jogos de MVA, alíquota interna de 25% + 1% e a coluna de estados com um
// protocolo para BA; Tintas a 19% + 1% (FECOEP), sem protocolo.
const topo = (anexo: string, seg: string) => [
  ['Versão: 0020'],
  ['Produção de efeitos a partir de 01/02/2026'],
  [`ANEXO ${anexo} – SEGMENTO: ${seg}`],
];
const st = lerTabelaST([
  ...lerXlsx(
    xlsx('Autopecas', [
      ...topo('I', 'AUTOPEÇAS'),
      [
        'ITEM',
        'CEST',
        'NCM/SH',
        'Descrição',
        'MVA-ST 1 Alíquota de 4%',
        'MVA-ST 1 Alíquota de 7%',
        'MVA-ST 1 Alíquota de 12%',
        'MVA-ST 2 Alíquota de 4%',
        'MVA-ST 2 Alíquota de 7%',
        'MVA-ST 2 Alíquota de 12%',
        'Alíquota interna',
        'AC, AL, AM, BA',
      ],
      [
        1,
        '01.001.00',
        '4009',
        'Tubos de borracha vulcanizada',
        0.7148,
        0.6066,
        0.5203,
        0.6413,
        0.5555,
        0.4719,
        '25% + 1%',
        'PT 41/08',
      ],
    ]),
  ),
  ...lerXlsx(
    xlsx('Tintas', [
      ...topo('XXIII', 'TINTAS E VERNIZES'),
      [
        'ITEM',
        'CEST',
        'NCM/SH',
        'Descrição',
        'MVA-ST Alíquota de 4%',
        'MVA-ST Alíquota de 7%',
        'MVA-ST Alíquota de 12%',
        'Alíquota interna',
      ],
      [
        1,
        '24.001.00',
        '3208',
        'Tintas, vernizes',
        0.62,
        0.5694,
        0.485,
        '19% + 1% (FECOEP)',
      ],
    ]),
  ),
]);

// O item traz o CEST da linha (evidência na nota para o "Sim" automático).
const item = (p: Partial<ItemFiscal>): ItemFiscal => ({
  nItem: '1',
  NCM: '40093100',
  CEST: (p.NCM ?? '40093100').startsWith('3208') ? '2400100' : '0100100',
  orig: '0',
  CST: '00',
  pICMS: '7',
  CFOP: '6102',
  ...p,
});
const revenda: DecisaoST = { escolha: null, finalidade: 'revenda' };

describe('prévia: Autopeças e a troca de MVA', () => {
  // A loja não tem índice de fidelização: vale sempre a MVA-ST 1, sem troca.
  const a = analisarItem(item({}), 'SP', { st }, 'SE');
  const c = a.candidatos[0];

  it('mostra só a MVA-ST 1, sem opção de troca', () => {
    const l = previaItem(a, 'SP', revenda);
    assert.equal(l.st, 'sim');
    assert.equal(l.mvaRotulo, 'MVA-ST 1');
    assert.equal(l.mva, 0.6066);
    assert.equal(l.mvaTexto, '60,66%');
    assert.equal('mvaOpcoes' in l, false);
    assert.equal(l.precisaDeMim, false);
    assert.equal(l.cfop, '2403');
  });

  it('o motivo diz que é a regra geral, sem índice de fidelização', () => {
    const l = previaItem(a, 'SP', revenda);
    assert.equal(
      l.motivo,
      `Autopecas, CEST 01.001.00; ${MOTIVO_SEM_FIDELIZACAO}`,
    );
    assert.equal(
      MOTIVO_SEM_FIDELIZACAO,
      'MVA-ST 1 (regra geral; a empresa não vende com índice de fidelização)',
    );
  });

  it('decisão antiga com a MVA-ST 2 passa a usar a MVA-ST 1', () => {
    const antiga = { ...revenda, mvaJogo: 'MVA-ST 2' } as DecisaoST;
    const l = previaItem(a, 'SP', antiga);
    assert.equal(l.mvaRotulo, 'MVA-ST 1');
    assert.equal(l.mva, 0.6066);
  });

  it('lembrada que só guardava a MVA-ST 2 volta ao automático', () => {
    const base = {
      raizCnpj: '12345678',
      fornecedor: 'Fornecedor Inventado Ltda',
      cProd: 'P-1',
      xProd: 'Tubo de borracha',
      ncm: '40093100',
      atualizadaEm: '2026-11-01T10:00:00.000Z',
    };
    assert.equal(
      decisaoDaLembrada({ ...base, ...revenda, mvaJogo: 'MVA-ST 2' }),
      null,
    );
    // Com outra decisão junto (finalidade), fica a decisão sem o jogo.
    assert.deepEqual(
      decisaoDaLembrada({
        ...base,
        escolha: null,
        finalidade: 'uso-consumo',
        mvaJogo: 'MVA-ST 2',
      }),
      { escolha: null, finalidade: 'uso-consumo' },
    );
  });

  it('linha escolhida pela pessoa: também a MVA-ST 1, sem "confirmar"', () => {
    const l = previaItem(a, 'SP', {
      escolha: {
        tipo: 'candidato',
        segmento: c.segmento,
        linhaPlanilha: c.linhaPlanilha,
        cest: c.cest,
      },
      finalidade: 'revenda',
    });
    assert.equal(l.mvaRotulo, 'MVA-ST 1');
    assert.equal(l.mvaTexto, '60,66%');
    assert.equal(l.precisaDeMim, false);
    assert.match(l.motivo, /a empresa não vende com índice de fidelização/);
  });

  it('segmento com um jogo só (Tintas): motivo sem a nota de fidelização', () => {
    const l = previaItem(
      analisarItem(item({ NCM: '32081010' }), 'SP', { st }, 'SE'),
      'SP',
      revenda,
    );
    assert.equal(l.mvaRotulo, 'MVA-ST');
    assert.doesNotMatch(l.motivo, /fidelização/);
  });
});

describe('prévia: alíquota interna', () => {
  it('linha a 25% + 1%: o texto da planilha', () => {
    const l = previaItem(
      analisarItem(item({}), 'SP', { st }, 'SE'),
      'SP',
      revenda,
    );
    assert.equal(l.aliquotaTexto, '25% + 1%');
    assert.equal(l.aliquotaInterna?.aliquota, 25);
    assert.equal(l.aliquotaInterna?.fundo, 1);
    assert.equal(l.aliquotaConfirmar, false);
  });

  it('sem ST: "-"', () => {
    const l = previaItem(
      analisarItem(item({ NCM: '73181500' }), 'SP', { st }, 'SE'),
      'SP',
      revenda,
    );
    assert.equal(l.aliquotaTexto, '-');
    assert.equal(l.aliquotaConfirmar, false);
  });
});

describe('prévia: protocolo e observações', () => {
  it('fornecedor de estado com protocolo sem ST na nota: observação, CFOP igual', () => {
    const l = previaItem(
      analisarItem(item({}), 'BA', { st }, 'SE'),
      'BA',
      revenda,
    );
    assert.equal(l.cfop, '2403');
    assert.equal(l.precisaDeMim, false);
    assert.ok(
      l.observacoes.some((o) => /protocolo \(BA, PT 41\/08\)/.test(o)),
      l.observacoes.join(' | '),
    );
  });

  it('com o ST retido na nota, não há a observação do protocolo', () => {
    const l = previaItem(
      analisarItem(
        item({ CST: '10', vST: '12.50', vBCST: '100.00' }),
        'BA',
        {
          st,
        },
        'SE',
      ),
      'BA',
      revenda,
    );
    assert.ok(!l.observacoes.some((o) => /protocolo/.test(o)));
  });

  it('estado sem protocolo: "a empresa recolhe" fica nas observações', () => {
    const l = previaItem(
      analisarItem(item({}), 'SP', { st }, 'SE'),
      'SP',
      revenda,
    );
    assert.ok(
      l.observacoes.includes('sem protocolo com SE: a empresa recolhe'),
    );
  });
});

describe('prévia: segmento incompleto', () => {
  it('vira confirmar, com o motivo do segmento', () => {
    const a = analisarItem(
      item({ NCM: '32081020' }),
      'SP',
      {
        st,
        segmentosIncompletos: ['Tintas'],
      },
      'SE',
    );
    const l = previaItem(a, 'SP', revenda);
    assert.equal(l.st, 'confirmar');
    assert.equal(l.cfop, null);
    assert.equal(l.segmentoProblema, 'segmento Tintas lido com problemas');
    assert.equal(l.precisaDeMim, true);
  });
});

describe('aplicar: alíquota interna na coluna escolhida', () => {
  it('grava o texto da planilha; célula preenchida só com confirmação', () => {
    const linhas = [
      previaItem(
        analisarItem(item({ nItem: '1' }), 'SP', { st }, 'SE'),
        'SP',
        revenda,
      ),
      previaItem(
        analisarItem(item({ nItem: '2', NCM: '32081020' }), 'SP', { st }, 'SE'),
        'SP',
        revenda,
      ),
      previaItem(
        analisarItem(item({ nItem: '3', NCM: '73181500' }), 'SP', { st }, 'SE'),
        'SP',
        revenda,
      ),
    ];
    const anotacoes = new Map([
      ['anotacao-aliq-interna', new Map([['2', '18%']])],
    ]);
    const plano = planoAplicar(
      linhas,
      anotacoes,
      'anotacao-cfop-de-entrada',
      null,
    );
    const extra = gravacoesAliquota(linhas, anotacoes, 'anotacao-aliq-interna');
    assert.deepEqual(
      extra.map((g) => [g.nItem, g.valor, g.atual]),
      [
        ['1', '25% + 1%', ''],
        ['2', '19% + 1% (FECOEP)', '18%'],
      ],
    );
    const tudo = { ...plano, gravacoes: [...plano.gravacoes, ...extra] };
    executarPlano(tudo, anotacoes, false);
    assert.equal(anotacoes.get('anotacao-aliq-interna')?.get('1'), '25% + 1%');
    assert.equal(anotacoes.get('anotacao-aliq-interna')?.get('2'), '18%');
    assert.equal(anotacoes.get('anotacao-cfop-de-entrada')?.get('3'), '2102');
  });
});

describe('aviso de reimportação', () => {
  it('base sem o campo protocolos em nenhuma linha pede reimportar', () => {
    assert.equal(baseSemProtocolos([{ ncm: '3208' }, { ncm: '4009' }]), true);
    assert.equal(baseSemProtocolos(st.linhas), false);
    assert.equal(baseSemProtocolos([]), false);
  });
});
