// Ferramenta "ST, MVA e CFOP": junta a análise de cada item (fiscal/analise.ts)
// com o que a pessoa decide (finalidade, a linha da planilha ou "sem ST") e
// com as decisões lembradas, e diz o CFOP de entrada e a MVA de cada item.
// Lógica pura, sem DOM e sem Electron.
//
// CFOP de entrada (1 = fornecedor da UF da empresa, 2 = de fora):
//   revenda          sem ST 1102/2102, com ST 1403/2403
//   industrialização sem ST 1101/2101, com ST 1401/2401
//   uso e consumo    sem ST 1556/2556, com ST 1407/2407
//   bonificação      1910/2910
//   ativo imobilizado 1551/2551
//   outras entradas  1949/2949
//   devolução de cliente sem ST 1202/2202, com ST 1411/2411
// Tabela de CFOP: Convênio s/nº de 15/12/1970, Anexo (CFOP vigente),
// https://www.confaz.fazenda.gov.br/legislacao/ajustes/sinief/cfop_cvsn_70_vigente
// (1.101/2.101 "Compra para industrialização ou produção rural"; 1.401/2.401
// a mesma compra "em operação com mercadoria sujeita ao regime de
// substituição tributária").
// A MVA só é calculada para revenda; nas outras finalidades com ST, fica
// "confirmar com a contabilidade", menos na devolução de cliente, que não
// tem MVA ("-": a tabela da devolução já está confirmada). Na
// industrialização com fornecedor de outra UF, o item cita o Convênio ICMS
// 142/18, cláusula nona, III (a ST não se aplica à mercadoria para emprego
// em industrialização, se a indústria não comercializa o mesmo bem).
//
// Decisões lembradas: por raiz do CNPJ do fornecedor (8 dígitos) + código do
// produto. Valem na próxima nota do mesmo produto se o NCM for o mesmo (e,
// para a linha escolhida, se ela ainda estiver entre os candidatos). Decisão
// na devolução de cliente não é lembrada (o emitente é o cliente).

import type { AnaliseItem, CandidatoAnalise, MvaJogo } from './analise';
import { deUf, siglaUf } from './uf';

/** Motivo do item que pode ser lubrificante do Apêndice XIV (fiscal/analise.ts). */
export const MOTIVO_APENDICE_XIV =
  'Pode ser lubrificante do Apêndice XIV (sem NCM na planilha); confirme';

/**
 * Autopeças com MVA-ST 1 e MVA-ST 2 (índice de fidelização): a 1 é a padrão.
 * A 2 só vale para quem vende com índice de fidelização a montadora
 * (Configurações, seção Empresa). Fica aqui (e não em analise.ts) porque a
 * tela usa: analise.ts puxa o leitor de .xlsx, que só roda no processo
 * principal.
 */
export function jogosAutopecas(
  c: Pick<CandidatoAnalise, 'segmento' | 'segmentoOficial' | 'mvas'>,
): { padrao: MvaJogo; alternativa: MvaJogo } | null {
  const seg = `${c.segmento} ${c.segmentoOficial}`
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();
  if (!/autope/.test(seg)) return null;
  if (c.mvas.length !== 2) return null;
  const padrao = c.mvas.find((m) => /^MVA-ST\s*1$/i.test(m.rotulo));
  const alternativa = c.mvas.find((m) => /^MVA-ST\s*2$/i.test(m.rotulo));
  return padrao && alternativa ? { padrao, alternativa } : null;
}

/** Opção do Apêndice XIV (fiscal/combustiveis.ts lê os dois grupos). */
export type TipoLubrificante = 'derivado' | 'nao-derivado';
export const ROTULO_LUBRIFICANTE: Record<TipoLubrificante, string> = {
  derivado: 'derivado de petróleo',
  'nao-derivado': 'não derivado de petróleo',
};

/**
 * Ressalva do Apêndice XIV, junto do motivo de quem escolheu "Sim": pergunta
 * em aberto com a contabilidade (o apêndice é de operações de distribuidoras).
 */
export const RESSALVA_APENDICE_XIV =
  'Apêndice XIV trata de operações de distribuidoras; confirmar com a contabilidade';

export const FINALIDADES = [
  'revenda',
  'industrializacao',
  'uso-consumo',
  'bonificacao',
  'ativo',
  'outras',
  'devolucao',
] as const;
export type Finalidade = (typeof FINALIDADES)[number];

export const ROTULO_FINALIDADE: Record<Finalidade, string> = {
  revenda: 'Revenda',
  industrializacao: 'Industrialização',
  'uso-consumo': 'Uso e consumo',
  bonificacao: 'Bonificação',
  ativo: 'Ativo imobilizado',
  outras: 'Outras entradas',
  devolucao: 'Devolução de cliente',
};

/** Atividade da empresa (Configurações, seção Empresa). */
export type Atividade = 'comercio' | 'industria';
export const ATIVIDADE_PADRAO: Atividade = 'comercio';

/** Finalidade do comércio; a indústria abre em Industrialização (finalidadePadrao). */
export const FINALIDADE_PADRAO: Finalidade = 'revenda';

/** Finalidade com que os itens abrem: comércio, Revenda; indústria, Industrialização. */
export function finalidadePadrao(
  atividade: Atividade = ATIVIDADE_PADRAO,
): Finalidade {
  return atividade === 'industria' ? 'industrializacao' : FINALIDADE_PADRAO;
}

/** Devolução de cliente: a nota é do cliente, não de um fornecedor. */
export const FINALIDADE_DEVOLUCAO: Finalidade = 'devolucao';

/**
 * A decisão com esta finalidade pode ser lembrada? A da devolução de cliente
 * não: não é gravada, não volta do arquivo e não entra no histórico.
 */
export const finalidadeLembravel = (f: Finalidade) =>
  f !== FINALIDADE_DEVOLUCAO;

/** finNFe da nota: 4 é devolução. */
export const FIN_NFE_DEVOLUCAO = '4';

/**
 * Finalidade com que os itens abrem: devolução na nota de devolução; nas
 * outras, a da atividade da empresa.
 */
export function finalidadeInicial(
  finNFe: string | undefined,
  atividade: Atividade = ATIVIDADE_PADRAO,
): Finalidade {
  return finNFe?.trim() === FIN_NFE_DEVOLUCAO
    ? FINALIDADE_DEVOLUCAO
    : finalidadePadrao(atividade);
}

/** Sufixo do CFOP por finalidade: [sem ST, com ST]. */
const CFOP_FINALIDADE: Record<Finalidade, [string, string]> = {
  revenda: ['102', '403'],
  industrializacao: ['101', '401'],
  'uso-consumo': ['556', '407'],
  bonificacao: ['910', '910'],
  ativo: ['551', '551'],
  outras: ['949', '949'],
  devolucao: ['202', '411'],
};

/**
 * CFOP de entrada. `mesmaUf`: o fornecedor é da UF da empresa (1xxx);
 * senão, de fora (2xxx).
 */
export function cfopEntrada(
  finalidade: Finalidade,
  mesmaUf: boolean,
  comST: boolean,
): string {
  return (mesmaUf ? '1' : '2') + CFOP_FINALIDADE[finalidade][comST ? 1 : 0];
}

/**
 * Industrialização com ST e fornecedor de outra UF: o que o Convênio ICMS
 * 142/18 diz, para o item mostrar ao lado do "confirmar".
 */
export const MOTIVO_INDUSTRIALIZACAO =
  'Convênio ICMS 142/18, cláusula nona, III: a ST não se aplica às operações interestaduais que destinem a mercadoria a estabelecimento industrial para emprego em processo de industrialização como matéria-prima, produto intermediário ou material de embalagem, desde que ele não comercialize o mesmo bem; confirme com a sua contabilidade';

/** O que a pessoa escolheu para a ST de um item. */
export type EscolhaST =
  | { tipo: 'candidato'; segmento: string; linhaPlanilha: number; cest: string }
  /** Lubrificante do Apêndice XIV: derivado ou não derivado de petróleo. */
  | { tipo: 'apendice-xiv'; lubrificante: TipoLubrificante }
  | { tipo: 'sem-st' }
  /**
   * CFOP informado pela pessoa ("Outro"), com a MVA em fração (opcional) e
   * o motivo. Vale como está: não passa pela planilha.
   */
  | { tipo: 'manual'; cfop: string; mva: number | null; motivo: string };

export interface Decisao {
  escolha: EscolhaST | null;
  finalidade: Finalidade;
  /**
   * Jogo de MVA escolhido na linha de Autopeças ("MVA-ST 2"), só quando a
   * empresa vende com índice de fidelização. Ausente: a MVA-ST 1.
   */
  mvaJogo?: string;
  /**
   * Por que a pessoa escolheu: "é do segmento Autopeças", "não é do segmento
   * Autopeças" (motivoDaEscolha). Ausente nas decisões antigas e no CFOP
   * manual (que tem o motivo próprio).
   */
  motivo?: string;
}

const listaE = (xs: string[]) =>
  xs.length <= 1
    ? (xs[0] ?? '')
    : `${xs.slice(0, -1).join(', ')} e ${xs[xs.length - 1]}`;

/** Motivo de quem mudou um item que o app tinha decidido sozinho. */
export const MOTIVO_DECISAO_PESSOA = 'decisão da pessoa';

/**
 * Motivo guardado com a escolha da linha ou do "Sem ST": "é do segmento X"
 * ou "não é do segmento X" (com mais de um segmento entre as linhas, "não é
 * dos segmentos X e Y"). `mudouOApp`: o app tinha decidido sozinho (Sim ou
 * Não) e a pessoa escolheu por cima; o motivo começa com "decisão da
 * pessoa". Sem nada a dizer, undefined.
 */
export function motivoDaEscolha(
  a: Pick<AnaliseItem, 'candidatos'>,
  e: EscolhaST | null,
  mudouOApp = false,
): string | undefined {
  if (e === null) return undefined;
  let segmento: string | undefined;
  if (e.tipo === 'candidato') segmento = `é do segmento ${e.segmento}`;
  else if (e.tipo === 'sem-st' && a.candidatos.length > 0) {
    const segs = [...new Set(a.candidatos.map((c) => c.segmento))];
    segmento =
      segs.length === 1
        ? `não é do segmento ${segs[0]}`
        : `não é dos segmentos ${listaE(segs)}`;
  }
  const partes = [mudouOApp ? MOTIVO_DECISAO_PESSOA : null, segmento].filter(
    Boolean,
  );
  return partes.length ? partes.join('; ') : undefined;
}

/** Decisão guardada no arquivo de decisões lembradas. */
export interface DecisaoLembrada extends Decisao {
  /** Raiz do CNPJ do fornecedor (8 dígitos). */
  raizCnpj: string;
  fornecedor: string;
  cProd: string;
  xProd: string;
  /** NCM do item quando a decisão foi tomada: só vale para o mesmo NCM. */
  ncm: string;
  /** ISO 8601. */
  atualizadaEm: string;
  /** Escolhida pela sugestão do histórico ("Usar"); ausente: escolha direta. */
  origem?: 'histórico';
}

export const raizCnpj = (cnpj: string) => cnpj.replace(/\D/g, '').slice(0, 8);

export function chaveDecisao(cnpj: string, cProd: string): string {
  return `${raizCnpj(cnpj)}|${cProd.trim()}`;
}

export type StResolvida = 'sim' | 'nao' | 'confirmar';

export interface ItemResolvido {
  nItem: string;
  ncm: string;
  st: StResolvida;
  /** Linha da planilha em uso (escolhida ou única). */
  candidato: CandidatoAnalise | null;
  segmento: string | null;
  cest: string | null;
  finalidade: Finalidade;
  /** MVA em fração, só na revenda com ST e uma MVA definida. */
  mva: number | null;
  /** Texto da coluna MVA ("56,94%", "-", "confirmar com a contabilidade"). */
  mvaTexto: string;
  cfop: string | null;
  /** Motivo principal, curto. */
  motivo: string;
  /** Todos os motivos e pendências, para o detalhe. */
  detalhes: string[];
  /** Informação da TIPI (não é erro). */
  observacoesTipi: string[];
  /** A pessoa precisa decidir algo (ST, MVA ou CFOP em aberto). */
  precisaDeMim: boolean;
  /** Veio de uma decisão lembrada. */
  lembrado: boolean;
  /** CFOP (e MVA) informados pela pessoa na opção "Outro". */
  manual?: boolean;
}

const fmtPct = (v: number) =>
  `${(Math.round(v * 10000) / 100).toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%`;

const mesmoCandidato = (c: CandidatoAnalise, e: EscolhaST) =>
  e.tipo === 'candidato' &&
  c.segmento === e.segmento &&
  c.linhaPlanilha === e.linhaPlanilha;

const mesmaLinhaApendice = (c: CandidatoAnalise, e: EscolhaST) =>
  e.tipo === 'apendice-xiv' && c.lubrificante === e.lubrificante;

/** A decisão ainda serve para esta análise? (mesmo NCM e, se for linha, ela ainda existe). */
export function decisaoAplicavel(
  a: AnaliseItem,
  d: Pick<DecisaoLembrada, 'ncm' | 'escolha'>,
): boolean {
  if (d.ncm !== a.ncm) return false;
  if (d.escolha?.tipo === 'candidato')
    return a.candidatos.some((c) => mesmoCandidato(c, d.escolha!));
  if (d.escolha?.tipo === 'apendice-xiv')
    return (a.apendiceXIV ?? []).some((c) => mesmaLinhaApendice(c, d.escolha!));
  return true;
}

/**
 * Motivo de quem escolheu "Sim" no Apêndice XIV: "Apêndice XIV, derivado de
 * petróleo, MVA 106,67% (interestadual)", com a ressalva da contabilidade.
 */
export function motivoApendiceXIV(c: CandidatoAnalise): string {
  const tipo = c.lubrificante ? ROTULO_LUBRIFICANTE[c.lubrificante] : '';
  const valor = c.mvas[0]?.valor ?? null;
  const mva = valor === null ? 'MVA a confirmar' : `MVA ${fmtPct(valor)}`;
  return `Apêndice XIV, ${tipo}, ${mva} (${c.colunaApendice ?? '-'}). ${RESSALVA_APENDICE_XIV}`;
}

/** Mensagens da análise que são da TIPI: viram observação, não pendência. */
const RE_TIPI = /TIPI/;

export function resolverItem(
  a: AnaliseItem,
  ufEmitente: string,
  decisao: Decisao,
  lembrado = false,
): ItemResolvido {
  const uf = ufEmitente.trim().toUpperCase();
  const finalidade = decisao.finalidade;
  const pendencias = a.pendencias.filter((p) => !RE_TIPI.test(p));
  const observacoesTipi: string[] = [];
  if (a.tipi.existe === false) observacoesTipi.push('NCM não existe na TIPI');
  if (a.tipi.aviso)
    observacoesTipi.push('IPI diferente da TIPI: conferir exceções');

  let st: StResolvida;
  let candidato: CandidatoAnalise | null = null;
  let motivo: string;
  const escolha = decisao.escolha;
  const escolhido =
    escolha?.tipo === 'candidato'
      ? (a.candidatos.find((c) => mesmoCandidato(c, escolha)) ?? null)
      : escolha?.tipo === 'apendice-xiv'
        ? ((a.apendiceXIV ?? []).find((c) => mesmaLinhaApendice(c, escolha)) ??
          null)
        : null;

  if (escolha?.tipo === 'manual') {
    // CFOP do grupo x.400 é entrada com ST; os outros, sem ST.
    const comST = escolha.cfop[1] === '4';
    return {
      nItem: a.nItem,
      ncm: a.ncm,
      st: comST ? 'sim' : 'nao',
      candidato: null,
      segmento: null,
      cest: null,
      finalidade,
      mva: escolha.mva,
      mvaTexto: escolha.mva === null ? '-' : fmtPct(escolha.mva),
      cfop: escolha.cfop,
      motivo: `CFOP manual: ${escolha.motivo}${decisao.motivo ? ` (${decisao.motivo})` : ''}`,
      detalhes: [...new Set([...a.motivos, ...pendencias])],
      observacoesTipi,
      precisaDeMim: false,
      lembrado,
      manual: true,
    };
  }

  if (escolha?.tipo === 'sem-st') {
    st = 'nao';
    motivo = decisao.motivo
      ? `marcado "sem ST": ${decisao.motivo}`
      : 'marcado "sem ST"';
  } else if (escolhido) {
    st = 'sim';
    candidato = escolhido;
    motivo =
      escolha?.tipo === 'apendice-xiv'
        ? `${motivoApendiceXIV(escolhido)}${decisao.motivo ? ` (${decisao.motivo})` : ''}`
        : `linha escolhida: ${escolhido.segmento}, CEST ${escolhido.cest}${decisao.motivo ? ` (${decisao.motivo})` : ''}`;
  } else if (a.stEmpresa === 'nao') {
    st = 'nao';
    const sigla = siglaUf(a.ufEmpresa);
    motivo = `NCM fora da planilha de ST ${sigla ? deUf(sigla) : 'da UF da empresa'}`;
  } else if (a.candidatos.length === 1 && a.cfopSugerido !== null) {
    // Só um candidato e a ST decidida (a dúvida, se houver, é só da MVA).
    st = 'sim';
    candidato = a.candidatos[0];
    motivo = `${candidato.segmento}, CEST ${candidato.cest}`;
  } else {
    st = 'confirmar';
    motivo =
      a.candidatos.length > 1
        ? (pendencias.find((p) => p.startsWith('CEST da nota')) ??
          `${a.candidatos.length} linhas da planilha servem: escolher uma`)
        : a.apendiceXIV
          ? MOTIVO_APENDICE_XIV
          : a.semCestComRetencao
            ? (a.pendencias.find((p) =>
                p.startsWith('O fornecedor reteve ST'),
              ) ?? 'sem CEST na nota: confirmar o segmento')
            : a.semEvidencia
              ? `sem CEST e sem ST retida na nota: confirmar se é de ${a.candidatos[0]?.segmento ?? 'segmento da planilha'}${a.sugestaoSemST ? ' (sugestão: Sem ST)' : ''}`
              : (pendencias.find((p) => p.startsWith('CEST da nota')) ??
                pendencias[0] ??
                'conferir a linha da planilha');
  }

  // MVA: só da linha em uso, e só na revenda.
  let mva: number | null = null;
  let mvaTexto = '-';
  let mvaPendente = false;
  if (st === 'sim' && candidato) {
    if (finalidade === FINALIDADE_DEVOLUCAO) {
      // Devolução de cliente: sem MVA, e nada a confirmar.
    } else if (finalidade !== 'revenda') {
      mvaTexto = 'confirmar com a contabilidade';
      if (finalidade === 'industrializacao' && uf && uf !== a.ufEmpresa)
        motivo = `${motivo}. ${MOTIVO_INDUSTRIALIZACAO}`;
    } else if (candidato.lubrificante) {
      // Apêndice XIV: a coluna já foi escolhida pela análise (interna ou
      // interestadual, e a alíquota quando dividida).
      mva = candidato.mvas[0]?.valor ?? null;
      if (mva === null) {
        mvaTexto = `confirmar (${candidato.colunaApendice ?? 'coluna sem MVA'})`;
        mvaPendente = true;
      } else mvaTexto = fmtPct(mva);
    } else if (a.colunaMva === null) {
      mvaTexto = 'confirmar (alíquota da nota não é 4, 7 ou 12)';
      mvaPendente = true;
    } else {
      const valores = candidato.mvas.filter((m) => m.valor !== null);
      const original = candidato.mvas[0]?.original ?? null;
      if (valores.length === 1 && candidato.mvas.length === 1) {
        mva = valores[0].valor;
        mvaTexto = fmtPct(mva!);
      } else if (candidato.mvas.length === 1 && original !== null) {
        // Só a MVA original na planilha: o app não calcula a ajustada.
        mvaTexto = `confirmar: MVA original ${fmtPct(original)} (confirme a MVA ajustada com a sua contabilidade)`;
        mvaPendente = true;
      } else if (candidato.mvas.length > 1) {
        mvaTexto = `confirmar: ${candidato.mvas
          .map((m) => `${m.rotulo} ${m.valor === null ? '-' : fmtPct(m.valor)}`)
          .join('; ')}`;
        mvaPendente = true;
      } else {
        mvaTexto = `confirmar (linha sem MVA na coluna ${a.colunaMva === 'interna' ? 'da operação interna' : `${a.colunaMva}%`})`;
        mvaPendente = true;
      }
    }
  }

  const cfop =
    st === 'confirmar' || !uf || !a.ufEmpresa
      ? null
      : cfopEntrada(finalidade, uf === a.ufEmpresa, st === 'sim');

  return {
    nItem: a.nItem,
    ncm: a.ncm,
    st,
    candidato,
    segmento: candidato?.segmento ?? a.segmento,
    cest: candidato?.cest || null,
    finalidade,
    mva,
    mvaTexto,
    cfop,
    motivo,
    detalhes: [...new Set([...a.motivos, ...pendencias])],
    observacoesTipi,
    precisaDeMim: st === 'confirmar' || cfop === null || mvaPendente,
    lembrado,
  };
}

/** Valida o arquivo de decisões lembradas; o que não serve fica de fora. */
export function lerDecisoes(v: unknown): Record<string, DecisaoLembrada> {
  const r: Record<string, DecisaoLembrada> = {};
  if (typeof v !== 'object' || v === null) return r;
  const lista = (v as { decisoes?: unknown }).decisoes;
  if (typeof lista !== 'object' || lista === null) return r;
  for (const [chave, d] of Object.entries(lista)) {
    if (decisaoValida(d) && chave === chaveDecisao(d.raizCnpj, d.cProd))
      r[chave] = d;
  }
  return r;
}

/** Decisão bem formada e de finalidade lembrável (a devolução fica de fora). */
export function decisaoValida(d: unknown): d is DecisaoLembrada {
  if (typeof d !== 'object' || d === null) return false;
  const x = d as Partial<DecisaoLembrada>;
  const texto = (s: unknown) => typeof s === 'string';
  const e = x.escolha as
    | {
        tipo?: string;
        segmento?: unknown;
        cest?: unknown;
        linhaPlanilha?: unknown;
        cfop?: unknown;
        mva?: unknown;
        motivo?: unknown;
      }
    | null
    | undefined;
  const escolhaOk =
    e === null ||
    (typeof e === 'object' &&
      e !== undefined &&
      (e.tipo === 'sem-st' ||
        (e.tipo === 'manual' &&
          cfopManualValido(e.cfop) &&
          texto(e.motivo) &&
          (e.motivo as string).trim() !== '' &&
          (e.mva === null ||
            (typeof e.mva === 'number' && Number.isFinite(e.mva)))) ||
        (e.tipo === 'apendice-xiv' &&
          ((e as { lubrificante?: unknown }).lubrificante === 'derivado' ||
            (e as { lubrificante?: unknown }).lubrificante ===
              'nao-derivado')) ||
        (e.tipo === 'candidato' &&
          texto(e.segmento) &&
          texto(e.cest) &&
          Number.isInteger(e.linhaPlanilha))));
  return (
    escolhaOk &&
    (x.motivo === undefined || texto(x.motivo)) &&
    (x.mvaJogo === undefined || texto(x.mvaJogo)) &&
    FINALIDADES.includes(x.finalidade as Finalidade) &&
    finalidadeLembravel(x.finalidade as Finalidade) &&
    /^\d{8}$/.test(x.raizCnpj ?? '') &&
    texto(x.cProd) &&
    x.cProd!.trim() !== '' &&
    texto(x.fornecedor) &&
    texto(x.xProd) &&
    texto(x.ncm) &&
    texto(x.atualizadaEm)
  );
}

// ---------- CFOP manual ("Outro") ----------

/** CFOP de entrada: 4 dígitos, o primeiro 1 (mesma UF), 2 (outra UF) ou 3 (exterior). */
export function cfopManualValido(v: unknown): v is string {
  return typeof v === 'string' && /^[123]\d{3}$/.test(v);
}

/**
 * Lê os campos da opção "Outro". CFOP com ou sem ponto ("2.102"); MVA em
 * percentual ("56,94", "56,94%"), vazia = sem MVA; motivo obrigatório.
 */
export function lerCfopManual(campos: {
  cfop: string;
  mva: string;
  motivo: string;
}):
  | { ok: true; escolha: Extract<EscolhaST, { tipo: 'manual' }> }
  | { ok: false; campo: 'cfop' | 'mva' | 'motivo'; erro: string } {
  const cfop = campos.cfop.replace(/[.\s]/g, '');
  if (!/^\d{4}$/.test(cfop))
    return { ok: false, campo: 'cfop', erro: 'O CFOP tem 4 dígitos.' };
  if (!cfopManualValido(cfop))
    return {
      ok: false,
      campo: 'cfop',
      erro: 'CFOP de entrada começa com 1, 2 ou 3.',
    };
  const mvaTexto = campos.mva.trim().replace(/%$/, '').trim();
  let mva: number | null = null;
  if (mvaTexto) {
    const decimal = mvaTexto.replace(',', '.');
    if (!/^\d+(\.\d+)?$/.test(decimal))
      return {
        ok: false,
        campo: 'mva',
        erro: 'MVA em percentual, como 56,94 (ou deixe vazio).',
      };
    mva = Math.round(Number(decimal) * 100) / 10000;
  }
  const motivo = campos.motivo.trim();
  if (!motivo)
    return {
      ok: false,
      campo: 'motivo',
      erro: 'Diga o motivo do CFOP manual.',
    };
  return { ok: true, escolha: { tipo: 'manual', cfop, mva, motivo } };
}

// ---------- Aplicar: o que vai para as anotações ----------

/** Anotações por coluna e nItem (src/nfe/tipos.ts). */
type Anotacoes = Map<string, Map<string, string>>;

export interface Gravacao {
  coluna: string;
  nItem: string;
  valor: string;
  /** Texto que já estava na célula (vazio: nenhum). */
  atual: string;
}

export interface PlanoAplicar {
  /** Células que mudam (as já iguais ficam de fora). */
  gravacoes: Gravacao[];
  /** Itens sem CFOP definido (precisam de decisão): não gravam nada. */
  semCfop: string[];
}

/** Texto da MVA para a anotação: "56,94%". */
export const textoMva = (v: number) => fmtPct(v);

export function planoAplicar(
  itens: ItemResolvido[],
  anotacoes: Anotacoes,
  colunaCfop: string,
  colunaMva: string | null,
): PlanoAplicar {
  const gravacoes: Gravacao[] = [];
  const semCfop: string[] = [];
  const gravar = (coluna: string, nItem: string, valor: string) => {
    const atual = anotacoes.get(coluna)?.get(nItem) ?? '';
    if (atual.trim() !== valor) gravacoes.push({ coluna, nItem, valor, atual });
  };
  for (const i of itens) {
    if (i.cfop === null) {
      semCfop.push(i.nItem);
      continue;
    }
    gravar(colunaCfop, i.nItem, i.cfop);
    if (colunaMva && i.mva !== null)
      gravar(colunaMva, i.nItem, textoMva(i.mva));
  }
  return { gravacoes, semCfop };
}

/** Grava o plano; sem `substituir`, célula já preenchida fica como estava. Devolve quantas mudaram. */
export function executarPlano(
  plano: PlanoAplicar,
  anotacoes: Anotacoes,
  substituir: boolean,
): number {
  let n = 0;
  for (const g of plano.gravacoes) {
    if (g.atual.trim() && !substituir) continue;
    let daColuna = anotacoes.get(g.coluna);
    if (!daColuna) anotacoes.set(g.coluna, (daColuna = new Map()));
    daColuna.set(g.nItem, g.valor);
    n++;
  }
  return n;
}
