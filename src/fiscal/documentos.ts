// Documentos de referência (planilha de ST da UF da empresa e TIPI) do ponto de
// vista de quem os carrega: o que foi lido, de onde, quando, e o que ficou
// sem entender. Lógica pura, sem Node e sem Electron: serve ao processo
// principal (fiscal/base.ts grava e lê) e à tela (área de documentos e
// rodapé do painel de conferência).

import type { TabelaCombustiveis } from './combustiveis';
import type { RelatorioST, TabelaST } from './st';
import type { RelatorioTipi, TabelaTipi } from './tipi';
import { deUf, siglaUf, ufDoTexto, type SiglaUf } from './uf';

export type TipoDocumento = 'st' | 'tipi' | 'combustiveis';
/** Documentos com verificação online (página oficial conhecida). */
export type TipoOnline = Exclude<TipoDocumento, 'combustiveis'>;

/**
 * Nome de cada documento nos textos. O da planilha de ST leva a UF da
 * empresa ("Planilha de ST de São Paulo"): quem lê a configuração chama
 * definirUfDocumentos, no processo principal e em cada janela.
 */
export const NOME_DOCUMENTO: Record<TipoDocumento, string> = {
  st: 'Planilha de ST',
  tipi: 'TIPI',
  combustiveis: 'Combustíveis e lubrificantes (Apêndice XIV)',
};

let ufAtual: SiglaUf | null = null;

/** UF da empresa para os textos dos documentos; null: ainda não informada. */
export function definirUfDocumentos(uf: string | null): void {
  ufAtual = siglaUf(uf);
  NOME_DOCUMENTO.st = ufAtual
    ? `Planilha de ST ${deUf(ufAtual)}`
    : 'Planilha de ST';
}

/** A UF que os textos dos documentos usam (definirUfDocumentos). */
export function ufDocumentos(): SiglaUf | null {
  return ufAtual;
}

/** "a planilha de ST de São Paulo" (ou "a planilha de ST", sem a UF). */
export function aPlanilhaST(): string {
  return ufAtual ? `a planilha de ST ${deUf(ufAtual)}` : 'a planilha de ST';
}

/** Arquivo sem o Apêndice XIV (planilha de combustíveis). */
export const MENSAGEM_SEM_APENDICE =
  'Este arquivo não parece a planilha de combustíveis: não tem o Apêndice XIV (lubrificantes).';

/** Algo do arquivo que o leitor não entendeu e deixou de fora. */
export interface PontoNaoEntendido {
  /** Aba da planilha; vazio no texto da TIPI. */
  aba: string;
  /** Célula ("D138") ou linha do texto ("linha 812"). */
  celula: string;
  valor: string;
  motivo: string;
}

export interface Quantidade {
  rotulo: string;
  valor: number;
}

/** O que o servidor disse do arquivo, quando ele foi baixado pelo app. */
export interface ServidorDocumento {
  url: string;
  /** Last-Modified (ISO), quando o servidor informa. */
  data: string | null;
  /** Tamanho em bytes no servidor. */
  tamanho: number | null;
  /** Versão anunciada na página (planilha de ST). */
  versao: string | null;
  baixadoEm: string;
}

export interface InfoDocumento {
  formato: number;
  tipo: TipoDocumento;
  /** Nome do arquivo importado. */
  arquivo: string;
  tipoArquivo: 'xlsx' | 'txt';
  tamanhoArquivo: number;
  /** ISO 8601. */
  importadoEm: string;
  /** ST: "0019"; TIPI: o ano ("2022"). Vazio quando o arquivo não diz. */
  versao: string;
  /** ST: início da vigência ("01/07/2023"); TIPI: último ato de atualização. */
  vigencia: string;
  quantidades: Quantidade[];
  /** Exemplos do que não foi entendido (no máximo LIMITE_PONTOS). */
  naoEntendidos: PontoNaoEntendido[];
  totalNaoEntendidos: number;
  /** Como a leitura foi feita (conversões, colunas deduzidas): informação. */
  observacoes: string[];
  servidor: ServidorDocumento | null;
  /**
   * UF que a planilha declara (ST e combustíveis); null quando ela não diz.
   * Ausente nos documentos gravados antes deste campo.
   */
  uf?: string | null;
}

const ehTexto = (v: unknown): v is string => typeof v === 'string';
const ehNumero = (v: unknown): v is number =>
  typeof v === 'number' && Number.isFinite(v);
const ehData = (v: unknown): v is string =>
  ehTexto(v) && !Number.isNaN(Date.parse(v));
const ehObjeto = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

function lerServidor(v: unknown): ServidorDocumento | null | undefined {
  if (v === null) return null;
  if (!ehObjeto(v)) return undefined;
  const { url, data, tamanho, versao, baixadoEm } = v;
  if (!ehTexto(url) || !ehData(baixadoEm)) return undefined;
  if (data !== null && !ehData(data)) return undefined;
  if (tamanho !== null && !(ehNumero(tamanho) && tamanho >= 0))
    return undefined;
  if (versao !== null && !ehTexto(versao)) return undefined;
  return { url, data, tamanho, versao, baixadoEm };
}

/**
 * Metadados de um documento lidos do <tipo>-info.json, conferidos campo a
 * campo: só volta o objeto (com exatamente os campos conhecidos) se todos
 * tiverem o tipo certo; senão null, e o documento conta como não importado.
 * Um arquivo adulterado ou corrompido nunca chega à tela nem à análise com
 * um campo de outro tipo.
 */
export function validarInfoDocumento(
  v: unknown,
  tipo: TipoDocumento,
  formato: number,
): InfoDocumento | null {
  if (!ehObjeto(v) || v.formato !== formato || v.tipo !== tipo) return null;
  const {
    arquivo,
    tipoArquivo,
    tamanhoArquivo,
    importadoEm,
    versao,
    vigencia,
    quantidades,
    naoEntendidos,
    totalNaoEntendidos,
    observacoes,
  } = v;
  if (!ehTexto(arquivo) || (tipoArquivo !== 'xlsx' && tipoArquivo !== 'txt'))
    return null;
  if (!ehNumero(tamanhoArquivo) || tamanhoArquivo < 0) return null;
  if (!ehData(importadoEm) || !ehTexto(versao) || !ehTexto(vigencia))
    return null;
  if (
    !Array.isArray(quantidades) ||
    !quantidades.every(
      (q) => ehObjeto(q) && ehTexto(q.rotulo) && ehNumero(q.valor),
    )
  )
    return null;
  if (
    !Array.isArray(naoEntendidos) ||
    naoEntendidos.length > LIMITE_PONTOS ||
    !naoEntendidos.every(
      (p) =>
        ehObjeto(p) &&
        ehTexto(p.aba) &&
        ehTexto(p.celula) &&
        ehTexto(p.valor) &&
        ehTexto(p.motivo),
    )
  )
    return null;
  if (
    !ehNumero(totalNaoEntendidos) ||
    !Number.isInteger(totalNaoEntendidos) ||
    totalNaoEntendidos < 0
  )
    return null;
  if (!Array.isArray(observacoes) || !observacoes.every(ehTexto)) return null;
  const servidor = lerServidor(v.servidor);
  if (servidor === undefined) return null;
  const uf = v.uf === undefined || v.uf === null ? null : siglaUf(v.uf);
  if (v.uf !== undefined && v.uf !== null && uf === null) return null;
  return {
    formato,
    tipo,
    arquivo,
    tipoArquivo,
    tamanhoArquivo,
    importadoEm,
    versao,
    vigencia,
    quantidades: quantidades.map((q) => ({
      rotulo: q.rotulo as string,
      valor: q.valor as number,
    })),
    naoEntendidos: naoEntendidos.map((p) => ({
      aba: p.aba as string,
      celula: p.celula as string,
      valor: p.valor as string,
      motivo: p.motivo as string,
    })),
    totalNaoEntendidos,
    observacoes: [...observacoes],
    servidor,
    uf,
  };
}

export type SituacaoDocumento = 'faltando' | 'carregado' | 'com-pontos';

export const LIMITE_PONTOS = 200;

/** Formato não reconhecido: o documento anterior fica como estava. */
export class ErroFormato extends Error {}

export function situacaoDocumento(
  info: InfoDocumento | null,
): SituacaoDocumento {
  if (!info) return 'faltando';
  return info.totalNaoEntendidos > 0 ? 'com-pontos' : 'carregado';
}

/** Rodapé do painel: "Base: ST ✓ · TIPI ✓", "Base: ST faltando · TIPI ✓". */
export function textoRodapeBase(
  st: InfoDocumento | null,
  tipi: InfoDocumento | null,
): string {
  const parte = (rotulo: string, info: InfoDocumento | null) =>
    info ? `${rotulo} ✓` : `${rotulo} faltando`;
  return `Base: ${parte('ST', st)} · ${parte('TIPI', tipi)}`;
}

type Resumo = Pick<
  InfoDocumento,
  | 'versao'
  | 'vigencia'
  | 'quantidades'
  | 'naoEntendidos'
  | 'totalNaoEntendidos'
  | 'observacoes'
  | 'uf'
>;

const RE_CONVERSAO_MVA = /lida como percentual/;

/** Valida e resume a planilha de ST lida. Lança ErroFormato se nada foi entendido. */
export function resumoST(t: TabelaST): Resumo {
  const r: RelatorioST = t.relatorio;
  const lidas = r.abas.filter((a) => a.linhaCabecalho > 0);
  if (t.linhas.length === 0)
    throw new ErroFormato(
      lidas.length === 0
        ? MENSAGEM_LEIAUTE_ST
        : 'A planilha tem o cabeçalho, mas nenhuma linha de produto foi lida.',
    );
  const comNcm = t.linhas.filter((l) => l.ncm !== '').length;
  const conversoes = r.problemas.filter((p) => RE_CONVERSAO_MVA.test(p.motivo));
  const pontos = r.problemas.filter((p) => !RE_CONVERSAO_MVA.test(p.motivo));
  const observacoes: string[] = [];
  if (conversoes.length > 0) {
    const ex = conversoes[0];
    observacoes.push(
      `${conversoes.length} ${conversoes.length === 1 ? 'MVA escrita' : 'MVAs escritas'} em percentual e convertidas (por exemplo ${ex.aba} ${ex.celula}: ${ex.valor.replace('.', ',')}%).`,
    );
  }
  for (const a of r.abas)
    for (const n of a.notas) observacoes.push(`${a.aba}: ${n}.`);
  return {
    versao: r.versao,
    vigencia: r.vigencia,
    quantidades: [
      { rotulo: 'abas lidas', valor: lidas.length },
      {
        rotulo: 'linhas de produto',
        valor: r.abas.reduce((s, a) => s + a.linhasProduto, 0),
      },
      { rotulo: 'NCMs na busca', valor: comNcm },
      ...(comNcm < t.linhas.length
        ? [
            {
              rotulo: 'linhas achadas só pelo CEST',
              valor: t.linhas.length - comNcm,
            },
          ]
        : []),
    ],
    naoEntendidos: pontos.slice(0, LIMITE_PONTOS).map((p) => ({
      aba: p.aba,
      celula: p.celula,
      valor: p.valor,
      motivo: p.motivo,
    })),
    totalNaoEntendidos: pontos.length,
    observacoes,
    uf: siglaUf(r.uf ?? null),
  };
}

/** Planilha sem nenhuma aba no leiaute do portal (a do RS, por exemplo). */
export const MENSAGEM_LEIAUTE_ST =
  'O leiaute desta planilha é diferente do padrão do Portal Nacional da Substituição Tributária (nenhuma aba tem o cabeçalho ITEM e CEST), e o app não consegue lê-la. Confira o produto com a sua contabilidade.';

/** Arquivo grande demais para ler (o limite de descompactação do zip). */
export function mensagemPlanilhaGrande(detalhe: string): string {
  return `O arquivo é grande demais para o app ler. ${detalhe} Confira o produto com a sua contabilidade.`;
}

/**
 * Recusa da planilha de outra UF, ou null quando bate (ou quando a planilha
 * ou a empresa não dizem a UF).
 */
export function mensagemOutraUf(
  ufPlanilha: string | null | undefined,
  ufEmpresa: string | null,
): string | null {
  const p = siglaUf(ufPlanilha ?? null);
  const e = siglaUf(ufEmpresa);
  if (!p || !e || p === e) return null;
  return `Esta planilha é ${deUf(p)} (${p}), mas a empresa é ${deUf(e)} (${e}). Carregue a planilha ${deUf(e)}, ou corrija a UF da empresa nas Configurações, seção Empresa.`;
}

/** Valores de MVA lidos do Apêndice XIV (internas e interestaduais dos dois grupos). */
export function mvasLidasCombustiveis(t: TabelaCombustiveis): number {
  let n = 0;
  for (const g of [t.derivado, t.naoDerivado]) {
    if (g.interna !== null) n++;
    if (g.interestadual !== null) n++;
    for (const v of Object.values(g.porAliquota ?? {})) if (v !== null) n++;
  }
  return n;
}

/** Valida e resume o Apêndice XIV lido. Lança ErroFormato se nenhuma MVA foi lida. */
export function resumoCombustiveis(t: TabelaCombustiveis): Resumo {
  const r = t.relatorio;
  const mvas = mvasLidasCombustiveis(t);
  if (mvas === 0)
    throw new ErroFormato(
      `O Apêndice XIV da aba "${r.aba}" não tem nenhuma MVA: não parece a planilha de combustíveis.`,
    );
  return {
    versao: t.cabecalho.versao,
    vigencia: t.cabecalho.vigencia,
    quantidades: [{ rotulo: 'MVAs do Apêndice XIV', valor: mvas }],
    naoEntendidos: r.problemas.slice(0, LIMITE_PONTOS).map((p) => ({ ...p })),
    totalNaoEntendidos: r.problemas.length,
    observacoes: [
      `UF destinatária: ${t.cabecalho.uf}.`,
      ...r.notas.map((n) => `${r.aba}: ${n}.`),
    ],
    uf: ufDoTexto(t.cabecalho.uf),
  };
}

/** Linhas que o leitor da TIPI deixa de fora de propósito (notas, Ex, cabeçalhos). */
const IGNORADAS_ESPERADAS = new Set([
  'título e notas de capítulo ou seção',
  'cabeçalho ou rodapé de página',
  'exceção tarifária (Ex) e sua continuação',
  'exceção tarifária (Ex)',
  'título de subcapítulo',
]);

/** Valida e resume a TIPI lida. Lança ErroFormato se nenhum NCM foi lido. */
export function resumoTipi(t: TabelaTipi, tipoArquivo: 'xlsx' | 'txt'): Resumo {
  const r: RelatorioTipi = t.relatorio;
  if (r.totalNcm === 0)
    throw new ErroFormato(
      'Nenhum NCM foi lido: não parece a TIPI (tipi.xlsx ou o texto extraído do PDF).',
    );
  const pontos: PontoNaoEntendido[] = r.semAliquota.map((codigo) => ({
    aba: '',
    celula: codigo,
    valor: '',
    motivo: 'NCM sem alíquota',
  }));
  let total = pontos.length;
  const observacoes: string[] = [];
  for (const g of r.ignoradas) {
    if (IGNORADAS_ESPERADAS.has(g.motivo)) {
      observacoes.push(
        `${g.total} ${g.total === 1 ? 'linha ignorada' : 'linhas ignoradas'}: ${g.motivo}.`,
      );
      continue;
    }
    total += g.total;
    for (const e of g.exemplos)
      pontos.push({
        aba: '',
        celula: e.celula ?? `linha ${e.linha}`,
        valor: e.texto,
        motivo:
          g.total > g.exemplos.length
            ? `${g.motivo} (${g.total} ao todo; exemplos)`
            : g.motivo,
      });
  }
  return {
    versao: r.versao ?? '',
    vigencia: r.atualizacao ?? '',
    quantidades: [
      { rotulo: 'NCMs', valor: r.totalNcm },
      {
        rotulo:
          tipoArquivo === 'xlsx' ? 'linhas da planilha' : 'linhas do texto',
        valor: r.totalLinhas,
      },
    ],
    naoEntendidos: pontos.slice(0, LIMITE_PONTOS),
    totalNaoEntendidos: total,
    observacoes,
    uf: null,
  };
}
