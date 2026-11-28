// Empresa de qualquer UF: o CFOP pela UF da empresa, a finalidade da
// indústria, a fidelização, a planilha de outra UF, o fundo de pobreza com
// outro nome, a busca pelo CEST (planilha sem NCM), a MVA original (o app
// não calcula a ajustada), o fornecedor do Simples, a página do portal por
// UF e a migração de quem tem o CNPJ sem a UF. Planilhas, notas e CNPJs
// inventados, no leiaute do Portal Nacional da Substituição Tributária.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  MOTIVO_MVA_SIMPLES,
  MOTIVO_SO_MVA_ORIGINAL,
  analisarItem,
  type ItemFiscal,
} from '../../src/fiscal/analise.ts';
import {
  MENSAGEM_LEIAUTE_ST,
  mensagemOutraUf,
  mensagemPlanilhaGrande,
  resumoST,
} from '../../src/fiscal/documentos.ts';
import {
  MOTIVO_INDUSTRIALIZACAO,
  finalidadeInicial,
  resolverItem,
} from '../../src/fiscal/entrada.ts';
import { lerPlanilha } from '../../src/fiscal/leituraPlanilha.ts';
import {
  PAGINA_ST,
  paginaDocumento,
  verificarST,
  type Buscar,
} from '../../src/fiscal/online.ts';
import { lerTabelaST, separarFundo } from '../../src/fiscal/st.ts';
import { PAGINA_ST_UF, deUf, emUf, ufDoTexto } from '../../src/fiscal/uf.ts';
import type { Aba } from '../../src/fiscal/xlsx.ts';
import {
  MOTIVO_SEM_UF,
  empresaDaConfig,
  ufDestinatarioDoTexto,
  ufMaisFrequente,
} from '../../src/empresa.ts';
import {
  MOTIVO_FIDELIZACAO_ESCOLHIDA,
  MOTIVO_FIDELIZACAO_PADRAO,
  MOTIVO_SEM_FIDELIZACAO,
  decisaoDaLembrada,
  decisaoInicial,
  previaItem,
} from '../../src/previaST.ts';
import { xlsxAbas } from './fixtures/xlsx.mts';

// ---------- planilhas inventadas ----------

/** Planilha "como a de SE": NCM, MVA já ajustada por alíquota e o texto do fundo. */
const topoSE = (anexo: string): Aba['linhas'] => [
  ['Versão: 0042'],
  ['Unidade Federada Destinatária / Declarante: SE'],
  ['Produção de efeitos a partir de 01/01/2026'],
  [anexo],
];
const colunasPorAliquota = (jogo: string) => [
  `${jogo} Alíquota de 4%`,
  `${jogo} Alíquota de 7%`,
  `${jogo} Alíquota de 12%`,
  `${jogo} Alíquota de 19%`,
];
const planilhaSE: Aba[] = [
  {
    nome: 'Tintas',
    linhas: [
      ...topoSE('ANEXO XXIII – SEGMENTO: TINTAS E VERNIZES'),
      [
        'ITEM',
        'CEST',
        'NCM/SH',
        'Descrição',
        ...colunasPorAliquota('MVA-ST'),
        'Alíquota interna',
      ],
      [
        1,
        '24.001.00',
        '3208',
        'Tintas inventadas',
        0.6,
        0.55,
        0.48,
        0.35,
        '19% + 1% (FECOEP)',
      ],
    ],
  },
  {
    nome: 'Autopecas',
    linhas: [
      ...topoSE('ANEXO II – SEGMENTO: AUTOPEÇAS'),
      [
        'ITEM',
        'CEST',
        'NCM/SH',
        'Descrição',
        ...colunasPorAliquota('MVA-ST 1'),
        ...colunasPorAliquota('MVA-ST 2'),
        'Alíquota interna',
      ],
      [
        2,
        '01.002.00',
        '3917',
        'Tubos inventados',
        1.0,
        0.9,
        0.8,
        0.7,
        0.6,
        0.5,
        0.4,
        0.3,
        '19%',
      ],
    ],
  },
];

/**
 * Planilha "como a de SP": sem coluna de NCM, só a MVA original e a
 * alíquota interna em número, com o fundo na coluna de especificação.
 */
const topoSP = (anexo: string, uf = 'SP'): Aba['linhas'] => [
  ['Versão: 0007'],
  [`Unidade Federada Destinatária / Declarante: ${uf}`],
  ['Produção de efeitos a partir de 01/01/2026'],
  [anexo],
];
const cabSP = [
  'ITEM',
  'CEST',
  'Descrição',
  'Op. Interna',
  'MVA-ST 1',
  'Especificação MVA-ST 1',
  'Alíq. Interna ',
  'Especificação Alíq. Interna',
];
const abaSP = (
  nome: string,
  anexo: string,
  linhas: Aba['linhas'],
  uf = 'SP',
) => ({
  nome,
  linhas: [...topoSP(anexo, uf), cabSP, ...linhas],
});
const planilhaSP: Aba[] = [
  abaSP('Tintas', 'ANEXO XXIII – SEGMENTO: TINTAS E VERNIZES', [
    [1, '24.001.00', '-', 'S', 0.4, 'Regra Geral', 0.2, '18% + 2% (FCP)'],
  ]),
  abaSP('Alimenticio', 'ANEXO XVII – SEGMENTO: PRODUTOS ALIMENTÍCIOS', [
    [1, '17.001.00', '-', 'S', 0.3, '-', 0.07, '-'],
  ]),
];

const st = lerTabelaST(planilhaSE);
const stSP = lerTabelaST(planilhaSP);

/** Item de tinta (NCM 3208, CEST 24.001.00) com ICMS da nota. */
const tinta = (p: Partial<ItemFiscal> = {}): ItemFiscal => ({
  nItem: '1',
  xProd: 'TINTA INVENTADA',
  NCM: '32081010',
  CEST: '2400100',
  orig: '0',
  CST: '00',
  pICMS: '12',
  ...p,
});

const revenda = { escolha: null, finalidade: 'revenda' as const };

// ---------- CFOP pela UF da empresa ----------

describe('empresa: o prefixo do CFOP compara o emitente com a UF da empresa', () => {
  it('empresa de SE: fornecedor de SE dá 1403, de SP dá 2403', () => {
    const deSE = analisarItem(tinta({ pICMS: '19' }), 'SE', { st }, 'SE');
    assert.equal(resolverItem(deSE, 'SE', revenda).cfop, '1403');
    const deSP = analisarItem(tinta({ pICMS: '7' }), 'SP', { st }, 'SE');
    assert.equal(resolverItem(deSP, 'SP', revenda).cfop, '2403');
  });

  it('empresa de SP: fornecedor de SP dá 1xxx, de SE dá 2xxx', () => {
    const deSP = analisarItem(tinta({ pICMS: '18' }), 'SP', { st: stSP }, 'SP');
    assert.equal(deSP.ufEmpresa, 'SP');
    assert.equal(resolverItem(deSP, 'SP', revenda).cfop, '1403');
    const deSE = analisarItem(tinta(), 'SE', { st: stSP }, 'SP');
    assert.equal(resolverItem(deSE, 'SE', revenda).cfop, '2403');
    // Sem ST: fora da planilha (NCM e CEST).
    const parafuso = { NCM: '73181500', CEST: '0100100' };
    assert.equal(
      resolverItem(
        analisarItem(tinta(parafuso), 'SP', { st: stSP }, 'SP'),
        'SP',
        revenda,
      ).cfop,
      '1102',
    );
    assert.equal(
      resolverItem(
        analisarItem(tinta(parafuso), 'SE', { st: stSP }, 'SP'),
        'SE',
        revenda,
      ).cfop,
      '2102',
    );
  });

  it('o motivo fala da UF da empresa e pede para confirmar com a contabilidade', () => {
    const a = analisarItem(tinta(), 'SE', { st: stSP }, 'SP');
    assert.ok(
      a.motivos.includes(
        'fornecedor não indicou ST na nota; com ST em São Paulo a entrada é 1403/2403 mesmo assim (confirme com a sua contabilidade)',
      ),
      a.motivos.join(' | '),
    );
    const fora = analisarItem(
      tinta({ NCM: '73181500', CEST: undefined }),
      'SE',
      { st },
      'BA',
    );
    assert.equal(
      fora.motivos[0],
      'NCM fora da planilha de ST da Bahia: sem ST',
    );
  });
});

// ---------- indústria ----------

describe('empresa: indústria abre em Industrialização (101 sem ST, 401 com ST)', () => {
  const industria = { atividade: 'industria' as const };

  it('finalidade inicial da indústria; devolução continua devolução', () => {
    assert.equal(finalidadeInicial('1', 'industria'), 'industrializacao');
    assert.equal(finalidadeInicial('1'), 'revenda');
    assert.equal(finalidadeInicial('4', 'industria'), 'devolucao');
    const a = analisarItem(tinta(), 'SP', { st }, 'SE');
    assert.deepEqual(decisaoInicial('1', a, null, industria).decisao, {
      escolha: null,
      finalidade: 'industrializacao',
    });
  });

  it('com ST: 1401 e 2401, a MVA a confirmar e, de outra UF, a cláusula nona', () => {
    const deFora = analisarItem(tinta({ pICMS: '7' }), 'SP', { st }, 'SE');
    const ini = decisaoInicial('1', deFora, null, industria).decisao;
    const p = previaItem(deFora, 'SP', ini, false, industria);
    assert.equal(p.cfop, '2401');
    assert.equal(p.mva, null);
    assert.equal(p.mvaTexto, 'confirmar com a contabilidade');
    assert.ok(p.motivo.includes(MOTIVO_INDUSTRIALIZACAO), p.motivo);
    assert.match(MOTIVO_INDUSTRIALIZACAO, /cláusula nona, III/);
    const deSE = analisarItem(tinta({ pICMS: '19' }), 'SE', { st }, 'SE');
    const q = previaItem(deSE, 'SE', ini, false, industria);
    assert.equal(q.cfop, '1401');
    assert.ok(!q.motivo.includes('cláusula nona'), q.motivo);
  });

  it('sem ST: 1101 e 2101', () => {
    const parafuso = tinta({ NCM: '73181500', CEST: undefined });
    const fin = { escolha: null, finalidade: 'industrializacao' as const };
    assert.equal(
      previaItem(analisarItem(parafuso, 'SE', { st }, 'SE'), 'SE', fin).cfop,
      '1101',
    );
    assert.equal(
      previaItem(analisarItem(parafuso, 'SP', { st }, 'SE'), 'SP', fin).cfop,
      '2101',
    );
  });
});

// ---------- fidelização ----------

describe('empresa: índice de fidelização (MVA-ST 2 de Autopeças)', () => {
  const tubo = tinta({ NCM: '39172300', CEST: '0100200', pICMS: '12' });
  const a = analisarItem(tubo, 'SP', { st }, 'SE');
  const comJogo = { ...revenda, mvaJogo: 'MVA-ST 2' };

  it('sem fidelização: sempre a MVA-ST 1, mesmo com a MVA-ST 2 escolhida', () => {
    const p = previaItem(a, 'SP', revenda);
    assert.equal(p.mva, 0.8);
    assert.equal(p.mvaRotulo, 'MVA-ST 1');
    assert.ok(p.motivo.endsWith(MOTIVO_SEM_FIDELIZACAO), p.motivo);
    const q = previaItem(a, 'SP', comJogo, false, { fidelizacao: false });
    assert.equal(q.mva, 0.8);
  });

  it('com fidelização: a MVA-ST 1 é a padrão e a MVA-ST 2 se escolhe, com as duas à mostra', () => {
    const p = previaItem(a, 'SP', revenda, false, { fidelizacao: true });
    assert.equal(p.mva, 0.8);
    assert.ok(p.motivo.endsWith(MOTIVO_FIDELIZACAO_PADRAO), p.motivo);
    assert.deepEqual(p.jogosFidelizacao, {
      padrao: { rotulo: 'MVA-ST 1', valor: 0.8 },
      alternativa: { rotulo: 'MVA-ST 2', valor: 0.4 },
    });
    const q = previaItem(a, 'SP', comJogo, false, { fidelizacao: true });
    assert.equal(q.mva, 0.4);
    assert.equal(q.mvaRotulo, 'MVA-ST 2');
    assert.ok(q.motivo.endsWith(MOTIVO_FIDELIZACAO_ESCOLHIDA), q.motivo);
  });

  it('a decisão lembrada com a MVA-ST 2 só vale com fidelização', () => {
    const lembrada = {
      escolha: null,
      finalidade: 'revenda' as const,
      mvaJogo: 'MVA-ST 2',
      raizCnpj: '11222333',
      fornecedor: 'Fornecedor Inventado',
      cProd: 'T1',
      xProd: 'TUBO INVENTADO',
      ncm: '39172300',
      atualizadaEm: '2026-11-27T10:00:00.000Z',
    };
    assert.equal(decisaoDaLembrada(lembrada), null);
    assert.deepEqual(decisaoDaLembrada(lembrada, { fidelizacao: true }), {
      escolha: null,
      finalidade: 'revenda',
      mvaJogo: 'MVA-ST 2',
    });
  });
});

// ---------- planilha de outra UF ----------

describe('empresa: planilha de outra UF', () => {
  it('a planilha diz a UF; a de outra UF é recusada com as duas UFs', () => {
    assert.equal(stSP.relatorio.uf, 'SP');
    assert.equal(resumoST(stSP).uf, 'SP');
    assert.equal(
      mensagemOutraUf('SP', 'SE'),
      'Esta planilha é de São Paulo (SP), mas a empresa é de Sergipe (SE). Carregue a planilha de Sergipe, ou corrija a UF da empresa nas Configurações, seção Empresa.',
    );
    assert.equal(mensagemOutraUf('SP', 'SP'), null);
    // Planilha que não diz a UF, ou empresa sem UF: não há o que comparar.
    assert.equal(mensagemOutraUf(null, 'SE'), null);
    assert.equal(mensagemOutraUf('SP', null), null);
  });

  it('uma aba de outra UF no arquivo: vence a maioria, e a aba vira problema', () => {
    const t = lerTabelaST([
      ...planilhaSP,
      abaSP(
        'Bicicleta',
        'ANEXO XXVII – SEGMENTO: BICICLETAS',
        [[1, '30.001.00', '-', 'S', 0.3, '-', 0.18, '-']],
        'MG',
      ),
    ]);
    assert.equal(t.relatorio.uf, 'SP');
    assert.ok(
      t.relatorio.problemas.some(
        (p) =>
          p.aba === 'Bicicleta' &&
          p.motivo === 'a aba diz que é da UF MG; a maioria das abas é de SP',
      ),
    );
  });

  it('o nome da UF por extenso também vale (combustíveis: "SÃO PAULO")', () => {
    assert.equal(ufDoTexto('SÃO PAULO'), 'SP');
    assert.equal(ufDoTexto('Espírito Santo'), 'ES');
    assert.equal(ufDoTexto('XX'), null);
    assert.equal(deUf('BA'), 'da Bahia');
    assert.equal(deUf('PR'), 'do Paraná');
    assert.equal(emUf('SP'), 'em São Paulo');
  });

  it('leiaute diferente do portal (sem ITEM e CEST): recusa dizendo o motivo', () => {
    const dados = xlsxAbas([
      {
        nome: 'ST inventada',
        linhas: [
          ['Fundamento:', 'Convênio inventado'],
          ['Versão:', '0001'],
          ['Segmento', 'Link'],
        ],
      },
    ]);
    const l = lerPlanilha('st', dados);
    assert.equal(l.erroFormato, MENSAGEM_LEIAUTE_ST);
    assert.match(
      MENSAGEM_LEIAUTE_ST,
      /confira o produto com a sua contabilidade/i,
    );
    assert.match(
      mensagemPlanilhaGrande(
        'A planilha descomprimida passa do limite de 64 MB por parte.',
      ),
      /^O arquivo é grande demais para o app ler\. .* Confira o produto com a sua contabilidade\.$/,
    );
  });
});

// ---------- fundo de pobreza ----------

describe('empresa: fundo de pobreza com o nome que a planilha usa', () => {
  it('os jeitos de escrever das UFs', () => {
    const casos: [string, number, string | null, number | null][] = [
      ['19% + 1% (FECOEP)', 19, 'FECOEP', 1],
      ['17%+ 2%          (FCP)', 17, 'FCP', 2],
      ['19% + 2% (*FCP)', 19, 'FCP', 2],
      ['25% + 2%(FECOP)', 25, 'FECOP', 2],
      ['27% + 2% FECOP', 27, 'FECOP', 2],
      ['21% + 2% de FECOP', 21, 'FECOP', 2],
      ['21% +2%', 21, '', 2],
      ['21% NÃO TEM FECOP', 21, null, null],
      ['18%', 18, null, null],
    ];
    for (const [texto, aliquota, nome, pct] of casos) {
      const s = separarFundo(texto);
      assert.ok(s, texto);
      assert.equal(s.aliquota, aliquota, texto);
      assert.deepEqual(
        s.fundo,
        nome === null ? null : { nome, percentual: pct },
        texto,
      );
    }
    assert.equal(separarFundo('ver protocolo'), null);
  });

  it('a análise mostra o nome lido (FCP), não FECOEP fixo', () => {
    const a = analisarItem(tinta({ pICMS: '18' }), 'SP', { st: stSP }, 'SP');
    assert.deepEqual(a.aliquotaInterna, {
      texto: '18% + 2% (FCP)',
      aliquota: 18,
      fundo: 2,
      nomeFundo: 'FCP',
    });
    assert.ok(
      a.motivos.includes('alíquota interna 18% + 2% FCP (18% + 2% (FCP))'),
      a.motivos.join(' | '),
    );
  });

  it('o fundo só na coluna de especificação: o texto dela vale', () => {
    const linha = stSP.linhas.find((l) => l.cest === '24.001.00');
    assert.deepEqual(linha?.aliquotaInterna, {
      texto: '18% + 2% (FCP)',
      numero: 20,
    });
    // Sem fundo na especificação ("-"): o número da coluna.
    const outra = stSP.linhas.find((l) => l.cest === '17.001.00');
    assert.deepEqual(outra?.aliquotaInterna, { texto: '7%', numero: 7 });
  });
});

// ---------- busca pelo CEST ----------

describe('empresa: planilha sem coluna de NCM (busca pelo CEST da nota)', () => {
  it('achou pelo CEST: Sim, dizendo que a linha não tem NCM', () => {
    const a = analisarItem(tinta({ pICMS: '18' }), 'SP', { st: stSP }, 'SP');
    assert.equal(a.candidatos.length, 1);
    assert.equal(a.candidatos[0].digitos, 0);
    assert.ok(
      a.motivos.includes(
        'CEST da nota (24.001.00) na planilha de ST de São Paulo: Tintas (a linha não tem NCM; achada pelo CEST)',
      ),
      a.motivos.join(' | '),
    );
    assert.equal(resolverItem(a, 'SP', revenda).st, 'sim');
  });

  it('não achou (NCM e CEST fora): sem ST', () => {
    const a = analisarItem(
      tinta({ NCM: '73181500', CEST: '0100100' }),
      'SP',
      { st: stSP },
      'SP',
    );
    assert.equal(a.stEmpresa, 'nao');
    assert.equal(
      a.motivos[0],
      'NCM e CEST da nota fora da planilha de ST de São Paulo: sem ST',
    );
  });

  it('nota sem CEST: Confirmar (não dá para procurar)', () => {
    const a = analisarItem(
      tinta({ CEST: undefined }),
      'SP',
      { st: stSP },
      'SP',
    );
    assert.equal(a.stEmpresa, 'confirmar');
    assert.ok(
      a.pendencias.some((p) =>
        /não tem coluna de NCM e a nota não traz o CEST/.test(p),
      ),
      a.pendencias.join(' | '),
    );
    assert.equal(resolverItem(a, 'SP', revenda).cfop, null);
  });

  it('planilha com NCM e abas sem NCM: nota sem CEST e NCM fora continua sem ST, com a observação', () => {
    const misto = lerTabelaST([
      ...planilhaSE,
      {
        nome: 'Bebidas frias',
        linhas: [
          ...topoSE('ANEXO III – SEGMENTO: BEBIDAS FRIAS'),
          ['ITEM', 'CEST', 'Descrição', 'Alíquota interna'],
          [1, '03.001.00', 'Água mineral inventada', '19%'],
        ],
      },
    ]);
    const a = analisarItem(
      tinta({ NCM: '22011000', CEST: undefined }),
      'SP',
      { st: misto },
      'SE',
    );
    assert.equal(a.stEmpresa, 'nao');
    assert.ok(
      a.observacoes.some((o) => /Bebidas frias.*não tem NCM, só CEST/.test(o)),
      a.observacoes.join(' | '),
    );
    // Com o CEST na nota, a linha sem NCM é achada.
    const b = analisarItem(
      tinta({ NCM: '22011000', CEST: '0300100' }),
      'SP',
      { st: misto },
      'SE',
    );
    assert.equal(b.candidatos[0]?.segmento, 'Bebidas frias');
  });

  it('NCM e CEST apontam para linhas diferentes: Confirmar com as duas', () => {
    const a = analisarItem(tinta({ CEST: '0100200' }), 'SP', { st }, 'SE');
    assert.equal(a.stEmpresa, 'confirmar');
    assert.deepEqual(
      a.candidatos.map((c) => c.segmento),
      ['Tintas', 'Autopecas'],
    );
    assert.equal(resolverItem(a, 'SP', revenda).st, 'confirmar');
  });
});

// ---------- MVA original ----------

describe('empresa: MVA original (o app não calcula a ajustada)', () => {
  it('só a MVA original, operação interestadual: mostra a original e pede para confirmar', () => {
    const a = analisarItem(tinta({ pICMS: '12' }), 'SE', { st: stSP }, 'SP');
    assert.equal(a.mva, null);
    assert.equal(a.candidatos[0].mvas[0].original, 0.4);
    assert.ok(
      a.pendencias.includes(
        `MVA original 0,4 (MVA-ST 1): ${MOTIVO_SO_MVA_ORIGINAL}`,
      ),
      a.pendencias.join(' | '),
    );
    const p = previaItem(a, 'SE', revenda);
    assert.equal(p.cfop, '2403');
    assert.equal(
      p.mvaTexto,
      'confirmar: MVA original 40% (confirme a MVA ajustada com a sua contabilidade)',
    );
    assert.equal(p.precisaDeMim, true);
  });

  it('alíquota interna menor que a interestadual (7% contra 12%): também não calcula', () => {
    const a = analisarItem(
      tinta({ NCM: '19053100', CEST: '1700100', pICMS: '12' }),
      'SE',
      { st: stSP },
      'SP',
    );
    assert.equal(a.aliquotaInterna?.aliquota, 7);
    assert.equal(a.mva, null);
    assert.ok(a.pendencias.some((p) => p.endsWith(MOTIVO_SO_MVA_ORIGINAL)));
  });
});

// ---------- Simples Nacional ----------

/** A planilha de MVA por alíquota, declarada por SP (para a empresa de SP). */
const stSPPorAliquota = lerTabelaST(
  planilhaSE.map((aba) => ({
    ...aba,
    linhas: aba.linhas.map((l) =>
      l.map((c) =>
        c === 'Unidade Federada Destinatária / Declarante: SE'
          ? 'Unidade Federada Destinatária / Declarante: SP'
          : c,
      ),
    ),
  })),
);

/** Item de tinta de fornecedor do Simples (CSOSN 201, sem ICMS destacado). */
const tintaSimples = (p: Partial<ItemFiscal> = {}) =>
  tinta({ CST: undefined, CSOSN: '201', pICMS: undefined, ...p });

describe('empresa: fornecedor do Simples Nacional usa a coluna da alíquota interestadual', () => {
  const confere = (
    a: ReturnType<typeof analisarItem>,
    uf: string,
    coluna: string,
    mva: number,
    mvaTexto: string,
  ) => {
    assert.equal(a.colunaMva, coluna);
    assert.equal(a.colunaMvaOrigem, 'simples');
    assert.equal(a.textoColunaMva, MOTIVO_MVA_SIMPLES);
    assert.ok(a.motivos.includes(MOTIVO_MVA_SIMPLES), a.motivos.join(' | '));
    assert.equal(a.mva, mva);
    assert.equal(a.candidatos[0].mvasEsperada?.[0].valor, mva);
    const p = previaItem(a, uf, revenda);
    assert.equal(p.mvaTexto, mvaTexto);
    assert.equal(p.colunaMvaTexto, MOTIVO_MVA_SIMPLES);
  };

  it('o texto do item, sem citar o convênio', () => {
    assert.equal(
      MOTIVO_MVA_SIMPLES,
      'Fornecedor do Simples Nacional: coluna da alíquota interestadual. Confirme com a sua contabilidade.',
    );
    assert.doesNotMatch(MOTIVO_MVA_SIMPLES, /Convênio|cláusula/);
  });

  it('empresa de SE: de SP 7%, de PE 12%, importado 4%', () => {
    confere(
      analisarItem(tintaSimples(), 'SP', { st }, 'SE'),
      'SP',
      '7',
      0.55,
      '55%',
    );
    confere(
      analisarItem(tintaSimples(), 'PE', { st }, 'SE'),
      'PE',
      '12',
      0.48,
      '48%',
    );
    confere(
      analisarItem(tintaSimples({ orig: '1' }), 'SP', { st }, 'SE'),
      'SP',
      '4',
      0.6,
      '60%',
    );
  });

  it('empresa de SP: de PE 12%, importado 4%; de SP é operação interna', () => {
    const base = { st: stSPPorAliquota };
    confere(
      analisarItem(tintaSimples(), 'PE', base, 'SP'),
      'PE',
      '12',
      0.48,
      '48%',
    );
    confere(
      analisarItem(tintaSimples({ orig: '1' }), 'PE', base, 'SP'),
      'PE',
      '4',
      0.6,
      '60%',
    );
    // SP para SP não tem alíquota interestadual: vale a regra de todos (a
    // alíquota da nota), sem o texto do Simples.
    const interna = analisarItem(tintaSimples(), 'SP', base, 'SP');
    assert.equal(interna.colunaMvaOrigem, null);
    assert.equal(interna.textoColunaMva, null);
  });

  it('o ICMS que o fornecedor do Simples destacou não muda a coluna', () => {
    const a = analisarItem(tintaSimples({ pICMS: '12' }), 'SP', { st }, 'SE');
    assert.equal(a.colunaMva, '7');
    assert.equal(a.mva, 0.55);
  });
});

// ---------- portal por UF ----------

describe('empresa: o Atualizar usa a página da UF da empresa', () => {
  const nunca: Buscar = async () => {
    throw new Error('não devia acessar a rede');
  };

  it('UF sem página no portal: Atualizar indisponível, sem acessar a rede', async () => {
    const r = await verificarST(null, nunca, 'AC');
    assert.equal(r.estado, 'sem-pagina');
    assert.match(r.detalhe, /^Acre não tem página no Portal Nacional/);
    assert.equal(r.pagina, PAGINA_ST);
    const sem = await verificarST(null, nunca, null);
    assert.equal(sem.estado, 'sem-pagina');
    assert.match(sem.detalhe, /^Informe a UF da empresa/);
  });

  it('UF com página: pede a página dela', async () => {
    const pedidos: string[] = [];
    const buscar: Buscar = async (url) => {
      pedidos.push(url);
      return new Response('<html>sem versões</html>');
    };
    const r = await verificarST(null, buscar, 'SP');
    assert.deepEqual(pedidos, [PAGINA_ST_UF.SP]);
    assert.equal(r.pagina, PAGINA_ST_UF.SP);
    assert.equal(paginaDocumento('st', 'BA'), PAGINA_ST_UF.BA);
    assert.equal(paginaDocumento('st', 'AM'), PAGINA_ST);
  });

  it('as 13 UFs com página e as 14 sem, como no portal em 27/11/2026', () => {
    assert.deepEqual(Object.keys(PAGINA_ST_UF).sort(), [
      'AP',
      'BA',
      'ES',
      'GO',
      'MS',
      'PA',
      'PE',
      'PI',
      'PR',
      'RS',
      'SC',
      'SE',
      'SP',
    ]);
  });
});

// ---------- migração ----------

describe('empresa: quem tem o CNPJ e não tem a UF', () => {
  it('a configuração antiga fica sem UF (a ferramenta apagada, com o motivo)', () => {
    const e = empresaDaConfig({ cnpjEmpresa: '12345678000195' });
    assert.deepEqual(e, {
      uf: null,
      atividade: 'comercio',
      fidelizacao: false,
    });
    assert.match(MOTIVO_SEM_UF, /^Informe a UF da empresa/);
    assert.deepEqual(
      empresaDaConfig({
        ufEmpresa: 'sp',
        atividadeEmpresa: 'industria',
        fidelizacaoEmpresa: true,
      }),
      { uf: 'SP', atividade: 'industria', fidelizacao: true },
    );
    assert.equal(empresaDaConfig({ ufEmpresa: 'XX' }).uf, null);
  });

  it('a sugestão: a UF do destinatário que mais aparece nas notas recentes', () => {
    const nota = (uf: string) =>
      `<nfeProc><NFe><infNFe><emit><enderEmit><UF>PE</UF></enderEmit></emit><dest><CNPJ>12345678000195</CNPJ><enderDest><xMun>Cidade Inventada</xMun><UF>${uf}</UF></enderDest></dest></infNFe></NFe></nfeProc>`;
    assert.equal(ufDestinatarioDoTexto(nota('SP')), 'SP');
    assert.equal(ufDestinatarioDoTexto('<nfeProc/>'), null);
    assert.equal(ufMaisFrequente(['SE', null, 'SP', 'SP']), 'SP');
    assert.equal(ufMaisFrequente(['SE', 'SP']), 'SE');
    assert.equal(ufMaisFrequente([]), null);
  });
});
