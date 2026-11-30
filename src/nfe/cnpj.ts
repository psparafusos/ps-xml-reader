// CNPJ da loja: conferência do número digitado (14 dígitos, com ou sem
// máscara, com os dois dígitos verificadores), leitura do CNPJ do
// destinatário no texto de uma NF-e ou .psxml e a sugestão a partir das
// notas recentes. Lógica pura, sem DOM e sem Electron.

/** Tamanho do CNPJ sem a pontuação. */
export const TAMANHO_CNPJ = 14;

/**
 * Regra de caractere do CNPJ, por posição (0 a 13). É o ponto único dessa
 * regra: a validação daqui e a máscara do campo (src/mascaras.ts) usam esta
 * função. Hoje vale só dígito em todas as posições.
 *
 * CNPJ alfanumérico (pendente): letras maiúsculas e dígitos nas 12 primeiras
 * posições e dígito nas 2 últimas. A mudança é só aqui; o cálculo do dígito
 * verificador abaixo já usa o código do caractere menos 48, que é o da regra
 * nova e dá o mesmo resultado para dígitos, e o teclado do campo
 * (`CNPJ_SO_NUMEROS`) sai desta função.
 */
export function caractereCnpjValido(c: string, posicao: number): boolean {
  return posicao >= 0 && posicao < TAMANHO_CNPJ && /^\d$/.test(c);
}

/** true se `c` vale em alguma posição do CNPJ. */
export const caractereDoCnpj = (c: string) =>
  Array.from({ length: TAMANHO_CNPJ }, (_, i) => i).some((i) =>
    caractereCnpjValido(c, i),
  );

/** true se o CNPJ só tem números (o campo abre o teclado numérico). */
export const CNPJ_SO_NUMEROS = !['A', 'Z'].some(caractereDoCnpj);

/** Pontuação aceita no CNPJ digitado: ponto, barra, hífen e espaço. */
export const ehPontuacaoCnpj = (c: string) => /^[./\s-]$/.test(c);

/**
 * O CNPJ sem a pontuação, ou null se tem caractere que não é do CNPJ nem
 * pontuação. Não confere o tamanho nem a posição de cada caractere.
 */
export function cnpjSemPontuacao(texto: string): string | null {
  let r = '';
  for (const c of texto) {
    if (ehPontuacaoCnpj(c)) continue;
    if (!caractereDoCnpj(c)) return null;
    r += c;
  }
  return r;
}

/** Dígito verificador do CNPJ para os caracteres de `base` com os pesos dados. */
function digito(base: string, pesos: number[]): number {
  let soma = 0;
  for (let i = 0; i < pesos.length; i++)
    soma += (base.charCodeAt(i) - 48) * pesos[i];
  const resto = soma % 11;
  return resto < 2 ? 0 : 11 - resto;
}

const PESOS_1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
const PESOS_2 = [6, ...PESOS_1];

/**
 * true se `cnpj` (sem pontuação) é um CNPJ válido: 14 caracteres, cada um
 * válido na sua posição, não todos iguais, com os dois dígitos
 * verificadores certos.
 */
export function cnpjValido(cnpj: string): boolean {
  if (
    cnpj.length !== TAMANHO_CNPJ ||
    ![...cnpj].every(caractereCnpjValido) ||
    /^(.)\1*$/.test(cnpj)
  )
    return false;
  const d1 = digito(cnpj, PESOS_1);
  const d2 = digito(cnpj.slice(0, 12) + String(d1), PESOS_2);
  return cnpj.endsWith(`${d1}${d2}`);
}

/**
 * Problema com o CNPJ digitado, ou null se pode gravar. Aceita com ou sem
 * máscara (pontos, barra e hífen).
 */
export function problemaCnpj(texto: string): string | null {
  const t = texto.trim();
  if (!t) return 'Digite o CNPJ da empresa.';
  const d = cnpjSemPontuacao(t);
  if (d === null) return 'Use só números, pontos, barra e hífen no CNPJ.';
  if (d.length !== TAMANHO_CNPJ) return 'O CNPJ precisa ter 14 dígitos.';
  if (!cnpjValido(d)) return 'CNPJ inválido: confira os dígitos.';
  return null;
}

/** CNPJ válido para a configuração, sem pontuação; senão null. */
export function cnpjDaConfig(v: unknown): string | null {
  if (typeof v !== 'string' || problemaCnpj(v)) return null;
  return cnpjSemPontuacao(v.trim());
}

/** "11222333000181" -> "11.222.333/0001-81" (outro tamanho fica como está). */
export const mascaraCnpj = (d: string) =>
  d.length === 14
    ? `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8, 12)}-${d.slice(12)}`
    : d;

/**
 * CNPJ do destinatário no texto de uma NF-e ou .psxml, sem montar o DOM; null
 * se não tem (destinatário com CPF, ou sem o grupo dest).
 */
export function cnpjDestinatarioDoTexto(texto: string): string | null {
  const m =
    /<(?:[\w.-]+:)?dest\b[^>]*>\s*<(?:[\w.-]+:)?CNPJ>\s*(\d{14})\s*<\/(?:[\w.-]+:)?CNPJ>/.exec(
      texto,
    );
  return m && cnpjValido(m[1]) ? m[1] : null;
}

/**
 * O CNPJ que mais aparece na lista (as notas recentes, da mais recente para
 * a mais antiga); no empate, o que aparece primeiro. null com a lista vazia.
 */
export function cnpjMaisFrequente(lista: (string | null)[]): string | null {
  const contagem = new Map<string, number>();
  for (const c of lista) if (c) contagem.set(c, (contagem.get(c) ?? 0) + 1);
  let melhor: string | null = null;
  for (const [c, n] of contagem)
    if (melhor === null || n > contagem.get(melhor)!) melhor = c;
  return melhor;
}
