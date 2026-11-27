// Prévia da ferramenta "ST, MVA e CFOP" com os campos que o motor fiscal
// (src/fiscal/analise.ts) devolve: o rótulo da MVA (em Autopeças, a MVA-ST 1;
// a MVA-ST 2 só quando a empresa vende com índice de fidelização e a pessoa
// escolhe), a alíquota interna da linha da planilha, as observações
// (protocolo com a UF da empresa e pendências que só informam) e o motivo
// "segmento X lido com problemas". Fica por cima de
// resolverItem (src/fiscal/entrada.ts), sem mudar o motor. Lógica pura, sem
// DOM.

import type {
  AliquotaInternaItem,
  AnaliseItem,
  CandidatoAnalise,
} from './fiscal/analise';
import { avisoMvaFornecedor, type AvisoItem } from './historicoST';
import {
  ATIVIDADE_PADRAO,
  decisaoAplicavel,
  finalidadeInicial,
  finalidadePadrao,
  finalidadeLembravel,
  jogosAutopecas,
  resolverItem,
  textoMva,
  type Atividade,
  type Decisao,
  type DecisaoLembrada,
  type ItemResolvido,
  type Gravacao,
} from './fiscal/entrada';

/** Decisão da prévia (a MVA é a da regra geral, ou a MVA-ST 2 escolhida). */
export type DecisaoST = Decisao;

/**
 * Decisão lembrada como está no arquivo. mvaJogo ("MVA-ST 2") só vale para a
 * empresa que vende com índice de fidelização.
 */
export type DecisaoLembradaST = Omit<DecisaoLembrada, 'mvaJogo'> & {
  mvaJogo?: string | null;
};

/** O que a empresa disse (Configurações, seção Empresa) e muda a ferramenta. */
export interface OpcoesEmpresaST {
  atividade?: Atividade;
  /** Vende com índice de fidelização de montadora (concessionária). */
  fidelizacao?: boolean;
}

/** Motivo acrescentado quando a linha tem MVA-ST 1 e MVA-ST 2 (fidelização). */
export const MOTIVO_SEM_FIDELIZACAO =
  'MVA-ST 1 (regra geral; a empresa não vende com índice de fidelização)';

/** Com fidelização, a MVA-ST 1 é a padrão e a MVA-ST 2 se escolhe no item. */
export const MOTIVO_FIDELIZACAO_PADRAO =
  'MVA-ST 1 (regra geral); a MVA-ST 2 é para venda com índice de fidelização: escolha no item se for o caso';

/** A pessoa escolheu a MVA-ST 2. */
export const MOTIVO_FIDELIZACAO_ESCOLHIDA =
  'MVA-ST 2 (índice de fidelização, escolhida)';

/**
 * Decisão de uma lembrada. Sem fidelização, sai o jogo de MVA, e a que só
 * guardava a MVA-ST 2 (sem escolha de linha e na finalidade padrão) não tem
 * mais o que lembrar: volta null, e o item fica no automático.
 */
export function decisaoDaLembrada(
  l: DecisaoLembradaST,
  opcoes: OpcoesEmpresaST = {},
): DecisaoST | null {
  const jogo = opcoes.fidelizacao && l.mvaJogo ? l.mvaJogo : null;
  if (
    l.escolha === null &&
    l.finalidade === finalidadePadrao(opcoes.atividade) &&
    !jogo
  )
    return null;
  if (!finalidadeLembravel(l.finalidade)) return null;
  return {
    escolha: l.escolha,
    finalidade: l.finalidade,
    ...(l.motivo ? { motivo: l.motivo } : {}),
    ...(jogo ? { mvaJogo: jogo } : {}),
  };
}

/**
 * Decisão com que o item abre na ferramenta. Na nota de devolução (finNFe
 * 4), todos os itens em "Devolução de cliente", sem decisão lembrada (o
 * emitente é o cliente). Nas outras, a lembrada que ainda serve ou o
 * automático na finalidade da atividade da empresa (comércio, Revenda;
 * indústria, Industrialização). `lembrada`: veio do arquivo.
 */
export function decisaoInicial(
  finNFe: string | undefined,
  a: AnaliseItem,
  lembrada: DecisaoLembradaST | null,
  opcoes: OpcoesEmpresaST = {},
): { decisao: DecisaoST; lembrada: boolean } {
  const atividade = opcoes.atividade ?? ATIVIDADE_PADRAO;
  const finalidade = finalidadeInicial(finNFe, atividade);
  if (
    finalidade === finalidadePadrao(atividade) &&
    lembrada &&
    decisaoAplicavel(a, lembrada)
  ) {
    const d = decisaoDaLembrada(lembrada, opcoes);
    if (d) return { decisao: d, lembrada: true };
  }
  return { decisao: { escolha: null, finalidade }, lembrada: false };
}

export interface LinhaPrevia extends ItemResolvido {
  /** Rótulo do jogo de onde veio a MVA ("MVA-ST 1"). */
  mvaRotulo: string | null;
  /**
   * Linha de Autopeças com MVA-ST 1 e MVA-ST 2, na revenda com ST: os dois
   * jogos, para a tela oferecer a troca à empresa com índice de
   * fidelização. null nos outros casos.
   */
  jogosFidelizacao: {
    padrao: { rotulo: string; valor: number | null };
    alternativa: { rotulo: string; valor: number | null };
  } | null;
  /** Alíquota interna da linha em uso. */
  aliquotaInterna: AliquotaInternaItem | null;
  /** Texto da coluna "Alíq. interna": o da planilha, "confirmar" ou "-". */
  aliquotaTexto: string;
  /** Sem alíquota interna numa linha com ST: "confirmar" em destaque leve. */
  aliquotaConfirmar: boolean;
  /** Observações do motor e pendências que só informam. Nunca mudam o CFOP. */
  observacoes: string[];
  /** "segmento X lido com problemas", mostrado com a cor do "confirmar". */
  segmentoProblema: string | null;
  /**
   * Avisos do item (alíquota de ICMS diferente da esperada; a ferramenta
   * junta o da MVA retida). Só informam: não mudam ST, MVA nem CFOP.
   */
  avisos: AvisoItem[];
  /**
   * De onde veio a coluna de MVA quando não foi da nota (Simples Nacional):
   * "coluna de 12%, pela origem e pelo estado do fornecedor". null: da nota.
   */
  colunaMvaTexto: string | null;
}

/** Pendências do motor que só informam (não decidem ST, MVA nem CFOP). */
const RE_INFORMATIVA = [/^alíquota interna/, /^fornecedor tratou como ST/];
const RE_ALIQUOTA = /^alíquota interna/;
const RE_SEGMENTO = /^segmento .+ lido com problemas$/;
const RE_TIPI = /TIPI/;

export function previaItem(
  a: AnaliseItem,
  ufEmitente: string,
  decisao: DecisaoST,
  lembrado = false,
  opcoes: OpcoesEmpresaST = {},
): LinhaPrevia {
  const r = resolverItem(a, ufEmitente, decisao, lembrado);
  let { mva, mvaTexto, motivo } = r;
  let mvaRotulo: string | null = null;
  let jogosFidelizacao: LinhaPrevia['jogosFidelizacao'] = null;

  if (
    r.st === 'sim' &&
    r.finalidade === 'revenda' &&
    r.candidato &&
    !r.manual
  ) {
    // Autopeças (MVA-ST 1 e MVA-ST 2): vale a MVA-ST 1, na linha do motor
    // ou na escolhida pela pessoa. A MVA-ST 2 só com a empresa que vende com
    // índice de fidelização e escolheu no item.
    const autopecas =
      a.colunaMva !== null && !r.candidato.lubrificante
        ? jogosAutopecas(r.candidato)
        : null;
    if (autopecas) {
      const usaAlternativa =
        opcoes.fidelizacao === true &&
        decisao.mvaJogo === autopecas.alternativa.rotulo;
      const jogo = usaAlternativa ? autopecas.alternativa : autopecas.padrao;
      jogosFidelizacao = {
        padrao: {
          rotulo: autopecas.padrao.rotulo,
          valor: autopecas.padrao.valor,
        },
        alternativa: {
          rotulo: autopecas.alternativa.rotulo,
          valor: autopecas.alternativa.valor,
        },
      };
      mva = jogo.valor;
      mvaRotulo = jogo.rotulo;
      mvaTexto =
        mva === null
          ? jogo.original != null
            ? `confirmar: MVA original ${textoMva(jogo.original)} (confirme a MVA ajustada com a sua contabilidade)`
            : `confirmar (linha sem MVA na coluna ${a.colunaMva === 'interna' ? 'da operação interna' : `${a.colunaMva}%`})`
          : textoMva(mva);
      motivo = `${motivo}; ${
        !opcoes.fidelizacao
          ? MOTIVO_SEM_FIDELIZACAO
          : usaAlternativa
            ? MOTIVO_FIDELIZACAO_ESCOLHIDA
            : MOTIVO_FIDELIZACAO_PADRAO
      }`;
    } else if (r.mva !== null) {
      mvaRotulo = r.candidato.mvas[0]?.rotulo ?? null;
    }
  }

  const aliquotaInterna =
    r.st === 'sim' ? (r.candidato?.aliquotaInterna ?? null) : null;
  // CFOP manual: não há linha da planilha, então não há alíquota a conferir.
  const aliquotaConfirmar =
    r.st === 'sim' &&
    !r.manual &&
    (aliquotaInterna === null || aliquotaInterna.aliquota === null);

  const pendencias = a.pendencias.filter((p) => !RE_TIPI.test(p));
  // A alíquota interna só vale com ST: sem ST ou a confirmar, a pendência
  // dela não aparece.
  const observacoes = [
    ...a.observacoes,
    ...pendencias.filter(
      (p) =>
        RE_INFORMATIVA.some((re) => re.test(p)) &&
        (r.st === 'sim' || !RE_ALIQUOTA.test(p)),
    ),
  ];
  const segmentoProblema = pendencias.find((p) => RE_SEGMENTO.test(p)) ?? null;

  const mvaPendente =
    r.st === 'sim' && r.finalidade === 'revenda' && mva === null && !r.manual;
  const avisos: AvisoItem[] = a.avisoAliquota
    ? [{ nivel: 'aviso', texto: a.avisoAliquota }]
    : [];
  const colunaMvaTexto =
    r.st === 'sim' &&
    r.finalidade === 'revenda' &&
    r.candidato &&
    !r.candidato.lubrificante &&
    !r.manual &&
    mva !== null
      ? (a.textoColunaMva ?? null)
      : null;
  return {
    ...r,
    mva,
    mvaTexto,
    motivo,
    mvaRotulo,
    jogosFidelizacao,
    aliquotaInterna,
    aliquotaTexto:
      r.st !== 'sim' || r.manual
        ? '-'
        : aliquotaInterna?.texto
          ? aliquotaInterna.texto
          : 'confirmar',
    aliquotaConfirmar,
    observacoes,
    segmentoProblema,
    avisos,
    colunaMvaTexto,
    precisaDeMim: r.st === 'confirmar' || r.cfop === null || mvaPendente,
  };
}

/**
 * MVA da planilha na coluna da alíquota esperada, para comparar com a que
 * o fornecedor reteve. Na linha de Autopeças, a MVA-ST 1; numa linha com um
 * jogo só, ele; com vários jogos, null (a MVA está em dúvida). Apêndice XIV:
 * a da coluna do apêndice. Sem coluna esperada: null.
 */
export function mvaColunaEsperada(c: CandidatoAnalise): number | null {
  if (c.lubrificante) return c.mvas[0]?.valor ?? null;
  const jogos = c.mvasEsperada;
  if (!jogos || jogos.length === 0) return null;
  const autopecas = jogosAutopecas({ ...c, mvas: jogos });
  if (autopecas) return autopecas.padrao.valor;
  return jogos.length === 1 ? jogos[0].valor : null;
}

/**
 * Aviso da MVA retida contra a planilha, só com a linha certa: ST "Sim"
 * (decidida pelo app ou confirmada pela pessoa), revenda, linha da
 * planilha (não o CFOP manual). Com o app em "confirmar", nada: o aviso só
 * vale depois que a pessoa confirmar a linha.
 */
export function mvaParaComparar(p: LinhaPrevia): number | null {
  if (p.st !== 'sim' || p.manual || p.finalidade !== 'revenda') return null;
  return p.candidato ? mvaColunaEsperada(p.candidato) : null;
}

/**
 * A prévia do item com o aviso da MVA retida (pMVAST da nota) contra a da
 * planilha na coluna esperada, como a ferramenta mostra.
 */
export function previaComMvaRetida(
  a: AnaliseItem,
  ufEmitente: string,
  decisao: DecisaoST,
  lembrado: boolean,
  pMVAST: string | undefined,
  opcoes: OpcoesEmpresaST = {},
): LinhaPrevia {
  const r = previaItem(a, ufEmitente, decisao, lembrado, opcoes);
  const aviso = avisoMvaFornecedor(pMVAST, mvaParaComparar(r));
  return aviso ? { ...r, avisos: [...r.avisos, aviso] } : r;
}

/**
 * Aplicar, parte da alíquota interna: o texto da planilha na coluna
 * escolhida, para os itens com CFOP definido e alíquota da linha. Célula que
 * já tem o mesmo texto fica de fora; as outras entram com o valor atual
 * (executarPlano pergunta antes de substituir).
 */
export function gravacoesAliquota(
  linhas: LinhaPrevia[],
  anotacoes: Map<string, Map<string, string>>,
  coluna: string,
): Gravacao[] {
  const r: Gravacao[] = [];
  for (const l of linhas) {
    const valor = l.aliquotaInterna?.texto.trim();
    if (l.cfop === null || l.st !== 'sim' || !valor) continue;
    const atual = anotacoes.get(coluna)?.get(l.nItem) ?? '';
    if (atual.trim() !== valor)
      r.push({ coluna, nItem: l.nItem, valor, atual });
  }
  return r;
}

/**
 * Base gravada antes de a importação ler as colunas de estados (protocolos):
 * nenhuma linha tem o campo. Pede reimportar a planilha.
 */
export function baseSemProtocolos(linhas: readonly object[]): boolean {
  return linhas.length > 0 && !linhas.some((l) => 'protocolos' in l);
}

// ---------- decisão do app x decisão da pessoa ----------

/** O que o app decide sozinho para o item, na finalidade dada (sem escolha). */
export function decisaoDoApp(
  a: AnaliseItem,
  ufEmitente: string,
  finalidade: DecisaoST['finalidade'],
  opcoes: OpcoesEmpresaST = {},
): LinhaPrevia {
  return previaItem(
    a,
    ufEmitente,
    { escolha: null, finalidade },
    false,
    opcoes,
  );
}

const ROTULO_ST_APP: Record<LinhaPrevia['st'], string> = {
  sim: 'Sim',
  nao: 'Não',
  confirmar: 'Confirmar',
};

/**
 * Resumo curto da decisão do app: "Sim, CFOP 2403, MVA 48,5%", "Não, CFOP
 * 2102", "Confirmar (o app não decidiu sozinho)".
 */
export function textoDecisaoApp(p: LinhaPrevia): string {
  if (p.st === 'confirmar') return 'Confirmar (o app não decidiu sozinho)';
  return [
    ROTULO_ST_APP[p.st],
    p.cfop ? `CFOP ${p.cfop}` : null,
    p.st === 'sim' && p.mva !== null ? `MVA ${textoMva(p.mva)}` : null,
  ]
    .filter(Boolean)
    .join(', ');
}

/**
 * A pessoa mudou o que o app tinha decidido sozinho: o app disse Sim ou Não
 * e a decisão em uso dá outra ST ou outro CFOP. Com o app em "Confirmar",
 * a escolha é a confirmação pedida, não uma mudança.
 */
export function pessoaMudouOApp(app: LinhaPrevia, atual: LinhaPrevia): boolean {
  return (
    app.st !== 'confirmar' && (app.st !== atual.st || app.cfop !== atual.cfop)
  );
}
