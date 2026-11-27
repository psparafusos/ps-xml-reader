// UFs do Brasil: sigla, nome, o artigo do nome ("de São Paulo", "da Bahia",
// "do Paraná") e a página de cada uma no Portal Nacional da Substituição
// Tributária do CONFAZ. Lógica pura, sem DOM e sem Electron: o processo
// principal e a tela usam.
//
// Páginas do portal: a lista oficial das UFs está em
// https://www.confaz.fazenda.gov.br/legislacao/portal-nacional-da-substituicao-tributaria
// (conferida em 27/11/2026). Os endereços não seguem um padrão, por isso a
// tabela. As UFs sem página não enviaram planilha ao portal ("as Unidades
// Federadas referenciadas em itálico não enviaram planilhas"): para elas o
// app não verifica nem baixa, mas a planilha pode ser carregada do arquivo.

export const SIGLAS_UF = [
  'AC',
  'AL',
  'AM',
  'AP',
  'BA',
  'CE',
  'DF',
  'ES',
  'GO',
  'MA',
  'MG',
  'MS',
  'MT',
  'PA',
  'PB',
  'PE',
  'PI',
  'PR',
  'RJ',
  'RN',
  'RO',
  'RR',
  'RS',
  'SC',
  'SE',
  'SP',
  'TO',
] as const;
export type SiglaUf = (typeof SIGLAS_UF)[number];

/** Nome e artigo de cada UF ("da" Bahia, "do" Paraná, "de" São Paulo). */
const UFS: Record<SiglaUf, { nome: string; artigo: '' | 'a' | 'o' }> = {
  AC: { nome: 'Acre', artigo: 'o' },
  AL: { nome: 'Alagoas', artigo: '' },
  AM: { nome: 'Amazonas', artigo: 'o' },
  AP: { nome: 'Amapá', artigo: 'o' },
  BA: { nome: 'Bahia', artigo: 'a' },
  CE: { nome: 'Ceará', artigo: 'o' },
  DF: { nome: 'Distrito Federal', artigo: 'o' },
  ES: { nome: 'Espírito Santo', artigo: 'o' },
  GO: { nome: 'Goiás', artigo: '' },
  MA: { nome: 'Maranhão', artigo: 'o' },
  MG: { nome: 'Minas Gerais', artigo: '' },
  MS: { nome: 'Mato Grosso do Sul', artigo: 'o' },
  MT: { nome: 'Mato Grosso', artigo: '' },
  PA: { nome: 'Pará', artigo: 'o' },
  PB: { nome: 'Paraíba', artigo: 'a' },
  PE: { nome: 'Pernambuco', artigo: '' },
  PI: { nome: 'Piauí', artigo: 'o' },
  PR: { nome: 'Paraná', artigo: 'o' },
  RJ: { nome: 'Rio de Janeiro', artigo: 'o' },
  RN: { nome: 'Rio Grande do Norte', artigo: 'o' },
  RO: { nome: 'Rondônia', artigo: '' },
  RR: { nome: 'Roraima', artigo: '' },
  RS: { nome: 'Rio Grande do Sul', artigo: 'o' },
  SC: { nome: 'Santa Catarina', artigo: '' },
  SE: { nome: 'Sergipe', artigo: '' },
  SP: { nome: 'São Paulo', artigo: '' },
  TO: { nome: 'Tocantins', artigo: 'o' },
};

const PORTAL_ST =
  'https://www.confaz.fazenda.gov.br/legislacao/portal-nacional-da-substituicao-tributaria';

/** Página de cada UF no Portal Nacional da Substituição Tributária. */
export const PAGINA_ST_UF: Partial<Record<SiglaUf, string>> = {
  AP: `${PORTAL_ST}/amapa`,
  BA: `${PORTAL_ST}/bahia/portal-nacional-da-substituicao-tributaria-2`,
  ES: `${PORTAL_ST}/espirito-santo`,
  GO: `${PORTAL_ST}/goias/goias`,
  MS: `${PORTAL_ST}/mato-grosso-do-sul`,
  PA: `${PORTAL_ST}/para/para`,
  PE: `${PORTAL_ST}/pernambuco`,
  PI: `${PORTAL_ST}/piaui/piaui`,
  PR: `${PORTAL_ST}/parana`,
  RS: `${PORTAL_ST}/rio-grande-do-sul`,
  SC: `${PORTAL_ST}/santa-catarina`,
  SE: `${PORTAL_ST}/sergipe-1`,
  SP: `${PORTAL_ST}/sao-paulo`,
};

/** Lista oficial das UFs do portal (para quem não tem página própria). */
export const PAGINA_PORTAL_ST = PORTAL_ST;

export function ehSiglaUf(v: unknown): v is SiglaUf {
  return typeof v === 'string' && (SIGLAS_UF as readonly string[]).includes(v);
}

/** "sp" e " SP " viram "SP"; o que não é UF vira null. */
export function siglaUf(v: unknown): SiglaUf | null {
  const t = typeof v === 'string' ? v.trim().toUpperCase() : '';
  return ehSiglaUf(t) ? t : null;
}

const semAcento = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toUpperCase()
    .replace(/\s+/g, ' ')
    .trim();

/** "SERGIPE", "São Paulo" ou "SP" viram a sigla; o resto, null. */
export function ufDoTexto(texto: string): SiglaUf | null {
  const sigla = siglaUf(texto);
  if (sigla) return sigla;
  const alvo = semAcento(texto);
  for (const s of SIGLAS_UF) if (semAcento(UFS[s].nome) === alvo) return s;
  return null;
}

export function nomeUf(sigla: SiglaUf): string {
  return UFS[sigla].nome;
}

/** "de São Paulo", "da Bahia", "do Paraná". */
export function deUf(sigla: SiglaUf): string {
  const { nome, artigo } = UFS[sigla];
  return `d${artigo || 'e'} ${nome}`;
}

/** "em São Paulo", "na Bahia", "no Paraná". */
export function emUf(sigla: SiglaUf): string {
  const { nome, artigo } = UFS[sigla];
  return `${artigo ? `n${artigo}` : 'em'} ${nome}`;
}
