// Dados da empresa que mudam as regras fiscais: a UF (decide o 1 ou o 2 do
// CFOP e qual planilha de ST vale), a atividade (comércio ou indústria, a
// finalidade com que os itens abrem) e se ela vende com índice de
// fidelização de montadora (libera a MVA-ST 2 de Autopeças). Ficam no
// config.json, ao lado do CNPJ. Lógica pura, sem DOM e sem Electron: o
// processo principal e a tela usam.

import { ATIVIDADE_PADRAO, type Atividade } from './fiscal/entrada';
import { SIGLAS_UF, nomeUf, siglaUf, type SiglaUf } from './fiscal/uf';

export interface Empresa {
  /** null: ainda não informada (a ferramenta "ST, MVA e CFOP" fica apagada). */
  uf: SiglaUf | null;
  atividade: Atividade;
  /** Vende com índice de fidelização de montadora (concessionária). */
  fidelizacao: boolean;
}

export const ROTULO_ATIVIDADE: Record<Atividade, string> = {
  comercio: 'Comércio',
  industria: 'Indústria',
};

export function atividadeDaConfig(v: unknown): Atividade {
  return v === 'industria' ? 'industria' : ATIVIDADE_PADRAO;
}

/** O que está no config.json, com os padrões (comércio, sem fidelização). */
export function empresaDaConfig(c: {
  ufEmpresa?: unknown;
  atividadeEmpresa?: unknown;
  fidelizacaoEmpresa?: unknown;
}): Empresa {
  return {
    uf: siglaUf(c.ufEmpresa),
    atividade: atividadeDaConfig(c.atividadeEmpresa),
    fidelizacao: c.fidelizacaoEmpresa === true,
  };
}

/** Motivo da ferramenta "ST, MVA e CFOP" apagada sem a UF da empresa. */
export const MOTIVO_SEM_UF =
  'Informe a UF da empresa (Configurações, seção Empresa) para usar esta ferramenta: ela decide o CFOP e qual planilha de ST vale.';

/**
 * UF do destinatário de uma NF-e (o <UF> do <enderDest>); null se não dá
 * para ler. Para a sugestão da tela de boas-vindas.
 */
export function ufDestinatarioDoTexto(texto: string): SiglaUf | null {
  const dest = /<(?:[\w.-]+:)?dest\b[^>]*>([\s\S]*?)<\/(?:[\w.-]+:)?dest>/.exec(
    texto,
  );
  if (!dest) return null;
  const m =
    /<(?:[\w.-]+:)?enderDest\b[^>]*>[\s\S]*?<(?:[\w.-]+:)?UF>\s*([A-Za-z]{2})\s*<\/(?:[\w.-]+:)?UF>/.exec(
      dest[1],
    );
  return m ? siglaUf(m[1]) : null;
}

/**
 * A UF que mais aparece na lista (as notas recentes, da mais recente para a
 * mais antiga); no empate, a que aparece primeiro. null com a lista vazia.
 */
export function ufMaisFrequente(lista: (string | null)[]): SiglaUf | null {
  const contagem = new Map<SiglaUf, number>();
  for (const u of lista) {
    const s = siglaUf(u);
    if (s) contagem.set(s, (contagem.get(s) ?? 0) + 1);
  }
  let melhor: SiglaUf | null = null;
  for (const [u, n] of contagem)
    if (melhor === null || n > contagem.get(melhor)!) melhor = u;
  return melhor;
}

/** Opções do seletor de UF: "SP, São Paulo", na ordem das siglas. */
export function opcoesUf(): { valor: string; texto: string }[] {
  return SIGLAS_UF.map((s) => ({ valor: s, texto: `${s}, ${nomeUf(s)}` }));
}

/** Opções do seletor de atividade, com o que muda. */
export const OPCOES_ATIVIDADE: { valor: Atividade; texto: string }[] = [
  { valor: 'comercio', texto: 'Comércio (finalidade Revenda)' },
  { valor: 'industria', texto: 'Indústria (finalidade Industrialização)' },
];

export const TEXTO_UF =
  'Decide o CFOP de entrada (fornecedor da mesma UF, 1; de fora, 2) e qual planilha de ST vale.';
export const TEXTO_ATIVIDADE =
  'Muda a finalidade que vem marcada na ferramenta "ST, MVA e CFOP": comércio, Revenda; indústria, Industrialização.';
export const PERGUNTA_FIDELIZACAO =
  'A empresa vende com índice de fidelização de montadora (concessionária)?';
export const TEXTO_FIDELIZACAO =
  'Ligado: nos itens de Autopeças, a ferramenta deixa escolher a MVA-ST 2 (índice de fidelização). Desligado: vale sempre a MVA-ST 1 (regra geral).';
