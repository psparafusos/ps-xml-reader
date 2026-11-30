import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  FRASE_COLAR_CNPJ,
  aplicar,
  diasCabem,
  formatarValor,
  mascaraCfop,
  mascaraCnpj,
  mascaraMva,
  normalizar,
  textoDeDias,
  type Estado,
  type Mascara,
  type Operacao,
} from '../src/mascaras.ts';
import { mascaraCnpj as cnpjDaLeitura, problemaCnpj } from '../src/nfe/cnpj.ts';
import * as formato from '../src/nfe/formato.ts';

// Valores inventados. Nos textos, "|" marca o cursor e "[...]" a seleção.

function estado(t: string): Estado {
  const sel = /\[(.*)\]/.exec(t);
  if (sel) {
    const inicio = sel.index;
    const valor = t.replace('[', '').replace(']', '');
    return { valor, inicio, fim: inicio + sel[1].length };
  }
  const i = t.indexOf('|');
  return { valor: t.replace('|', ''), inicio: i, fim: i };
}

/** Resultado como texto com o cursor; "recusa: frase" ou "nada". */
function rodar(m: Mascara, t: string, op: Operacao): string {
  const r = aplicar(m, estado(t), op);
  if (r === null) return 'nada';
  if ('recusa' in r) return `recusa: ${r.frase ?? ''}`;
  return `${r.valor.slice(0, r.cursor)}|${r.valor.slice(r.cursor)}`;
}

const digitar = (m: Mascara, t: string, texto: string) =>
  rodar(m, t, { tipo: 'digitar', texto });
const colar = (m: Mascara, t: string, texto: string) =>
  rodar(m, t, { tipo: 'colar', texto });
const tras = (m: Mascara, t: string) =>
  rodar(m, t, { tipo: 'apagar', direcao: 'tras' });
const frente = (m: Mascara, t: string) =>
  rodar(m, t, { tipo: 'apagar', direcao: 'frente' });

/** Digita tecla por tecla a partir do campo vazio. */
function digitarTudo(m: Mascara, teclas: string): string {
  let t = '|';
  for (const c of teclas) {
    const r = digitar(m, t, c);
    if (!r.startsWith('recusa') && r !== 'nada') t = r;
  }
  return t;
}

describe('máscara do CNPJ', () => {
  it('formata enquanto digita', () => {
    assert.equal(digitar(mascaraCnpj, '|', '1'), '1|');
    assert.equal(digitar(mascaraCnpj, '11|', '2'), '11.2|');
    assert.equal(digitar(mascaraCnpj, '11.222.33|', '3'), '11.222.333|');
    assert.equal(digitar(mascaraCnpj, '11.222.333|', '0'), '11.222.333/0|');
    assert.equal(
      digitarTudo(mascaraCnpj, '11222333000181'),
      '11.222.333/0001-81|',
    );
  });

  it('termina igual ao CNPJ das telas de leitura', () => {
    const t = digitarTudo(mascaraCnpj, '12345678000195').replace('|', '');
    assert.equal(t, cnpjDaLeitura('12345678000195'));
    assert.equal(t, formato.cnpj('12345678000195'));
    assert.equal(problemaCnpj(t), null);
  });

  it('digitar no meio mantém o cursor depois do que entrou', () => {
    assert.equal(digitar(mascaraCnpj, '11.|222', '9'), '11.9|22.2');
    assert.equal(digitar(mascaraCnpj, '1|1.222', '9'), '19|.122.2');
  });

  it('ignora letras e a pontuação digitada', () => {
    assert.equal(digitar(mascaraCnpj, '11|', 'a'), 'recusa: ');
    assert.equal(digitar(mascaraCnpj, '11|', '.'), 'recusa: ');
    assert.equal(digitar(mascaraCnpj, '11|', '/'), 'recusa: ');
  });

  it('apaga no meio, inclusive em cima da pontuação', () => {
    assert.equal(tras(mascaraCnpj, '11.222.333|'), '11.222.33|');
    assert.equal(tras(mascaraCnpj, '11.|222.333'), '1|2.223.33');
    assert.equal(tras(mascaraCnpj, '11.2|22.333'), '11|.223.33');
    assert.equal(frente(mascaraCnpj, '11|.222.333'), '11|.223.33');
    assert.equal(tras(mascaraCnpj, '|11.222'), 'nada');
    assert.equal(frente(mascaraCnpj, '11.222|'), 'nada');
    assert.equal(tras(mascaraCnpj, '11.[222].333'), '11|.333');
  });

  it('não deixa passar de 14', () => {
    assert.equal(digitar(mascaraCnpj, '11.222.333/0001-81|', '1'), 'recusa: ');
    assert.equal(
      digitarTudo(mascaraCnpj, '112223330001819999'),
      '11.222.333/0001-81|',
    );
  });

  it('cola com e sem pontuação, com espaços nas pontas', () => {
    assert.equal(
      colar(mascaraCnpj, '|', '11222333000181'),
      '11.222.333/0001-81|',
    );
    assert.equal(
      colar(mascaraCnpj, '|', '11.222.333/0001-81'),
      '11.222.333/0001-81|',
    );
    assert.equal(
      colar(mascaraCnpj, '|', '  11.222.333/0001-81\n'),
      '11.222.333/0001-81|',
    );
    assert.equal(colar(mascaraCnpj, '|', '112'), '11.2|');
  });

  it('colar valor curto no meio', () => {
    assert.equal(colar(mascaraCnpj, '11.|333', '222'), '11.222|.333');
  });

  it('colar o CNPJ inteiro num campo já preenchido troca o valor', () => {
    assert.equal(
      colar(mascaraCnpj, '11.222|', '12.345.678/0001-95'),
      '12.345.678/0001-95|',
    );
  });

  it('recusa colar texto com outros caracteres e o que não cabe', () => {
    assert.equal(
      colar(mascaraCnpj, '|', 'CNPJ: 11.222.333/0001-81'),
      `recusa: ${FRASE_COLAR_CNPJ}`,
    );
    assert.equal(
      colar(mascaraCnpj, '|', '11.222.333/0001-8a'),
      `recusa: ${FRASE_COLAR_CNPJ}`,
    );
    assert.equal(
      colar(mascaraCnpj, '|', '112223330001819'),
      `recusa: ${FRASE_COLAR_CNPJ}`,
    );
  });

  it('aceita no campo o mesmo que a validação aceita', () => {
    for (const t of [
      '11.222.333/0001-81',
      '11222333000181',
      ' 11 222 333 0001 81 ',
      '11-222-333-0001-81',
    ]) {
      assert.equal(problemaCnpj(t), null);
      assert.equal(
        colar(mascaraCnpj, '|', t),
        '11.222.333/0001-81|',
        `colando ${JSON.stringify(t)}`,
      );
    }
    for (const t of [
      '11.222.333/0001-8x',
      'CNPJ 11222333000181',
      '11222333000181;',
    ])
      assert.equal(
        problemaCnpj(t),
        'Use só números, pontos, barra e hífen no CNPJ.',
      );
  });

  it('formata o valor gravado e refaz depois de desfazer', () => {
    assert.equal(
      formatarValor(mascaraCnpj, '11222333000181'),
      '11.222.333/0001-81',
    );
    assert.equal(formatarValor(mascaraCnpj, ''), '');
    assert.deepEqual(normalizar(mascaraCnpj, '11.22233', 5), {
      valor: '11.222.33',
      cursor: 5,
    });
  });
});

describe('máscara do CFOP', () => {
  it('só dígitos, até 4, sem ponto', () => {
    assert.equal(digitarTudo(mascaraCfop, '2.1025'), '2102|');
    assert.equal(digitar(mascaraCfop, '2102|', '3'), 'recusa: ');
    assert.equal(digitar(mascaraCfop, '21|', 'x'), 'recusa: ');
  });

  it('apaga no meio', () => {
    assert.equal(tras(mascaraCfop, '21|02'), '2|02');
    assert.equal(frente(mascaraCfop, '21|02'), '21|2');
  });

  it('cola com e sem ponto', () => {
    assert.equal(colar(mascaraCfop, '|', '2.102'), '2102|');
    assert.equal(colar(mascaraCfop, '|', ' 2102 '), '2102|');
    assert.equal(colar(mascaraCfop, '|', '21'), '21|');
    assert.equal(colar(mascaraCfop, '21|', '02'), '2102|');
    assert.equal(colar(mascaraCfop, '|', '21025'), 'recusa: ');
    assert.equal(colar(mascaraCfop, '|', 'CFOP 2102'), 'recusa: ');
  });
});

describe('máscara da MVA', () => {
  it('digita com vírgula, e o ponto vira vírgula', () => {
    assert.equal(digitarTudo(mascaraMva, '56,94'), '56,94|');
    assert.equal(digitarTudo(mascaraMva, '56.94'), '56,94|');
    assert.equal(digitarTudo(mascaraMva, ',5'), '0,5|');
  });

  it('não passa de 3 inteiros e 2 casas, nem duas vírgulas', () => {
    assert.equal(digitarTudo(mascaraMva, '1234'), '123|');
    assert.equal(digitarTudo(mascaraMva, '56,945'), '56,94|');
    assert.equal(digitar(mascaraMva, '56,9|', ','), 'recusa: ');
    assert.equal(digitar(mascaraMva, '56|', '%'), 'recusa: ');
  });

  it('zeros à esquerda saem, com o cursor no lugar', () => {
    assert.equal(digitar(mascaraMva, '0|', '5'), '5|');
    assert.equal(tras(mascaraMva, '5|6,94'), '|6,94');
    assert.equal(tras(mascaraMva, '1|,5'), '0|,5');
  });

  it('cola com vírgula, ponto ou o sinal de percentual', () => {
    assert.equal(colar(mascaraMva, '|', '56,94'), '56,94|');
    assert.equal(colar(mascaraMva, '|', '56.94'), '56,94|');
    assert.equal(colar(mascaraMva, '|', ' 56,94 % '), '56,94|');
    assert.equal(colar(mascaraMva, '|', '7'), '7|');
    assert.equal(colar(mascaraMva, '|', '56,945'), 'recusa: ');
    assert.equal(colar(mascaraMva, '|', 'MVA 56'), 'recusa: ');
  });
});

describe('filtro dos dias', () => {
  it('só número, até 4 dígitos', () => {
    assert.ok(textoDeDias('15'));
    assert.ok(!textoDeDias('15 dias'));
    assert.ok(!textoDeDias('1e3'));
    assert.ok(!textoDeDias('-5'));
    assert.ok(!textoDeDias('1,5'));
    assert.ok(diasCabem(''));
    assert.ok(diasCabem('3650'));
    assert.ok(!diasCabem('36500'));
  });
});
