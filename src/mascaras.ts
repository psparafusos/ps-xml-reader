// Máscaras de digitação dos campos com formato próprio: CNPJ, CFOP, MVA e
// os dias dos avisos. A máscara formata ao digitar e ao colar, mantém o
// cursor no lugar e não deixa passar do tamanho; o valor gravado não muda
// (quem grava continua lendo o texto do campo com as funções de sempre).
//
// A parte de cima é lógica pura (testada em test/mascaras.test.mts); a de
// baixo liga uma máscara a um campo da tela.

import {
  TAMANHO_CNPJ,
  caractereCnpjValido,
  caractereDoCnpj,
  cnpjSemPontuacao,
} from './nfe/cnpj';

/** A tecla ou o texto colado não entra; `frase` vai embaixo do campo. */
export interface Recusa {
  recusa: true;
  frase: string | null;
}

const recusa = (frase: string | null = null): Recusa => ({
  recusa: true,
  frase,
});

/**
 * Uma máscara trabalha com os caracteres "do valor" (o bruto: os dígitos do
 * CNPJ, os dígitos e a vírgula de um número) e põe a pontuação dela por
 * cima ao formatar.
 */
export interface Mascara {
  /** true se `c`, no texto formatado, é do valor (e não pontuação da máscara). */
  doValor(c: string): boolean;
  /** Texto digitado, já como caracteres do valor, ou a recusa. */
  digitado(texto: string): string | Recusa;
  /** Texto colado, já como caracteres do valor, ou a recusa. */
  colado(texto: string): string | Recusa;
  /**
   * Confere e arruma o bruto (zeros à esquerda, por exemplo), levando junto
   * a posição do cursor (contada em caracteres do bruto); null se não cabe.
   */
  ajustar(
    bruto: string,
    cursor: number,
  ): { bruto: string; cursor: number } | null;
  /** Bruto -> texto mostrado no campo. */
  formatar(bruto: string): string;
  /** Frase quando um texto colado não cabe no campo. */
  naoCabe: string | null;
}

/** Valor do campo e a seleção (início e fim iguais: só o cursor). */
export interface Estado {
  valor: string;
  inicio: number;
  fim: number;
}

export type Operacao =
  | { tipo: 'digitar'; texto: string }
  | { tipo: 'colar'; texto: string }
  | { tipo: 'apagar'; direcao: 'tras' | 'frente' };

/** Novo valor e cursor; a recusa; ou null quando nada muda. */
export type Resultado = { valor: string; cursor: number } | Recusa | null;

/** O bruto de um texto: só os caracteres do valor. */
const brutoDe = (m: Mascara, texto: string) =>
  [...texto].filter((c) => m.doValor(c)).join('');

/** Quantos caracteres do valor há em `texto` antes da posição `pos`. */
const contarAntes = (m: Mascara, texto: string, pos: number) =>
  brutoDe(m, texto.slice(0, pos)).length;

/** Posição no texto formatado logo depois do `n`-ésimo caractere do valor. */
function posicaoNoFormatado(m: Mascara, formatado: string, n: number): number {
  if (n <= 0) return 0;
  let k = 0;
  for (let i = 0; i < formatado.length; i++)
    if (m.doValor(formatado[i]) && ++k === n) return i + 1;
  return formatado.length;
}

function montar(
  m: Mascara,
  bruto: string,
  cursor: number,
): { valor: string; cursor: number } | null {
  const a = m.ajustar(bruto, cursor);
  if (!a) return null;
  const valor = m.formatar(a.bruto);
  return { valor, cursor: posicaoNoFormatado(m, valor, a.cursor) };
}

/**
 * O que acontece com o campo numa digitação, num colar ou numa tecla de
 * apagar. Apagar em cima da pontuação da máscara apaga o caractere do valor
 * de antes (Backspace) ou de depois (Delete). Colar um texto que não cabe
 * junto com o que já está, mas cabe sozinho, troca o campo inteiro.
 */
export function aplicar(m: Mascara, e: Estado, op: Operacao): Resultado {
  const bruto = brutoDe(m, e.valor);
  const a = contarAntes(m, e.valor, Math.min(e.inicio, e.fim));
  const b = contarAntes(m, e.valor, Math.max(e.inicio, e.fim));
  if (op.tipo === 'apagar') {
    let inicio = a;
    let fim = b;
    if (a === b) {
      if (op.direcao === 'tras') inicio = a - 1;
      else fim = b + 1;
      if (inicio < 0 || fim > bruto.length) return null;
    }
    return (
      montar(m, bruto.slice(0, inicio) + bruto.slice(fim), inicio) ?? recusa()
    );
  }
  const texto =
    op.tipo === 'digitar' ? m.digitado(op.texto) : m.colado(op.texto);
  if (typeof texto !== 'string') return texto;
  const r = montar(
    m,
    bruto.slice(0, a) + texto + bruto.slice(b),
    a + texto.length,
  );
  if (r) return r;
  if (op.tipo === 'colar')
    return montar(m, texto, texto.length) ?? recusa(m.naoCabe);
  return recusa();
}

/**
 * O campo depois de uma mudança que a máscara não interceptou (desfazer,
 * arrastar, recortar): refaz a pontuação e mantém o cursor depois dos
 * mesmos caracteres do valor; null se o resultado não cabe.
 */
export function normalizar(
  m: Mascara,
  valor: string,
  cursor: number,
): { valor: string; cursor: number } | null {
  return montar(m, brutoDe(m, valor), contarAntes(m, valor, cursor));
}

/** O texto já guardado (por exemplo "11222333000181") como o campo mostra. */
export function formatarValor(m: Mascara, texto: string): string {
  return normalizar(m, texto, texto.length)?.valor ?? texto;
}

// ---------- CNPJ ----------

export const FRASE_COLAR_CNPJ =
  'Cole só o número do CNPJ, com ou sem pontuação.';

/** Pontuação do CNPJ: antes do caractere nesta posição do bruto. */
const PONTUACAO_CNPJ: Record<number, string> = {
  2: '.',
  5: '.',
  8: '/',
  12: '-',
};

/**
 * 00.000.000/0000-00. Os caracteres aceitos, por posição, são os da
 * validação (`caractereCnpjValido` em src/nfe/cnpj.ts); colar aceita com ou
 * sem pontuação e espaços nas pontas, e recusa texto com outro caractere.
 */
export const mascaraCnpj: Mascara = {
  doValor: caractereDoCnpj,
  digitado(texto) {
    const s = [...texto.toUpperCase()].filter(caractereDoCnpj).join('');
    return s || recusa();
  },
  colado(texto) {
    const s = cnpjSemPontuacao(texto.trim().toUpperCase());
    if (s === null) return recusa(FRASE_COLAR_CNPJ);
    return s || recusa();
  },
  ajustar(bruto, cursor) {
    if (bruto.length > TAMANHO_CNPJ || ![...bruto].every(caractereCnpjValido))
      return null;
    return { bruto, cursor };
  },
  formatar(bruto) {
    let r = '';
    for (let i = 0; i < bruto.length; i++)
      r += (PONTUACAO_CNPJ[i] ?? '') + bruto[i];
    return r;
  },
  naoCabe: FRASE_COLAR_CNPJ,
};

// ---------- CFOP ----------

/**
 * CFOP: 4 dígitos, sem ponto (como o app mostra o CFOP em toda parte).
 * Colar aceita "2.102". A regra do primeiro dígito fica na validação.
 */
export const mascaraCfop: Mascara = {
  doValor: (c) => /^\d$/.test(c),
  digitado(texto) {
    const s = texto.replace(/\D/g, '');
    return s || recusa();
  },
  colado(texto) {
    const t = texto.trim();
    if (!/^[\d.\s]+$/.test(t)) return recusa();
    return t.replace(/\D/g, '') || recusa();
  },
  ajustar: (bruto, cursor) => (bruto.length > 4 ? null : { bruto, cursor }),
  formatar: (bruto) => bruto,
  naoCabe: null,
};

// ---------- números decimais (MVA) ----------

/**
 * Número com vírgula decimal: até `inteiros` dígitos antes da vírgula e
 * `decimais` depois; zeros à esquerda saem; a vírgula sozinha vira "0,".
 */
function ajustarDecimal(
  bruto: string,
  cursor: number,
  inteiros: number,
  decimais: number,
): { bruto: string; cursor: number } | null {
  const partes = bruto.split(',');
  if (partes.length > 2) return null;
  let [int] = partes;
  const dec = partes[1];
  if (dec !== undefined && int === '') {
    int = '0';
    cursor++;
  }
  while (int.length > 1 && int[0] === '0') {
    int = int.slice(1);
    if (cursor > 0) cursor--;
  }
  if (int.length > inteiros || (dec ?? '').length > decimais) return null;
  return { bruto: dec === undefined ? int : `${int},${dec}`, cursor };
}

/**
 * MVA em percentual: até 3 dígitos inteiros e 2 casas (o que é gravado).
 * Ponto digitado vira vírgula (não há milhar). Colar aceita "56,94",
 * "56.94" e "56,94%", como a leitura do campo (lerCfopManual).
 */
export const mascaraMva: Mascara = {
  doValor: (c) => /^[\d,]$/.test(c),
  digitado(texto) {
    const s = texto.replace(/\./g, ',').replace(/[^\d,]/g, '');
    return s || recusa();
  },
  colado(texto) {
    const t = texto.trim().replace(/%$/, '').trim().replace('.', ',');
    if (!/^\d+(,\d+)?$/.test(t)) return recusa();
    return t;
  },
  ajustar: (bruto, cursor) => ajustarDecimal(bruto, cursor, 3, 2),
  formatar: (bruto) => bruto,
  naoCabe: null,
};

// ---------- dias (campo numérico) ----------

/** Dias dos avisos: só dígitos, no máximo 4 (o limite é 3650). */
export const MAXIMO_DIGITOS_DIAS = 4;

/** true se o texto digitado ou colado pode entrar num campo de dias. */
export const textoDeDias = (texto: string) => /^\d+$/.test(texto);

/** true se o valor do campo de dias cabe. */
export const diasCabem = (valor: string) =>
  /^\d*$/.test(valor) && valor.length <= MAXIMO_DIGITOS_DIAS;

// ---------- ligar ao campo ----------

/**
 * Liga a máscara ao campo: digitar, colar e apagar passam por `aplicar`; o
 * resto (desfazer, arrastar, recortar) é refeito por `normalizar`. Depois
 * de cada mudança o campo recebe o evento `input` de sempre, para quem já
 * escuta (limpar o erro, marcar a opção). `aoRecusar` recebe a frase da
 * recusa, quando há.
 */
export function ligarMascara(
  campo: HTMLInputElement,
  m: Mascara,
  aoRecusar?: (frase: string) => void,
): void {
  let ultimo = campo.value;
  let aplicando = false;

  const estado = (): Estado => ({
    valor: campo.value,
    inicio: campo.selectionStart ?? campo.value.length,
    fim: campo.selectionEnd ?? campo.value.length,
  });

  const usar = (r: Resultado) => {
    if (r === null) return;
    if ('recusa' in r) {
      if (r.frase && aoRecusar) aoRecusar(r.frase);
      return;
    }
    campo.value = r.valor;
    campo.setSelectionRange(r.cursor, r.cursor);
    ultimo = r.valor;
    aplicando = true;
    campo.dispatchEvent(new Event('input', { bubbles: true }));
    aplicando = false;
  };

  campo.addEventListener('beforeinput', (e) => {
    const op: Operacao | null =
      e.inputType === 'insertText' && e.data !== null
        ? { tipo: 'digitar', texto: e.data }
        : e.inputType === 'deleteContentBackward'
          ? { tipo: 'apagar', direcao: 'tras' }
          : e.inputType === 'deleteContentForward'
            ? { tipo: 'apagar', direcao: 'frente' }
            : null;
    if (!op) return;
    e.preventDefault();
    usar(aplicar(m, estado(), op));
  });

  campo.addEventListener('paste', (e) => {
    e.preventDefault();
    const texto = e.clipboardData?.getData('text/plain') ?? '';
    usar(aplicar(m, estado(), { tipo: 'colar', texto }));
  });

  campo.addEventListener('input', (e) => {
    if (aplicando) return;
    const r = normalizar(m, campo.value, campo.selectionStart ?? 0);
    if (!r) {
      campo.value = ultimo;
      e.stopImmediatePropagation();
      return;
    }
    if (r.valor !== campo.value) {
      campo.value = r.valor;
      campo.setSelectionRange(r.cursor, r.cursor);
    }
    ultimo = r.valor;
  });
  campo.addEventListener('focus', () => {
    ultimo = campo.value;
  });
}

/**
 * Põe no campo um valor vindo do app (o CNPJ gravado, a sugestão), já
 * formatado, sem disparar o `input`.
 */
export function preencherComMascara(
  campo: HTMLInputElement,
  m: Mascara,
  texto: string,
): void {
  campo.value = formatarValor(m, texto);
}

/**
 * Filtro dos campos de dias (`type="number"`, que não deixa mexer no
 * cursor): tecla que não é dígito não entra; colar só entra se for número;
 * passou de 4 dígitos, volta ao valor de antes.
 */
export function ligarFiltroDias(campo: HTMLInputElement): void {
  let ultimo = campo.value;
  campo.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1) return;
    if (!/^\d$/.test(e.key)) e.preventDefault();
  });
  campo.addEventListener('paste', (e) => {
    const texto = e.clipboardData?.getData('text/plain') ?? '';
    if (!textoDeDias(texto)) e.preventDefault();
  });
  campo.addEventListener('input', (e) => {
    if (!diasCabem(campo.value)) {
      campo.value = ultimo;
      e.stopImmediatePropagation();
      return;
    }
    ultimo = campo.value;
  });
  campo.addEventListener('focus', () => {
    ultimo = campo.value;
  });
}
