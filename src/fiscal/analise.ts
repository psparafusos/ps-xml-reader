// Análise fiscal por item da nota de entrada, na UF da empresa (a que a
// pessoa informou nas Configurações, seção Empresa). Lógica pura: recebe o
// item, a UF do fornecedor, a UF da empresa e as bases já carregadas
// (planilha de ST da UF da empresa e TIPI) e diz se há ST, qual MVA e qual
// CFOP de entrada usar, com o porquê. Quando a planilha não basta para
// decidir, o resultado é "confirmar": a máquina lista o que achou e uma
// pessoa escolhe.
//
// Regras:
// - Quem decide a ST é a planilha da UF da empresa. Busca: pelo NCM nas
//   linhas que têm NCM; pelo CEST da nota nas linhas sem NCM (abas sem a
//   coluna, ou a planilha inteira, como a de SP). NCM fora da planilha e
//   nenhuma linha do CEST = sem ST. Planilha sem nenhuma coluna de NCM e
//   nota sem CEST: "confirmar" (não dá para procurar). NCM e CEST da nota
//   apontando para linhas diferentes: "confirmar" com as duas.
// - O NCM na planilha não basta para o "Sim" (roteiro da contabilidade, 11/2026):
//   o NCM bate com a linha, a descrição da linha descreve o produto, o
//   produto é do segmento da aba e, prova dos nove, o CEST da nota. O "Sim"
//   automático pede uma linha candidata e o CEST do item igual ao da linha
//   (ver fiscal/evidencias.ts). Sem CEST: "confirmar", com a sugestão
//   "Sem ST" quando a nota veio com tributação sem ST. Sem CEST e com ST
//   retida também é "confirmar": o CEST é obrigatório na nota de produto
//   listado nos anexos, mesmo sem ST (Convênio ICMS 142/2018, cláusula
//   vigésima, I), então a retenção sem CEST já é nota incompleta, e o
//   fornecedor pode ter retido errado. CEST de outra linha ou de outro
//   segmento: "confirmar", dizendo qual segmento o CEST da nota indica.
// - O NCM da planilha vale pelo prefixo (4 dígitos podem bastar).
// - A coluna de MVA é a alíquota de ICMS que veio na nota. Fornecedor do
//   Simples Nacional (CSOSN): a coluna da alíquota interestadual esperada
//   (fiscal/aliquotaInterestadual.ts: 7 ou 12% pelos estados, 4% se
//   importado), a mesma dos outros fornecedores. Regra da contabilidade da
//   loja (28/11/2026), que vale até ela responder; o item pede para
//   confirmar com a contabilidade.
// - Planilha que só traz a MVA original (sem as colunas de 4, 7 e 12%): o
//   app não calcula a MVA ajustada da operação interestadual, porque o
//   Convênio ICMS 142/18 não traz a fórmula. Mostra a original e pede para
//   confirmar com a contabilidade.
// - Alíquota de ICMS da nota diferente da esperada para a origem e os
//   estados: aviso no item (avisoAliquota); não muda ST, MVA nem CFOP.
// - Origem (orig): 1, 2, 3 e 8 = importado (4%); 0, 4, 5, 6 e 7 = nacional.
// - Com ST: CFOP 1403 (fornecedor da UF da empresa) ou 2403 (de fora),
//   mesmo sem retenção pelo fornecedor (padrão; confirme com a
//   contabilidade). Sem ST: 1102 ou 2102.
// - Autopeças: vale a MVA-ST 1 (regra geral). A MVA-ST 2 (índice de
//   fidelização) é só para venda com fidelização a montadora. O motor lê a
//   MVA-ST 2 (mvaAlternativa); a tela só oferece a troca quando a empresa
//   disse que vende com índice de fidelização (src/previaST.ts).
// - A alíquota interna varia por produto: vem sempre da linha da planilha,
//   com o fundo de pobreza do jeito que a planilha escreve (FECOEP, FCP...).
// - Estados com protocolo/convênio com a UF da empresa: a nota deveria
//   trazer o ST retido. É só observação; não muda a ST nem o CFOP.
// - Lubrificantes (Apêndice XIV do Ato COTEPE/ICMS 61/19): NCM que começa
//   em 2710 ou 3403 e não está na planilha de ST fica "confirmar" se
//   o Apêndice XIV foi carregado. A pessoa diz se é lubrificante e se é
//   derivado ou não derivado de petróleo (apendiceXIV traz as duas opções).
//   A MVA vem da coluna: fornecedor da UF da empresa = Internas; de fora =
//   Interestaduais e, quando a coluna é dividida (não derivados), a da
//   alíquota de ICMS da nota (7 ou 12; 4 se importado). Sem o apêndice
//   carregado, segue a regra geral (sem ST).

import type { Item } from '../nfe/tipos';
import type {
  GrupoLubrificante,
  TabelaCombustiveis,
  TipoLubrificante,
} from './combustiveis';
import { jogosAutopecas, MOTIVO_APENDICE_XIV } from './entrada';

export { MOTIVO_APENDICE_XIV };
import {
  buscarST,
  linhasDoCest,
  outrasLinhasDoComeco,
  separarFundo,
  type AliquotaInterna,
  type AliquotaMva,
  type CandidatoST,
  type LinhaST,
  type OutrasLinhasNcm,
  type ProtocoloST,
  type TabelaST,
} from './st';
import { consultarTipi, type AliquotaIpi, type TabelaTipi } from './tipi';
import { deUf, emUf, siglaUf } from './uf';
import {
  aliquotaInterestadualEsperada,
  avisoAliquotaIcms,
  type AliquotaEsperada,
} from './aliquotaInterestadual';
import {
  evidenciasDaNota,
  type EvidenciasNota,
  type LinhaDoCest,
} from './evidencias';

/** Campos do item que a análise usa. Texto como no XML; vazio = ausente. */
export interface ItemFiscal {
  nItem?: string;
  xProd?: string;
  NCM: string;
  CEST?: string;
  orig?: string;
  /** CST do ICMS ou CSOSN. */
  CST?: string;
  CSOSN?: string;
  pICMS?: string;
  /** ICMS-ST retido pelo fornecedor: base e valor (vBCST e vICMSST). */
  vBCST?: string;
  vST?: string;
  /** ICMS-ST retido antes (CST 60, CSOSN 500): base e valor. */
  vBCSTRet?: string;
  vICMSSTRet?: string;
  /** CFOP que o fornecedor usou na saída. */
  CFOP?: string;
  cstIPI?: string;
  pIPI?: string;
}

export interface BaseAnalise {
  st: TabelaST | LinhaST[];
  /** Sem TIPI, a parte de IPI fica em branco (existe = null). */
  tipi?: TabelaTipi | null;
  /**
   * Segmentos (nome da aba, como "Autopecas") que a importação da planilha
   * de ST leu com problemas. Vem do st-leitura.json (fiscal/base.ts,
   * lerSegmentosIncompletos). Ausente = nenhum.
   */
  segmentosIncompletos?: string[];
  /** Apêndice XIV (lubrificantes); ausente ou null = não carregado. */
  combustiveis?: TabelaCombustiveis | null;
}

/**
 * Pendência do item com uma linha candidata, sem CEST e com ST retida: a
 * retenção sozinha não decide o "Sim".
 */
export const MOTIVO_SEM_CEST_COM_RETENCAO =
  'O fornecedor reteve ST, mas não informou o CEST, que é obrigatório para produto desta lista (Convênio ICMS 142/2018, cláusula vigésima, I). Confirme se o produto é deste segmento.';

/** Segmento das opções do Apêndice XIV (vai na escolha e na prévia). */
export const SEGMENTO_APENDICE_XIV = 'Apêndice XIV';
/** Prefixos de NCM de óleos e preparações lubrificantes. */
const PREFIXOS_LUBRIFICANTE = ['2710', '3403'];

export type StEmpresa = 'sim' | 'nao' | 'confirmar';
export type TipoOrigem = 'importado' | 'nacional';

export interface MvaJogo {
  /** Rótulo do jogo na planilha ("MVA-ST", "MVA-ST 1", "MVA Estado não signatário"). */
  rotulo: string;
  /** MVA em fração na coluna da alíquota da nota; null se a coluna não é conhecida ou a célula está vazia. */
  valor: number | null;
  /**
   * A planilha só traz a MVA original deste jogo, e a coluna é
   * interestadual: o valor original (fração), para mostrar ao lado do
   * "confirmar". Ausente nos outros casos.
   */
  original?: number | null;
}

export interface AliquotaInternaItem {
  /** Texto da coluna "Alíquota interna" da linha, como na planilha. */
  texto: string;
  /** ICMS interno em percentual (19 em "19% + 1% (FECOEP)"); null se não deu para separar. */
  aliquota: number | null;
  /** Fundo de pobreza em percentual; 0 quando a linha não tem; null se não deu para separar. */
  fundo: number | null;
  /** Nome do fundo como a planilha escreve ("FECOEP", "FCP"); vazio quando ela não diz. */
  nomeFundo: string;
}

export interface ProtocoloItem {
  /** Acordos da linha escolhida ("PT 97/10" com as UFs). */
  acordos: ProtocoloST[];
  /** Acordo que inclui a UF do fornecedor; null quando a UF não está em nenhum. */
  acordo: string | null;
  /** A nota traz ST retido: vST ou vBCST e CST 10, 30, 70 (CSOSN 201, 202, 203). */
  stRetidoNaNota: boolean;
}

export interface CandidatoAnalise {
  segmento: string;
  segmentoOficial: string;
  cest: string;
  /** NCM como está na planilha (prefixo, 4 a 8 dígitos). */
  ncmPlanilha: string;
  descricao: string;
  /** Quantos dígitos do NCM bateram. */
  digitos: number;
  /** CEST da nota igual ao da linha; null quando a nota não tem CEST. */
  cestConfere: boolean | null;
  /** Todos os jogos de MVA da linha, na coluna da alíquota da nota. */
  mvas: MvaJogo[];
  /**
   * Os mesmos jogos na coluna da alíquota interestadual esperada (para
   * comparar com a MVA que o fornecedor reteve); null quando não há coluna
   * esperada (operação interna ou origem desconhecida). Ausente nas análises
   * de antes deste campo.
   */
  mvasEsperada?: MvaJogo[] | null;
  linhaPlanilha: number;
  /** Alíquota interna da linha; null quando a linha não tem a coluna. */
  aliquotaInterna: AliquotaInternaItem | null;
  /** Acordos com a UF da planilha; null quando a aba não tem as colunas de estados. */
  protocolos: ProtocoloST[] | null;
  /** O segmento foi lido com problemas na importação. */
  segmentoIncompleto: boolean;
  /** Opção do Apêndice XIV: derivado ou não derivado de petróleo. */
  lubrificante?: TipoLubrificante;
  /** Coluna do Apêndice XIV de onde veio a MVA ("interna", "interestadual 7%"). */
  colunaApendice?: string;
}

export interface AnaliseTipi {
  /** null quando a base da TIPI não foi carregada. */
  existe: boolean | null;
  descricao: string | null;
  descricaoCompleta: string | null;
  aliquotaTipi: AliquotaIpi | null;
  /** pIPI da nota em percentual; null quando a nota não traz. */
  aliquotaNota: number | null;
  /** true quando a nota bate com a TIPI; null quando não há o que comparar. */
  confere: boolean | null;
  /** Texto da diferença, quando há. É informação, não erro. */
  aviso: string | null;
}

export interface AnaliseItem {
  nItem: string;
  ncm: string;
  /** UF da empresa usada na análise (decide o 1 ou o 2 do CFOP). */
  ufEmpresa: string;
  stEmpresa: StEmpresa;
  candidatos: CandidatoAnalise[];
  /** Segmento da planilha, quando todos os candidatos são do mesmo. */
  segmento: string | null;
  /** CEST da linha escolhida (só com um candidato). */
  cest: string | null;
  cestNota: string | null;
  origem: { codigo: string; tipo: TipoOrigem | null };
  /**
   * Coluna de MVA = alíquota de ICMS da nota, quando é 4, 7 ou 12. No
   * fornecedor do Simples Nacional (CSOSN), a da alíquota interestadual
   * esperada (colunaMvaOrigem "simples").
   */
  colunaMva: AliquotaMva | null;
  /** De onde veio a coluna de MVA; ausente nas análises de antes deste campo. */
  colunaMvaOrigem?: 'nota' | 'simples' | null;
  /**
   * Texto da origem da coluna quando ela não veio da nota (MOTIVO_MVA_SIMPLES).
   * null: veio da nota (ou não há).
   */
  textoColunaMva?: string | null;
  /** Alíquota interestadual esperada (origem e estados); null: não dá para saber. */
  aliquotaEsperada?: AliquotaEsperada | null;
  /** "Alíquota de ICMS diferente da esperada: ..."; null quando bate ou não se aplica. */
  avisoAliquota?: string | null;
  /** MVA em fração, só quando há uma linha e um jogo de MVA (ou o padrão de Autopeças). */
  mva: number | null;
  /** Rótulo do jogo de onde veio a mva ("MVA-ST", "MVA-ST 1"). */
  mvaRotulo: string | null;
  /** MVA-ST 2 de Autopeças (índice de fidelização); a padrão é a MVA-ST 1. */
  mvaAlternativa: MvaJogo | null;
  /** Alíquota interna da linha escolhida (só com um candidato). */
  aliquotaInterna: AliquotaInternaItem | null;
  /** Acordos com a UF da empresa e a UF do fornecedor (só com um candidato, fornecedor de fora). */
  protocolo: ProtocoloItem | null;
  /** CFOP de entrada para revenda; null quando depende de confirmação. */
  cfopSugerido: string | null;
  motivos: string[];
  pendencias: string[];
  /** Informação para quem confere; não muda a análise. */
  observacoes: string[];
  tipi: AnaliseTipi;
  /**
   * Linhas do Apêndice XIV para a pessoa escolher, no formato de candidato
   * (segmento "Apêndice XIV", MVA na coluna da nota). Só quando o NCM pode
   * ser lubrificante e o apêndice foi carregado; senão, null.
   */
  apendiceXIV: CandidatoAnalise[] | null;
  /**
   * Outras linhas da planilha com o mesmo começo do NCM (4 dígitos), mas
   * para NCMs diferentes do item. Só com candidatos; senão null. Ausente em
   * análises gravadas antes deste campo.
   */
  outrasLinhas?: OutrasLinhasNcm | null;
  /**
   * O que a nota diz sobre o item (CEST, ST retida, tributação), para o
   * quadro de confirmação. Ausente em análises de antes deste campo.
   */
  evidencias?: EvidenciasNota;
  /**
   * Uma linha candidata e nenhuma evidência na nota (sem CEST e sem ST
   * retida): "confirmar" por isso. Ausente = false.
   */
  semEvidencia?: boolean;
  /**
   * Sugestão de "Sem ST" do motor: linha candidata sem evidência, nota sem
   * CEST e tributação sem ST. Ausente = false.
   */
  sugestaoSemST?: boolean;
  /**
   * Uma linha candidata, nota sem CEST e ST retida pelo fornecedor:
   * "confirmar" por isso (MOTIVO_SEM_CEST_COM_RETENCAO). Ausente = false.
   */
  semCestComRetencao?: boolean;
}

const ORIGEM_IMPORTADO = new Set(['1', '2', '3', '8']);
const ORIGEM_NACIONAL = new Set(['0', '4', '5', '6', '7']);
const COLUNAS_INTERESTADUAIS: AliquotaMva[] = ['4', '7', '12'];
/** CFOPs de saída com ST (retenção ou ST já recolhida). */
const CFOP_SAIDA_ST = new Set([
  '5401',
  '5402',
  '5403',
  '5405',
  '6401',
  '6402',
  '6403',
  '6404',
]);
/** CST e CSOSN que indicam ST no item. */
const CST_COM_ST = new Set([
  '10',
  '30',
  '60',
  '70',
  '201',
  '202',
  '203',
  '500',
]);
/** CST e CSOSN com o ST retido pelo fornecedor. */
const CST_ST_RETIDO = new Set(['10', '30', '70', '201', '202', '203']);
/**
 * Descrição que restringe o NCM: com prefixo curto, só parte dos produtos do
 * NCM entra na linha.
 */
const RE_RESTRICAO =
  /\b(exceto|exclusivamente|somente|apenas|destinad[oa]s?|pr[óo]prios? para|para uso|de uso|utilizad[oa]s?|do tipo|para ve[íi]culos|automotiv|em embalage|acondicionad|de capacidade|com capacidade|inferior|superior|n[ãa]o superior|at[ée] \d)/i;

/** Simples Nacional: a coluna da alíquota interestadual, a confirmar. */
export const MOTIVO_MVA_SIMPLES =
  'Fornecedor do Simples Nacional: coluna da alíquota interestadual. Confirme com a sua contabilidade.';

/** A planilha só traz a MVA original e a operação é interestadual. */
export const MOTIVO_SO_MVA_ORIGINAL =
  'a planilha só traz a MVA original; o app não calcula a MVA ajustada da operação interestadual (o Convênio ICMS 142/18 não traz a fórmula): confirme com a sua contabilidade';

export function analisarItem(
  item: ItemFiscal,
  ufEmitente: string,
  base: BaseAnalise,
  /** UF da empresa (Configurações, seção Empresa): a da planilha de ST. */
  ufEmpresa: string,
): AnaliseItem {
  const motivos: string[] = [];
  const pendencias: string[] = [];
  const observacoes: string[] = [];
  const ncm = item.NCM.replace(/\D/g, '');
  const cestNota = formatarCest(item.CEST);
  const uf = ufEmitente.trim().toUpperCase();
  const empresa = ufEmpresa.trim().toUpperCase();
  const siglaEmpresa = siglaUf(empresa);
  /** "de São Paulo" (ou "da UF da empresa", se a sigla não for conhecida). */
  const daUf = siglaEmpresa ? deUf(siglaEmpresa) : 'da UF da empresa';
  const naUf = siglaEmpresa ? emUf(siglaEmpresa) : 'na UF da empresa';
  const mesmaUf = uf !== '' && uf === empresa;
  const origem = lerOrigem(item.orig, pendencias);
  const aliquota = numero(item.pICMS);
  const aliquotaEsperada = aliquotaInterestadualEsperada(
    uf,
    empresa,
    item.orig,
  );
  const avisoAliquota = avisoAliquotaIcms(item, aliquotaEsperada);
  const colunaEsperada: AliquotaMva | null =
    aliquotaEsperada?.operacao === 'interestadual'
      ? (String(aliquotaEsperada.aliquota) as AliquotaMva)
      : null;
  // Simples Nacional (o item tem CSOSN): a coluna da alíquota interestadual
  // esperada, pela origem e pelos estados, como nos outros fornecedores
  // (regra da contabilidade da loja). Na operação interna ou com a alíquota
  // esperada desconhecida, vale a regra de todos: a alíquota da nota.
  const simples = !!item.CSOSN?.trim() && colunaEsperada !== null;
  const daNota = colunaDaAliquota(aliquota);
  const colunaMva: AliquotaMva | null = simples ? colunaEsperada : daNota;
  const colunaMvaOrigem: AnaliseItem['colunaMvaOrigem'] = simples
    ? 'simples'
    : daNota
      ? 'nota'
      : null;
  const textoColunaMva = simples ? MOTIVO_MVA_SIMPLES : null;
  const tipi = analisarTipi(ncm, item, base.tipi ?? null);
  const doCest: LinhaDoCest[] =
    cestNota === null
      ? []
      : linhasDoCest(base.st, cestNota).map((l) => ({
          segmento: l.segmento,
          cest: l.cest,
          linhaPlanilha: l.linhaPlanilha,
          descricao: l.descricao,
        }));
  const evidencias = evidenciasDaNota(item, cestNota, doCest);

  if (!uf) pendencias.push('UF do fornecedor ausente: CFOP não sugerido');
  if (tipi.existe === false) pendencias.push('NCM não existe na TIPI');
  if (tipi.aviso) pendencias.push(tipi.aviso);

  const resultado = (
    stEmpresa: StEmpresa,
    candidatos: CandidatoAnalise[],
    extra: Partial<AnaliseItem> = {},
  ): AnaliseItem => ({
    nItem: item.nItem ?? '',
    ncm,
    ufEmpresa: empresa,
    stEmpresa,
    candidatos,
    segmento: null,
    cest: null,
    cestNota,
    origem,
    colunaMva,
    colunaMvaOrigem,
    textoColunaMva,
    aliquotaEsperada,
    avisoAliquota,
    mva: null,
    mvaRotulo: null,
    mvaAlternativa: null,
    aliquotaInterna: null,
    protocolo: null,
    cfopSugerido: null,
    motivos,
    pendencias,
    observacoes,
    tipi,
    apendiceXIV: null,
    evidencias,
    ...extra,
  });

  if (ncm.length !== 8) {
    pendencias.push(`NCM "${item.NCM}" não tem 8 dígitos`);
    return resultado('confirmar', []);
  }

  const busca = buscarST(base.st, ncm, cestNota ?? undefined);
  const incompletos = new Set(
    (base.segmentosIncompletos ?? []).map(chaveSegmento),
  );
  const paraCandidato = (c: CandidatoST) =>
    candidato(c, colunaMva, colunaEsperada, incompletos);
  const candidatos = busca.candidatos.map(paraCandidato);
  const indicioST = indicioDeST(item);
  const linhasST = Array.isArray(base.st) ? base.st : base.st.linhas;
  const temLinhaComNcm = linhasST.some((l) => l.ncm !== '');
  const segmentosSemNcm = [
    ...new Set(linhasST.filter((l) => l.ncm === '').map((l) => l.segmento)),
  ];
  // Linhas do CEST da nota: as que só têm CEST (aba sem NCM) entram como
  // candidatas quando o NCM não achou nada; com o NCM apontando para outra
  // linha, entram todas, para a pessoa escolher entre as duas.
  const doCestLinhas = cestNota === null ? [] : linhasDoCest(base.st, cestNota);
  let peloCest = false;
  let divergencia = false;
  if (doCestLinhas.length > 0) {
    if (candidatos.length === 0) {
      const soCest = doCestLinhas.filter((l) => l.ncm === '');
      if (soCest.length > 0) {
        peloCest = true;
        candidatos.push(
          ...soCest.map((l) =>
            paraCandidato({ linha: l, digitos: 0, cestConfere: true }),
          ),
        );
      }
    } else if (!candidatos.some((c) => c.cestConfere)) {
      divergencia = true;
      const ja = new Set(
        candidatos.map((c) => `${c.segmento}:${c.linhaPlanilha}`),
      );
      for (const l of doCestLinhas)
        if (!ja.has(`${l.segmento}:${l.linhaPlanilha}`))
          candidatos.push(
            paraCandidato({ linha: l, digitos: 0, cestConfere: true }),
          );
    }
  }

  const apendice = base.combustiveis ?? null;
  if (
    candidatos.length === 0 &&
    apendice &&
    PREFIXOS_LUBRIFICANTE.some((p) => ncm.startsWith(p))
  ) {
    motivos.push(MOTIVO_APENDICE_XIV);
    if (indicioST) motivos.push(`fornecedor tratou como ST (${indicioST})`);
    const coluna = colunaApendiceXIV(
      mesmaUf,
      origem.tipo === 'importado',
      aliquota,
    );
    return resultado('confirmar', [], {
      apendiceXIV: [
        candidatoApendice('derivado', apendice, coluna),
        candidatoApendice('nao-derivado', apendice, coluna),
      ],
    });
  }

  if (candidatos.length === 0 && cestNota === null && !temLinhaComNcm) {
    // A planilha não tem coluna de NCM (a de SP, por exemplo): sem o CEST
    // na nota, não há como procurar.
    pendencias.push(
      `a planilha de ST ${daUf} não tem coluna de NCM e a nota não traz o CEST: não dá para procurar o produto; confirme com a sua contabilidade`,
    );
    return resultado('confirmar', []);
  }

  if (candidatos.length === 0) {
    motivos.push(
      cestNota === null
        ? `NCM fora da planilha de ST ${daUf}: sem ST`
        : `NCM e CEST da nota fora da planilha de ST ${daUf}: sem ST`,
    );
    if (cestNota === null && segmentosSemNcm.length > 0) {
      observacoes.push(
        `${segmentosSemNcm.length === 1 ? 'o segmento' : 'os segmentos'} ${listaE(segmentosSemNcm)} da planilha não ${segmentosSemNcm.length === 1 ? 'tem' : 'têm'} NCM, só CEST, e a nota não traz o CEST: ${segmentosSemNcm.length === 1 ? 'ele não foi conferido' : 'eles não foram conferidos'}`,
      );
    }
    if (indicioST) {
      pendencias.push(
        `fornecedor tratou como ST (${indicioST}), mas o NCM não está na planilha ${daUf}`,
      );
    }
    return resultado('nao', [], {
      cfopSugerido: cfop(uf, empresa, false),
    });
  }

  const outrasLinhas = outrasLinhasDoComeco(base.st, ncm);

  // Dúvidas sobre haver ST (qual linha vale) e sobre a MVA (qual número).
  let duvidaST = false;
  let duvidaMva = false;
  const segmentos = [...new Set(candidatos.map((c) => c.segmento))];

  if (divergencia) {
    duvidaST = true;
    const peloNcm = candidatos.filter((c) => c.digitos > 0);
    const outras = candidatos.filter((c) => c.digitos === 0);
    motivos.push(
      `o NCM e o CEST da nota apontam para linhas diferentes da planilha: pelo NCM, ${peloNcm.map((c) => `${c.segmento} linha ${c.linhaPlanilha}`).join(', ')}; pelo CEST (${cestNota}), ${outras.length ? outras.map((c) => `${c.segmento} linha ${c.linhaPlanilha}`).join(', ') : 'nenhuma outra linha'}. Escolher uma`,
    );
  } else if (candidatos.length > 1) {
    duvidaST = true;
    motivos.push(
      peloCest
        ? `${candidatos.length} linhas da planilha têm o CEST da nota (${cestNota}): escolher uma`
        : `${candidatos.length} linhas da planilha servem para o NCM: escolher uma`,
    );
    const pelaNota = candidatos.filter((c) => c.cestConfere);
    if (!peloCest && pelaNota.length === 1) {
      motivos.push(
        `o CEST da nota (${cestNota}) aponta para a linha ${pelaNota[0].linhaPlanilha} de ${pelaNota[0].segmento}`,
      );
    }
  } else if (peloCest) {
    motivos.push(
      `CEST da nota (${cestNota}) na planilha de ST ${daUf}: ${candidatos[0].segmento} (a linha não tem NCM; achada pelo CEST)`,
    );
  } else {
    motivos.push(
      `NCM na planilha de ST ${daUf}: ${candidatos[0].segmento}, CEST ${candidatos[0].cest}`,
    );
  }

  for (const c of candidatos) {
    if (c.digitos === 0) continue; // achada pelo CEST, não pelo NCM
    if (c.digitos < 8) {
      if (RE_RESTRICAO.test(c.descricao)) {
        duvidaST = true;
        pendencias.push(
          `linha ${c.linhaPlanilha} casa só pelo prefixo ${c.ncmPlanilha} e a descrição restringe: "${c.descricao}"`,
        );
      } else {
        motivos.push(
          `linha ${c.linhaPlanilha} casa pelo prefixo ${c.ncmPlanilha} (${c.digitos} dígitos)`,
        );
      }
    }
    if (c.ncmPlanilha.length >= 6 && c.ncmPlanilha.endsWith('90')) {
      motivos.push(`NCM ${c.ncmPlanilha} da planilha é "outros" (final 90)`);
    }
  }

  // Evidência na nota de que o produto é do segmento (só com uma linha; com
  // várias, a pessoa já escolhe).
  let semEvidencia = false;
  let sugestaoSemST = false;
  let semCestComRetencao = false;
  if (cestNota === null) {
    if (candidatos.length === 1 && evidencias.stRetido) {
      duvidaST = true;
      semCestComRetencao = true;
      pendencias.push(MOTIVO_SEM_CEST_COM_RETENCAO);
    } else if (candidatos.length === 1) {
      duvidaST = true;
      semEvidencia = true;
      sugestaoSemST = evidencias.tributacaoSemST;
      pendencias.push(
        `nota sem CEST e sem ST retida (${evidencias.tributacao}): confirmar se o produto é de ${segmentos[0]}`,
      );
    } else {
      motivos.push(
        `nota sem CEST: avaliado pelo segmento (${segmentos.join(', ')})`,
      );
    }
  } else if (peloCest) {
    // Já explicado acima (achada pelo CEST, a linha não tem NCM).
  } else if (divergencia || !candidatos.some((c) => c.cestConfere)) {
    // Com divergência, as linhas do CEST já entraram como candidatas: a
    // pessoa escolhe entre a do NCM e a do CEST.
    duvidaST = true;
    const segs = [...new Set(doCest.map((l) => l.segmento))];
    const onde = doCest.length
      ? `indica ${segs.length === 1 ? 'o segmento' : 'os segmentos'} ${segs.join(', ')} (${doCest.map((l) => `${l.segmento}, linha ${l.linhaPlanilha}`).join('; ')})`
      : 'não está na planilha';
    pendencias.push(
      `CEST da nota (${cestNota}) não bate com a planilha (${candidatos
        .filter((c) => c.digitos > 0)
        .map((c) => c.cest)
        .join(', ')}); o CEST da nota ${onde}`,
    );
  } else if (candidatos.length === 1) {
    motivos.push(`CEST da nota (${cestNota}) é o da linha`);
  }

  if (colunaMva === null) {
    duvidaMva = true;
    pendencias.push(
      aliquota === null
        ? 'nota sem alíquota de ICMS: coluna de MVA não definida'
        : `alíquota de ICMS da nota (${fmt(aliquota)}%) não é 4, 7 ou 12: coluna de MVA não definida`,
    );
  } else if (textoColunaMva) {
    motivos.push(textoColunaMva);
  } else {
    motivos.push(`coluna de MVA ${colunaMva}% (alíquota de ICMS da nota)`);
  }

  for (const c of candidatos) {
    if (c.segmentoIncompleto) {
      duvidaST = true;
      pendencias.push(`segmento ${c.segmento} lido com problemas`);
    }
  }

  for (const c of candidatos) {
    if (c.mvas.length > 1 && !jogosAutopecas(c)) {
      duvidaMva = true;
      pendencias.push(
        `${c.segmento} tem ${c.mvas.length} jogos de MVA: ${c.mvas.map((m) => `${m.rotulo} = ${fmtMva(m.valor)}`).join('; ')}`,
      );
    }
  }

  if (indicioST) {
    motivos.push(`fornecedor tratou como ST (${indicioST})`);
  } else {
    motivos.push(
      `fornecedor não indicou ST na nota; com ST ${naUf} a entrada é 1403/2403 mesmo assim (confirme com a sua contabilidade)`,
    );
  }

  const unico = candidatos.length === 1 ? candidatos[0] : null;
  let mva: number | null = null;
  let mvaRotulo: string | null = null;
  let mvaAlternativa: MvaJogo | null = null;
  if (unico && !duvidaMva) {
    const autopecas = jogosAutopecas(unico);
    const jogo = autopecas?.padrao ?? unico.mvas[0];
    mva = jogo?.valor ?? null;
    mvaRotulo = jogo?.rotulo ?? null;
    if (autopecas) {
      mvaAlternativa = autopecas.alternativa;
      motivos.push(
        `Autopeças: ${autopecas.padrao.rotulo} (regra geral); ${autopecas.alternativa.rotulo} = ${fmtMva(autopecas.alternativa.valor)} é para venda com índice de fidelização a montadora`,
      );
    }
    if (mva === null && jogo?.original != null) {
      duvidaMva = true;
      pendencias.push(
        `MVA original ${fmtMva(jogo.original)} (${jogo.rotulo}): ${MOTIVO_SO_MVA_ORIGINAL}`,
      );
    } else if (mva === null) {
      duvidaMva = true;
      pendencias.push(
        `linha ${unico.linhaPlanilha} sem MVA na coluna ${textoColuna(colunaMva)}`,
      );
    } else {
      motivos.push(`MVA ${fmtMva(mva)}`);
    }
  }

  let aliquotaInterna: AliquotaInternaItem | null = null;
  let protocolo: ProtocoloItem | null = null;
  if (unico) {
    aliquotaInterna = unico.aliquotaInterna;
    if (aliquotaInterna?.aliquota == null) {
      pendencias.push('alíquota interna: confirmar com a contabilidade');
    } else {
      motivos.push(
        `alíquota interna ${fmt(aliquotaInterna.aliquota)}%${aliquotaInterna.fundo ? ` + ${fmt(aliquotaInterna.fundo)}% ${aliquotaInterna.nomeFundo || 'de fundo de pobreza'}` : ' sem fundo de pobreza'} (${aliquotaInterna.texto})`,
      );
    }
    if (uf && !mesmaUf && unico.protocolos) {
      protocolo = analisarProtocolo(unico.protocolos, uf, item);
      if (protocolo.acordo === null) {
        observacoes.push(`sem protocolo com ${empresa}: a empresa recolhe`);
      } else if (!protocolo.stRetidoNaNota) {
        observacoes.push(
          `fornecedor de estado com protocolo (${uf}, ${protocolo.acordo}): a nota deveria trazer ST retido; confira`,
        );
      }
    }
  }

  return resultado(duvidaST || duvidaMva ? 'confirmar' : 'sim', candidatos, {
    segmento: segmentos.length === 1 ? segmentos[0] : null,
    cest: unico?.cest ?? null,
    mva,
    mvaRotulo,
    mvaAlternativa,
    aliquotaInterna,
    protocolo,
    // Com a ST certa e só a MVA em dúvida, o CFOP já está decidido.
    cfopSugerido: duvidaST ? null : cfop(uf, empresa, true),
    outrasLinhas,
    semEvidencia,
    sugestaoSemST,
    semCestComRetencao,
  });
}

/** Analisa todos os itens de uma nota lida pelo parser. */
export function analisarNota(
  itens: Item[],
  ufEmitente: string,
  base: BaseAnalise,
  ufEmpresa: string,
): AnaliseItem[] {
  return itens.map((i) =>
    analisarItem(itemFiscalDe(i), ufEmitente, base, ufEmpresa),
  );
}

export function itemFiscalDe(i: Item): ItemFiscal {
  return {
    nItem: i.nItem,
    xProd: i.xProd,
    NCM: i.NCM,
    CEST: i.CEST,
    orig: i.orig,
    CST: i.CST,
    CSOSN: i.CSOSN,
    pICMS: i.pICMS,
    vBCST: i.vBCST,
    vST: i.vST,
    vBCSTRet: i.vBCSTRet,
    vICMSSTRet: i.vICMSSTRet,
    CFOP: i.CFOP,
    cstIPI: i.cstIPI,
    pIPI: i.pIPI,
  };
}

function candidato(
  c: CandidatoST,
  coluna: AliquotaMva | null,
  colunaEsperada: AliquotaMva | null,
  incompletos: Set<string>,
): CandidatoAnalise {
  const l = c.linha;
  return {
    segmento: l.segmento,
    segmentoOficial: l.segmentoOficial,
    cest: l.cest,
    ncmPlanilha: l.ncm,
    descricao: l.descricao,
    digitos: c.digitos,
    cestConfere: c.cestConfere,
    mvas: l.jogosMva.map((j) => {
      const valor = coluna === null ? null : j.porAliquota[coluna];
      return j.soOriginal && coluna !== null && coluna !== 'interna'
        ? { rotulo: j.rotulo, valor, original: j.porAliquota.interna }
        : { rotulo: j.rotulo, valor };
    }),
    mvasEsperada:
      colunaEsperada === null
        ? null
        : l.jogosMva.map((j) => ({
            rotulo: j.rotulo,
            valor: j.porAliquota[colunaEsperada],
          })),
    linhaPlanilha: l.linhaPlanilha,
    aliquotaInterna: separarAliquotaInterna(l.aliquotaInterna),
    protocolos: l.protocolos ?? null,
    segmentoIncompleto:
      incompletos.has(chaveSegmento(l.segmento)) ||
      incompletos.has(chaveSegmento(l.segmentoOficial)),
  };
}

/**
 * Coluna do Apêndice XIV para a nota: Internas (fornecedor da UF da empresa) ou
 * Interestaduais. Quando as interestaduais são divididas, vale a alíquota
 * de ICMS da nota (7 ou 12), ou 4 se o produto é importado.
 */
export interface ColunaApendiceXIV {
  operacao: 'interna' | 'interestadual';
  /** Coluna das interestaduais divididas; null quando não deu para saber. */
  aliquota: '4' | '7' | '12' | null;
}

export function colunaApendiceXIV(
  mesmaUf: boolean,
  importado: boolean,
  aliquotaNota: number | null,
): ColunaApendiceXIV {
  if (mesmaUf) return { operacao: 'interna', aliquota: null };
  const aliquota =
    importado || aliquotaNota === 4
      ? '4'
      : aliquotaNota === 7
        ? '7'
        : aliquotaNota === 12
          ? '12'
          : null;
  return { operacao: 'interestadual', aliquota };
}

/** MVA do grupo na coluna e o rótulo dela ("interestadual 7%"). */
export function mvaApendiceXIV(
  g: GrupoLubrificante,
  coluna: ColunaApendiceXIV,
): { valor: number | null; rotulo: string } {
  if (coluna.operacao === 'interna')
    return { valor: g.interna, rotulo: 'interna' };
  if (!g.porAliquota)
    return { valor: g.interestadual, rotulo: 'interestadual' };
  if (coluna.aliquota === null)
    return {
      valor: null,
      rotulo: 'interestadual (alíquota da nota não é 4, 7 ou 12)',
    };
  return {
    valor: g.porAliquota[coluna.aliquota],
    rotulo:
      coluna.aliquota === '4'
        ? 'importação 4%'
        : `interestadual ${coluna.aliquota}%`,
  };
}

/** Opção do Apêndice XIV (derivado ou não) no formato de candidato da planilha. */
export function candidatoApendice(
  tipo: TipoLubrificante,
  t: TabelaCombustiveis,
  coluna: ColunaApendiceXIV,
): CandidatoAnalise {
  const g = tipo === 'derivado' ? t.derivado : t.naoDerivado;
  const mva = mvaApendiceXIV(g, coluna);
  return {
    segmento: SEGMENTO_APENDICE_XIV,
    segmentoOficial: g.titulo,
    cest: '',
    ncmPlanilha: '',
    descricao:
      tipo === 'derivado' ? 'Derivado de petróleo' : 'Não derivado de petróleo',
    digitos: 0,
    cestConfere: null,
    mvas: [{ rotulo: 'MVA Apêndice XIV', valor: mva.valor }],
    linhaPlanilha: t.relatorio.linhaValores,
    aliquotaInterna: null,
    protocolos: null,
    segmentoIncompleto: false,
    lubrificante: tipo,
    colunaApendice: mva.rotulo,
  };
}

function chaveSegmento(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

/**
 * "19% + 1% (FECOEP)" -> 19, 1 e "FECOEP"; "17%+ 2% (FCP)" -> 17, 2 e "FCP";
 * "19%" -> 19 e 0. Texto que não segue nenhum dos jeitos de st.ts
 * (separarFundo) fica com os números null.
 */
function separarAliquotaInterna(
  a: AliquotaInterna | null,
): AliquotaInternaItem | null {
  if (!a) return null;
  const s = separarFundo(a.texto);
  if (!s) return { texto: a.texto, aliquota: null, fundo: null, nomeFundo: '' };
  return {
    texto: a.texto,
    aliquota: s.aliquota,
    fundo: s.fundo?.percentual ?? 0,
    nomeFundo: s.fundo?.nome ?? '',
  };
}

function analisarProtocolo(
  acordos: ProtocoloST[],
  uf: string,
  item: ItemFiscal,
): ProtocoloItem {
  const doFornecedor = acordos.find((a) => a.ufs.includes(uf));
  const cst = (item.CSOSN?.trim() || item.CST?.trim()) ?? '';
  const valorST = Math.max(numero(item.vST) ?? 0, numero(item.vBCST) ?? 0);
  return {
    acordos,
    acordo: doFornecedor?.acordo ?? null,
    stRetidoNaNota: valorST > 0 && CST_ST_RETIDO.has(cst),
  };
}

function lerOrigem(
  orig: string | undefined,
  pendencias: string[],
): AnaliseItem['origem'] {
  const codigo = orig?.trim() ?? '';
  if (ORIGEM_IMPORTADO.has(codigo)) return { codigo, tipo: 'importado' };
  if (ORIGEM_NACIONAL.has(codigo)) return { codigo, tipo: 'nacional' };
  pendencias.push(
    codigo ? `origem "${codigo}" desconhecida` : 'nota sem origem (orig)',
  );
  return { codigo, tipo: null };
}

function colunaDaAliquota(aliquota: number | null): AliquotaMva | null {
  if (aliquota === null) return null;
  return COLUNAS_INTERESTADUAIS.find((c) => Number(c) === aliquota) ?? null;
}

/** Texto curto do que na nota indica ST, ou null. */
function indicioDeST(item: ItemFiscal): string | null {
  const cfopForn = item.CFOP?.trim() ?? '';
  if (CFOP_SAIDA_ST.has(cfopForn)) return `CFOP ${cfopForn}`;
  const cst = (item.CSOSN?.trim() || item.CST?.trim()) ?? '';
  if (CST_COM_ST.has(cst)) return `${item.CSOSN ? 'CSOSN' : 'CST'} ${cst}`;
  return null;
}

/** CFOP de revenda: 1 quando o fornecedor é da UF da empresa, 2 quando é de fora. */
function cfop(uf: string, ufEmpresa: string, comST: boolean): string | null {
  if (!uf || !ufEmpresa) return null;
  const prefixo = uf === ufEmpresa ? '1' : '2';
  return prefixo + (comST ? '403' : '102');
}

/** "12%" ou "da operação interna". */
function textoColuna(c: AliquotaMva | null): string {
  return c === 'interna' ? 'da operação interna' : `${c}%`;
}

function listaE(xs: string[]): string {
  return xs.length <= 1
    ? (xs[0] ?? '')
    : `${xs.slice(0, -1).join(', ')} e ${xs[xs.length - 1]}`;
}

function analisarTipi(
  ncm: string,
  item: ItemFiscal,
  tabela: TabelaTipi | null,
): AnaliseTipi {
  const aliquotaNota = numero(item.pIPI);
  const vazio: AnaliseTipi = {
    existe: null,
    descricao: null,
    descricaoCompleta: null,
    aliquotaTipi: null,
    aliquotaNota,
    confere: null,
    aviso: null,
  };
  if (!tabela) return vazio;
  const c = consultarTipi(tabela, ncm);
  if (!c.existe) return { ...vazio, existe: false };
  const r: AnaliseTipi = {
    ...vazio,
    existe: true,
    descricao: c.descricao,
    descricaoCompleta: c.descricaoCompleta,
    aliquotaTipi: c.aliquotaIpi,
  };
  if (c.aliquotaIpi === null) return r;
  // Sem pIPI na nota conta como zero: o IPI não foi destacado.
  const tipiNum = c.aliquotaIpi === 'NT' ? 0 : c.aliquotaIpi;
  const notaNum = aliquotaNota ?? 0;
  r.confere = tipiNum === notaNum;
  if (!r.confere) {
    const tipiTxt = c.aliquotaIpi === 'NT' ? 'NT' : `${fmt(c.aliquotaIpi)}%`;
    const notaTxt = aliquotaNota === null ? 'sem IPI' : `${fmt(aliquotaNota)}%`;
    r.aviso = `IPI da nota (${notaTxt}) difere da TIPI (${tipiTxt}): informação, conferir exceções (Ex)`;
  }
  return r;
}

/** O XML traz o CEST só com dígitos ("2400100"); a planilha, "24.001.00". */
function formatarCest(cest: string | undefined): string | null {
  const t = cest?.trim() ?? '';
  if (!t) return null;
  const d = t.replace(/\D/g, '');
  return d.length === 7 ? `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5)}` : t;
}

/** "7.0000" -> 7; vazio ou inválido -> null. */
function numero(v: string | undefined): number | null {
  const t = v?.trim().replace(',', '.') ?? '';
  if (!t) return null;
  const n = Number(t);
  return Number.isFinite(n) ? Math.round(n * 1e4) / 1e4 : null;
}

function fmt(n: number): string {
  return String(n).replace('.', ',');
}

function fmtMva(v: number | null): string {
  return v === null ? '-' : fmt(v);
}
