// Tabela de substituição tributária (ICMS-ST) de uma UF, no leiaute do
// Portal ST do CONFAZ (o .xlsx da página da UF). Lógica pura: recebe as abas
// já lidas (fiscal/xlsx.ts) e devolve uma linha por NCM, mais um relatório do
// que não foi entendido. A busca devolve todos os candidatos de um NCM para
// uma pessoa confirmar; nunca escolhe sozinha quando há mais de um.
//
// Cada aba de segmento tem um cabeçalho em linha diferente. Acima dele vêm a
// versão, a UF ("Unidade Federada Destinatária / Declarante: SP"), a data de
// produção de efeitos e a linha "ANEXO X – SEGMENTO: Y".
//
// As UFs escrevem a planilha de jeitos diferentes:
// - Sem coluna de NCM (SP, PE, PR e GO não têm em nenhuma aba): as linhas
//   entram com o NCM vazio e só são achadas pelo CEST da nota.
// - MVA por alíquota interestadual (4, 7 e 12%) já ajustada, ou só a MVA
//   original numa coluna sem alíquota no título: essa vale para a operação
//   interna; para a interestadual a planilha não traz o valor (soOriginal).
// - Alíquota interna como texto ("19% + 1% (FECOEP)") ou como número (0,22)
//   com o texto na coluna "Especificação Alíq. Interna" ("20% + 2% (FECOEP)").
//   O nome do fundo de pobreza muda de UF para UF (FECOEP, FCP, FECOP).
// As colunas são achadas pelo título; a aba "Leiaute" é só o modelo e fica de
// fora.

import { ufDoTexto } from './uf';
import { letraColuna, type Aba, type ValorCelula } from './xlsx';

/** Colunas de MVA: as alíquotas interestaduais e a da operação interna. */
export const ALIQUOTAS_MVA = ['4', '7', '12', 'interna'] as const;
export type AliquotaMva = (typeof ALIQUOTAS_MVA)[number];

/** MVA em fração (0.5694 = 56,94%); null quando a célula está vazia ou com "-". */
export type MvaPorAliquota = Record<AliquotaMva, number | null>;

export interface JogoMva {
  /** Título do jogo na planilha, como "MVA-ST 1" ou "MVA Estado não signatário". */
  rotulo: string;
  porAliquota: MvaPorAliquota;
  /**
   * A planilha só traz a MVA original do jogo (coluna sem alíquota no
   * título): ela está em porAliquota.interna, e as interestaduais ficam
   * vazias. Ausente = false.
   */
  soOriginal?: boolean;
}

/** Fundo de pobreza somado à alíquota interna, com o nome que a planilha usa. */
export interface FundoPobreza {
  /** "FECOEP", "FCP", "FECOP"...; vazio quando a planilha não diz o nome ("21% +2%"). */
  nome: string;
  /** Em percentual (2 em "20% + 2% (FECOEP)"). */
  percentual: number;
}

export interface AliquotaInterna {
  /** Como está na planilha ("19% + 1% (FECOEP)"); célula numérica vira "19%". */
  texto: string;
  /** Em percentual, somando as partes: "19% + 1% (FECOEP)" = 20. */
  numero: number | null;
}

/** Acordo interestadual de ST (protocolo ou convênio) de uma linha. */
export interface ProtocoloST {
  /** Texto da célula, como "PT 97/10" ou "CV 118/17". */
  acordo: string;
  /** UFs do acordo: as do título da coluna e as escritas na célula. */
  ufs: string[];
}

export interface LinhaST {
  /** Nome da aba (Tintas, Autopecas...). */
  segmento: string;
  /** Segmento como escrito no título da aba ("TINTAS E VERNIZES"). */
  segmentoOficial: string;
  anexo: string;
  item: string;
  cest: string;
  /** Só dígitos, de 4 a 8: é um prefixo do NCM do produto. */
  ncm: string;
  /** Texto da célula de onde o NCM saiu (pode ter vários NCMs). */
  ncmOriginal: string;
  descricao: string;
  /** Primeiro jogo de MVA da linha. */
  mvaPorAliquota: MvaPorAliquota;
  /** Todos os jogos, na ordem das colunas (o primeiro é o mvaPorAliquota). */
  jogosMva: JogoMva[];
  aliquotaInterna: AliquotaInterna | null;
  /**
   * Acordos com a UF da planilha, das colunas de estados da aba ("AC, AL, AM, BA" no
   * título, "PT 97/10" na célula). Lista vazia: a aba tem as colunas, mas a
   * linha não tem acordo. null: a aba não tem essas colunas (ou a base foi
   * gravada antes de elas serem lidas).
   */
  protocolos?: ProtocoloST[] | null;
  /** Início de validade ou período de vigência da linha, quando a aba tem. */
  inicioValidade: string | null;
  versao: string;
  vigencia: string;
  /** Linha na planilha (base 1), para conferir na origem. */
  linhaPlanilha: number;
}

export interface ProblemaST {
  aba: string;
  /** Referência da célula ("D12") ou só a linha ("12"). */
  celula: string;
  valor: string;
  motivo: string;
}

export interface RelatorioAba {
  aba: string;
  /** Linha do cabeçalho (base 1); 0 quando não achou. */
  linhaCabecalho: number;
  /** Linhas de produto (com CEST) achadas na aba. */
  linhasProduto: number;
  /** Linhas normalizadas (uma por NCM). */
  linhasNcm: number;
  /** Linhas de produto sem NCM: não entram na busca. */
  linhasSemNcm: number;
  /** Observações sobre como a aba foi lida (colunas deduzidas, conversões). */
  notas: string[];
}

export interface RelatorioST {
  versao: string;
  vigencia: string;
  /**
   * UF que a planilha declara ("Unidade Federada Destinatária / Declarante"),
   * a da maioria das abas; null quando nenhuma aba diz. Ausente nas bases
   * gravadas antes deste campo.
   */
  uf?: string | null;
  abas: RelatorioAba[];
  problemas: ProblemaST[];
  totalLinhas: number;
}

export interface TabelaST {
  linhas: LinhaST[];
  relatorio: RelatorioST;
}

const ABAS_IGNORADAS = new Set(['leiaute']);
const RE_CEST = /^\d{2}\.\d{3}\.\d{2}$/;
/** Acima disto a MVA só pode estar em percentual (69,7 = 69,7%), não em fração. */
const LIMITE_FRACAO = 10;

interface Colunas {
  item?: number;
  cest: number;
  ncm?: number;
  descricao?: number;
  aliquotaInterna?: number;
  /** "Especificação Alíq. Interna": o texto com o fundo de pobreza, em algumas UFs. */
  especificacaoAliquota?: number;
  inicioValidade?: number;
  /** Colunas de estados/protocolos, com as UFs do título. */
  protocolos: { coluna: number; ufs: string[] }[];
  mva: { coluna: number; jogo: string; aliquota: AliquotaMva | 'unica' }[];
}

export function lerTabelaST(abas: Aba[]): TabelaST {
  const linhas: LinhaST[] = [];
  const problemas: ProblemaST[] = [];
  const relatorios: RelatorioAba[] = [];
  let versao = '';
  let vigencia = '';
  const ufsAbas: { aba: string; uf: string }[] = [];

  for (const aba of abas) {
    if (ABAS_IGNORADAS.has(semAcento(aba.nome).toLowerCase())) continue;
    const r = lerAba(aba, problemas);
    linhas.push(...r.linhas);
    relatorios.push(r.relatorio);
    if (r.uf) ufsAbas.push({ aba: aba.nome, uf: r.uf });
    if (!versao) versao = r.versao;
    if (!vigencia) vigencia = r.vigencia;
    if (r.versao && r.versao !== versao) {
      problemas.push({
        aba: aba.nome,
        celula: '',
        valor: r.versao,
        motivo: `versão diferente da primeira aba (${versao})`,
      });
    }
  }
  const uf = ufDaMaioria(ufsAbas.map((u) => u.uf));
  for (const u of ufsAbas) {
    if (u.uf !== uf)
      problemas.push({
        aba: u.aba,
        celula: '',
        valor: u.uf,
        motivo: `a aba diz que é da UF ${u.uf}; a maioria das abas é de ${uf}`,
      });
  }
  return {
    linhas,
    relatorio: {
      versao,
      vigencia,
      uf,
      abas: relatorios,
      problemas,
      totalLinhas: linhas.length,
    },
  };
}

function lerAba(
  aba: Aba,
  problemas: ProblemaST[],
): {
  linhas: LinhaST[];
  relatorio: RelatorioAba;
  versao: string;
  vigencia: string;
  uf: string | null;
} {
  const notas: string[] = [];
  const problema = (celula: string, valor: unknown, motivo: string): void => {
    problemas.push({
      aba: aba.nome,
      celula,
      valor: String(valor ?? ''),
      motivo,
    });
  };
  const relatorio: RelatorioAba = {
    aba: aba.nome,
    linhaCabecalho: 0,
    linhasProduto: 0,
    linhasNcm: 0,
    linhasSemNcm: 0,
    notas,
  };

  let versao = '';
  let vigencia = '';
  let anexo = '';
  let segmentoOficial = '';
  let uf: string | null = null;
  let iCab = -1;
  for (let i = 0; i < aba.linhas.length && iCab < 0; i++) {
    const textos = aba.linhas[i]
      .filter((v) => v !== undefined)
      .map((v) => String(v).trim());
    uf ??= ufDaLinha(textos);
    for (const t of textos) {
      const v = /^Vers[ãa]o:\s*(\S+)/i.exec(t);
      if (v) versao = v[1];
      const d =
        /produ[çc][ãa]o de efeitos a partir de\s*(\d{2}\/\d{2}\/\d{4})/i.exec(
          t,
        );
      if (d) vigencia = d[1];
      const a = /^ANEXO\s+([IVXLC]+)\s*[–-]\s*SEGMENTO:\s*(.+)$/i.exec(t);
      if (a) {
        anexo = a[1];
        segmentoOficial = a[2].replace(/\s+/g, ' ').trim();
      }
    }
    const normal = textos.map((t) => semAcento(t).toLowerCase());
    if (normal.includes('item') && normal.includes('cest')) iCab = i;
  }
  if (iCab < 0) {
    problema(
      '',
      '',
      'linha de cabeçalho (ITEM e CEST) não encontrada; aba ignorada',
    );
    return { linhas: [], relatorio, versao, vigencia, uf };
  }
  relatorio.linhaCabecalho = iCab + 1;
  if (!anexo)
    problema('', '', 'título "ANEXO ... – SEGMENTO: ..." não encontrado');

  // Cabeçalho em duas linhas (Medicamento): a de baixo traz só as alíquotas.
  const sub = aba.linhas[iCab + 1] ?? [];
  const temSubcabecalho =
    sub.some((v) => v !== undefined) &&
    sub.every(
      (v) => v === undefined || aliquotaDoTitulo(tituloSub(v)) !== undefined,
    );
  const colunas = acharColunas(
    aba,
    iCab,
    temSubcabecalho ? sub : [],
    notas,
    problema,
  );
  if (!colunas) return { linhas: [], relatorio, versao, vigencia, uf };

  const linhas: LinhaST[] = [];
  for (let i = iCab + (temSubcabecalho ? 2 : 1); i < aba.linhas.length; i++) {
    const l = aba.linhas[i];
    if (!l.some((v) => v !== undefined)) continue;
    const ref = (c: number | undefined): string =>
      c === undefined ? String(i + 1) : `${letraColuna(c)}${i + 1}`;
    const cest = texto(l[colunas.cest]);
    if (!RE_CEST.test(cest)) {
      const conteudo = l
        .filter((v) => v !== undefined)
        .map(String)
        .join(' | ');
      problema(
        ref(colunas.cest),
        conteudo.slice(0, 160),
        cest ? 'CEST fora do formato NN.NNN.NN' : 'linha sem CEST',
      );
      continue;
    }
    relatorio.linhasProduto++;

    const jogos = new Map<string, MvaPorAliquota>();
    for (const m of colunas.mva) {
      const porAliquota = jogos.get(m.jogo) ?? vazio();
      jogos.set(m.jogo, porAliquota);
      const valor = numeroMva(l[m.coluna], (motivo) =>
        problema(ref(m.coluna), l[m.coluna], motivo),
      );
      // Coluna sem alíquota no título: a MVA original, que é a da operação
      // interna. Não preenche as interestaduais (não é a ajustada).
      porAliquota[m.aliquota === 'unica' ? 'interna' : m.aliquota] = valor;
    }
    const jogosMva: JogoMva[] = [...jogos].map(([rotulo, porAliquota]) => {
      const soOriginal = colunas.mva.every(
        (m) => m.jogo !== rotulo || m.aliquota === 'unica',
      );
      return soOriginal
        ? { rotulo, porAliquota, soOriginal }
        : { rotulo, porAliquota };
    });
    // Coluna que a aba não tem: célula vazia (undefined), como antes.
    const celula = (c: number | undefined) =>
      c === undefined ? undefined : l[c];

    const base = {
      segmento: aba.nome,
      segmentoOficial,
      anexo,
      item: texto(celula(colunas.item)),
      cest,
      descricao: texto(celula(colunas.descricao)).replace(/\s+/g, ' '),
      mvaPorAliquota: jogosMva[0]?.porAliquota ?? vazio(),
      jogosMva,
      aliquotaInterna: aliquotaInterna(
        celula(colunas.aliquotaInterna),
        celula(colunas.especificacaoAliquota),
        (motivo) =>
          problema(
            ref(colunas.aliquotaInterna),
            celula(colunas.aliquotaInterna),
            motivo,
          ),
      ),
      inicioValidade: dataTexto(celula(colunas.inicioValidade)),
      protocolos:
        colunas.protocolos.length === 0
          ? null
          : protocolosDaLinha(colunas.protocolos, l),
      versao,
      vigencia,
      linhaPlanilha: i + 1,
    };

    const celulaNcm = colunas.ncm === undefined ? undefined : l[colunas.ncm];
    if (colunas.ncm === undefined) {
      // Aba sem coluna de NCM: a linha entra só para a busca pelo CEST.
      relatorio.linhasSemNcm++;
      linhas.push({ ...base, ncm: '', ncmOriginal: '' });
      continue;
    }
    const ncms = ncmsDaCelula(celulaNcm, (motivo, valor) =>
      problema(ref(colunas.ncm), valor, motivo),
    );
    if (ncms.length === 0) {
      // Sem NCM legível: a linha fica só para a busca pelo CEST.
      relatorio.linhasSemNcm++;
      linhas.push({ ...base, ncm: '', ncmOriginal: texto(celulaNcm) });
      if (celulaNcm === undefined) problema(ref(colunas.ncm), '', 'NCM vazio');
      continue;
    }
    for (const ncm of ncms) {
      linhas.push({ ...base, ncm, ncmOriginal: texto(celulaNcm) });
      relatorio.linhasNcm++;
    }
  }
  if (colunas.ncm === undefined) {
    notas.push(
      relatorio.linhasProduto === 1
        ? 'aba sem coluna NCM: 1 linha de produto é achada só pelo CEST da nota'
        : `aba sem coluna NCM: ${relatorio.linhasProduto} linhas de produto são achadas só pelo CEST da nota`,
    );
  }
  return { linhas, relatorio, versao, vigencia, uf };
}

function acharColunas(
  aba: Aba,
  iCab: number,
  sub: (ValorCelula | undefined)[],
  notas: string[],
  problema: (celula: string, valor: unknown, motivo: string) => void,
): Colunas | undefined {
  const cab = aba.linhas[iCab];
  const titulos: string[] = [];
  for (let c = 0; c < Math.max(cab.length, sub.length); c++)
    titulos[c] = texto(cab[c]).replace(/\s+/g, ' ');

  const achar = (re: RegExp, excluir?: RegExp): number | undefined => {
    const c = titulos.findIndex(
      (t) => re.test(semAcento(t)) && !(excluir && excluir.test(semAcento(t))),
    );
    return c < 0 ? undefined : c;
  };
  const cest = achar(/^cest$/i);
  if (cest === undefined) return undefined;
  const colunas: Colunas = {
    item: achar(/^item$/i),
    cest,
    ncm: achar(/ncm/i),
    descricao: achar(/^descri/i),
    inicioValidade: achar(/vigencia|inicio de validade/i),
    aliquotaInterna: achar(/^aliq(uota|\.)?\s*interna/i),
    especificacaoAliquota: achar(/especifica\S*\s+aliq(uota|\.)?\s*interna/i),
    protocolos: [],
    mva: [],
  };
  for (let c = 0; c < titulos.length; c++) {
    const t = titulos[c];
    if (RE_TITULO_UFS.test(t) || /^UF\s*\d/i.test(t))
      colunas.protocolos.push({ coluna: c, ufs: ufsDoTexto(t) });
  }
  if (colunas.aliquotaInterna === undefined) {
    colunas.aliquotaInterna = colunas.especificacaoAliquota;
    colunas.especificacaoAliquota = undefined;
    if (colunas.aliquotaInterna !== undefined) {
      notas.push(
        `alíquota interna lida da coluna "${titulos[colunas.aliquotaInterna]}" (não há outra)`,
      );
    }
  }

  if (colunas.ncm === undefined) {
    // HPPC: a coluna do NCM está sem título. Deduz pela cara dos dados.
    for (let c = 0; c < titulos.length; c++) {
      if (titulos[c] || c === cest) continue;
      const valores = aba.linhas
        .slice(iCab + 1)
        .map((l) => l[c])
        .filter((v) => v !== undefined);
      const parecem = valores.filter(
        (v) => /^[\d.\s]+$/.test(String(v)) && !RE_CEST.test(String(v)),
      );
      if (valores.length > 0 && parecem.length / valores.length >= 0.8) {
        colunas.ncm = c;
        notas.push(
          `coluna ${letraColuna(c)} sem título tratada como NCM (${parecem.length} de ${valores.length} ${valores.length === 1 ? 'célula' : 'células'} com cara de NCM)`,
        );
        break;
      }
    }
  }

  let jogoAnterior = 'MVA-ST';
  for (let c = 0; c < titulos.length; c++) {
    const t = titulos[c];
    const subTitulo = tituloSub(sub[c]);
    if (
      t &&
      /interna|especifica|legisla|vigencia|validade|pfc|pmpf/i.test(
        semAcento(t),
      )
    )
      continue;
    const ehMva =
      /mva|aliquota de|\d\s*%/i.test(semAcento(t)) ||
      (!t && subTitulo && c > cest);
    if (!ehMva) continue;
    const rotulo = t ? rotuloJogo(t) : jogoAnterior;
    jogoAnterior = rotulo;
    const aliquota = aliquotaDoTitulo(subTitulo || t);
    if (aliquota === undefined) {
      if (/mva/i.test(t)) {
        colunas.mva.push({ coluna: c, jogo: rotulo, aliquota: 'unica' });
        notas.push(
          `coluna ${letraColuna(c)} "${t}" sem alíquota no título: lida como MVA original (operação interna)`,
        );
      } else {
        problema(
          `${letraColuna(c)}${iCab + 1}`,
          t,
          'título de coluna parece MVA mas a alíquota não foi entendida',
        );
      }
      continue;
    }
    const original = /(\d+(?:\s*a\s*\d+)?)\s*%/.exec(subTitulo || t)?.[1];
    if (original && original.replace(/\s/g, '') !== aliquota) {
      notas.push(
        `coluna ${letraColuna(c)} "${subTitulo || t}" lida como MVA da operação interna`,
      );
    }
    colunas.mva.push({ coluna: c, jogo: rotulo, aliquota });
  }
  if (colunas.mva.length === 0) notas.push('aba sem colunas de MVA');
  return colunas;
}

/**
 * "MVA-ST 1 Alíquota de 4%" -> "MVA-ST 1"; "Alíquota de 4%" -> "MVA-ST";
 * "MVA-ST 1 (Aliq. Interestadual de 4%)" -> "MVA-ST 1"; "MVA-ST (ORIGINAL)"
 * -> "MVA-ST" (a ajustada e a original de um jogo ficam juntas).
 */
function rotuloJogo(titulo: string): string {
  const r = titulo
    .replace(/\(\s*original\s*\)/i, '')
    .replace(/\(?\s*al[íi]q(uota|\.)?\s*(interestadual\s*)?de\b.*$/i, '')
    .replace(/\d+(\s*a\s*\d+)?\s*%.*$/, '')
    .replace(/\s+/g, ' ')
    .trim();
  return r || 'MVA-ST';
}

/** Alíquota interestadual do título da coluna; de 17 a 27 ("18 a 27") é a da operação interna. */
function aliquotaDoTitulo(titulo: string): AliquotaMva | undefined {
  const m = /(\d+(?:[.,]\d+)?)(?:\s*a\s*\d+)?\s*%/.exec(titulo);
  if (!m) return undefined;
  const n = Math.round(Number(m[1].replace(',', '.')));
  if (n === 4 || n === 7 || n === 12) return String(n) as AliquotaMva;
  if (n >= 17 && n <= 27) return 'interna';
  return undefined;
}

function numeroMva(
  v: ValorCelula | undefined,
  problema: (motivo: string) => void,
): number | null {
  if (v === undefined) return null;
  let n: number;
  if (typeof v === 'number') {
    n = v;
  } else {
    const t = v.trim();
    if (t === '' || /^[-–]+$/.test(t)) return null;
    const m = /^(\d+(?:[.,]\d+)?)\s*(%?)$/.exec(t);
    if (!m) {
      problema('MVA não é número nem percentual');
      return null;
    }
    n = Number(m[1].replace(',', '.'));
    if (m[2] === '%') return arredondar(n / 100);
  }
  if (n > LIMITE_FRACAO) {
    problema(`MVA ${n} lida como percentual (${n}% = ${arredondar(n / 100)})`);
    return arredondar(n / 100);
  }
  return n;
}

/**
 * Alíquota interna da linha. `especificacao`: o texto da coluna
 * "Especificação Alíq. Interna"; quando ele traz o fundo de pobreza
 * ("20% + 2% (FECOEP)") e a célula da alíquota é só o número, vale o texto,
 * que diz as partes.
 */
function aliquotaInterna(
  v: ValorCelula | undefined,
  especificacao: ValorCelula | undefined,
  problema: (motivo: string) => void,
): AliquotaInterna | null {
  const espec = typeof especificacao === 'string' ? especificacao.trim() : '';
  if (
    espec &&
    separarFundo(espec)?.fundo &&
    (v === undefined || typeof v === 'number' || !/\+/.test(v))
  )
    return aliquotaInterna(espec, undefined, problema);
  if (v === undefined) return null;
  if (typeof v === 'number') {
    const pct = v < 1 ? arredondar(v * 100) : v;
    return { texto: `${String(pct).replace('.', ',')}%`, numero: pct };
  }
  if (/^[-–]+$/.test(v.trim())) return null;
  const partes = [...v.matchAll(/(\d+(?:[.,]\d+)?)\s*%/g)].map((m) =>
    Number(m[1].replace(',', '.')),
  );
  if (partes.length === 0) {
    problema('alíquota interna sem percentual');
    return { texto: v, numero: null };
  }
  // "21% +2%": a última parte não tem o %, mas entra na soma.
  const separado = separarFundo(v);
  const numero = separado
    ? separado.aliquota + (separado.fundo?.percentual ?? 0)
    : partes.reduce((a, b) => a + b, 0);
  return { texto: v.trim(), numero: arredondar(numero) };
}

/**
 * Separa a alíquota do fundo de pobreza no texto da planilha, do jeito que
 * cada UF escreve: "19% + 1% (FECOEP)", "17%+ 2% (FCP)", "19% + 2% (*FCP)",
 * "25% + 2%(FECOP)", "27% + 2% FECOP", "21% + 2% de FECOP", "21% +2%" (sem
 * o nome) e "21% NÃO TEM FECOP" (sem fundo). null quando o texto não segue
 * nenhum desses jeitos; `fundo` null quando não há fundo.
 */
export function separarFundo(
  texto: string,
): { aliquota: number; fundo: FundoPobreza | null } | null {
  const t = texto.replace(/\s+/g, ' ').trim();
  const n = (s: string) => Number(s.replace(',', '.'));
  const so =
    /^(\d+(?:[.,]\d+)?)\s*%(?:\s*(?:n[ãa]o tem|sem)\s+[A-Za-zÀ-ú*]+)?$/i.exec(
      t,
    );
  if (so) return { aliquota: n(so[1]), fundo: null };
  const m =
    /^(\d+(?:[.,]\d+)?)\s*%\s*\+\s*(\d+(?:[.,]\d+)?)\s*%?\s*(?:\(\s*\*?\s*([A-Za-zÀ-ú]+)\s*\)|(?:de\s+)?\*?([A-Za-zÀ-ú]+))?$/i.exec(
      t,
    );
  if (!m) return null;
  return {
    aliquota: n(m[1]),
    fundo: { nome: (m[3] ?? m[4] ?? '').toUpperCase(), percentual: n(m[2]) },
  };
}

/** Separa os NCMs de uma célula ("3208        3209      3210.00") em só dígitos. */
export function ncmsDaCelula(
  v: ValorCelula | undefined,
  problema: (motivo: string, valor: string) => void = () => {},
): string[] {
  if (v === undefined) return [];
  if (typeof v === 'number') {
    if (!Number.isInteger(v)) {
      problema(
        'NCM gravado como número com decimais: zeros à direita podem ter se perdido',
        String(v),
      );
    }
    v = String(v);
  }
  const ncms: string[] = [];
  for (const parte of v.split(/[\s,;/]+|\be\b/i)) {
    if (!parte) continue;
    const digitos = parte.replace(/\./g, '');
    if (/^\d{4,8}$/.test(digitos)) {
      if (!ncms.includes(digitos)) ncms.push(digitos);
    } else {
      problema(`trecho "${parte}" não é um NCM (4 a 8 dígitos)`, v);
    }
  }
  return ncms;
}

export interface CandidatoST {
  linha: LinhaST;
  /** Quantos dígitos do NCM bateram (o tamanho do prefixo da tabela). */
  digitos: number;
  /** Quando o CEST foi informado: se é o mesmo da linha. */
  cestConfere: boolean | null;
}

export interface ResultadoBuscaST {
  ncm: string;
  cest: string | null;
  /** Todos os candidatos: CEST igual primeiro (se informado), depois prefixo mais longo. */
  candidatos: CandidatoST[];
  /** Só preenchido quando há exatamente um candidato; com mais de um, uma pessoa escolhe. */
  unico: LinhaST | null;
}

/**
 * Candidatos de ST para um NCM de 8 dígitos (pontos são ignorados). Devolve
 * todas as linhas cujo NCM é prefixo do informado; o CEST, se vier, só
 * ordena e marca, não descarta.
 */
export function buscarST(
  tabela: TabelaST | LinhaST[],
  ncm: string,
  cest?: string,
): ResultadoBuscaST {
  const linhas = Array.isArray(tabela) ? tabela : tabela.linhas;
  const alvo = ncm.replace(/\D/g, '');
  if (alvo.length !== 8) throw new Error(`NCM deve ter 8 dígitos: "${ncm}"`);
  const cestAlvo = cest?.trim() ? cest.trim() : null;
  const candidatos: CandidatoST[] = linhas
    .filter((l) => l.ncm !== '' && alvo.startsWith(l.ncm))
    .map((l) => ({
      linha: l,
      digitos: l.ncm.length,
      cestConfere: cestAlvo === null ? null : l.cest === cestAlvo,
    }));
  candidatos.sort(
    (a, b) =>
      Number(b.cestConfere === true) - Number(a.cestConfere === true) ||
      b.digitos - a.digitos ||
      a.linha.segmento.localeCompare(b.linha.segmento, 'pt-BR') ||
      a.linha.linhaPlanilha - b.linha.linhaPlanilha,
  );
  return {
    ncm: alvo,
    cest: cestAlvo,
    candidatos,
    unico: candidatos.length === 1 ? candidatos[0].linha : null,
  };
}

/**
 * Linhas da planilha com um CEST (de qualquer segmento), comparando os 7
 * dígitos sem pontos. Uma linha com vários NCMs aparece uma vez.
 */
export function linhasDoCest(
  tabela: TabelaST | LinhaST[],
  cest: string,
): LinhaST[] {
  const linhas = Array.isArray(tabela) ? tabela : tabela.linhas;
  const alvo = cest.replace(/\D/g, '');
  if (alvo.length !== 7) return [];
  const vistas = new Set<string>();
  return linhas.filter((l) => {
    if (l.cest.replace(/\D/g, '') !== alvo) return false;
    const chave = `${l.segmento}:${l.linhaPlanilha}`;
    if (vistas.has(chave)) return false;
    vistas.add(chave);
    return true;
  });
}

/**
 * Linhas da planilha que citam o mesmo começo do NCM (os 4 primeiros
 * dígitos), mas para NCMs completos diferentes do item: não servem para ele.
 * Explica por que a busca no Excel acha mais linhas do que o app mostra.
 */
export interface OutrasLinhasNcm {
  /** Os 4 primeiros dígitos do NCM do item ("4011"). */
  comeco: string;
  /** Quantas linhas da planilha (uma linha com vários NCMs conta uma vez). */
  linhas: number;
  /** NCMs dessas linhas, só dígitos, sem repetir, em ordem. */
  ncms: string[];
}

export function outrasLinhasDoComeco(
  tabela: TabelaST | LinhaST[],
  ncm: string,
): OutrasLinhasNcm | null {
  const linhas = Array.isArray(tabela) ? tabela : tabela.linhas;
  const alvo = ncm.replace(/\D/g, '');
  if (alvo.length !== 8) return null;
  const comeco = alvo.slice(0, 4);
  const outras = linhas.filter(
    (l) => l.ncm !== '' && l.ncm.startsWith(comeco) && !alvo.startsWith(l.ncm),
  );
  if (outras.length === 0) return null;
  return {
    comeco,
    linhas: new Set(outras.map((l) => `${l.segmento}:${l.linhaPlanilha}`)).size,
    ncms: [...new Set(outras.map((l) => l.ncm))].sort(),
  };
}

const UFS = new Set(
  'AC AL AM AP BA CE DF ES GO MA MG MS MT PA PB PE PI PR RJ RN RO RR RS SC SE SP TO'.split(
    ' ',
  ),
);
/** Título que é só uma lista de UFs ("AC, AL, AM, BA"). */
const RE_TITULO_UFS = /^[A-Z]{2}(\s*[,;/e]\s*[A-Z]{2})*$/;

function ufsDoTexto(t: string): string[] {
  return [...new Set(t.match(/\b[A-Z]{2}\b/g) ?? [])].filter((u) => UFS.has(u));
}

function protocolosDaLinha(
  colunas: Colunas['protocolos'],
  l: (ValorCelula | undefined)[],
): ProtocoloST[] {
  const r: ProtocoloST[] = [];
  for (const c of colunas) {
    const acordo = texto(l[c.coluna]).replace(/\s+/g, ' ');
    if (!acordo || /^[-–]+$/.test(acordo)) continue;
    r.push({
      acordo,
      ufs: [...new Set([...c.ufs, ...ufsDoTexto(acordo)])],
    });
  }
  return r;
}

function vazio(): MvaPorAliquota {
  return { '4': null, '7': null, '12': null, interna: null };
}

/**
 * UF da linha "Unidade Federada Destinatária / Declarante: SP". O valor pode
 * vir na mesma célula ou na seguinte (o título cortado, "... / Declaran").
 */
function ufDaLinha(textos: string[]): string | null {
  for (let i = 0; i < textos.length; i++) {
    const t = textos[i];
    if (!/Destinat[áa]ria|Declarante/i.test(t)) continue;
    const mesma = /Declarante\s*:\s*(.+)$/i.exec(t)?.[1];
    const valor = (mesma ?? textos[i + 1] ?? '').trim();
    const uf = ufDoTexto(valor);
    if (uf) return uf;
  }
  return null;
}

/** A UF que mais aparece; no empate, a primeira. null com a lista vazia. */
function ufDaMaioria(ufs: string[]): string | null {
  const conta = new Map<string, number>();
  for (const u of ufs) conta.set(u, (conta.get(u) ?? 0) + 1);
  let melhor: string | null = null;
  for (const [u, n] of conta)
    if (melhor === null || n > conta.get(melhor)!) melhor = u;
  return melhor;
}

/**
 * Linhas gravadas antes de a coluna da operação interna se chamar
 * "interna" (era "19"): converte ao carregar a base.
 */
export function normalizarLinhasST(linhas: LinhaST[]): LinhaST[] {
  for (const l of linhas) {
    for (const p of [
      l.mvaPorAliquota,
      ...l.jogosMva.map((j) => j.porAliquota),
    ]) {
      const antigo = p as Partial<Record<string, number | null>>;
      if ('19' in antigo && !('interna' in antigo)) {
        antigo.interna = antigo['19'] ?? null;
        delete antigo['19'];
      }
    }
  }
  return linhas;
}

function texto(v: ValorCelula | undefined): string {
  return v === undefined ? '' : String(v).trim();
}

/** Data serial do Excel (42370) vira dd/mm/aaaa; texto fica como está. */
function dataTexto(v: ValorCelula | undefined): string | null {
  if (v === undefined) return null;
  if (typeof v === 'number' && v > 20000 && v < 80000) {
    const d = new Date(Date.UTC(1899, 11, 30) + v * 86400000);
    const dd = String(d.getUTCDate()).padStart(2, '0');
    const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
    return `${dd}/${mm}/${d.getUTCFullYear()}`;
  }
  return String(v).trim();
}

function arredondar(n: number): number {
  return Math.round(n * 1e6) / 1e6;
}

function semAcento(s: string): string {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

/** Célula do subcabeçalho: 0.07 vira "7%"; texto fica como está. */
function tituloSub(v: ValorCelula | undefined): string {
  if (v === undefined) return '';
  return typeof v === 'number' ? `${arredondar(v * 100)}%` : String(v);
}
