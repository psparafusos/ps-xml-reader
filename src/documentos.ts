// Documentos de referência no processo principal: a pasta "documentos" na
// pasta de dados do app (userData), a importação pelo diálogo de arquivo e a
// verificação online, que só roda com o interruptor ligado e quando a pessoa
// pede (ou ao abrir o app, se ela ligou essa opção). A rede fica só aqui,
// por net.fetch; com o interruptor desligado, nada sai para a internet.
//
// Aqui também roda a análise da ferramenta "ST, MVA e CFOP" (a base fica em
// memória, recarregada quando um documento muda) e ficam as decisões
// lembradas (decisoes.json, na mesma pasta).
//
// A leitura e a validação são de src/fiscal (base.ts, documentos.ts,
// online.ts, analise.ts, entrada.ts), sem Electron. Este arquivo liga aquilo
// aos pedidos da tela.

import {
  BrowserWindow,
  app,
  dialog,
  net,
  shell,
  type WebContents,
} from 'electron';
import { tratar } from './ipcSeguro';
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { analisarItem, type ItemFiscal } from './fiscal/analise';
import {
  carregarBaseFiscal,
  gravarDocumento,
  gravarSeLeituraPassar,
  removerDocumento,
  lerDocumentos,
  lerSegmentosIncompletos,
  type BaseFiscal,
} from './fiscal/base';
import { baseSemProtocolos } from './previaST';
import {
  chaveDecisao,
  decisaoValida,
  lerDecisoes,
  type DecisaoLembrada,
} from './fiscal/entrada';
import {
  chaveCodigoCasa,
  decisaoCodigoCasaValida,
  lerDecisoesCodigoCasa,
  limparDecisaoCodigoCasa,
  type DecisaoCodigoCasa,
} from './cadastro/codigoCasa';
import {
  NOME_DOCUMENTO,
  definirUfDocumentos,
  mensagemOutraUf,
  type InfoDocumento,
  type TipoDocumento,
  type TipoOnline,
} from './fiscal/documentos';
import { MOTIVO_SEM_UF, type Empresa } from './empresa';
import { ATIVIDADE_PADRAO } from './fiscal/entrada';
import {
  LIMITE_DOWNLOAD,
  RedirecionamentoError,
  paginaDocumento,
  baixarArquivo,
  urlPermitida,
  verificarST,
  verificarTipi,
  type Buscar,
  type ResultadoVerificacao,
} from './fiscal/online';
import { buscaSimulada } from './onlineSimulado';
import type { LeituraPlanilha } from './fiscal/leituraPlanilha';
import {
  leituraCombustiveis,
  leituraST,
  leituraTipi,
  lerLeitura,
  mensagemArquivoErrado,
  ondeBaixarDocumento,
  type LeituraDocumento,
} from './leituraDocumentos';
import { lerPlanilhaNoServico } from './servico/principal';
import { estadoCadastro, registrarCadastro } from './cadastroGestao';
import { mensagemDoDesfecho } from './servico/supervisor';

/**
 * Acesso à internet: net.fetch. Só no app de desenvolvimento (não
 * empacotado) a variável PS_READER_ONLINE_SIMULADO troca por arquivos
 * locais (src/onlineSimulado.ts), para testar sem rede.
 */
const buscar: Buscar =
  buscaSimulada(app.isPackaged) ?? ((url, init) => net.fetch(url, init));
const ARQ_PREFERENCIAS = 'preferencias.json';
const ARQ_DECISOES = 'decisoes.json';

const TIPOS: readonly TipoDocumento[] = ['st', 'tipi', 'combustiveis'];
const ehTipo = (v: unknown): v is TipoDocumento =>
  TIPOS.includes(v as TipoDocumento);
/** Só a planilha de ST e a TIPI têm página oficial para a verificação online. */
const ehTipoOnline = (v: unknown): v is TipoOnline =>
  v === 'st' || v === 'tipi';

export function pastaDocumentos(): string {
  return path.join(app.getPath('userData'), 'documentos');
}

const PREFERENCIAS_PADRAO: PreferenciasDocumentos = {
  verificacaoOnline: false,
  verificarAoAbrir: false,
  colunaCodigoCasaPerguntada: false,
};

async function lerPreferencias(): Promise<PreferenciasDocumentos> {
  try {
    const p = JSON.parse(
      await readFile(path.join(pastaDocumentos(), ARQ_PREFERENCIAS), 'utf8'),
    ) as Partial<PreferenciasDocumentos>;
    return {
      verificacaoOnline: p.verificacaoOnline === true,
      verificarAoAbrir: p.verificarAoAbrir === true,
      colunaCodigoCasaPerguntada: p.colunaCodigoCasaPerguntada === true,
    };
  } catch {
    return { ...PREFERENCIAS_PADRAO };
  }
}

async function gravarPreferencias(p: PreferenciasDocumentos): Promise<void> {
  await mkdir(pastaDocumentos(), { recursive: true });
  await writeFile(
    path.join(pastaDocumentos(), ARQ_PREFERENCIAS),
    `${JSON.stringify(p, null, 2)}\n`,
    'utf8',
  );
}

/** Resultado da última verificação de cada documento (só enquanto o app está aberto). */
const verificacao = new Map<TipoOnline, ResultadoVerificacao>();
let verificando: Promise<void> | null = null;

/** Lê a empresa do config.json (main.ts passa em registrarDocumentos). */
let lerEmpresa: () => Promise<Empresa> = async () => ({
  uf: null,
  atividade: ATIVIDADE_PADRAO,
  fidelizacao: false,
});

/** A empresa de agora; os nomes dos documentos passam a levar a UF dela. */
async function empresaAtual(): Promise<Empresa> {
  const e = await lerEmpresa();
  definirUfDocumentos(e.uf);
  return e;
}

async function estado(): Promise<EstadoDocumentos> {
  await empresaAtual();
  const docs = lerDocumentos(pastaDocumentos());
  const arquivoDecisoes = await lerArquivoTodo();
  return {
    st: docs.st,
    tipi: docs.tipi,
    combustiveis: docs.combustiveis,
    leitura: {
      st: await lerArquivoLeitura('st', docs.st),
      tipi: await lerArquivoLeitura('tipi', docs.tipi),
      combustiveis: await lerArquivoLeitura('combustiveis', docs.combustiveis),
    },
    recusado: {
      st: !docs.st && recusado.has('st'),
      tipi: !docs.tipi && recusado.has('tipi'),
      combustiveis: !docs.combustiveis && recusado.has('combustiveis'),
    },
    preferencias: await lerPreferencias(),
    verificacao: {
      st: verificacao.get('st') ?? null,
      tipi: verificacao.get('tipi') ?? null,
    },
    verificando: verificando !== null,
    // Base gravada antes da leitura das colunas de estados: pede reimportar.
    stSemProtocolos: docs.st !== null && stSemProtocolos(),
    decisoes: Object.values(arquivoDecisoes.decisoes).sort((a, b) =>
      `${a.fornecedor} ${a.xProd}`.localeCompare(`${b.fornecedor} ${b.xProd}`),
    ),
    codigosCasa: Object.values(arquivoDecisoes.codigosCasa).sort((a, b) =>
      `${a.fornecedor} ${a.xProd}`.localeCompare(`${b.fornecedor} ${b.xProd}`),
    ),
    cadastro: await estadoCadastro(pastaDocumentos()),
  };
}

// ---------- decisões lembradas ----------

/** As duas seções do decisoes.json: as da ST e as do código da casa. */
interface ArquivoDecisoes {
  decisoes: Record<string, DecisaoLembrada>;
  codigosCasa: Record<string, DecisaoCodigoCasa>;
}

async function lerArquivoTodo(): Promise<ArquivoDecisoes> {
  try {
    const v: unknown = JSON.parse(
      await readFile(path.join(pastaDocumentos(), ARQ_DECISOES), 'utf8'),
    );
    return { decisoes: lerDecisoes(v), codigosCasa: lerDecisoesCodigoCasa(v) };
  } catch {
    return { decisoes: {}, codigosCasa: {} };
  }
}

async function lerArquivoDecisoes(): Promise<Record<string, DecisaoLembrada>> {
  return (await lerArquivoTodo()).decisoes;
}

/**
 * Grava ao lado e troca, para um arquivo pela metade nunca ficar no lugar.
 * Sem decisão do código da casa, a seção fica de fora (o arquivo continua
 * igual ao das versões de antes).
 */
async function gravarArquivoDecisoes(a: ArquivoDecisoes): Promise<void> {
  await mkdir(pastaDocumentos(), { recursive: true });
  const destino = path.join(pastaDocumentos(), ARQ_DECISOES);
  const conteudo =
    Object.keys(a.codigosCasa).length > 0
      ? { versao: 1, decisoes: a.decisoes, codigosCasa: a.codigosCasa }
      : { versao: 1, decisoes: a.decisoes };
  await writeFile(
    `${destino}.novo`,
    `${JSON.stringify(conteudo, null, 2)}
`,
    'utf8',
  );
  await trocarArquivo(`${destino}.novo`, destino);
}

/**
 * rename com novas tentativas: no Windows ele falha (EPERM, EBUSY) se outra
 * leitura do arquivo estiver aberta naquele instante (a tela relê as
 * decisões logo depois de cada gravação).
 */
async function trocarArquivo(de: string, para: string): Promise<void> {
  for (let tentativa = 0; ; tentativa++) {
    try {
      await rename(de, para);
      return;
    } catch (erro) {
      const codigo = (erro as NodeJS.ErrnoException).code;
      if (tentativa >= 8 || (codigo !== 'EPERM' && codigo !== 'EBUSY'))
        throw erro;
      await new Promise((r) => setTimeout(r, 25 * (tentativa + 1)));
    }
  }
}

/** Pedidos de gravar em fila: dois cliques seguidos não se atropelam. */
let filaDecisoes: Promise<unknown> = Promise.resolve();
function mudarArquivo(mudar: (a: ArquivoDecisoes) => void): Promise<void> {
  const r = filaDecisoes.then(async () => {
    const a = await lerArquivoTodo();
    mudar(a);
    await gravarArquivoDecisoes(a);
  });
  filaDecisoes = r.catch(() => undefined);
  return r;
}

const mudarDecisoes = (mudar: (d: Record<string, DecisaoLembrada>) => void) =>
  mudarArquivo((a) => mudar(a.decisoes));

// ---------- análise (ferramenta ST, MVA e CFOP) ----------

let baseEmUso: { chave: string; base: BaseFiscal } | null = null;

/** Base carregada, reaproveitada enquanto os documentos não mudam. */
function baseFiscal(): BaseFiscal {
  const docs = lerDocumentos(pastaDocumentos());
  const chave = `${docs.st?.importadoEm ?? ''}|${docs.tipi?.importadoEm ?? ''}|${docs.combustiveis?.importadoEm ?? ''}`;
  if (baseEmUso?.chave !== chave)
    baseEmUso = { chave, base: carregarBaseFiscal(pastaDocumentos()) };
  return baseEmUso.base;
}

const textoDe = (v: unknown) => (typeof v === 'string' ? v : '');

function stSemProtocolos(): boolean {
  try {
    const st = baseFiscal().st;
    return st !== null && baseSemProtocolos(st.linhas);
  } catch {
    return false;
  }
}

async function analisar(pedido: unknown): Promise<ResultadoAnaliseST> {
  const p = (typeof pedido === 'object' && pedido !== null ? pedido : {}) as {
    itens?: unknown;
    uf?: unknown;
    cnpj?: unknown;
  };
  const empresa = await empresaAtual();
  const base = baseFiscal();
  if (!base.st) return { status: 'sem-st' };
  const ufEmpresa = empresa.uf;
  if (!ufEmpresa) return { status: 'sem-empresa', mensagem: MOTIVO_SEM_UF };
  const outraUf = mensagemOutraUf(base.info.st?.uf, ufEmpresa);
  if (outraUf) return { status: 'sem-empresa', mensagem: outraUf };
  const itens = Array.isArray(p.itens) ? p.itens : [];
  const cnpj = textoDe(p.cnpj);
  const decisoes = await lerArquivoDecisoes();
  // Lido a cada análise (não vem do cache da base): confirmar a planilha
  // parcial muda a lista sem trocar a base.
  const segmentosIncompletos = lerSegmentosIncompletos(pastaDocumentos());
  const analises = itens.map((i: Record<string, unknown>) => {
    const item: ItemFiscal = {
      nItem: textoDe(i.nItem),
      xProd: textoDe(i.xProd),
      NCM: textoDe(i.NCM),
      CEST: textoDe(i.CEST),
      orig: textoDe(i.orig),
      CST: textoDe(i.CST),
      CSOSN: textoDe(i.CSOSN),
      pICMS: textoDe(i.pICMS),
      vBCST: textoDe(i.vBCST),
      vST: textoDe(i.vST),
      vBCSTRet: textoDe(i.vBCSTRet),
      vICMSSTRet: textoDe(i.vICMSSTRet),
      CFOP: textoDe(i.CFOP),
      cstIPI: textoDe(i.cstIPI),
      pIPI: textoDe(i.pIPI),
    };
    return {
      analise: analisarItem(
        item,
        textoDe(p.uf),
        {
          st: base.st!,
          tipi: base.tipi,
          segmentosIncompletos,
          // Apêndice XIV de outra UF (a empresa mudou de UF depois): fica de fora.
          combustiveis: mensagemOutraUf(base.info.combustiveis?.uf, ufEmpresa)
            ? null
            : base.combustiveis,
        },
        ufEmpresa,
      ),
      lembrada: decisoes[chaveDecisao(cnpj, textoDe(i.cProd))] ?? null,
    };
  });
  return {
    status: 'ok',
    itens: analises,
    semTipi: base.tipi === null,
    historico: Object.values(decisoes),
  };
}

/** Andamento do download do Atualizar, para todas as janelas. */
function avisarProgresso(p: ProgressoDocumento): void {
  for (const w of BrowserWindow.getAllWindows())
    w.webContents.send('documento-progresso', p);
}

/** Avisa todas as janelas (a área aberta e o rodapé do painel se redesenham). */
function avisarJanelas(exceto?: WebContents): void {
  for (const w of BrowserWindow.getAllWindows())
    if (w.webContents !== exceto) w.webContents.send('documentos-mudou');
}

const mensagem = (erro: unknown) =>
  erro instanceof Error ? erro.message : String(erro);

// ---------- importação: reconhecer, conferir, confirmar o parcial ----------

const arqLeitura = (tipo: TipoDocumento) => `${tipo}-leitura.json`;

/** Última tentativa recusada de cada documento (vermelho "incompatível" se nada carregado). */
const recusado = new Set<TipoDocumento>();

interface Pendente {
  tipo: TipoDocumento;
  dados: Uint8Array;
  nome: string;
  servidor: InfoDocumento['servidor'];
}
/** Planilhas com segmentos não lidos, esperando a pessoa confirmar. */
const pendentes = new Map<string, Pendente>();

/**
 * Importa e responde. Arquivo de outro tipo ou sem nada legível: recusa, diz
 * o que ele parece e o que fazer, e não usa nenhum dado (o documento anterior
 * fica). Planilha de ST com segmentos não lidos: só ativa depois de a pessoa
 * confirmar (`confirmado`).
 */
async function importar(
  tipo: TipoDocumento,
  dados: Uint8Array,
  nome: string,
  servidor: InfoDocumento['servidor'],
  confirmado = false,
  wc: WebContents | null = null,
): Promise<ResultadoImportarDocumento> {
  const recusar = async (m: {
    mensagem: string;
    oQueFazer: string;
  }): Promise<ResultadoImportarDocumento> => {
    if (!lerDocumentos(pastaDocumentos())[tipo]) recusado.add(tipo);
    avisarJanelas();
    return {
      status: 'erro',
      formato: true,
      mensagem: `${nome}: ${m.mensagem} Nenhum dado dele foi usado. ${anterior(tipo)}`,
      oQueFazer: m.oQueFazer,
      estado: await estado(),
    };
  };
  // A leitura roda no serviço de leitura pesada (utilityProcess), com
  // andamento e Cancelar na janela que pediu; aqui só se grava.
  const desfecho = await lerPlanilhaNoServico(tipo, dados, wc);
  if (desfecho.status === 'cancelado') return { status: 'cancelado' };
  if (desfecho.status !== 'ok')
    return {
      status: 'erro',
      formato: false,
      mensagem: `${nome}: ${mensagemDoDesfecho(desfecho)} Nenhum dado dele foi usado. ${anterior(tipo)}`,
      estado: await estado(),
    };
  const leitura = desfecho.resultado as LeituraPlanilha;
  const outroTipo =
    leitura.reconhecido !== tipo &&
    leitura.reconhecido !== 'planilha' &&
    leitura.reconhecido !== 'texto';
  if (!outroTipo && leitura.erroFormato)
    return recusar({
      ...mensagemArquivoErrado(tipo, leitura.reconhecido),
      mensagem: leitura.erroFormato,
    });
  if (outroTipo || !leitura.relatorio)
    return recusar(mensagemArquivoErrado(tipo, leitura.reconhecido));

  // Planilha que diz ser de outra UF que não a da empresa: recusa, com as
  // duas UFs. Sem a UF da empresa (ou sem a da planilha) não há o que
  // comparar; a ferramenta só roda depois de a pessoa informar a UF.
  const outraUf = mensagemOutraUf(
    leitura.preparado?.resumo.uf,
    (await empresaAtual()).uf,
  );
  if (outraUf)
    return recusar({
      mensagem: outraUf,
      oQueFazer: ondeBaixarDocumento(tipo),
    });

  if (leitura.segmentosIncompletos.length > 0 && !confirmado) {
    const token = randomUUID();
    pendentes.clear();
    pendentes.set(token, { tipo, dados, nome, servidor });
    return {
      status: 'parcial',
      token,
      arquivo: nome,
      segmentos: leitura.segmentosIncompletos,
      estado: await estado(),
    };
  }

  if (leitura.erroPreparo === 'formato')
    return recusar(mensagemArquivoErrado(tipo, leitura.reconhecido));
  if (!leitura.preparado)
    return {
      status: 'erro',
      formato: false,
      mensagem: `Não foi possível importar ${nome}: ${leitura.erroPreparo?.mensagem ?? 'a leitura não terminou'}`,
      estado: await estado(),
    };

  try {
    // Arquivo baixado (Atualizar): gravado antes numa pasta temporária; só
    // substitui o carregado se tudo der certo.
    const info = (servidor ? gravarSeLeituraPassar : gravarDocumento)(
      leitura.preparado,
      nome,
      pastaDocumentos(),
      new Date(),
      servidor,
    );
    const resumo: LeituraDocumento = {
      ...leitura.relatorio,
      arquivo: info.arquivo,
      importadoEm: info.importadoEm,
    };
    await writeFile(
      path.join(pastaDocumentos(), arqLeitura(tipo)),
      `${JSON.stringify(resumo, null, 2)}
`,
      'utf8',
    );
    recusado.delete(tipo);
    avisarJanelas();
    return { status: 'ok', info, estado: await estado() };
  } catch (erro) {
    console.error(erro);
    return {
      status: 'erro',
      formato: false,
      mensagem: `Não foi possível importar ${nome}: ${mensagem(erro)}`,
      estado: await estado(),
    };
  }
}

/** Resumo da leitura do documento carregado; importação antiga, sem arquivo: calcula e grava. */
async function lerArquivoLeitura(
  tipo: TipoDocumento,
  info: InfoDocumento | null,
): Promise<LeituraDocumento | null> {
  if (!info) return null;
  const caminho = path.join(pastaDocumentos(), arqLeitura(tipo));
  try {
    const l = lerLeitura(JSON.parse(await readFile(caminho, 'utf8')), info);
    if (l) return l;
  } catch {
    // Sem arquivo ainda: segue para calcular.
  }
  const base = carregarBaseFiscal(pastaDocumentos());
  const relatorio =
    tipo === 'st'
      ? base.st && leituraST(base.st.relatorio, info.arquivo, info.importadoEm)
      : tipo === 'combustiveis'
        ? base.combustiveis &&
          leituraCombustiveis(
            base.combustiveis.relatorio,
            info.arquivo,
            info.importadoEm,
          )
        : base.tipi &&
          leituraTipi(base.tipi.relatorio, info.arquivo, info.importadoEm);
  if (!relatorio) return null;
  await writeFile(caminho, `${JSON.stringify(relatorio, null, 2)}\n`, 'utf8');
  return relatorio;
}

function anterior(tipo: TipoDocumento): string {
  return lerDocumentos(pastaDocumentos())[tipo]
    ? 'O documento anterior continua carregado.'
    : `${NOME_DOCUMENTO[tipo]} continua faltando.`;
}

async function verificarAgora(): Promise<void> {
  if (verificando) return verificando;
  verificando = (async () => {
    const docs = lerDocumentos(pastaDocumentos());
    // Uma requisição por documento, as duas ao mesmo tempo. As funções de
    // src/fiscal/online.ts não lançam: falha de rede vira "sem conexão".
    const { uf } = await empresaAtual();
    const [st, tipi] = await Promise.all([
      verificarST(docs.st, buscar, uf),
      verificarTipi(docs.tipi, buscar),
    ]);
    verificacao.set('st', st);
    verificacao.set('tipi', tipi);
  })().finally(() => {
    verificando = null;
  });
  avisarJanelas();
  await verificando;
  avisarJanelas();
}

/** Downloads em andamento: dois cliques (ou duas janelas) não baixam duas vezes. */
const baixando = new Set<TipoOnline>();

async function baixar(tipo: TipoOnline): Promise<ResultadoImportarDocumento> {
  if (baixando.has(tipo)) return { status: 'cancelado' };
  baixando.add(tipo);
  try {
    return await baixarEImportar(tipo);
  } finally {
    baixando.delete(tipo);
  }
}

async function baixarEImportar(
  tipo: TipoOnline,
): Promise<ResultadoImportarDocumento> {
  const r = verificacao.get(tipo);
  const url = r?.disponivel?.url;
  if (!r || r.estado !== 'nova' || !url || !urlPermitida(tipo, url))
    return {
      status: 'erro',
      formato: false,
      mensagem: 'Verifique de novo antes de baixar.',
      estado: await estado(),
    };
  let baixado: Awaited<ReturnType<typeof baixarArquivo>>;
  try {
    baixado = await baixarArquivo(tipo, url, buscar, (recebido, total) =>
      avisarProgresso({ tipo, recebido, total, fim: false }),
    );
  } catch (erro) {
    return {
      status: 'erro',
      formato: false,
      // O redirecionamento já é uma frase inteira para a pessoa.
      mensagem:
        erro instanceof RedirecionamentoError
          ? `${erro.message} ${anterior(tipo)}`
          : `Não foi possível baixar: ${mensagem(erro)}. ${anterior(tipo)}`,
      estado: await estado(),
    };
  } finally {
    avisarProgresso({ tipo, recebido: 0, total: null, fim: true });
  }
  const { dados, nome, data } = baixado;
  const resultado = await importar(tipo, dados, nome, {
    url,
    data: data ?? r.disponivel?.data ?? null,
    tamanho: r.disponivel?.tamanho ?? dados.length,
    versao: r.disponivel?.versao ?? null,
    baixadoEm: new Date().toISOString(),
  });
  if (resultado.status === 'ok') {
    verificacao.set(tipo, {
      ...r,
      estado: 'atualizado',
      detalhe: 'Baixado e importado agora.',
      disponivel: null,
    });
    avisarJanelas();
    resultado.estado = await estado();
  }
  return resultado;
}

const FILTROS: Record<TipoDocumento, Electron.FileFilter[]> = {
  st: [{ name: 'Planilha de ST (.xlsx)', extensions: ['xlsx'] }],
  tipi: [{ name: 'TIPI (.xlsx ou texto .txt)', extensions: ['xlsx', 'txt'] }],
  combustiveis: [
    { name: 'Planilha de combustíveis (.xlsx)', extensions: ['xlsx'] },
  ],
};

export function registrarDocumentos(ler: () => Promise<Empresa>): void {
  lerEmpresa = ler;
  tratar('documentos', () => estado());

  // Cadastro do sistema de gestão: mesmo lugar e mesmo aviso às janelas.
  registrarCadastro(pastaDocumentos, estado, () => avisarJanelas());

  tratar('analisar-st', (_event, pedido: unknown) => analisar(pedido));

  tratar('lembrar-decisao', async (_event, d: unknown) => {
    if (!decisaoValida(d)) return false;
    await mudarDecisoes((todas) => {
      todas[chaveDecisao(d.raizCnpj, d.cProd)] = d;
    });
    avisarJanelas();
    return true;
  });

  tratar('esquecer-decisao', async (_event, chave: unknown) => {
    if (typeof chave !== 'string') return false;
    await mudarDecisoes((todas) => {
      delete todas[chave];
    });
    avisarJanelas();
    return true;
  });

  tratar('lembrar-codigo-casa', async (_event, d: unknown) => {
    if (!decisaoCodigoCasaValida(d)) return false;
    await mudarArquivo((a) => {
      a.codigosCasa[chaveCodigoCasa(d.raizCnpj, d.cProd)] =
        limparDecisaoCodigoCasa(d);
    });
    avisarJanelas();
    return true;
  });

  tratar('esquecer-codigo-casa', async (_event, chave: unknown) => {
    if (typeof chave !== 'string') return false;
    await mudarArquivo((a) => {
      delete a.codigosCasa[chave];
    });
    avisarJanelas();
    return true;
  });

  tratar(
    'importar-documento',
    async (event, tipo: unknown): Promise<ResultadoImportarDocumento> => {
      if (!ehTipo(tipo)) return { status: 'cancelado' };
      const janela = BrowserWindow.fromWebContents(event.sender);
      const opcoes: Electron.OpenDialogOptions = {
        title: `Carregar ${NOME_DOCUMENTO[tipo]}`,
        filters: FILTROS[tipo],
        properties: ['openFile'],
      };
      const { canceled, filePaths } = janela
        ? await dialog.showOpenDialog(janela, opcoes)
        : await dialog.showOpenDialog(opcoes);
      if (canceled || filePaths.length === 0) return { status: 'cancelado' };
      let dados: Uint8Array;
      try {
        // Tamanho antes de ler: nada acima do limite do download vai para a
        // memória (as planilhas reais têm de 15 KB a 1 MB).
        const tamanho = (await stat(filePaths[0])).size;
        if (tamanho > LIMITE_DOWNLOAD)
          return {
            status: 'erro',
            formato: false,
            mensagem: `${path.basename(filePaths[0])} tem ${Math.ceil(tamanho / (1024 * 1024))} MB, grande demais para um documento de referência (limite de ${LIMITE_DOWNLOAD / (1024 * 1024)} MB). Nenhum dado dele foi usado. ${anterior(tipo)}`,
            estado: await estado(),
          };
        dados = new Uint8Array(await readFile(filePaths[0]));
      } catch (erro) {
        return {
          status: 'erro',
          formato: false,
          mensagem: `Não foi possível ler ${path.basename(filePaths[0])}: ${mensagem(erro)}`,
          estado: await estado(),
        };
      }
      return importar(
        tipo,
        dados,
        path.basename(filePaths[0]),
        null,
        false,
        event.sender,
      );
    },
  );

  // Planilha com segmentos não lidos: a pessoa confirmou que pode usar o resto.
  tratar(
    'confirmar-parcial',
    async (event, token: unknown): Promise<ResultadoImportarDocumento> => {
      const p = typeof token === 'string' ? pendentes.get(token) : undefined;
      if (!p) return { status: 'cancelado' };
      pendentes.delete(token as string);
      const r = await importar(
        p.tipo,
        p.dados,
        p.nome,
        p.servidor,
        true,
        event.sender,
      );
      const v = ehTipoOnline(p.tipo) ? verificacao.get(p.tipo) : undefined;
      if (
        r.status === 'ok' &&
        p.servidor &&
        v?.estado === 'nova' &&
        ehTipoOnline(p.tipo)
      ) {
        verificacao.set(p.tipo, {
          ...v,
          estado: 'atualizado',
          detalhe: 'Baixado e importado agora.',
          disponivel: null,
        });
        r.estado = await estado();
      }
      return r;
    },
  );

  // Aviso de erro fechado pela pessoa: a recusa some e o documento volta ao
  // estado de antes da tentativa (o carregado, "Faltando" ou "Opcional").
  tratar(
    'descartar-recusa',
    async (_event, tipo: unknown): Promise<EstadoDocumentos> => {
      if (ehTipo(tipo) && recusado.delete(tipo)) avisarJanelas();
      return estado();
    },
  );

  tratar('cancelar-parcial', (_event, token: unknown) => {
    if (typeof token === 'string') pendentes.delete(token);
  });

  // Remover: o documento volta a "faltando" (a ferramenta pede o arquivo).
  tratar(
    'remover-documento',
    async (_event, tipo: unknown): Promise<EstadoDocumentos> => {
      if (ehTipo(tipo)) {
        removerDocumento(tipo, pastaDocumentos());
        await rm(path.join(pastaDocumentos(), arqLeitura(tipo)), {
          force: true,
        });
        if (ehTipoOnline(tipo)) verificacao.delete(tipo);
        recusado.delete(tipo);
        avisarJanelas();
      }
      return estado();
    },
  );

  tratar(
    'preferencias-documentos',
    async (_event, p: unknown): Promise<EstadoDocumentos> => {
      const atual = await lerPreferencias();
      const novo =
        typeof p === 'object' && p !== null
          ? (p as Partial<PreferenciasDocumentos>)
          : {};
      const prefs: PreferenciasDocumentos = {
        verificacaoOnline:
          typeof novo.verificacaoOnline === 'boolean'
            ? novo.verificacaoOnline
            : atual.verificacaoOnline,
        verificarAoAbrir:
          typeof novo.verificarAoAbrir === 'boolean'
            ? novo.verificarAoAbrir
            : atual.verificarAoAbrir,
        // Só vira true: a pergunta da coluna Código da casa é feita uma vez.
        colunaCodigoCasaPerguntada:
          novo.colunaCodigoCasaPerguntada === true ||
          atual.colunaCodigoCasaPerguntada,
      };
      await gravarPreferencias(prefs);
      // Desligado, o resultado antigo some junto: nada de internet à mostra.
      if (!prefs.verificacaoOnline) verificacao.clear();
      avisarJanelas();
      return estado();
    },
  );

  tratar('verificar-documentos', async (): Promise<EstadoDocumentos> => {
    if ((await lerPreferencias()).verificacaoOnline) await verificarAgora();
    return estado();
  });

  tratar(
    'baixar-documento',
    async (_event, tipo: unknown): Promise<ResultadoImportarDocumento> => {
      if (!ehTipoOnline(tipo) || !(await lerPreferencias()).verificacaoOnline)
        return { status: 'cancelado' };
      return baixar(tipo);
    },
  );

  // Só as páginas oficiais conhecidas; nada vindo da tela.
  tratar('abrir-pagina-documento', async (_event, tipo: unknown) => {
    if (ehTipoOnline(tipo))
      await shell.openExternal(
        paginaDocumento(tipo, (await empresaAtual()).uf),
      );
  });
}

/** "Verificar ao abrir o app": uma vez por abertura, se a pessoa ligou as duas opções. */
export async function verificarAoAbrir(): Promise<void> {
  const p = await lerPreferencias();
  if (p.verificacaoOnline && p.verificarAoAbrir) await verificarAgora();
}
