// Monta a tela a partir do objeto Nota. Todo texto vindo do XML entra no DOM
// por textContent, nunca por innerHTML.

// Os estilos são carregados por <link> em index.html, não por import aqui.

import {
  classeColuna,
  colunasDaNota,
  ID_ANOTACAO,
  type ColunaItem,
} from './nfe/colunas';
import {
  caminhosPresentes,
  campoDoCatalogo,
  camposForaDoCatalogo,
  PREFIXO_XML,
} from './nfe/catalogo';
import { configPadrao, idDaAnotacao, problemaTitulo } from './nfe/config';
import type { FerramentaJanela } from './nfe/ferramentas';
import {
  itensCfopManual,
  resumoCfops,
  TITULO_COLUNA_CFOP,
} from './nfe/resumoCfop';
import {
  ROTULO_SITUACAO as ROTULO_SITUACAO_RECENTE,
  situacaoNota,
  textoAcesso,
} from './nfe/recentes';
import {
  abrirFerramentaST,
  DESCRICAO_FERRAMENTA_ST,
  itensParaAnalise,
  TITULO_FERRAMENTA_ST,
} from './ferramentaST';
import { montarCopia } from './nfe/copia';
import {
  AVISO_COPIA_IMPORTACAO,
  MOTIVO_SEM_DANFE_IMPORTACAO,
  montarImportacao,
  planejarImportacao,
  SUFIXO_IMPORTACAO,
  type DadosCadastroItem,
} from './nfe/importacao';
import {
  AJUDA_IMPORTACAO,
  confirmarImportacao,
  motivoSemImportacao,
} from './importacaoTela';
import { destinoAnotacao, type TeclaAnotacao } from './nfe/navegacao';
import { nomeBaseArquivo, problemaNomeArquivo } from './nfe/nome';
import {
  ROTULO_ORIENTACAO,
  type Orientacao,
  type PlanoFolha,
} from './nfe/folha';
import {
  lerArquivo,
  lerDocumento,
  localizarOriginal,
  NaoEhNfeError,
  type ArquivoLido,
} from './nfe/parser';
import { ArquivoRecusadoError } from './seguranca/xml';
import {
  colunasOrdenaveis,
  criterioValido,
  descreverOrdem,
  ORDEM_NOTA,
  ordenarItens,
  type Ordem,
} from './nfe/ordem';
import { lerDanfe, motivoNaoSuportado, type DadosDanfe } from './danfe/dados';
import { montarDanfe } from './danfe/danfe';
import type { Anotacoes, Endereco, Item, Nota } from './nfe/tipos';
import * as f from './nfe/formato';
import {
  avisosDaNota,
  BOTAO_ABRIR_CONFERIDO,
  botaoFicarConferido,
  DIAS_AVISO_VENCIMENTO_PADRAO,
  DIAS_NOTA_ANTIGA_PADRAO,
  ID_QTD_RECEBIDA,
  situacaoDestino,
  textoAviso,
  type Aviso,
  type Conferido,
} from './nfe/avisos';
import {
  expansaoLateral,
  resumoConferencia,
  type ResumoConferencia,
} from './nfe/conferencia';
import { criarPainel } from './painelConferencia';
import {
  abrirAreaDocumentos,
  aoCarregarCadastro,
  aoFecharErroDocumento,
  atualizarAreaDocumentos,
  progressoAreaDocumentos,
} from './areaDocumentos';
import {
  linhasArquivos,
  pastilhasDocumentos,
  type LinhaDocumento,
  type TipoArquivo,
} from './estadoDocumentos';
import {
  abrirDetalhe,
  atualizarDetalhe,
  fecharDetalhe,
  type AcoesDetalhe,
} from './detalheDocumento';
import { NOME_CADASTRO, textoCadastroCarregado } from './cadastro/documento';
import {
  NOME_DOCUMENTO,
  aPlanilhaST,
  definirUfDocumentos,
  mensagemOutraUf,
} from './fiscal/documentos';
import { MOTIVO_SEM_UF } from './empresa';
import { rotuloDocumento } from './leituraDocumentos';
import {
  abrirEditorColunas,
  atualizarEditor,
  editorAberto,
} from './editorColunas';
import {
  botao,
  comSetasDeRolagem,
  el,
  icone,
  iconeEstado,
  marcaEstado,
  navegarMenu,
  type Filho,
} from './dom';
import { perguntar, pedirNomeCopia } from './dialogos';
import {
  mostrarAvisoRascunhos,
  perguntarRascunhoDaNota,
} from './avisoRascunhos';
import {
  textoImportarRepetido,
  textoRestaurarPadrao,
} from './nfe/textosPerfis';
import {
  copiaParaFolha,
  desmontarFolha,
  montarFolha,
  planoDaTabela,
} from './folhaTabela';
import { ICONES } from './icones';
import { A4, mmParaPx } from './nfe/folha';
import {
  ROTULO_FOLHAS,
  orientacaoDaFolha,
  zoomParaLargura,
  type ArranjoFolhas,
} from './nfe/folhasDanfe';
import { desenharMiniatura } from './miniaturaFolha';
import {
  criarPainelLeitura,
  type EstadoLeitura,
  type ModoLeitura,
} from './painelLeitura';
import './rolagemPagina';
import { criarRolagemArea } from './rolagemArea';
import {
  aoLerXml,
  arquivoXml,
  esconderXml,
  lerXml,
  mostrarXml,
  novoDocumentoXml,
  textoXml,
} from './leitorXml/tela';
import {
  prepararDocumento,
  type DocumentoMontavel,
} from './docfiscal/documento';
import { COM_ARTIGO, MOTIVO_DESCONHECIDO, NOME_FISCAL } from './docfiscal/tipo';
// Cada documento auxiliar se registra ao ser importado.
import './docfiscal/danfse';
import './docfiscal/dacte';
import './docfiscal/evento';
import { lerNfce, montarDanfeNfce } from './docfiscal/nfce';
import { formatarTamanho } from './leitorXml/formato';
import {
  esconderFormato,
  mostrarFormato,
  novoDocumentoFormato,
} from './formatoOriginal/tela';
import {
  abrirConfiguracoes,
  atualizarConfiguracoes,
  ligarConfiguracoes,
} from './configuracoes';
import { mostrarBoasVindas } from './boasVindas';
import { criarCodigoCasa } from './codigoCasaTela';
import { ID_CODIGO_CASA, type EscolhaCodigoCasa } from './cadastro/codigoCasa';
import {
  ferramentasPadrao,
  ferramentasVisiveis,
  type FerramentasPerfil,
} from './nfe/ferramentasPerfil';

// ---------- utilitários de DOM ----------

function $(id: string): HTMLElement {
  const e = document.getElementById(id);
  if (!e) throw new Error(`Elemento #${id} não encontrado`);
  return e;
}

/** Par rótulo/valor. Some (null) quando o valor está vazio. */
function campo(rotulo: string, valor: string, classe = ''): HTMLElement | null {
  if (!valor) return null;
  return el(
    'div',
    `campo ${classe}`.trim(),
    el('dt', 'campo__rotulo', rotulo),
    el('dd', 'campo__valor', valor),
  );
}

/** Lista de campos. Some quando todos estão vazios. */
function campos(...itens: (HTMLElement | null)[]): HTMLElement | null {
  const validos = itens.filter((i): i is HTMLElement => i !== null);
  if (validos.length === 0) return null;
  return el('dl', 'campos', ...validos);
}

/** Seção com título. Some quando não tem conteúdo. */
function secao(
  titulo: string,
  classe: string,
  ...conteudo: Filho[]
): HTMLElement | null {
  const validos = conteudo.filter(
    (c) => c !== null && c !== undefined && c !== false,
  );
  if (validos.length === 0) return null;
  return el(
    'section',
    `secao ${classe}`,
    el('h2', 'secao__titulo', titulo),
    ...validos,
  );
}

function juntar(partes: string[], sep: string): string {
  return partes.filter((p) => p !== '').join(sep);
}

// ---------- descrição de códigos do XML ----------

const MOD_FRETE: Record<string, string> = {
  '0': 'Por conta do remetente (CIF)',
  '1': 'Por conta do destinatário (FOB)',
  '2': 'Por conta de terceiros',
  '3': 'Transporte próprio por conta do remetente',
  '4': 'Transporte próprio por conta do destinatário',
  '9': 'Sem ocorrência de transporte',
};

const TP_NF: Record<string, string> = {
  '0': 'Entrada',
  '1': 'Saída',
};

function codigoDescrito(
  codigo: string,
  tabela: Record<string, string>,
): string {
  if (!codigo) return '';
  const desc = tabela[codigo];
  return desc ? `${codigo}: ${desc}` : codigo;
}

// ---------- seções ----------

function textoEndereco(e: Endereco): string {
  const municipio = juntar([e.xMun, e.UF], '/');
  return juntar(
    [
      juntar([e.xLgr, e.nro], ', '),
      e.xBairro,
      municipio,
      e.CEP ? `CEP ${f.cep(e.CEP)}` : '',
    ],
    ', ',
  );
}

function blocoEmitente(n: Nota): HTMLElement | null {
  const e = n.emitente;
  const conteudo = campos(
    campo('Razão social', e.xNome, 'campo--destaque'),
    campo('Nome fantasia', e.xFant),
    campo('CNPJ', f.cnpj(e.CNPJ)),
    campo('Inscrição estadual', e.IE),
    campo('Endereço', textoEndereco(e.endereco), 'campo--largo'),
    campo('Fone', f.fone(e.endereco.fone)),
  );
  return secao('Emitente', 'secao--parte', conteudo);
}

function blocoDestinatario(n: Nota): HTMLElement | null {
  const d = n.destinatario;
  const conteudo = campos(
    campo('Razão social', d.xNome, 'campo--destaque'),
    campo('CNPJ', f.cnpj(d.CNPJ)),
    campo('CPF', f.cpf(d.CPF)),
    campo('Inscrição estadual', d.IE),
    campo('Endereço', textoEndereco(d.endereco), 'campo--largo'),
    campo('Fone', f.fone(d.endereco.fone)),
  );
  return secao('Destinatário', 'secao--parte', conteudo);
}

/** Ícone de copiar (dois retângulos). */
const iconeCopiar = () => icone('M9 9h11v11H9z', 'M5 15H4V4h11v1');

/** Chave de acesso só com os 44 dígitos, sem espaço. */
function chaveSemEspaco(): string {
  return (aberto?.lido.nota.chave ?? '').replace(/\D/g, '');
}

async function copiar(texto: string, avisoSucesso: AvisoCopia): Promise<void> {
  try {
    const r = await window.psApi.areaTransferencia({
      tipo: 'copiar',
      texto,
      aviso: avisoSucesso,
    });
    if (r.status === 'copiado') mostrarSucesso(r.aviso);
  } catch (erro) {
    mostrarMensagem('Não foi possível copiar.', 'erro');
    console.error(erro);
  }
}

function blocoDadosNota(n: Nota): HTMLElement | null {
  const p = n.protocolo;
  const situacao = juntar([p.cStat, p.xMotivo], ' ');
  const chave = campo(
    'Chave de acesso',
    f.chaveAcesso(n.chave),
    'campo--largo campo--chave',
  );
  // Botão Copiar ao lado da chave: copia os 44 dígitos; a chave continua na
  // tela em blocos de quatro. Some na impressão.
  if (chave) {
    const botao = el(
      'button',
      'botao botao--claro botao--pequeno copiar-chave',
      iconeCopiar(),
      el('span', '', 'Copiar'),
    );
    botao.type = 'button';
    botao.setAttribute('aria-label', 'Copiar chave de acesso');
    botao.addEventListener(
      'click',
      () => void copiar(chaveSemEspaco(), 'Chave copiada'),
    );
    chave.querySelector('.campo__valor')?.append(botao);
  }
  const conteudo = campos(
    campo('Número', n.ide.nNF),
    campo('Série', n.ide.serie),
    campo('Data de emissão', f.dataHora(n.ide.dhEmi)),
    campo('Tipo', codigoDescrito(n.ide.tpNF, TP_NF)),
    campo('Natureza da operação', n.ide.natOp, 'campo--largo'),
    chave,
    campo('Protocolo de autorização', p.nProt),
    campo('Data de autorização', f.dataHora(p.dhRecbto)),
    campo('Situação', situacao, 'campo--largo'),
  );
  return secao('Dados da NF-e', 'secao--dados', conteudo);
}

// ---------- personalização (colunas e anotações extras) ----------

/**
 * Personalização da conferência em uso (src/nfe/config.ts). Começa na padrão
 * e é trocada pela salva logo na abertura do app.
 */
let configAtual: ConfigConferencia = configPadrao();

/**
 * Configuração com campos do XML fora do catálogo escolhidos no editor: vale
 * só para a nota aberta (`dono`) e não vai para o perfil. Outra nota, outro
 * perfil ou Restaurar padrão: deixa de valer.
 */
let configNota: { dono: object; config: ConfigConferencia } | null = null;

/** A configuração em uso na nota aberta (com os campos só dela, se houver). */
function configEmUso(): ConfigConferencia {
  return configNota && aberto && configNota.dono === aberto
    ? configNota.config
    : configAtual;
}

/** Itens da nota aberta (para saber que campos ela tem), ou null. */
const itensAbertos = () => aberto?.lido.nota.itens ?? null;

/**
 * Todas as colunas da tabela de itens, na ordem e visibilidade da
 * configuração; as ligadas cujo campo não existe na nota ficam escondidas.
 */
const colunasAtuais = (): ColunaItem[] => colunasComCasa(configEmUso());

/**
 * As colunas da configuração para a nota aberta, com a do Código da casa
 * (que só existe com o cadastro carregado) lendo o estado da nota.
 */
function colunasComCasa(config: ConfigConferencia): ColunaItem[] {
  return colunasDaNota(config, itensAbertos(), codigoCasa.comCadastro()).map(
    (c) =>
      c.id === ID_CODIGO_CASA
        ? { ...c, valor: (i: Item) => codigoCasa.texto(i) }
        : c,
  );
}

/**
 * Código da casa (src/codigoCasaTela.ts): mudou um item, redesenha a célula
 * dele; mudou tudo (o motor respondeu, o cadastro chegou ou saiu), remonta a
 * tabela se a coluna apareceu ou sumiu, senão as células. O painel e a
 * marca de alteração não salva acompanham.
 */
let casaComCadastro = false;
const codigoCasa = criarCodigoCasa({
  mudou(nItem) {
    if (codigoCasa.comCadastro() !== casaComCadastro) {
      casaComCadastro = codigoCasa.comCadastro();
      aplicarConfig(configAtual, configNota?.config ?? null);
    } else if (aberto && conferenciaMontada) {
      const itens = aberto.lido.nota.itens.filter(
        (i) => nItem === null || i.nItem === nItem,
      );
      for (const i of itens) {
        const td = corposItens
          .get(i.nItem)
          ?.querySelector<HTMLTableCellElement>(
            `td.col-${CSS.escape(ID_CODIGO_CASA)}`,
          );
        if (td) codigoCasa.celula(i, td, true);
      }
    }
    if (aberto) atualizarAvisos();
    atualizarPendentes();
  },
});

/** true se a coluna é de um campo do XML que não está no catálogo. */
const foraDoCatalogo = (id: string) =>
  id.startsWith(PREFIXO_XML) && !campoDoCatalogo(id);

/**
 * Passa a usar `nova`: a ordem que dependia de uma coluna escondida volta à
 * ordem da nota, e a conferência aberta é montada de novo (as anotações
 * digitadas ficam, inclusive as de colunas escondidas ou removidas).
 * `daNota`: a configuração com campos fora do catálogo, só para a nota.
 */
function aplicarConfig(
  nova: ConfigConferencia,
  daNota: ConfigConferencia | null = null,
): void {
  configAtual = nova;
  configNota = daNota && aberto ? { dono: aberto, config: daNota } : null;
  if (!criterioValido(ordemAtual.criterio, colunasAtuais()))
    ordemAtual = ORDEM_NOTA;
  if (!aberto || !conferenciaMontada || notaEl.hidden) {
    conferenciaMontada = false;
    return;
  }
  const y = areaDoc.scrollTop;
  notaEl.replaceChildren(...conteudoNota(aberto.lido.nota));
  aplicarOrdem();
  atualizarAvisos();
  areaDoc.scrollTop = y;
}

/** Abre o painel Editar colunas; Aplicar salva e remonta a tabela. */
/**
 * Perfis de configuração (src/nfe/perfis.ts): a lista, o ativo e a
 * configuração dele. Trocam em todas as janelas ao mesmo tempo.
 */
let perfisAtual: EstadoPerfis | null = null;

/** Passa a usar estes perfis: a configuração do ativo vale na tela na hora. */
function aplicarPerfis(estado: EstadoPerfis): void {
  perfisAtual = estado;
  atualizarSeletorPerfil();
  aplicarConfig(estado.config);
  // O perfil ativo também escolhe as ferramentas do painel.
  painel.atualizarFerramentas();
  atualizarConfiguracoes();
}

/** Aplica os perfis de um resultado que deu certo e o devolve. */
function aoGravar<R extends { status: string }>(r: R): R {
  if (r.status === 'ok')
    aplicarPerfis((r as unknown as { estado: EstadoPerfis }).estado);
  return r;
}

/**
 * Importar perfil: lê e valida o arquivo; se o nome já existe, pergunta se
 * substitui o perfil com esse nome ou mantém os dois ("<nome> (2)").
 */
async function importarPerfil(): Promise<
  | { status: 'ok'; estado: EstadoPerfis; nome: string; copia?: string }
  | { status: 'cancelado' }
  | { status: 'erro'; mensagem: string }
> {
  const lido = await window.psApi.importarPerfil();
  if (lido.status !== 'lido') return lido;
  let modo: 'substituir' | 'manter' = 'manter';
  if (lido.existe) {
    // O foco começa no Importar como cópia, que não muda nada que já existe.
    const r = await perguntar({
      titulo: 'Perfil com o mesmo nome',
      texto: textoImportarRepetido(lido.perfil.nome, lido.nomeCopia),
      botoes: [
        { rotulo: 'Cancelar', valor: 'cancelar' },
        { rotulo: 'Substituir', valor: 'substituir', perigo: true },
        { rotulo: 'Importar como cópia', valor: 'manter', principal: true },
      ],
      cancelar: 'cancelar',
    });
    if (r === 'cancelar') return { status: 'cancelado' };
    modo = r;
  }
  const antes = new Set(perfisAtual?.lista.map((p) => p.id));
  const r = aoGravar(await window.psApi.adicionarPerfil(lido.perfil, modo));
  if (r.status === 'erro') return r;
  // O nome com que ficou: o do perfil novo, ou o substituído.
  const novo = r.estado.lista.find((p) => !antes.has(p.id));
  return {
    status: 'ok',
    estado: r.estado,
    nome: novo?.nome ?? lido.perfil.nome,
    copia: r.copia,
  };
}

/**
 * Restaurar padrão: confirma no visual do app (o foco começa no Cancelar) e
 * volta o perfil ativo ao padrão, com a cópia em perfis-excluidos antes.
 */
async function restaurarPadrao(): Promise<
  ResultadoPerfis | { status: 'cancelado' }
> {
  const nome = (perfisAtual ?? (await window.psApi.perfis())).nomeAtivo;
  const r = await perguntar({
    titulo: 'Restaurar padrão',
    texto: textoRestaurarPadrao(nome),
    botoes: [
      { rotulo: 'Cancelar', valor: 'cancelar' },
      { rotulo: 'Restaurar', valor: 'restaurar', perigo: true },
    ],
    cancelar: 'cancelar',
  });
  if (r !== 'restaurar') return { status: 'cancelado' };
  return aoGravar(await window.psApi.restaurarConfig());
}

/**
 * Abre o painel Editar colunas com os perfis. Aplicar grava no perfil ativo
 * e avisa "Alterações salvas no perfil <nome>".
 */
async function editarColunas(nosPerfis = false): Promise<void> {
  const estado = perfisAtual ?? (await window.psApi.perfis());
  // O painel abre com o que está na tela: com os campos fora do catálogo
  // escolhidos para esta nota, se houver.
  abrirEditorColunas(
    { ...estado, config: structuredClone(configEmUso()) },
    {
      aplicar: async (nova) => {
        // Campo fora do catálogo vale só para a nota aberta: o perfil grava
        // sem ele, e a tela usa a configuração inteira.
        const doPerfil = {
          ...nova,
          colunas: nova.colunas.filter((c) => !foraDoCatalogo(c.id)),
        };
        const temDaNota = doPerfil.colunas.length !== nova.colunas.length;
        const r = aoGravar(
          await window.psApi.gravarConfigConferencia(doPerfil),
        );
        if (r.status === 'ok') {
          if (temDaNota) aplicarConfig(r.estado.config, nova);
          mostrarSucesso(`Alterações salvas no perfil ${r.estado.nomeAtivo}`);
        }
        return r;
      },
      campos: () => {
        const itens = itensAbertos();
        return itens && itens.length > 0
          ? {
              presentes: caminhosPresentes(itens),
              fora: camposForaDoCatalogo(itens),
            }
          : null;
      },
      cadastroCarregado: () => codigoCasa.comCadastro(),
      ativar: async (id) => aoGravar(await window.psApi.ativarPerfil(id)),
      criar: async (nome) => aoGravar(await window.psApi.criarPerfil(nome)),
      renomear: async (id, nome) =>
        aoGravar(await window.psApi.renomearPerfil(id, nome)),
      excluir: async (id) => aoGravar(await window.psApi.excluirPerfil(id)),
      exportar: () => window.psApi.exportarPerfil(),
      mostrarExportado: () => window.psApi.mostrarPerfilExportado(),
      importar: importarPerfil,
      restaurar: restaurarPadrao,
      plano: planoComConfig,
      tabelaFolha: (config, itens, exemplo) =>
        copiaParaFolha(
          // As colunas que a nota aberta tem (a tabela, com os itens de
          // exemplo, é só para a miniatura).
          montarTabelaItens(colunasComCasa(config), itens, false, exemplo),
        ),
    },
    nosPerfis,
  );
}

// ---------- botão de perfil (barra preta) ----------

const btnPerfil = $('btn-perfil') as HTMLButtonElement;
const perfilNome = $('perfil-nome');
const menuPerfil = $('menu-perfil');

/** Itens do menu (perfis, Gerenciar perfis... e Configurações), na ordem da tela. */
const itensMenuPerfil = (): HTMLButtonElement[] => [
  ...menuPerfil.querySelectorAll<HTMLButtonElement>('button'),
];

/** O nome do perfil ativo na etiqueta; com o menu aberto, fecha (a lista mudou). */
function atualizarSeletorPerfil(): void {
  if (!perfisAtual) return;
  perfilNome.textContent = perfisAtual.nomeAtivo;
  if (!menuPerfil.hidden) fecharMenuPerfil();
}

function fecharMenuPerfil(focarBotao = false): void {
  if (menuPerfil.hidden) return;
  menuPerfil.hidden = true;
  btnPerfil.setAttribute('aria-expanded', 'false');
  if (focarBotao) btnPerfil.focus();
}

async function abrirMenuPerfil(): Promise<void> {
  const estado = perfisAtual ?? (await window.psApi.perfis());
  perfisAtual = estado;
  const itens = estado.lista.map((p) => {
    const ativo = p.id === estado.ativo;
    const b = el(
      'button',
      'menu-app__item perfil-rapido__opcao',
      icone(...ICONES.pessoa),
      el('span', 'menu-app__rotulo', p.nome),
      ativo ? icone(...ICONES.marcado) : el('span', 'menu-app__vazio'),
    );
    b.type = 'button';
    b.setAttribute('role', 'menuitemradio');
    b.setAttribute('aria-checked', String(ativo));
    b.addEventListener('click', () => void trocarPerfil(p.id, ativo));
    return b;
  });
  const gerenciar = el(
    'button',
    'menu-app__item menu-app__item--secundario perfil-rapido__opcao--gerenciar',
    el('span', 'menu-app__rotulo', 'Gerenciar perfis...'),
  );
  gerenciar.type = 'button';
  gerenciar.setAttribute('role', 'menuitem');
  gerenciar.addEventListener('click', () => {
    fecharMenuPerfil();
    void editarColunas(true);
  });
  const configuracoes = el(
    'button',
    'menu-app__item perfil-rapido__opcao--config',
    icone(...ICONES.engrenagem),
    el('span', 'menu-app__rotulo', 'Configurações'),
  );
  configuracoes.type = 'button';
  configuracoes.setAttribute('role', 'menuitem');
  configuracoes.addEventListener('click', () => {
    fecharMenuPerfil();
    abrirConfiguracoes();
  });
  menuPerfil.replaceChildren(
    el('p', 'menu-app__titulo', 'Perfil'),
    ...itens,
    gerenciar,
    el('hr', 'menu-app__separador'),
    configuracoes,
  );
  menuPerfil.hidden = false;
  btnPerfil.setAttribute('aria-expanded', 'true');
  // O foco começa no perfil ativo; as setas seguem daí.
  (
    menuPerfil.querySelector<HTMLElement>('[aria-checked="true"]') ??
    itensMenuPerfil()[0]
  )?.focus();
}

async function trocarPerfil(id: string, jaAtivo: boolean): Promise<void> {
  fecharMenuPerfil(true);
  if (jaAtivo) return;
  const r = aoGravar(await window.psApi.ativarPerfil(id));
  if (r.status === 'ok') mostrarSucesso(`Perfil ${r.estado.nomeAtivo} ativo`);
  else mostrarMensagem(r.mensagem, 'erro');
}

btnPerfil.addEventListener('click', () => {
  if (menuPerfil.hidden) void abrirMenuPerfil();
  else fecharMenuPerfil();
});
menuPerfil.addEventListener('keydown', (e) =>
  navegarMenu(e, itensMenuPerfil(), fecharMenuPerfil),
);
document.addEventListener('mousedown', (e) => {
  const alvo = e.target as Node;
  if (!menuPerfil.contains(alvo) && !btnPerfil.contains(alvo))
    fecharMenuPerfil();
});

/**
 * Anotações digitadas na tela, por coluna e nItem. Texto vazio não fica
 * guardado. Guarda também as de colunas escondidas ou removidas da
 * configuração: vão de novo para o .psxml e voltam se a coluna voltar.
 */
const anotacoes: Anotacoes = new Map();
/** Anotações como estavam no último abrir ou salvar. */
const anotacoesGravadas: Anotacoes = new Map();
/**
 * Título de cada coluna de anotação lido do .psxml aberto: regrava com o
 * mesmo título uma coluna que não está mais na configuração.
 */
const titulosLidos = new Map<string, string>();
let pendentesInformado = false;

function copiarAnotacoes(origem: Anotacoes, destino: Anotacoes): void {
  destino.clear();
  for (const [id, m] of origem) destino.set(id, new Map(m));
}

/** true se alguma anotação (ou código da casa) mudou desde o último abrir ou salvar. */
function haAlteracoes(): boolean {
  // Cópia de importação: não salva .psxml, então nada fica "não salvo".
  if (aberto?.lido.copiaImportacao) return false;
  if (codigoCasa.alterado()) return true;
  const ids = new Set([...anotacoes.keys(), ...anotacoesGravadas.keys()]);
  for (const id of ids) {
    const atual = anotacoes.get(id) ?? new Map<string, string>();
    const gravada = anotacoesGravadas.get(id) ?? new Map<string, string>();
    if (atual.size !== gravada.size) return true;
    for (const [nItem, texto] of atual) {
      if (gravada.get(nItem) !== texto) return true;
    }
  }
  return false;
}

/**
 * Título de cada coluna com anotação, para a cópia editada: Anotação
 * primeiro, depois as extras na ordem da configuração e por fim as que só
 * existem no arquivo aberto (com o título lido dele).
 */
function titulosParaCopia(): Map<string, string> {
  const titulos = new Map<string, string>();
  for (const c of colunasAtuais()) if (c.anotacao) titulos.set(c.id, c.rotulo);
  for (const id of anotacoes.keys())
    if (!titulos.has(id)) titulos.set(id, titulosLidos.get(id) ?? id);
  const original = titulos.get(ID_ANOTACAO) ?? 'Anotação';
  titulos.delete(ID_ANOTACAO);
  return new Map([[ID_ANOTACAO, original], ...titulos]);
}

/** Repassa ao processo principal (que barra o fechamento) só quando muda. */
function atualizarPendentes(): void {
  const pendentes = haAlteracoes();
  rascunhoMudou(pendentes);
  if (pendentes === pendentesInformado) return;
  pendentesInformado = pendentes;
  window.psApi.informarPendentes(pendentes);
}

// ---------- rascunho das anotações não salvas (src/rascunhos.ts) ----------
// Com anotação não salva, a nota vai para um rascunho na pasta de dados 2 s
// depois da última alteração e quando a janela perde o foco (nunca a cada
// tecla). Sem alterações de novo (salvou, desfez), o rascunho sai. O mesmo
// sinal da pergunta de fechar: haAlteracoes.

/** Espera depois da última alteração antes de gravar o rascunho. */
const ESPERA_RASCUNHO_MS = 2000;
let temporizadorRascunho: number | null = null;
/** Mudou algo desde a última gravação do rascunho. */
let rascunhoAtrasado = false;
/** Há rascunho desta nota no disco (gravado aqui ou recuperado). */
let rascunhoNoDisco = false;

function pararTemporizadorRascunho(): void {
  if (temporizadorRascunho !== null) window.clearTimeout(temporizadorRascunho);
  temporizadorRascunho = null;
}

/** Alteração nas anotações ou na ordem: agenda ou apaga o rascunho. */
function rascunhoMudou(pendentes = haAlteracoes()): void {
  if (!pendentes) {
    pararTemporizadorRascunho();
    rascunhoAtrasado = false;
    if (rascunhoNoDisco) {
      rascunhoNoDisco = false;
      window.psRascunhos.apagar();
    }
    return;
  }
  if (!aberto) return;
  rascunhoAtrasado = true;
  pararTemporizadorRascunho();
  temporizadorRascunho = window.setTimeout(gravarRascunho, ESPERA_RASCUNHO_MS);
}

/** Grava agora o rascunho, se mudou algo desde a última vez. */
function gravarRascunho(): void {
  pararTemporizadorRascunho();
  if (!rascunhoAtrasado || !aberto || !haAlteracoes()) return;
  const n = aberto.lido.nota;
  let psxml: string;
  try {
    psxml = montarCopia(
      aberto.texto,
      anotacoes,
      titulosParaCopia(),
      ordemAtual,
      codigoCasa.paraSalvar(),
    );
  } catch (erro) {
    // Sem rascunho desta vez; a próxima alteração tenta de novo.
    console.error(erro);
    return;
  }
  window.psRascunhos.gravar({
    psxml,
    chave: n.chave,
    fornecedor: n.emitente.xFant || n.emitente.xNome,
    numero: n.ide.nNF,
    serie: n.ide.serie,
  });
  rascunhoAtrasado = false;
  rascunhoNoDisco = true;
}

/** Descartar (na pergunta de sair): o rascunho sai junto. */
function descartarRascunho(): void {
  pararTemporizadorRascunho();
  rascunhoAtrasado = false;
  rascunhoNoDisco = false;
  window.psRascunhos.apagar();
}

window.addEventListener('blur', gravarRascunho);

/** O estado atual passa a ser o gravado (depois de abrir ou salvar). */
function marcarGravadas(): void {
  copiarAnotacoes(anotacoes, anotacoesGravadas);
  codigoCasa.marcarSalvas();
  atualizarPendentes();
}

/**
 * Enter e Tab nas caixas de anotação da tela (src/nfe/navegacao.ts), na ordem
 * visual da tabela: lê as linhas do DOM, que já está na ordem escolhida.
 */
function navegarAnotacao(e: KeyboardEvent, campo: HTMLInputElement): void {
  if (e.isComposing || e.ctrlKey || e.altKey || e.metaKey) return;
  const tecla: TeclaAnotacao | null =
    e.key === 'Enter'
      ? e.shiftKey
        ? 'shift-enter'
        : 'enter'
      : e.key === 'Tab'
        ? e.shiftKey
          ? 'shift-tab'
          : 'tab'
        : null;
  if (!tecla || !tabelaItensEl) return;
  const grade = [
    ...tabelaItensEl.querySelectorAll('tbody.item > tr.item__linha'),
  ].map((tr) => [
    ...tr.querySelectorAll<HTMLInputElement>('input.anotacao__campo'),
  ]);
  const linha = grade.findIndex((campos) => campos.includes(campo));
  if (linha < 0) return;
  const destino = destinoAnotacao(
    grade.map((campos) => campos.length),
    linha,
    grade[linha].indexOf(campo),
    tecla,
  );
  if (destino === 'sair') return;
  e.preventDefault();
  if (destino !== 'ficar') grade[destino.linha][destino.coluna].focus();
}

/**
 * Célula de anotação (a coluna Anotação ou uma extra): na tela é um campo de
 * texto; na impressão o campo some e sai o espelho em texto (campos de
 * formulário nem sempre são impressos).
 */
function celulaAnotacao(
  i: Item,
  coluna: ColunaItem,
  td: HTMLTableCellElement,
  fonte: Anotacoes = anotacoes,
): HTMLElement {
  const campoTexto = el('input', 'anotacao__campo');
  campoTexto.type = 'text';
  campoTexto.value = fonte.get(coluna.id)?.get(i.nItem) ?? '';
  campoTexto.setAttribute('aria-label', `${coluna.rotulo} do item ${i.nItem}`);
  const espelho = el('div', 'anotacao__impressao', campoTexto.value);

  // Só a tabela da tela grava o que é digitado (as cópias são só para ver).
  if (fonte !== anotacoes) {
    td.append(campoTexto, espelho);
    return td;
  }
  // Ao entrar no campo o texto fica selecionado (o mouse não desfaz a seleção
  // no clique que deu o foco).
  let focoPeloMouse = false;
  campoTexto.addEventListener('mousedown', () => {
    focoPeloMouse = document.activeElement !== campoTexto;
  });
  campoTexto.addEventListener('mouseup', (e) => {
    if (!focoPeloMouse) return;
    focoPeloMouse = false;
    e.preventDefault();
  });
  campoTexto.addEventListener('focus', () => campoTexto.select());
  campoTexto.addEventListener('keydown', (e) => navegarAnotacao(e, campoTexto));
  campoTexto.addEventListener('input', () => {
    let daColuna = anotacoes.get(coluna.id);
    if (!daColuna) anotacoes.set(coluna.id, (daColuna = new Map()));
    if (campoTexto.value.trim()) daColuna.set(i.nItem, campoTexto.value);
    else daColuna.delete(i.nItem);
    if (daColuna.size === 0) anotacoes.delete(coluna.id);
    espelho.textContent = campoTexto.value;
    atualizarPendentes();
    if (coluna.id === ID_QTD_RECEBIDA) atualizarAvisos();
    if (coluna.id === idColunaCfop()) painel.atualizarFerramentas();
  });

  td.append(campoTexto, espelho);
  return td;
}

// ---------- ordem dos itens (modo Conferência) ----------

/** Ordem atual da tabela; vale para a tela, a impressão e o PDF. */
let ordemAtual: Ordem = ORDEM_NOTA;
/** Corpo (tbody) de cada item, por nItem: reordenar só move os nós. */
const corposItens = new Map<string, HTMLTableSectionElement>();
let tabelaItensEl: HTMLTableElement | null = null;
let botaoOrdenar: HTMLButtonElement | null = null;
let menuOrdenar: HTMLElement | null = null;
/** Botão × da barra de ordenação: volta à ordem da nota. */
let limparOrdem: HTMLButtonElement | null = null;

/** Critério do clique no título: a coluna Código ordena como texto. */
function criterioDaColuna(id: string): string {
  return id === 'codigo' ? 'codigo-texto' : id;
}

/** Opções do botão Ordenar, na ordem do menu. */
function opcoesOrdenar(): { rotulo: string; ordem: Ordem }[] {
  const opcoes = [
    { rotulo: 'Ordem da nota', ordem: ORDEM_NOTA },
    {
      rotulo: 'Agrupar por CST',
      ordem: { criterio: 'cst', direcao: 'asc' } as Ordem,
    },
  ];
  for (const c of colunasOrdenaveis(colunasAtuais())) {
    const variantes =
      c.id === 'codigo'
        ? [
            { criterio: 'codigo-texto', nome: 'Código (como texto)' },
            { criterio: 'codigo-numero', nome: 'Código (como número)' },
          ]
        : [{ criterio: c.id, nome: c.rotulo }];
    for (const v of variantes) {
      opcoes.push({
        rotulo: `${v.nome} crescente`,
        ordem: { criterio: v.criterio, direcao: 'asc' },
      });
      opcoes.push({
        rotulo: `${v.nome} decrescente`,
        ordem: { criterio: v.criterio, direcao: 'desc' },
      });
    }
  }
  return opcoes;
}

const mesmaOrdem = (a: Ordem, b: Ordem) =>
  a.criterio === b.criterio &&
  (a.criterio === 'nota' || a.criterio === 'cst' || a.direcao === b.direcao);

/** Aplica `ordemAtual`: move os tbody, atualiza setas, botão e menu. */
function aplicarOrdem(): void {
  if (!aberto || !tabelaItensEl) return;
  const ordenados = ordenarItens(
    aberto.lido.nota.itens,
    ordemAtual,
    anotacoes,
    colunasAtuais(),
  );
  for (const i of ordenados) {
    const corpo = corposItens.get(i.nItem);
    if (corpo) tabelaItensEl.append(corpo);
  }
  for (const th of tabelaItensEl.querySelectorAll<HTMLElement>(
    'th[data-ordenavel]',
  )) {
    const ativo =
      criterioDaColuna(th.dataset.coluna ?? '') === ordemAtual.criterio;
    th.setAttribute(
      'aria-sort',
      ativo
        ? ordemAtual.direcao === 'asc'
          ? 'ascending'
          : 'descending'
        : 'none',
    );
  }
  if (botaoOrdenar) mostrarOrdemAtual(botaoOrdenar, limparOrdem);
  for (const op of menuOrdenar?.querySelectorAll<HTMLElement>(
    '[role="menuitemradio"]',
  ) ?? []) {
    const o: Ordem = {
      criterio: op.dataset.criterio ?? '',
      direcao: op.dataset.direcao === 'desc' ? 'desc' : 'asc',
    };
    op.setAttribute('aria-checked', String(mesmaOrdem(o, ordemAtual)));
  }
}

/** Clique no título: crescente, decrescente, ordem da nota. */
function ordenarPelaColuna(id: string): void {
  const criterio = criterioDaColuna(id);
  if (ordemAtual.criterio !== criterio)
    ordemAtual = { criterio, direcao: 'asc' };
  else if (ordemAtual.direcao === 'asc')
    ordemAtual = { criterio, direcao: 'desc' };
  else ordemAtual = ORDEM_NOTA;
  aplicarOrdem();
  // A ordem vai no rascunho junto com as anotações (se há alteração).
  rascunhoMudou();
}

function fecharMenuOrdenar(focarBotao = false): void {
  if (!menuOrdenar || menuOrdenar.hidden) return;
  menuOrdenar.hidden = true;
  botaoOrdenar?.setAttribute('aria-expanded', 'false');
  if (focarBotao) botaoOrdenar?.focus();
}

function abrirMenuOrdenar(): void {
  if (!menuOrdenar) return;
  menuOrdenar.hidden = false;
  botaoOrdenar?.setAttribute('aria-expanded', 'true');
  menuOrdenar.querySelector<HTMLElement>('[aria-checked="true"]')?.focus();
}

/**
 * Escolha atual no botão da barra. Fora da ordem da nota ela fica em destaque
 * (fundo amarelo) e aparece o ×, que volta à ordem da nota.
 */
function mostrarOrdemAtual(
  botao: HTMLElement,
  limpar: HTMLButtonElement | null,
  ordem: Ordem = ordemAtual,
): void {
  const foraDaNota = ordem.criterio !== 'nota';
  const atual = botao.querySelector('.ordenar__atual');
  if (atual) {
    atual.textContent = descreverOrdem(ordem, colunasAtuais());
    atual.classList.toggle('ordenar__atual--destaque', foraDaNota);
  }
  if (limpar) limpar.hidden = !foraDaNota;
}

/**
 * Barra de ordenação acima da tabela, alinhada à esquerda: ícone, "Ordenar
 * por" e a escolha atual, que abre o menu de opções; fora da ordem da nota,
 * o × ao lado.
 */
function controleOrdenar(): HTMLElement {
  const botao = el(
    'button',
    'ordenar__botao',
    icone('M7 4v16', 'M4 7l3-3 3 3', 'M17 20V4', 'M14 17l3 3 3-3'),
    el('span', 'ordenar__rotulo', 'Ordenar por'),
    el('span', 'ordenar__atual'),
    icone(...ICONES.setaBaixo),
  );
  botao.type = 'button';
  const limpar = el('button', 'ordenar__limpar', icone(...ICONES.fechar));
  limpar.type = 'button';
  limpar.setAttribute('aria-label', 'Voltar à ordem da nota');
  mostrarOrdemAtual(botao, limpar);
  limparOrdem = limpar;
  limpar.addEventListener('click', () => {
    ordemAtual = ORDEM_NOTA;
    aplicarOrdem();
    rascunhoMudou();
    // O × some: o foco vai para a escolha, que continua ali.
    botaoOrdenar?.focus();
  });
  botaoOrdenar = botao;
  botaoOrdenar.id = 'btn-ordenar';
  botaoOrdenar.setAttribute('aria-haspopup', 'menu');
  botaoOrdenar.setAttribute('aria-expanded', 'false');
  botaoOrdenar.addEventListener('click', () => {
    if (menuOrdenar?.hidden) abrirMenuOrdenar();
    else fecharMenuOrdenar();
  });

  const itens: HTMLElement[] = [];
  opcoesOrdenar().forEach((op, idx) => {
    if (idx === 2) itens.push(el('hr', 'ordenar__separador'));
    const b = el('button', 'ordenar__opcao', op.rotulo);
    b.type = 'button';
    b.setAttribute('role', 'menuitemradio');
    b.dataset.criterio = op.ordem.criterio;
    b.dataset.direcao = op.ordem.direcao;
    b.addEventListener('click', () => {
      ordemAtual = op.ordem;
      aplicarOrdem();
      rascunhoMudou();
      fecharMenuOrdenar(true);
    });
    itens.push(b);
  });
  menuOrdenar = el('div', 'ordenar__menu', ...itens);
  menuOrdenar.id = 'menu-ordenar';
  menuOrdenar.setAttribute('role', 'menu');
  menuOrdenar.setAttribute('aria-label', 'Ordenar itens');
  menuOrdenar.hidden = true;
  menuOrdenar.addEventListener('keydown', (e) => {
    const ops = [
      ...(menuOrdenar?.querySelectorAll<HTMLElement>(
        '[role="menuitemradio"]',
      ) ?? []),
    ];
    const i = ops.indexOf(document.activeElement as HTMLElement);
    if (e.key === 'Escape') fecharMenuOrdenar(true);
    else if (e.key === 'ArrowDown') ops[(i + 1) % ops.length]?.focus();
    else if (e.key === 'ArrowUp')
      ops[(i - 1 + ops.length) % ops.length]?.focus();
    else return;
    e.preventDefault();
  });
  // Na mesma barra, à direita: o painel de colunas.
  const editar = el(
    'button',
    'botao botao--claro botao--pequeno ordenar__editar',
    icone(...ICONES.colunas),
    el('span', '', 'Editar colunas'),
  );
  editar.type = 'button';
  editar.id = 'btn-editar-colunas';
  editar.setAttribute('aria-haspopup', 'dialog');
  editar.addEventListener('click', () => {
    void editarColunas();
  });
  return el('div', 'ordenar', botaoOrdenar, limpar, menuOrdenar, editar);
}

/**
 * Elemento da tabela de itens com estas colunas e itens. `guardar`: é a
 * tabela da tela (guarda os tbody para reordenar e a própria tabela); sem
 * ele, é uma cópia (medida da folha) que não mexe no estado.
 */
/**
 * Descrição na tabela da tela: no máximo 3 linhas, com reticências (CSS,
 * .descricao__texto). Clicar na célula de uma descrição cortada mostra o
 * texto inteiro (a linha cresce); clicar de novo recolhe. Pelo teclado, o
 * texto cortado recebe foco e abre com Enter ou espaço.
 */
function celulaDescricao(td: HTMLTableCellElement, texto: string): HTMLElement {
  td.append(el('span', 'descricao__texto', texto));
  return td;
}

/** Vigia a largura da tabela da tela (uma por vez). */
let vigiaDescricoes: ResizeObserver | null = null;

/** Alterna a descrição inteira da célula (só se ela estava cortada). */
function alternarDescricao(td: HTMLElement): void {
  const texto = td.querySelector<HTMLElement>('.descricao__texto');
  if (!texto || texto.dataset.cortada === undefined) return;
  const aberta = texto.dataset.aberta === undefined;
  texto.toggleAttribute('data-aberta', aberta);
  texto.setAttribute('aria-expanded', String(aberta));
}

/**
 * Marca as descrições que passam de 3 linhas (cursor de clique, foco e
 * aria-expanded). Refeito quando a largura da tabela muda.
 */
function marcarDescricoesCortadas(tabela: HTMLElement): void {
  for (const texto of tabela.querySelectorAll<HTMLElement>(
    '.descricao__texto',
  )) {
    const aberta = texto.dataset.aberta !== undefined;
    const cortada = aberta || texto.scrollHeight > texto.clientHeight + 1;
    texto.toggleAttribute('data-cortada', cortada);
    if (cortada) {
      texto.tabIndex = 0;
      texto.setAttribute('role', 'button');
      texto.setAttribute('aria-expanded', String(aberta));
    } else {
      texto.removeAttribute('tabindex');
      texto.removeAttribute('role');
      texto.removeAttribute('aria-expanded');
    }
  }
}

function montarTabelaItens(
  colunasConfig: ColunaItem[],
  itens: Item[],
  guardar: boolean,
  fonte: Anotacoes = anotacoes,
): HTMLTableElement {
  const colunas = colunasConfig.filter((c) => c.visivel);
  const celula = <K extends 'th' | 'td'>(
    tag: K,
    c: ColunaItem,
    ...filhos: Filho[]
  ) => el(tag, classeColuna(c), ...filhos);

  // Título clicável (e por teclado): alterna crescente, decrescente e ordem
  // da nota. aria-sort mostra o estado, e o CSS desenha a seta.
  const thead = el(
    'thead',
    '',
    el(
      'tr',
      '',
      ...colunas.map((c) => {
        const th = celula('th', c, c.rotulo);
        th.dataset.ordenavel = '';
        th.dataset.coluna = c.id;
        th.tabIndex = 0;
        th.setAttribute('aria-sort', 'none');
        th.addEventListener('click', () => ordenarPelaColuna(c.id));
        th.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            ordenarPelaColuna(c.id);
          }
        });
        return th;
      }),
    ),
  );

  // Cada item em seu próprio tbody: a linha de infAdProd fica junto do item
  // (zebra e quebra de página tratam os dois como um bloco).
  if (guardar) corposItens.clear();
  const corpos = itens.map((i) => {
    const tbody = el(
      'tbody',
      'item',
      el(
        'tr',
        'item__linha',
        ...colunas.map((c) =>
          c.anotacao
            ? celulaAnotacao(i, c, celula('td', c), fonte)
            : c.id === ID_CODIGO_CASA
              ? codigoCasa.celula(i, celula('td', c), guardar)
              : guardar && c.id === 'descricao'
                ? celulaDescricao(celula('td', c), c.valor(i))
                : celula('td', c, c.valor(i)),
        ),
      ),
    );
    if (i.infAdProd) {
      const td = el('td', 'item__adicional', i.infAdProd);
      td.colSpan = colunas.length;
      tbody.append(el('tr', 'item__linha-adicional', td));
    }
    // A anotação está dentro do tbody: ao reordenar ela vai junto (nItem).
    tbody.dataset.nItem = i.nItem;
    if (guardar) corposItens.set(i.nItem, tbody);
    return tbody;
  });

  const tabela = el('table', 'tabela tabela--itens', thead, ...corpos);
  if (guardar) {
    tabelaItensEl = tabela;
    tabela.addEventListener('click', (e) => {
      const td = (e.target as Element).closest<HTMLElement>('td.col-descricao');
      // Texto selecionado com o mouse: não abre nem fecha.
      if (td && !window.getSelection()?.toString()) alternarDescricao(td);
    });
    tabela.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const texto = (e.target as Element).closest('.descricao__texto');
      const td = texto?.closest<HTMLElement>('td.col-descricao');
      if (!td) return;
      e.preventDefault();
      alternarDescricao(td);
    });
    vigiaDescricoes?.disconnect();
    vigiaDescricoes = new ResizeObserver(() =>
      marcarDescricoesCortadas(tabela),
    );
    vigiaDescricoes.observe(tabela);
  }
  return tabela;
}

/** Seção de itens da conferência na tela (guarda o estado da tabela). */
function tabelaItens(n: Nota): HTMLElement | null {
  if (n.itens.length === 0) return null;
  const tabela = montarTabelaItens(colunasAtuais(), n.itens, true, anotacoes);
  const titulo = `Itens (${n.itens.length})`;
  return secao(
    titulo,
    'secao--itens',
    controleOrdenar(),
    // A tabela rola dentro do quadro; setas nas laterais avisam o que ficou
    // escondido.
    comSetasDeRolagem(el('div', 'tabela-rolagem', tabela)),
  );
}

/**
 * Plano da folha (orientação, fonte, partes) com a configuração `config`:
 * mede uma tabela montada com todos os itens da nota aberta, na ordem atual.
 * Sem nota (ou nota sem itens), mede com os itens de exemplo do painel.
 */
function planoComConfig(
  config: ConfigConferencia,
  exemplo: Item[],
  anotacoesExemplo: Anotacoes,
): { plano: PlanoFolha; daNota: boolean } {
  const daNota = Boolean(aberto && aberto.lido.nota.itens.length > 0);
  const itens = daNota && aberto ? aberto.lido.nota.itens : exemplo;
  const tabela = montarTabelaItens(
    colunasComCasa(config),
    itens,
    false,
    daNota ? anotacoes : anotacoesExemplo,
  );
  return { plano: planoDaTabela(tabela, config.orientacao), daNota };
}

/**
 * Antes de salvar o PDF ou imprimir a Conferência: monta a tabela da folha
 * conforme o plano e, se ela precisar ser dividida em partes, pergunta antes.
 * Devolve a orientação a usar, ou null se a pessoa cancelou. Depois de
 * gravar ou imprimir, chamar desmontarFolha.
 */
async function prepararFolha(
  raiz: HTMLElement = notaEl,
): Promise<Orientacao | null> {
  const secaoItens = raiz.querySelector<HTMLElement>('.secao--itens');
  const tabela = secaoItens?.querySelector<HTMLTableElement>(
    'table.tabela--itens',
  );
  if (!secaoItens || !tabela) return 'retrato';
  const plano = planoDaTabela(
    tabela,
    orientacaoDaFolha(orientacaoNota, configAtual.orientacao),
  );
  if (plano.partes.length > 1) {
    const nome = ROTULO_ORIENTACAO[plano.orientacao].toLowerCase();
    const r = await perguntar({
      titulo: 'A tabela não cabe numa folha',
      texto: `A tabela de itens não cabe na largura da folha em ${nome}, nem com a fonte em 7 pt. Ela vai sair dividida em ${plano.partes.length} partes, cada uma numa folha, repetindo Nº, Código e Descrição.`,
      botoes: [
        { rotulo: 'Cancelar', valor: 'cancelar' },
        { rotulo: 'Continuar', valor: 'continuar', principal: true },
      ],
      cancelar: 'cancelar',
    });
    if (r !== 'continuar') return null;
  }
  montarFolha(secaoItens, tabela, plano);
  return plano.orientacao;
}

const TOTAIS: { rotulo: string; chave: keyof Nota['totais'] }[] = [
  { rotulo: 'Valor dos produtos', chave: 'vProd' },
  { rotulo: 'Desconto', chave: 'vDesc' },
  { rotulo: 'Frete', chave: 'vFrete' },
  { rotulo: 'Seguro', chave: 'vSeg' },
  { rotulo: 'Outras despesas', chave: 'vOutro' },
  { rotulo: 'IPI', chave: 'vIPI' },
  { rotulo: 'ICMS', chave: 'vICMS' },
  { rotulo: 'ICMS ST', chave: 'vST' },
  { rotulo: 'Valor total da nota', chave: 'vNF' },
];

function blocoTotais(n: Nota): HTMLElement | null {
  const itens = TOTAIS.map(({ rotulo, chave }) =>
    campo(
      rotulo,
      f.moeda(n.totais[chave]),
      chave === 'vNF' ? 'campo--total' : 'num',
    ),
  );
  const conteudo = itens.some((i) => i !== null)
    ? el('dl', 'totais', ...itens)
    : null;
  return secao('Totais', 'secao--totais', conteudo);
}

function tabelaSimples(
  cabecalho: { titulo: string; num?: boolean }[],
  linhas: string[][],
): HTMLElement {
  return el(
    'table',
    'tabela',
    el(
      'thead',
      '',
      el(
        'tr',
        '',
        ...cabecalho.map((c) => el('th', c.num ? 'num' : '', c.titulo)),
      ),
    ),
    el(
      'tbody',
      '',
      ...linhas.map((l) =>
        el(
          'tr',
          '',
          ...l.map((v, idx) => el('td', cabecalho[idx].num ? 'num' : '', v)),
        ),
      ),
    ),
  );
}

function blocoTransporte(n: Nota): HTMLElement | null {
  const t = n.transporte;
  const dados = campos(
    campo(
      'Modalidade do frete',
      codigoDescrito(t.modFrete, MOD_FRETE),
      'campo--largo',
    ),
    campo('Transportadora', t.transportadoraNome, 'campo--largo'),
    campo('CNPJ da transportadora', f.cnpj(t.transportadoraCNPJ)),
  );

  const volumes = t.volumes
    .map((v) => [
      f.quantidade(v.qVol),
      v.esp,
      f.quantidade(v.pesoB),
      f.quantidade(v.pesoL),
    ])
    .filter((l) => l.some((c) => c !== ''));
  const tabela =
    volumes.length > 0
      ? tabelaSimples(
          [
            { titulo: 'Volumes', num: true },
            { titulo: 'Espécie' },
            { titulo: 'Peso bruto (kg)', num: true },
            { titulo: 'Peso líquido (kg)', num: true },
          ],
          volumes,
        )
      : null;

  return secao('Transporte', 'secao--transporte', dados, tabela);
}

function blocoDuplicatas(n: Nota): HTMLElement | null {
  const linhas = n.duplicatas
    .map((d) => [d.nDup, f.data(d.dVenc), f.moeda(d.vDup)])
    .filter((l) => l.some((c) => c !== ''));
  if (linhas.length === 0) return null;
  return secao(
    'Duplicatas',
    'secao--duplicatas',
    tabelaSimples(
      [
        { titulo: 'Número' },
        { titulo: 'Vencimento' },
        { titulo: 'Valor', num: true },
      ],
      linhas,
    ),
  );
}

function blocoDadosAdicionais(n: Nota): HTMLElement | null {
  const partes = n.infAdic.infCpl
    .split('|')
    .map((p) => p.trim())
    .filter((p) => p !== '');
  const lista =
    partes.length > 0
      ? el('ul', 'lista-adicional', ...partes.map((p) => el('li', '', p)))
      : null;

  const obs = n.infAdic.obsCont
    .map((o) => [o.xCampo, o.xTexto])
    .filter((l) => l.some((c) => c !== ''));
  const tabela =
    obs.length > 0
      ? tabelaSimples([{ titulo: 'Campo' }, { titulo: 'Texto' }], obs)
      : null;

  return secao('Dados adicionais', 'secao--adicionais', lista, tabela);
}

// ---------- estado da tela ----------

const vazio = $('vazio');
const inicioPerfil = $('inicio-perfil');
/** Pasta de destino no menu do Salvar (atualizarPasta). */
const menuPastaCaminho = $('menu-pasta-caminho');
const menuPastaSessao = $('menu-pasta-sessao');
const btnTrocarPasta = $('btn-trocar-pasta') as HTMLButtonElement;
const btnAbrirPasta = $('btn-abrir-pasta') as HTMLButtonElement;
/** Pasta de destino na área de anexar da tela inicial. */
const inicioDestino = $('inicio-destino');
const inicioDestinoRotulo = $('inicio-destino-rotulo');
const inicioDestinoCaminho = $('inicio-destino-caminho');
const btnTrocarDestino = $('btn-trocar-destino') as HTMLButtonElement;
/** Texto da barra de título própria (atualizarTituloJanela). */
const tituloJanela = $('titulo-janela');
const tituloJanelaTextos = $('titulo-janela-textos');
const recentesLista = $('recentes-lista');
const btnLimparRecentes = $('btn-limpar-recentes') as HTMLButtonElement;
/** Bloco do botão de perfil (botão e menu): na barra da nota ou na da tela inicial. */
const perfilRapido = btnPerfil.closest<HTMLElement>('.perfil-rapido')!;
const barraPerfil = $('barra-perfil');
const areaSoltar = $('area-soltar');
const barra = $('barra');
const notaEl = $('nota');
/** A área que rola, com a Conferência e o Documento dentro (index.html). */
const areaDoc = $('area-documento');
const painelEl = $('painel-conferencia');
const painel = criarPainel(painelEl, notaEl, {
  abrirConferido: (c) => void abrirConferido(c),
  irParaItem: (nItem, campo) =>
    irParaItem(
      nItem,
      campo === 'cfop' ? (idColunaCfop() ?? ID_QTD_RECEBIDA) : ID_QTD_RECEBIDA,
    ),
  contexto: () => (aberto ? { nota: aberto.lido.nota, anotacoes } : null),
  aplicado: () => {
    aplicarConfig(configAtual);
    atualizarPendentes();
  },
  ferramentasJanela: () => [ferramentaST],
  codigoCasa: () => codigoCasa.resumo(),
  irParaCodigoCasa: (nItem) => irParaItem(nItem, ID_CODIGO_CASA),
  situacaoCodigoCasa: () =>
    !codigoCasa.comCadastro()
      ? 'sem-cadastro'
      : colunaCasaLigada()
        ? 'ligada'
        : 'desligada',
  abrirDetalheCadastro: () => abrirDetalheArquivo('cadastro'),
  ligarColunaCasa: () => void ligarColunaCasa(),
  folhaPdf: () => seletorFolhaPdf(),
  ordemFerramentas: () => ferramentasVisiveis(ferramentasAtivas()),
  resumoCfop: () => {
    const coluna = idColunaCfop();
    if (!aberto || !coluna) return null;
    const nota = aberto.lido.nota;
    return resumoCfops(
      nota.itens,
      anotacoes,
      coluna,
      itensCfopManual(
        nota.itens,
        nota.emitente.CNPJ,
        estadoDocumentos?.decisoes ?? [],
        anotacoes,
        coluna,
      ),
    );
  },
});
/**
 * Tabela de itens mais larga que o conteúdo: a seção de itens cresce para os
 * lados, até a margem da janela e sem passar por cima do painel; só o que
 * ainda não couber rola, com as setas. Só na tela (print.css não usa).
 */
function ajustarLarguraItens(): void {
  const secaoItens = notaEl.querySelector<HTMLElement>('.secao--itens');
  if (!secaoItens || notaEl.hidden) return;
  secaoItens.style.removeProperty('--expandir-esq');
  secaoItens.style.removeProperty('--expandir-dir');
  const rolagem = secaoItens.querySelector<HTMLElement>('.tabela-rolagem');
  if (!rolagem) return;
  const falta = rolagem.scrollWidth - rolagem.clientWidth;
  if (falta <= 0) return;
  const caixa = secaoItens.getBoundingClientRect();
  const margem = parseFloat(getComputedStyle(notaEl).paddingRight) || 0;
  let limiteEsquerda = margem;
  if (!painelEl.hidden) {
    // Por cima da nota, o painel aberto é passageiro: vale a barra fina.
    const direitaPainel =
      painelEl.dataset.layout === 'sobre'
        ? parseFloat(
            getComputedStyle(painelEl).getPropertyValue(
              '--largura-trilho-conferencia',
            ),
          ) || 0
        : painelEl.getBoundingClientRect().right;
    limiteEsquerda = direitaPainel + margem;
  }
  const limiteDireita = document.documentElement.clientWidth - margem;
  const { esquerda, direita } = expansaoLateral(
    falta,
    caixa.left - limiteEsquerda,
    limiteDireita - caixa.right,
  );
  secaoItens.style.setProperty('--expandir-esq', `${esquerda}px`);
  secaoItens.style.setProperty('--expandir-dir', `${direita}px`);
}
// setTimeout, não requestAnimationFrame: numa janela coberta por outras o
// Chromium para os quadros, e a medida ficaria para depois.
let temporizadorLargura: ReturnType<typeof setTimeout> | undefined;
const agendarLarguraItens = () => {
  clearTimeout(temporizadorLargura);
  temporizadorLargura = setTimeout(ajustarLarguraItens, 0);
};
new ResizeObserver(agendarLarguraItens).observe(document.documentElement);
new ResizeObserver(agendarLarguraItens).observe(notaEl);
new MutationObserver(agendarLarguraItens).observe(notaEl, { childList: true });
new MutationObserver(agendarLarguraItens).observe(painelEl, {
  attributes: true,
  attributeFilter: ['data-estado', 'data-layout', 'hidden'],
});
// O painel fica logo abaixo da barra preta (e da barra de título), que muda
// de altura quando os botões descem para uma segunda linha. Na tela inicial,
// a borda de baixo é a da barra preta de lá. A barra de rolagem da página
// começa nessa altura (src/rolagemPagina.ts).
const faixaInicio = vazio.querySelector<HTMLElement>('.inicio__faixa');
function medirAlturaBarra(): void {
  const fundo = !barra.hidden
    ? barra.getBoundingClientRect().bottom
    : !vazio.hidden && faixaInicio
      ? faixaInicio.getBoundingClientRect().bottom
      : tituloJanela.getBoundingClientRect().bottom;
  document.documentElement.style.setProperty('--altura-barra', `${fundo}px`);
}
new ResizeObserver(medirAlturaBarra).observe(barra);
if (faixaInicio) new ResizeObserver(medirAlturaBarra).observe(faixaInicio);
const danfeEl = $('danfe');
const mensagem = $('mensagem');
const mensagemTexto = $('mensagem-texto');
const rodapeGerado = $('rodape-gerado');
const rodapeCopia = $('rodape-copia');
const btnAbrir = $('btn-abrir') as HTMLButtonElement;
const btnAbrirOutro = $('btn-abrir-outro') as HTMLButtonElement;
const btnInicio = $('btn-inicio') as HTMLButtonElement;
const btnAbaPsxml = $('btn-aba-psxml') as HTMLButtonElement;
const btnAbaXml = $('btn-aba-xml') as HTMLButtonElement;
const painelLeituraEl = $('painel-leitura');
/** Barras de rolagem da área do documento (src/rolagemArea.ts). */
const rolagemArea = criarRolagemArea(areaDoc, {
  inicioVisivel: inicioVisivelArea,
  observar: [painelEl, painelLeituraEl],
});
const btnImprimir = $('btn-imprimir') as HTMLButtonElement;
const btnSalvar = $('btn-salvar') as HTMLButtonElement;
const btnSalvarTexto = $('btn-salvar-texto');
const btnSalvarMais = $('btn-salvar-mais') as HTMLButtonElement;
const menuSalvar = $('menu-salvar');
const btnSalvarPdf = $('btn-salvar-pdf') as HTMLButtonElement;
const btnMenuSalvar = $('btn-menu-salvar') as HTMLButtonElement;
const menuSalvarAjuda = $('menu-salvar-ajuda');
const menuPdfAjuda = $('menu-pdf-ajuda');
const btnSalvarCopia = $('btn-salvar-copia') as HTMLButtonElement;
const btnGerarImportacao = $('btn-gerar-importacao') as HTMLButtonElement;
const menuImportacaoAjuda = $('menu-importacao-ajuda');
const aviso = $('aviso');
const avisoTexto = $('aviso-texto');
const avisoArquivo = $('aviso-arquivo');
const avisoNome = $('aviso-nome');
const avisoTipos = $('aviso-tipos');
const avisoPasta = $('aviso-pasta');
const btnZoom = $('btn-zoom') as HTMLButtonElement;
const btnZoomValor = $('btn-zoom-valor');

/** Arquivo aberto: o texto fica guardado para montar a cópia editada. */
let aberto: { nome: string; texto: string; lido: ArquivoLido } | null = null;
let pastaDestino: string | null = null;

/**
 * Aviso fixo na janela, que fica até a pessoa fechar: erro em vermelho,
 * informação (por exemplo a pasta desta sessão) em escuro.
 */
function mostrarMensagem(texto: string, tipo: 'erro' | 'info'): void {
  mensagemTexto.textContent = texto;
  mensagem.dataset.tipo = tipo;
  mensagem.hidden = false;
}

let temporizadorAviso: number | undefined;

/**
 * Duração dos avisos de sucesso: cópia, e salvo (que tem o nome e a pasta
 * para ler).
 */
const DURACAO_AVISO_MS = 1500;
const DURACAO_AVISO_SALVO_MS = 3500;

/**
 * Sucesso: aviso pequeno no centro da janela ("Salvo", "Copiado"...), que some
 * sozinho. Fica numa região aria-live, então o leitor de tela anuncia o texto.
 * Não pega cliques (pointer-events: none no CSS). `arquivo`: nome do arquivo
 * salvo, numa linha acima, e em letra menor os tipos gravados e a pasta.
 */
function mostrarSucesso(
  texto: string,
  arquivo?: { nome: string; tipos?: string; pasta?: string },
): void {
  window.clearTimeout(temporizadorAviso);
  aviso.hidden = true;
  avisoTexto.textContent = texto;
  avisoArquivo.hidden = !arquivo;
  avisoNome.textContent = arquivo ? encurtarNoMeio(arquivo.nome) : '';
  avisoTipos.textContent = arquivo?.tipos ?? '';
  avisoTipos.hidden = !arquivo?.tipos;
  avisoPasta.textContent = arquivo?.pasta
    ? `em ${abreviarCaminho(arquivo.pasta)}`
    : '';
  avisoPasta.hidden = !arquivo?.pasta;
  const duracao = arquivo ? DURACAO_AVISO_SALVO_MS : DURACAO_AVISO_MS;
  aviso.style.setProperty('--aviso-duracao', `${duracao}ms`);
  // Reinicia a animação mesmo com dois avisos seguidos.
  void aviso.offsetWidth;
  aviso.hidden = false;
  temporizadorAviso = window.setTimeout(() => {
    aviso.hidden = true;
  }, duracao);
}

/** Nome maior que isto é encurtado no meio, com reticências. */
const LIMITE_NOME_AVISO = 40;

/** "CISER_NF2330596_Conferencia.pdf" fica inteiro; nome longo vira "início…fim". */
function encurtarNoMeio(nome: string): string {
  if (nome.length <= LIMITE_NOME_AVISO) return nome;
  const fim = Math.floor((LIMITE_NOME_AVISO - 1) / 2);
  const inicio = LIMITE_NOME_AVISO - 1 - fim;
  return `${nome.slice(0, inicio)}…${nome.slice(-fim)}`;
}

/** Último trecho de um caminho do Windows. */
const nomeDoCaminho = (caminho: string) => caminho.split(/[\\/]/).pop() ?? '';

/** Pasta de um caminho do Windows (tudo antes do último trecho). */
const pastaDoCaminho = (caminho: string) =>
  caminho.replace(/[\\/][^\\/]*$/, '');

function esconderMensagem(): void {
  mensagem.hidden = true;
  mensagemTexto.textContent = '';
}

function textoNumeroSerie(n: Nota): string {
  const partes = [aberto && notaEhNfce(aberto.texto) ? 'NFC-e' : 'NF-e'];
  if (n.ide.nNF) partes.push(`nº ${n.ide.nNF}`);
  if (n.ide.serie) partes.push(`série ${n.ide.serie}`);
  return partes.join(' ');
}

/** Modo da tela da nota. Salvar e imprimir seguem o modo. */
let modoAtual: ModoImpressao = 'conferencia';
/** A conferência já foi montada para o arquivo aberto. */
let conferenciaMontada = false;
/** O DANFE já foi montado para o arquivo aberto. */
let danfeMontado = false;

/**
 * As telas: a inicial, a aba PSXML (Conferência) e a aba XML em cada modo de
 * leitura (Documento, Formato original, .XML).
 */
type Tela = 'vazio' | 'nota' | ModoLeitura;

/** A tela à mostra. */
let telaAtual: Tela = 'vazio';
/** Modo da aba XML deste documento (volta a ele ao trocar de aba). */
let modoXml: ModoLeitura = 'documento';
/**
 * XML que não é NF-e aberto nesta janela (o nome e a raiz chegam com a
 * leitura), ou null. `documento`: o processo principal reconheceu um
 * documento fiscal (CT-e, NFS-e, evento da NF-e) e a aba XML começa no modo
 * Documento.
 */
let generico: {
  nome: string;
  raiz: string | null;
  documento: boolean;
} | null = null;
/** O documento fiscal do XML genérico, pronto para montar, ou null. */
let documentoFiscal: DocumentoMontavel | null = null;
/** Por que o Documento não sai deste arquivo, ou null (sai). */
let semDocumento: string | null = null;
/** Folhas do DANFE na tela; ficam para a próxima nota desta janela. */
let arranjoFolhas: ArranjoFolhas = 'uma';
/**
 * Folha da Conferência escolhida no painel ("Ao imprimir e no PDF"): vale só para a nota
 * aberta nesta janela (tela, Imprimir e Salvar PDF); null: a do perfil.
 */
let orientacaoNota: Orientacao | null = null;
/** Folhas do DANFE montado (para o cartão Arquivo), ou 0. */
let folhasDanfe = 0;

/** Mostra só uma das telas: inicial, aba PSXML ou aba XML num modo. */
function mostrarTela(tela: Tela): void {
  telaAtual = tela;
  vazio.hidden = tela !== 'vazio';
  fecharMenuSalvar();
  if (tela === 'vazio') {
    inicioPerfil.append(perfilRapido);
    atualizarTituloJanela(null);
    void atualizarRecentes();
  } else if (perfilRapido.parentElement !== barraPerfil) {
    barraPerfil.append(perfilRapido);
  }
  const naAbaXml = tela === 'documento' || tela === 'formato' || tela === 'xml';
  barra.hidden = tela === 'vazio';
  notaEl.hidden = tela !== 'nota';
  danfeEl.hidden = tela !== 'documento';
  areaDoc.hidden = notaEl.hidden && danfeEl.hidden;
  painelEl.hidden = tela !== 'nota';
  painelLeituraEl.hidden = !naAbaXml;
  if (tela === 'xml') mostrarXml();
  else esconderXml();
  if (tela === 'formato') mostrarFormato(() => escolherModoXml('xml'));
  else esconderFormato();
  if (naAbaXml) {
    modoXml = tela;
    ajustarLayoutLeitura();
  }
  if (tela === 'nota' || tela === 'documento') {
    modoAtual = tela === 'documento' ? 'danfe' : 'conferencia';
    document.body.dataset.modo = modoAtual;
    atualizarMenuSalvar();
  }
  // Abas: PSXML na Conferência; XML nos modos de leitura.
  marcarAba(btnAbaPsxml, tela === 'nota');
  marcarAba(btnAbaXml, naAbaXml);
  if (generico) btnAbaPsxml.setAttribute('aria-disabled', 'true');
  else btnAbaPsxml.removeAttribute('aria-disabled');
  atualizarAcoesSaida();
  atualizarLeitura();
  window.scrollTo(0, 0);
  areaDoc.scrollTo(0, 0);
  aplicarFolhas();
  aplicarZoom();
  painel.ajustarLayout();
  if ((tela === 'nota' || tela === 'documento') && !generico)
    void avisarAoAbrir();
}

/**
 * Imprimir e Salvar (com a seta) só no Documento da NF-e e na Conferência;
 * no Formato original, no .XML e no Documento de um XML que não é NF-e
 * (CT-e, NFS-e, evento) ficam apagados. Respeita o bloqueio de salvar e
 * imprimir em andamento.
 */
function atualizarAcoesSaida(): void {
  const comSaida =
    telaAtual === 'nota' ||
    (telaAtual === 'documento' && (!generico || documentoFiscal !== null));
  for (const b of [btnImprimir, btnSalvar, btnSalvarMais])
    b.disabled = acoesBloqueadas || !comSaida;
}

/**
 * Marca a aba; a que acabou de ficar ativa toca a entrada (popA, janela.css)
 * uma vez.
 */
function marcarAba(aba: HTMLElement, ativa: boolean): void {
  const era = aba.getAttribute('aria-selected') === 'true';
  aba.setAttribute('aria-selected', String(ativa));
  if (!ativa) aba.classList.remove('aba--entrando');
  if (!ativa || era) return;
  aba.classList.remove('aba--entrando');
  void aba.offsetWidth;
  aba.classList.add('aba--entrando');
  // Como no arquivo aprovado: a classe sai depois da entrada (0,45 s), com
  // folga, mesmo se a janela estiver em segundo plano e a animação não
  // chegar ao fim.
  setTimeout(() => aba.classList.remove('aba--entrando'), 700);
}

/** O painel Leitura com o estado de agora. */
function atualizarLeitura(): void {
  painelLeitura.atualizar({
    modo: modoXml,
    semDocumento,
    nomeDocumento: nomeDocumentoAberto(),
    semFormato: false,
    folhas: arranjoFolhas,
    folhasSemEfeito: folhasSemEfeito(),
    arquivo: cartaoArquivo(),
    destino:
      !generico && aberto && avisosProntos
        ? situacaoDestino(aberto.lido.nota, configAvisos.cnpjEmpresa)
        : null,
  });
}

/** Nome do documento auxiliar do arquivo aberto (DANFE, DACTE...), ou null. */
function nomeDocumentoAberto(): string | null {
  if (generico) return documentoFiscal?.nomeAuxiliar ?? null;
  if (!aberto) return null;
  return notaEhNfce(aberto.texto) ? 'DANFE NFC-e' : 'DANFE';
}

/** A nota aberta é uma NFC-e (modelo 65)? Pelo texto, sem montar nada. */
function notaEhNfce(texto: string): boolean {
  // O primeiro <mod> é o do ide (vem antes das notas referenciadas).
  return /<(?:[\w.-]+:)?mod>\s*([^<\s]*)\s*</.exec(texto)?.[1] === '65';
}

/** Folhas montadas, para o cartão Arquivo ('' sem montar). */
function textoFolhas(): string {
  return folhasDanfe > 0
    ? `${folhasDanfe} ${folhasDanfe === 1 ? 'folha' : 'folhas'}`
    : '';
}

/** O cartão Arquivo do painel Leitura: nome, tipo e versão, tamanho, emissão. */
function cartaoArquivo(): EstadoLeitura['arquivo'] {
  if (generico && documentoFiscal) {
    const lido = arquivoXml();
    const r = documentoFiscal.resumo;
    const tipo = `${NOME_FISCAL[documentoFiscal.tipo]}${r.versao ? ` versão ${r.versao}` : ''}`;
    const tamanho =
      lido?.arquivo.tamanho != null
        ? ` · ${formatarTamanho(lido.arquivo.tamanho)}`
        : '';
    const emissao = r.emissao ? `Emitido em ${f.data(r.emissao)}` : '';
    return {
      nome: generico.nome || lido?.arquivo.nome || '',
      linhas: [
        `${tipo}${tamanho}`,
        [emissao, textoFolhas()].filter(Boolean).join(' · '),
      ].filter(Boolean),
    };
  }
  if (generico) {
    const lido = arquivoXml();
    const linhas = [
      `XML${generico.raiz ? `, raiz ${generico.raiz}` : ''}${lido?.arquivo.tamanho != null ? ` · ${formatarTamanho(lido.arquivo.tamanho)}` : ''}`,
    ];
    return { nome: generico.nome || lido?.arquivo.nome || '', linhas };
  }
  if (!aberto) return null;
  const versao = /<infNFe\b[^>]*\bversao="([^"]+)"/.exec(aberto.texto)?.[1];
  const tipo = `${aberto.lido.copiaEditada ? 'Cópia editada (.psxml), ' : ''}${notaEhNfce(aberto.texto) ? 'NFC-e' : 'NF-e'}${versao ? ` versão ${versao}` : ''}`;
  const tamanho = formatarTamanho(
    new TextEncoder().encode(aberto.texto).length,
  );
  const emissao = aberto.lido.nota.ide.dhEmi
    ? `Emitida em ${f.data(aberto.lido.nota.ide.dhEmi)}`
    : '';
  const folhas = textoFolhas();
  return {
    nome: aberto.nome,
    linhas: [
      `${tipo} · ${tamanho}`,
      [emissao, folhas].filter(Boolean).join(' · '),
    ].filter(Boolean),
    ...(aberto.lido.copiaEditada ? { origem: ORIGEM_XML_PSXML } : {}),
  };
}

/** Linha do painel Leitura no .psxml: a aba XML mostra o XML original. */
const ORIGEM_XML_PSXML =
  'XML original do fornecedor, guardado nesta conferência';

/**
 * Documento novo na janela (ou a volta para a tela inicial): a aba XML lê de
 * novo, sem DANFE montado, e a Folha do PDF volta à do perfil.
 */
function novoDocumento(): void {
  generico = null;
  documentoFiscal = null;
  // A largura pode ter mudado com o painel escondido (tela inicial).
  ajustarLayoutLeitura();
  painelLeitura.novoDocumento();
  novoDocumentoXml();
  novoDocumentoFormato();
  folhasDanfe = 0;
  orientacaoNota = null;
  modoXml = 'documento';
  semDocumento = null;
}

/**
 * XML que não é NF-e aberto nesta janela (o processo principal manda
 * mostrar), com a aba PSXML apagada. Documento fiscal reconhecido pelo
 * processo principal (`documento`): a aba XML começa no modo Documento, que
 * é montado quando a leitura termina (aoLerXml). Qualquer outro XML: no
 * Formato original, com o Documento apagado e o motivo.
 */
function abrirGenerico(documento: boolean): void {
  esconderMensagem();
  limparNota();
  generico = { nome: '', raiz: null, documento };
  semDocumento = documento ? null : MOTIVO_DESCONHECIDO;
  modoXml = documento ? 'documento' : 'formato';
  atualizarTituloJanela({ forte: 'Lendo o arquivo…', resto: [] });
  lerXml();
  mostrarTela(modoXml);
}

aoLerXml((dados) => {
  if (!generico) {
    if (telaAtual !== 'vazio') atualizarLeitura();
    return;
  }
  generico = {
    nome: dados?.arquivo.nome ?? generico.nome,
    raiz: dados?.raiz ?? null,
    documento: generico.documento,
  };
  const texto = textoXml();
  const preparo = texto
    ? prepararDocumento(texto)
    : { documento: null, motivo: MOTIVO_DESCONHECIDO };
  documentoFiscal = preparo.documento;
  semDocumento = preparo.motivo;
  if (documentoFiscal) {
    const r = documentoFiscal.resumo;
    atualizarTituloJanela({
      forte: r.emitente || generico.nome,
      resto: [r.titulo, generico.nome].filter(Boolean),
    });
    document.title = juntar([generico.nome, r.titulo, r.emitente], ' | ');
  } else {
    atualizarTituloJanela({
      forte: generico.nome,
      resto: [
        generico.raiz
          ? `XML que não é NF-e (raiz ${generico.raiz})`
          : 'XML que não é NF-e',
      ],
    });
    document.title = generico.nome || 'PS Reader';
  }
  if (modoXml === 'documento' && telaAtual === 'documento') {
    if (documentoFiscal) mostrarDocumentoFiscal();
    else {
      // Não deu para montar: o arquivo abre no Formato original.
      modoXml = 'formato';
      mostrarTela('formato');
    }
    return;
  }
  atualizarLeitura();
});
window.psLeitorXml.aoMostrar((documento) => abrirGenerico(documento));

/**
 * Mostra o documento auxiliar do XML genérico (DACTE, DANFSe, Evento),
 * montado na primeira vez, como o DANFE.
 */
function mostrarDocumentoFiscal(): void {
  if (!documentoFiscal) return;
  if (danfeMontado) {
    mostrarTela('documento');
    return;
  }
  mostrarTela('documento');
  try {
    danfeEl.style.zoom = '1';
    folhasDanfe = documentoFiscal.montar(danfeEl);
    if (folhasSemEfeito()[arranjoFolhas]) arranjoFolhas = 'uma';
    danfeMontado = true;
    aplicarFolhas();
    atualizarLeitura();
    aplicarZoom();
  } catch (erro) {
    console.error(erro);
    danfeEl.replaceChildren();
    semDocumento = `Não foi possível montar o ${documentoFiscal.nomeAuxiliar}.`;
    documentoFiscal = null;
    modoXml = 'formato';
    mostrarTela('formato');
    mostrarMensagem(semDocumento, 'erro');
  }
}

/**
 * Seção "Ao imprimir e no PDF" do painel da Conferência: Retrato e Paisagem
 * e, embaixo, a miniatura da folha A4 nessa orientação, com as colunas que
 * cabem (a mesma do editor de colunas).
 */
function seletorFolhaPdf(): HTMLElement {
  const atual =
    orientacaoNota ??
    (configAtual.orientacao !== 'automatica'
      ? configAtual.orientacao
      : orientacaoDaTela());
  const grupo = el(
    'div',
    'seletor folha-pdf',
    ...(['retrato', 'paisagem'] as const).map((o) => {
      const b = el('button', 'seletor__opcao', ROTULO_ORIENTACAO[o]);
      b.type = 'button';
      b.id = `btn-folha-${o}`;
      b.setAttribute('aria-pressed', String(o === atual));
      b.addEventListener('click', () => {
        orientacaoNota = o;
        painel.atualizarFerramentas();
      });
      return b;
    }),
  );
  grupo.setAttribute('role', 'group');
  grupo.setAttribute('aria-label', 'Folha ao imprimir e no PDF');
  return el('div', 'folha-pdf__caixa', grupo, miniaturaFolhaPdf(atual));
}

/**
 * A miniatura do editor de colunas com a tabela de itens da nota aberta, na
 * orientação `o`: as colunas que cabem na folha e as que vão para a próxima.
 */
function miniaturaFolhaPdf(o: Orientacao): HTMLElement | null {
  const tabela = notaEl.querySelector<HTMLTableElement>(
    '.secao--itens table.tabela--itens',
  );
  if (!tabela) return null;
  try {
    const m = desenharMiniatura(
      copiaParaFolha(tabela),
      planoDaTabela(tabela, o),
      true,
    );
    m.id = 'miniatura-folha-pdf';
    return m;
  } catch (erro) {
    console.error(erro);
    return null;
  }
}

/** Orientação que a tabela da tela pede (perfil em Automática). */
function orientacaoDaTela(): Orientacao {
  const tabela = notaEl.querySelector<HTMLTableElement>(
    '.secao--itens table.tabela--itens',
  );
  if (!tabela || notaEl.hidden) return 'retrato';
  return planoDaTabela(tabela, 'automatica').orientacao;
}

/** Diálogo do modo apagado (Documento ou PSXML): o motivo e só OK. */
async function avisarIndisponivel(
  titulo: string,
  texto: string,
): Promise<void> {
  await perguntar({
    titulo,
    texto,
    botoes: [{ rotulo: 'OK', valor: 'ok', principal: true }],
    cancelar: 'ok',
  });
}

/** Troca o modo de leitura da aba XML (botões do painel Leitura). */
function escolherModoXml(modo: ModoLeitura): void {
  if (modo === 'documento') {
    if (semDocumento !== null) {
      void avisarIndisponivel(TITULO_SEM_DOCUMENTO, semDocumento);
      return;
    }
    if (generico) mostrarDocumentoFiscal();
    else mostrarDanfe();
    return;
  }
  if (telaAtual !== modo) mostrarTela(modo);
}

/** Aba XML: o modo em que ela estava (ou o primeiro que dá). */
function mostrarAbaXml(): void {
  const modo =
    modoXml === 'documento' && semDocumento !== null ? 'formato' : modoXml;
  if (telaAtual === modo) return;
  if (modo === 'documento') {
    if (generico) mostrarDocumentoFiscal();
    else mostrarDanfe();
  } else mostrarTela(modo);
}

// ---------- painel Leitura e Folhas do DANFE ----------

const painelLeitura = criarPainelLeitura(painelLeituraEl, {
  escolherModo: escolherModoXml,
  escolherFolhas,
  mudouLargura: (aberto) => {
    document.documentElement.style.setProperty(
      '--leitura-largura',
      aberto
        ? 'var(--largura-painel-conferencia)'
        : 'var(--largura-trilho-conferencia)',
    );
    if (telaAtual === 'documento') {
      if (arranjoFolhas === 'largura') calcularZoomLargura();
      aplicarZoom();
    }
  },
});

/** Arruma as folhas do DANFE na tela (só a tela; o papel é uma por página). */
function aplicarFolhas(): void {
  danfeEl.dataset.folhas = arranjoFolhas;
  if (arranjoFolhas === 'largura' && telaAtual === 'documento')
    calcularZoomLargura();
}

/** O zoom que faz uma folha do DANFE ocupar a largura da área ao lado do painel Leitura. */
function zoomQueCabe(): number {
  const estilo = getComputedStyle(danfeEl);
  const recuo =
    (parseFloat(estilo.paddingLeft) || 0) +
    (parseFloat(estilo.paddingRight) || 0);
  return zoomParaLargura(
    document.documentElement.clientWidth,
    mmParaPx(A4.largura),
    recuo,
  );
}

/**
 * "Ajustar à largura": guarda o zoom que cabe (zoomQueCabe); quem chama
 * aplica.
 */
function calcularZoomLargura(): void {
  zoomPorModo.danfe = zoomQueCabe();
}

/**
 * Zoom do DANFE na tela. Em 100% (Uma de cada vez ou Lado a lado), a folha
 * não passa da largura da área: na janela estreita, ela encolhe até caber,
 * como no "Ajustar à largura", e a página não rola de lado. A partir de uns
 * 880 px a folha cabe em 100% e nada muda. Com zoom à mão, vale o escolhido.
 */
function zoomDanfeNaTela(): number {
  const z = zoomPorModo.danfe;
  return z === 1 ? Math.min(1, zoomQueCabe()) : z;
}

/**
 * Arranjos das Folhas que não mudam nada no DANFE montado, com o motivo:
 * com uma folha só, Lado a lado fica igual a Uma de cada vez.
 */
function folhasSemEfeito(): Partial<Record<ArranjoFolhas, string>> {
  return folhasDanfe === 1 ? { lado: 'A nota tem só uma folha.' } : {};
}

/** Troca o arranjo das folhas do DANFE (só a tela). */
function escolherFolhas(a: ArranjoFolhas): void {
  const motivo = folhasSemEfeito()[a];
  if (motivo) {
    void avisarIndisponivel(`${ROTULO_FOLHAS[a]} indisponível`, motivo);
    return;
  }
  if (a === arranjoFolhas) return;
  // Saindo do "Ajustar à largura", a folha volta ao tamanho normal.
  if (arranjoFolhas === 'largura') zoomPorModo.danfe = 1;
  arranjoFolhas = a;
  aplicarFolhas();
  atualizarLeitura();
  aplicarZoom();
}

/**
 * O painel Leitura cabe ao lado do DANFE (uma folha A4 com o respiro dos dois
 * lados, mais o painel e a folga)? Senão, abre por cima, como o da
 * Conferência, e a folha não passa da largura da janela.
 */
function ajustarLayoutLeitura(): void {
  const raiz = getComputedStyle(document.documentElement);
  const px = (nome: string) => parseFloat(raiz.getPropertyValue(nome)) || 0;
  const respiro = 2 * (parseFloat(getComputedStyle(danfeEl).paddingRight) || 0);
  painelLeitura.ajustarLayout(
    document.documentElement.clientWidth >=
      mmParaPx(A4.largura) +
        respiro +
        px('--largura-painel-conferencia') +
        px('--folga-painel-conferencia'),
  );
}

// A janela mudou de largura: o painel Leitura, o "Ajustar à largura" e a
// folha em 100% que não passa da área (zoomDanfeNaTela) acompanham.
window.addEventListener('resize', () => {
  if (!painelLeituraEl.hidden) ajustarLayoutLeitura();
  if (telaAtual === 'documento') {
    if (arranjoFolhas === 'largura') calcularZoomLargura();
    aplicarZoom();
  }
});

// ---------- zoom da área de visualização ----------

/**
 * Zoom só da área do documento (Conferência e DANFE), por CSS zoom: a barra,
 * e a tela inicial não mudam. Os níveis são os do navegador.
 * Cada modo guarda o seu zoom enquanto o app está aberto. Na impressão e no
 * PDF o zoom não vale (print.css), e o DANFE é sempre paginado em 100%.
 */
const NIVEIS_ZOOM = [0.5, 0.67, 0.75, 0.8, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2];
const zoomPorModo: Record<ModoImpressao, number> = {
  conferencia: 1,
  danfe: 1,
};

/** A área de visualização na tela, ou null (tela inicial). */
function areaZoom(): HTMLElement | null {
  if (!notaEl.hidden) return notaEl;
  if (!danfeEl.hidden) return danfeEl;
  return null;
}

/** Aplica o zoom de cada modo e mostra o botão de restaurar fora de 100%. */
function aplicarZoom(): void {
  notaEl.style.zoom = String(zoomPorModo.conferencia);
  danfeEl.style.zoom = String(zoomDanfeNaTela());
  const z = zoomPorModo[modoAtual];
  btnZoom.hidden = areaZoom() === null || z === 1;
  const pct = `${Math.round(z * 100)}%`;
  btnZoomValor.textContent = pct;
  btnZoom.setAttribute('aria-label', `Zoom em ${pct}. Restaurar 100%`);
  // O zoom muda a largura da nota: o painel pode deixar de caber ao lado.
  painel.ajustarLayout();
  rolagemArea.atualizar();
}

/**
 * Borda esquerda (na janela) da parte da área do documento que não fica
 * atrás do painel: o painel aberto ao lado ocupa a altura toda; recolhido ou
 * por cima (passageiro), não conta.
 */
function inicioVisivelArea(): number {
  let esquerda = areaDoc.getBoundingClientRect().left;
  for (const p of [painelEl, painelLeituraEl]) {
    if (
      p.hidden ||
      p.dataset.estado !== 'aberto' ||
      p.dataset.layout === 'sobre'
    )
      continue;
    esquerda = Math.max(esquerda, p.getBoundingClientRect().right);
  }
  return esquerda;
}

/** Centro da parte visível da área do documento (fora do painel). */
function centroVisivelArea(): { x: number; y: number } {
  const r = areaDoc.getBoundingClientRect();
  const esquerda = inicioVisivelArea();
  return {
    x: (esquerda + r.left + areaDoc.clientWidth) / 2,
    y: r.top + areaDoc.clientHeight / 2,
  };
}

/**
 * O ponto do documento que está em (x, y): o elemento embaixo dele e a
 * posição dentro desse elemento, em fração. Uma folha do Documento tem
 * tamanho fixo e cresce por igual com o zoom: com ela, o ponto volta ao
 * mesmo lugar. Fora de uma folha, vale o menor elemento embaixo do ponto
 * (na Conferência, que se rearranja com a largura, fica perto).
 */
function pontoDoDocumento(
  alvo: HTMLElement,
  x: number,
  y: number,
): { el: Element; fx: number; fy: number } {
  const debaixo = document.elementFromPoint(x, y);
  const el =
    debaixo && alvo.contains(debaixo)
      ? (debaixo.closest('.folha') ?? debaixo)
      : alvo;
  const r = el.getBoundingClientRect();
  return {
    el,
    fx: r.width > 0 ? (x - r.left) / r.width : 0,
    fy: r.height > 0 ? (y - r.top) / r.height : 0,
  };
}

/**
 * passo 1: próximo nível; -1: anterior; 0: volta a 100%. `ancora`: o ponto
 * da janela que fica parado (o cursor, no Ctrl + roda); sem ele, o centro
 * da parte visível da área (teclado e o botão de restaurar).
 */
function mudarZoom(passo: -1 | 0 | 1, ancora?: { x: number; y: number }): void {
  const alvo = areaZoom();
  if (!alvo) return;
  // Zoom à mão no "Ajustar à largura": volta para Uma de cada vez.
  if (modoAtual === 'danfe' && arranjoFolhas === 'largura') {
    arranjoFolhas = 'uma';
    aplicarFolhas();
    atualizarLeitura();
  }
  const guardado = zoomPorModo[modoAtual];
  // O DANFE em 100% pode estar reduzido para caber na janela estreita
  // (zoomDanfeNaTela): os passos partem do tamanho que se vê.
  const atual = modoAtual === 'danfe' ? zoomDanfeNaTela() : guardado;
  let novo = 1;
  if (passo === 1)
    novo = NIVEIS_ZOOM.find((n) => n > atual + 1e-9 && n !== guardado) ?? atual;
  else if (passo === -1)
    novo = [...NIVEIS_ZOOM].reverse().find((n) => n < atual - 1e-9) ?? atual;
  if (novo === guardado) return;
  const { x, y } = ancora ?? centroVisivelArea();
  const ponto = pontoDoDocumento(alvo, x, y);
  zoomPorModo[modoAtual] = novo;
  aplicarZoom();
  // O mesmo ponto do documento volta para (x, y). Onde o documento é menor
  // que a área (não rola naquele sentido), ele fica centralizado.
  const r = ponto.el.getBoundingClientRect();
  areaDoc.scrollLeft += r.left + ponto.fx * r.width - x;
  areaDoc.scrollTop += r.top + ponto.fy * r.height - y;
}

/**
 * Roda do mouse (e pinça do touchpad, que chega como roda com Ctrl): um
 * nível a cada "dente", com o ponto embaixo do cursor parado. O Ctrl + roda
 * nunca muda o zoom da janela inteira: o padrão é sempre cancelado.
 */
const DELTA_POR_NIVEL = 50;
let deltaAcumulado = 0;

window.addEventListener(
  'wheel',
  (e) => {
    if (!e.ctrlKey) return;
    e.preventDefault();
    if (!areaZoom() || editorAberto()) return;
    deltaAcumulado += e.deltaY;
    if (Math.abs(deltaAcumulado) < DELTA_POR_NIVEL) return;
    const sobreArea = areaDoc.contains(e.target as Node);
    mudarZoom(
      deltaAcumulado < 0 ? 1 : -1,
      sobreArea ? { x: e.clientX, y: e.clientY } : undefined,
    );
    deltaAcumulado = 0;
  },
  { passive: false },
);

/** Mostra a conferência; monta a tela só na primeira vez (guarda o digitado). */
function mostrarConferencia(): void {
  if (!conferenciaMontada) exibirNota();
  else mostrarTela('nota');
}

/**
 * Texto da barra de título própria: o primeiro em negrito, os outros
 * separados por um traço vertical discreto. null: a tela inicial (PS Reader,
 * Conferência de notas fiscais). Os textos da nota são dados (selecionáveis
 * só pelo teclado: a barra é arrastável).
 */
function atualizarTituloJanela(
  partes: { forte: string; resto: string[] } | null,
): void {
  const { forte, resto } = partes ?? {
    forte: 'PS Reader',
    resto: ['Conferência de notas fiscais'],
  };
  const filhos: HTMLElement[] = [el('b', 'titulo-janela__forte', forte)];
  for (const r of resto)
    filhos.push(
      el('span', 'titulo-janela__sep', '|'),
      el('span', 'titulo-janela__texto', r),
    );
  tituloJanelaTextos.replaceChildren(...filhos);
  tituloJanelaTextos.classList.toggle('titulo-janela__textos--dados', !!partes);
  if (!partes) document.title = 'PS Reader';
}

/**
 * Preenche o título da janela com os dados da nota (iguais nos dois modos):
 * emitente, número e série e o arquivo; na cópia editada, o aviso de que não
 * tem validade fiscal (nunca no corpo do DANFE).
 */
function preencherBarra(n: Nota): void {
  const resto = [textoNumeroSerie(n), aberto?.nome ?? ''].filter(Boolean);
  if (aberto?.lido.copiaEditada)
    resto.push('Cópia editada, sem validade fiscal');
  if (aberto?.lido.copiaImportacao)
    resto.push('Cópia para importação, não é a nota original');
  atualizarTituloJanela({ forte: n.emitente.xNome, resto });
  atualizarSeletorPerfil();
  // O nome do arquivo vem primeiro: depois do Salvar cópia, é o da cópia.
  document.title = juntar(
    [aberto?.nome ?? '', textoNumeroSerie(n), n.emitente.xNome],
    ' | ',
  );
  atualizarSeletorDanfe();
}

/**
 * O DANFE sai do XML original da NF-e: no .xml, dele mesmo; na cópia editada
 * (.psxml), do XML original guardado dentro dela, sem nada das anotações, da
 * ordem ou das colunas. Na cópia de importação (alterada de propósito para o
 * sistema de gestão), numa NF-e sem DANFE no PS Reader (outro modelo, tipo de
 * emissão fora da NF-e) e num XML que não é nota, o botão do painel Leitura
 * fica apagado (aria-disabled, não disabled), com o motivo embaixo; clicar
 * nele mostra o motivo num diálogo do app, sem dica ao passar o mouse.
 */
function atualizarSeletorDanfe(): void {
  // XML genérico: o motivo vem da leitura (aoLerXml).
  if (generico) return atualizarLeitura();
  if (!aberto) semDocumento = null;
  else if (aberto.lido.copiaImportacao)
    semDocumento = MOTIVO_SEM_DANFE_IMPORTACAO;
  else semDocumento = lerDadosDanfe(aberto.texto).motivo;
  atualizarLeitura();
}

/** Título do diálogo do Documento indisponível (o texto é o motivo). */
const TITULO_SEM_DOCUMENTO = 'Documento indisponível';

/**
 * Mostra o DANFE, montado só com o XML original da nota (de dentro do .psxml,
 * se for uma cópia editada). Cópia de importação não gera DANFE. Modelo
 * diferente de 55 ou tipo de emissão fora da NF-e: não gera, mostra o motivo
 * e fica onde estava.
 */
function mostrarDanfe(): void {
  if (!aberto || aberto.lido.copiaImportacao) return;
  if (danfeMontado) {
    mostrarTela('documento');
    return;
  }
  const { montar, motivo } = lerDadosDanfe(aberto.texto);
  if (!montar) {
    mostrarMensagem(motivo, 'erro');
    return;
  }
  esconderMensagem();
  preencherBarra(aberto.lido.nota);
  // A montagem mede a altura dos itens já renderizados: a área precisa estar
  // visível antes.
  mostrarTela('documento');
  try {
    // Paginado sempre em 100%: as medidas não dependem do zoom da tela.
    danfeEl.style.zoom = '1';
    montar(danfeEl);
    folhasDanfe = danfeEl.querySelectorAll('.folha').length;
    // Uma folha só: Lado a lado fica apagado e a tela volta para Uma.
    if (folhasSemEfeito()[arranjoFolhas]) arranjoFolhas = 'uma';
    danfeMontado = true;
    aplicarFolhas();
    atualizarLeitura();
    aplicarZoom();
  } catch (erro) {
    danfeEl.replaceChildren();
    mostrarMensagem(
      `Não foi possível montar o ${nomeDocumentoAberto()}.`,
      'erro',
    );
    console.error(erro);
    mostrarConferencia();
  }
}

/**
 * Quem monta o documento do arquivo aberto (DANFE da NF-e ou DANFE NFC-e,
 * pelo modelo), ou o motivo de não gerar.
 */
function lerDadosDanfe(
  texto: string,
):
  | { montar: (c: HTMLElement) => void; motivo: null }
  | { montar: null; motivo: string } {
  try {
    const { original } = localizarOriginal(lerDocumento(texto));
    const dados: DadosDanfe = lerDanfe(original);
    if (dados.mod === '65') {
      const nfce = lerNfce(original);
      return { montar: (c) => montarDanfeNfce(c, nfce), motivo: null };
    }
    const motivo = motivoNaoSuportado(dados);
    return motivo
      ? { montar: null, motivo }
      : { montar: (c) => montarDanfe(c, dados), motivo: null };
  } catch (erro) {
    console.error(erro);
    return { montar: null, motivo: 'Não foi possível montar o DANFE.' };
  }
}

/** Conteúdo da conferência na tela: cabeçalho e seções. */
function conteudoNota(n: Nota): HTMLElement[] {
  const cabecalho = el(
    'div',
    'cabecalho',
    el('h1', 'cabecalho__titulo', textoNumeroSerie(n)),
    el('div', 'cabecalho__partes', blocoEmitente(n), blocoDestinatario(n)),
    blocoDadosNota(n),
  );
  return [
    cabecalho,
    ...[
      tabelaItens(n),
      blocoTotais(n),
      blocoTransporte(n),
      blocoDuplicatas(n),
      blocoDadosAdicionais(n),
    ].filter((s): s is HTMLElement => s !== null),
  ];
}

// ---------- avisos da nota (painel de conferência, destaque e pop-ups) ----------

/** Ajustes dos avisos (config.json ou os padrões), lidos a cada nota aberta. */
let configAvisos: ConfigAvisos = {
  cnpjEmpresa: null,
  ufEmpresa: null,
  atividadeEmpresa: 'comercio',
  fidelizacaoEmpresa: false,
  diasAvisoVencimento: DIAS_AVISO_VENCIMENTO_PADRAO,
  diasNotaAntiga: DIAS_NOTA_ANTIGA_PADRAO,
};

/**
 * Guarda a empresa e os avisos lidos do config.json. Os nomes dos documentos
 * ("Planilha de ST de São Paulo") passam a levar a UF da empresa.
 */
function aplicarConfigAvisos(c: ConfigAvisos): void {
  const mudouUf = c.ufEmpresa !== configAvisos.ufEmpresa;
  configAvisos = c;
  definirUfDocumentos(c.ufEmpresa);
  if (mudouUf && estadoDocumentos) {
    desenharListaDocumentos(estadoDocumentos);
    atualizarAreaDocumentos(estadoDocumentos);
  }
}
/** .psxml da pasta de destino com a mesma chave da nota aberta. */
let conferidosAtuais: Conferido[] = [];
/** CNPJ e conferidos já chegaram para a nota aberta. */
let avisosProntos = false;
/** Os pop-ups da nota aberta ainda não apareceram. */
let popupsPendentes = false;
/** Descarta respostas atrasadas de uma nota que já foi trocada. */
let geracaoAvisos = 0;

/** Avisos da nota aberta com o que está na tela agora. */
function avisosAtuais(): Aviso[] {
  if (!aberto || !avisosProntos) return [];
  return avisosDaNota({
    nota: aberto.lido.nota,
    anotacoes,
    comQtdRecebida: colunasAtuais().some(
      (c) => c.id === ID_QTD_RECEBIDA && c.visivel,
    ),
    cnpjEmpresa: configAvisos.cnpjEmpresa,
    conferidos: conferidosAtuais,
  });
}

/**
 * Redesenha o painel de conferência e o destaque vermelho das linhas com
 * quantidade divergente (a classe vai junto para as cópias do PDF e da
 * impressão).
 */
function atualizarAvisos(): void {
  const resumo =
    aberto && avisosProntos
      ? resumoConferencia({
          nota: aberto.lido.nota,
          anotacoes,
          comQtdRecebida: colunasAtuais().some(
            (c) => c.id === ID_QTD_RECEBIDA && c.visivel,
          ),
          cnpjEmpresa: configAvisos.cnpjEmpresa,
          conferidos: conferidosAtuais,
          temPastaDestino: pastaDestino !== null,
          hoje: new Date(),
          diasAvisoVencimento: configAvisos.diasAvisoVencimento,
          diasNotaAntiga: configAvisos.diasNotaAntiga,
        })
      : null;
  painel.desenhar(resumo);
  if (resumo) registrarRecente(resumo);
  const divergentes = new Set(resumo?.pendencias.map((p) => p.nItem));
  for (const [nItem, tbody] of corposItens)
    tbody.classList.toggle('item--divergente', divergentes.has(nItem));
}

/** Tempo do destaque da linha ao ir para ela pelo painel. */
const DURACAO_DESTAQUE_MS = 1600;

/**
 * Pendência clicada no painel: rola a tabela até o item, destaca a linha por
 * um instante e põe o foco na caixa Qtd recebida dele.
 */
function irParaItem(nItem: string, coluna = ID_QTD_RECEBIDA): void {
  const tbody = corposItens.get(nItem);
  if (!tbody) return;
  tbody.scrollIntoView({ block: 'center', inline: 'nearest' });
  tbody.classList.remove('item--destaque');
  void tbody.offsetWidth;
  tbody.classList.add('item--destaque');
  window.setTimeout(
    () => tbody.classList.remove('item--destaque'),
    DURACAO_DESTAQUE_MS,
  );
  tbody
    .querySelector<HTMLElement>(
      `td.col-${CSS.escape(coluna)} :is(input, button)`,
    )
    ?.focus({ preventScroll: true });
}

async function abrirConferido(c: Conferido): Promise<void> {
  if (!(await window.psApi.abrirConferido(c.caminho)))
    mostrarMensagem(`Não foi possível abrir ${c.nome}.`, 'erro');
}

/**
 * Nota recém-lida: busca o CNPJ da empresa e os .psxml já conferidos da
 * pasta de destino (sem travar a abertura) e depois mostra o painel e os
 * pop-ups.
 */
async function prepararAvisos(n: Nota): Promise<void> {
  const geracao = ++geracaoAvisos;
  avisosProntos = false;
  popupsPendentes = true;
  conferidosAtuais = [];
  painel.novaNota();
  atualizarAvisos();
  // Pasta de destino na rede pode demorar: o painel mostra que está
  // processando se passar de meio segundo.
  const [config, conferidos] = await painel.indicador.rodar(() =>
    Promise.all([
      window.psApi.configAvisos().catch(() => configAvisos),
      window.psApi
        .buscarConferidos(n.chave, n.ide.nNF)
        .catch((erro: unknown) => {
          console.error(erro);
          return [];
        }),
    ]),
  );
  if (geracao !== geracaoAvisos) return;
  aplicarConfigAvisos(config);
  conferidosAtuais = conferidos;
  avisosProntos = true;
  atualizarAvisos();
  // O cartão de destino do painel Leitura depende do CNPJ da loja.
  atualizarLeitura();
  await avisarAoAbrir();
}

/**
 * Pop-up da nota já conferida, uma vez por nota aberta, quando a Conferência
 * ou o DANFE aparece. A nota de outra empresa não abre janela: fica no
 * cartão do painel Leitura (aba XML) e na linha do painel da Conferência.
 */
async function avisarAoAbrir(): Promise<void> {
  if (!popupsPendentes || !avisosProntos) return;
  if (notaEl.hidden && danfeEl.hidden) return;
  popupsPendentes = false;
  const geracao = geracaoAvisos;
  for (const a of avisosAtuais()) {
    if (geracao !== geracaoAvisos) return;
    const { titulo, detalhe } = textoAviso(a);
    if (a.tipo === 'conferido') {
      const r = await perguntar({
        titulo,
        texto: detalhe,
        botoes: [
          { rotulo: BOTAO_ABRIR_CONFERIDO, valor: 'abrir' },
          {
            rotulo: botaoFicarConferido(aberto?.lido.copiaEditada === true),
            valor: 'ok',
            principal: true,
          },
        ],
        cancelar: 'ok',
      });
      if (r === 'abrir') await abrirConferido(a.arquivo);
      // Só o mais recente vira pop-up; os outros ficam no painel.
      break;
    }
  }
}

function exibirNota(): void {
  if (!aberto) return;
  const n = aberto.lido.nota;
  preencherBarra(n);
  rodapeCopia.hidden = !aberto.lido.copiaEditada;

  notaEl.replaceChildren(...conteudoNota(n));

  conferenciaMontada = true;
  aplicarOrdem();
  atualizarAvisos();
  mostrarTela('nota');
}

/**
 * O que fazer com o resultado de abrir um arquivo nesta janela (botão,
 * Ctrl+O ou arrastar). As regras de onde abrir são do processo principal.
 */
function tratarAbertura(r: ResultadoAbrir): void {
  if (r.status === 'recusado') {
    mostrarMensagem(r.mensagem, 'erro');
    return;
  }
  if (r.status === 'aqui') {
    void carregarArquivo(r.arquivo);
    return;
  }
  if (r.status === 'ja-aberto') {
    mostrarMensagem('Este arquivo já está aberto nesta janela.', 'info');
  }
  if (r.status === 'leitor') esconderMensagem();
  // nova-janela, outra-janela, cancelado: nada muda nesta janela. leitor: o
  // processo principal manda mostrar o XML que não é NF-e (abrirGenerico).
}

/**
 * Erro com mensagem para a pessoa: o arquivo não é NF-e, ou foi recusado
 * pelas barreiras de segurança (src/seguranca/xml.ts).
 */
function erroParaPessoa(
  erro: unknown,
): erro is NaoEhNfeError | ArquivoRecusadoError {
  return erro instanceof NaoEhNfeError || erro instanceof ArquivoRecusadoError;
}

/**
 * Põe na nota recém-lida as anotações, os títulos e a ordem do rascunho. O
 * que veio do arquivo continua como o salvo: a nota fica com alteração não
 * salva, para a pessoa conferir e salvar. Sem o original, nada conta como
 * salvo. false se o rascunho não deu para ler (a nota fica como veio).
 */
function aplicarRascunho(r: RascunhoNaAbertura): boolean {
  let lido: ReturnType<typeof lerArquivo>;
  try {
    lido = lerArquivo(r.psxml);
  } catch (erro) {
    console.error(erro);
    return false;
  }
  copiarAnotacoes(lido.anotacoes, anotacoes);
  for (const [id, t] of lido.titulosAnotacoes) titulosLidos.set(id, t);
  codigoCasa.recuperar(lido.codigosCasa, r.semOriginal === true);
  if (r.semOriginal) anotacoesGravadas.clear();
  if (lido.ordem && criterioValido(lido.ordem.criterio, colunasAtuais()))
    ordemAtual = lido.ordem;
  rascunhoNoDisco = true;
  atualizarPendentes();
  // O rascunho no disco já é este: só a próxima alteração grava de novo.
  pararTemporizadorRascunho();
  rascunhoAtrasado = false;
  return true;
}

/**
 * Abre o arquivo que o processo principal leu. Com rascunho de anotações não
 * salvas: recuperado direto, se a pessoa já escolheu no aviso da abertura;
 * senão a pergunta só desta nota, antes de mostrá-la (Recuperar as
 * anotações ou Abrir sem elas, que apaga o rascunho; Esc abre sem elas e o
 * rascunho fica guardado).
 */
async function carregarArquivo(
  arquivo: ArquivoAberto,
  modo: ModoImpressao | null = null,
): Promise<void> {
  const r = arquivo.rascunho;
  if (!r) {
    carregar(arquivo, modo);
    return;
  }
  if (r.recuperar) {
    carregar(arquivo, 'conferencia', r);
    return;
  }
  const escolha = await perguntarRascunhoDaNota(r);
  if (escolha === 'recuperar') {
    carregar(arquivo, 'conferencia', r);
    return;
  }
  if (escolha === 'sem')
    await window.psRascunhos.descartar(r.id).catch((erro: unknown) => {
      console.error(erro);
      return false;
    });
  carregar(arquivo, modo);
}

/**
 * Lê o arquivo e abre direto no modo que o processo principal decidiu
 * (`arquivo.modoInicial`: XML da NF-e pelo "NF-e abre em" do perfil, cópia
 * editada na Conferência) ou em `modo`, como a nota já conferida que abre na
 * Conferência. O DANFE só sai do XML original. NF-e sem DANFE no PS Reader
 * (outro modelo, tipo de emissão fora da NF-e): abre na Conferência e diz o
 * motivo.
 */
function carregar(
  arquivo: ArquivoAberto,
  modo: ModoImpressao | null = null,
  recuperado: RascunhoNaAbertura | null = null,
): void {
  // O rascunho de antes (se havia) já foi resolvido na pergunta de sair; o
  // da nota nova fica como está até a pessoa alterar ou decidir.
  pararTemporizadorRascunho();
  rascunhoAtrasado = false;
  rascunhoNoDisco = false;
  try {
    const lido = lerArquivo(arquivo.texto);
    esconderMensagem();
    aberto = { nome: arquivo.nome, texto: arquivo.texto, lido };
    novoDocumento();
    salvoAgora = null;
    ultimoRecente = '';
    conferenciaMontada = false;
    danfeMontado = false;
    danfeEl.replaceChildren();
    copiarAnotacoes(lido.anotacoes, anotacoes);
    titulosLidos.clear();
    for (const [id, t] of lido.titulosAnotacoes) titulosLidos.set(id, t);
    codigoCasa.abrirNota(lido.nota, lido.codigosCasa);
    marcarGravadas();
    void prepararAvisos(lido.nota);
    // Ordem gravada na cópia editada; cópia antiga (sem <ordem>) ou critério
    // desconhecido (por exemplo, coluna escondida): ordem da nota.
    ordemAtual =
      lido.ordem && criterioValido(lido.ordem.criterio, colunasAtuais())
        ? lido.ordem
        : ORDEM_NOTA;
    const recuperou = recuperado !== null && aplicarRascunho(recuperado);
    document.title = 'PS Reader';
    // Cópia editada, nota já conferida, perfil com "NF-e abre em: PSXML" ou
    // anotações recuperadas: direto na Conferência.
    if (
      recuperou ||
      lido.copiaEditada ||
      lido.copiaImportacao ||
      (modo ?? arquivo.modoInicial) === 'conferencia'
    ) {
      mostrarConferencia();
      if (lido.copiaImportacao) {
        mostrarMensagem(AVISO_COPIA_IMPORTACAO, 'info');
        return;
      }
      if (recuperado?.semOriginal)
        mostrarMensagem(
          `O arquivo desta nota não está mais em ${recuperado.caminho}. A nota foi aberta com a cópia guardada junto das anotações; salve para não perder.`,
          'info',
        );
      else if (recuperado && !recuperou)
        mostrarMensagem(
          'Não foi possível recuperar as anotações. A nota abriu sem elas.',
          'erro',
        );
      return;
    }
    const { motivo } = lerDadosDanfe(arquivo.texto);
    if (motivo) {
      mostrarConferencia();
      mostrarMensagem(`${motivo} Mostrando a Conferência.`, 'info');
      return;
    }
    mostrarDanfe();
  } catch (erro) {
    // O processo principal já trocou o arquivo aberto: a nota anterior não
    // pode mais ser salva, então volta para a tela inicial.
    window.psApi.informarSemNota();
    aberto = null;
    codigoCasa.abrirNota(null, new Map());
    conferenciaMontada = false;
    danfeMontado = false;
    danfeEl.replaceChildren();
    anotacoes.clear();
    titulosLidos.clear();
    marcarGravadas();
    notaEl.replaceChildren();
    document.title = 'PS Reader';
    mostrarTela('vazio');
    if (erroParaPessoa(erro)) {
      mostrarMensagem(erro.message, 'erro');
    } else {
      mostrarMensagem('Não foi possível ler o arquivo.', 'erro');
      console.error(erro);
    }
  }
}

/**
 * Abrir arquivo (botão ou Ctrl+O). Com nota aberta, o arquivo vai para uma
 * janela nova: nada aqui se perde, então não há pergunta antes.
 */
async function abrir(): Promise<void> {
  try {
    tratarAbertura(await window.psApi.abrirArquivo());
  } catch (erro) {
    mostrarMensagem('Não foi possível ler o arquivo.', 'erro');
    console.error(erro);
  }
}

// ---------- notas recentes (tela inicial) ----------

/** .psxml salvo nesta abertura (a entrada da nota passa a apontar para ele). */
let salvoAgora: string | null = null;
/** O último registro mandado, para só mandar de novo quando muda. */
let ultimoRecente = '';

/** Registra a nota aberta nas recentes, com a situação do painel. */
function registrarRecente(resumo: ResumoConferencia): void {
  if (!aberto) return;
  const n = aberto.lido.nota;
  const { situacao, alerta } = situacaoNota(
    aberto.lido.copiaEditada || salvoAgora !== null,
    resumo,
  );
  const dados: DadosRecente = {
    chave: n.chave,
    fornecedor: n.emitente.xFant || n.emitente.xNome,
    numero: n.ide.nNF,
    itens: n.itens.length,
    situacao,
    alerta,
    ...(salvoAgora ? { salvo: salvoAgora } : {}),
  };
  const assinatura = JSON.stringify(dados);
  if (assinatura === ultimoRecente) return;
  ultimoRecente = assinatura;
  window.psApi.registrarRecente(dados).catch((erro: unknown) => {
    console.error(erro);
  });
}

async function atualizarRecentes(): Promise<void> {
  let lista: NotaRecenteTela[];
  try {
    lista = await window.psApi.recentes();
  } catch (erro) {
    console.error(erro);
    return;
  }
  desenharRecentes(lista);
}

function desenharRecentes(lista: NotaRecenteTela[]): void {
  btnLimparRecentes.hidden = lista.length === 0;
  if (lista.length === 0) {
    recentesLista.replaceChildren(
      el(
        'li',
        'recentes__vazio',
        'As notas que você abrir ou salvar aparecem aqui.',
      ),
    );
    return;
  }
  recentesLista.replaceChildren(
    ...lista.map((r) => {
      const situacao = el(
        'span',
        `recentes__situacao recentes__situacao--${r.existe ? r.situacao : 'movido'}`,
        r.existe
          ? r.situacao === 'alerta' && r.alerta
            ? r.alerta
            : ROTULO_SITUACAO_RECENTE[r.situacao]
          : 'arquivo movido',
      );
      const conteudo = el(
        'span',
        'recentes__textos',
        el(
          'span',
          'recentes__fornecedor',
          r.fornecedor || 'Fornecedor sem nome',
        ),
        el(
          'span',
          'recentes__detalhe',
          [
            r.numero && `NF ${r.numero}`,
            `${r.itens} ${r.itens === 1 ? 'item' : 'itens'}`,
            textoAcesso(r.acesso),
          ]
            .filter(Boolean)
            .join(' · '),
        ),
      );
      if (!r.existe) {
        const limpar = el('button', 'link link--pequeno', 'Limpar');
        limpar.type = 'button';
        limpar.addEventListener('click', () => {
          void window.psApi
            .limparRecentes(r.caminho)
            .then(desenharRecentes)
            .catch((erro: unknown) => console.error(erro));
        });
        return el(
          'li',
          'recentes__item recentes__item--movido',
          el('span', 'recentes__abrir', conteudo, situacao),
          limpar,
        );
      }
      const abrirBtn = el('button', 'recentes__abrir', conteudo, situacao);
      abrirBtn.type = 'button';
      abrirBtn.addEventListener('click', () => void abrirRecente(r.caminho));
      return el('li', 'recentes__item', abrirBtn);
    }),
  );
}

async function abrirRecente(caminho: string): Promise<void> {
  esconderMensagem();
  try {
    tratarAbertura(await window.psApi.abrirRecente(caminho));
  } catch (erro) {
    mostrarMensagem('Não foi possível abrir o arquivo.', 'erro');
    console.error(erro);
    void atualizarRecentes();
  }
}

btnLimparRecentes.addEventListener('click', () => {
  void window.psApi
    .limparRecentes()
    .then(desenharRecentes)
    .catch((erro: unknown) => console.error(erro));
});
// Abertura do app na tela inicial: o perfil vai para a barra de lá.
if (!vazio.hidden) {
  inicioPerfil.append(perfilRapido);
  atualizarTituloJanela(null);
  void atualizarRecentes();
}
window.psApi.aoMudarRecentes(() => {
  if (!vazio.hidden) void atualizarRecentes();
});

// ---------- pasta de destino ----------

const LIMITE_CAMINHO = 40;

/** "C:\Users\fulano\Documents\Notas\2026" -> "C:\…\Notas\2026" */
function abreviarCaminho(caminho: string): string {
  if (caminho.length <= LIMITE_CAMINHO) return caminho;
  const partes = caminho.split('\\').filter((p) => p !== '');
  if (partes.length > 3) {
    const curto = `${partes[0]}\\…\\${partes.slice(-2).join('\\')}`;
    if (curto.length <= LIMITE_CAMINHO) return curto;
  }
  return `…${caminho.slice(-(LIMITE_CAMINHO - 1))}`;
}

/**
 * Pasta de destino no menu do Salvar (Salvando em, com o caminho completo) e
 * na área de anexar da tela inicial (o caminho e Trocar). Sem pasta: "Escolha
 * onde salvar" e Escolher. `sessao`: é a pasta de um .psxml aberto por duplo
 * clique nesta janela, só até fechá-la; o menu diz isso.
 */
function atualizarPasta(caminho: string | null, sessao = false): void {
  pastaDestino = caminho;
  menuPastaCaminho.textContent = caminho ?? 'Nenhuma pasta escolhida.';
  menuPastaCaminho.classList.toggle('menu-app__caminho--vazio', !caminho);
  menuPastaSessao.hidden = !(caminho && sessao);
  btnAbrirPasta.disabled = !caminho;
  inicioDestino.dataset.estado = caminho ? 'com' : 'sem';
  inicioDestinoRotulo.textContent = caminho
    ? 'Salvando em'
    : 'Escolha onde salvar';
  inicioDestinoCaminho.textContent = caminho ?? '';
  btnTrocarDestino.textContent = caminho ? 'Trocar' : 'Escolher';
  btnTrocarDestino.setAttribute(
    'aria-label',
    caminho ? 'Trocar a pasta de destino' : 'Escolher a pasta de destino',
  );
}

btnTrocarPasta.addEventListener('click', () => {
  fecharMenuSalvar(true);
  void escolherPasta();
});
btnAbrirPasta.addEventListener('click', () => {
  fecharMenuSalvar(true);
  void abrirPastaDestino();
});
btnTrocarDestino.addEventListener('click', () => void escolherPasta());

/** Abre a pasta de destino no Explorer; pasta que sumiu mostra o erro. */
async function abrirPastaDestino(): Promise<void> {
  esconderMensagem();
  try {
    const r = await window.psApi.abrirPastaDestino();
    if (r.status === 'erro') mostrarMensagem(r.mensagem, 'erro');
  } catch (erro) {
    mostrarMensagem('Não foi possível abrir a pasta.', 'erro');
    console.error(erro);
  }
}

async function escolherPasta(): Promise<string | null> {
  try {
    const pasta = await window.psApi.escolherPasta();
    if (pasta !== null) {
      // A escolha vira a pasta salva: a desta sessão (e o aviso dela) acabou.
      atualizarPasta(pasta);
      if (mensagem.dataset.tipo === 'info') esconderMensagem();
    }
    return pasta;
  } catch (erro) {
    mostrarMensagem('Não foi possível salvar a pasta de destino.', 'erro');
    console.error(erro);
    return null;
  }
}

// ---------- salvar e imprimir ----------

function marcarGeradoEm(): void {
  rodapeGerado.textContent = `Gerado em ${f.agora()}`;
}

/**
 * Durante salvar ou imprimir, ficam indisponíveis as ações que mudariam a tela
 * que vira PDF ou o arquivo aberto: salvar, imprimir, trocar de modo, Início e
 * abrir outro XML. Ao terminar (sucesso, erro ou cancelamento), tudo volta.
 * O Salvar mostra "Salvando..." enquanto grava.
 */
function bloquearAcoes(bloquear: boolean, salvando = false): void {
  acoesBloqueadas = bloquear;
  for (const b of [
    btnSalvar,
    btnSalvarMais,
    btnImprimir,
    btnAbaPsxml,
    btnAbaXml,
    btnInicio,
    btnAbrirOutro,
  ]) {
    b.disabled = bloquear;
  }
  btnSalvarTexto.textContent = bloquear && salvando ? 'Salvando...' : 'Salvar';
  if (!bloquear) retomarExterno();
}

/**
 * Salvar (Ctrl+S): na Conferência grava só o .psxml; no DANFE, só o PDF.
 * O PDF da Conferência e a cópia ficam no menu da seta ao lado do botão.
 */
function salvar(): Promise<boolean> {
  if (modoAtual === 'danfe') return salvarDanfe();
  return salvarConferencia();
}

/** "Salvar PDF" do menu: o PDF do modo em que a tela está. */
function salvarPdf(): Promise<boolean> {
  return modoAtual === 'danfe' ? salvarDanfe() : salvarPdfConferencia();
}

// ---------- gravar com a pergunta de substituir ----------

/** Texto do pedido de nome do Salvar cópia, por tipo. */
const TEXTO_COPIA: Record<TipoCopia, string> = {
  psxml:
    'A cópia é um .psxml novo com as anotações de agora. O arquivo aberto não muda, e a janela passa a trabalhar na cópia.',
  conferencia:
    'O PDF vai com outro nome. O PDF que já existe com o nome padrão não muda.',
  danfe:
    'O PDF vai com outro nome. O PDF que já existe com o nome padrão não muda.',
  documento:
    'O PDF vai com outro nome. O PDF que já existe com o nome padrão não muda.',
};

/**
 * Salvar cópia: pede o nome (sugestão <base>..._copiaN, na pasta de destino
 * em uso) e grava com `gravar`. Nome que já existe: pergunta Substituir ou
 * Cancelar (que volta ao pedido de nome). Devolve o resultado, ou cancelado.
 */
async function gravarCopia<R extends { status: string }>(
  tipo: TipoCopia,
  gravar: (
    opcoes: OpcoesSalvar & { nome: string },
  ) => Promise<R | ArquivoExistente>,
): Promise<R | { status: 'cancelado' } | { status: 'erro'; mensagem: string }> {
  const saida = tipo === 'documento' ? saidaDocumento() : null;
  const base = saida
    ? saida.base
    : aberto
      ? nomeBaseArquivo(aberto.lido.nota)
      : null;
  for (;;) {
    const sugestao = await window.psApi.sugerirCopia(base, tipo, saida?.sufixo);
    if (sugestao.status === 'erro') return sugestao;
    const nome = await pedirNomeCopia({
      sugestao: sugestao.nome,
      extensao: tipo === 'psxml' ? '.psxml' : '.pdf',
      pasta: sugestao.pasta,
      texto: TEXTO_COPIA[tipo],
      problema: problemaNomeArquivo,
    });
    if (nome === null) return { status: 'cancelado' };
    const r = await gravar({ nome });
    if (r.status !== 'existe') return r as R;
    const existente = r as ArquivoExistente;
    const resposta = await perguntar({
      titulo: 'Arquivo já existe',
      texto: `O arquivo ${existente.nome} já existe em ${abreviarCaminho(existente.pasta)}. Deseja substituir?`,
      botoes: [
        { rotulo: 'Cancelar', valor: 'cancelar' },
        {
          rotulo: 'Substituir',
          valor: 'substituir',
          principal: true,
          perigo: true,
        },
      ],
      cancelar: 'cancelar',
    });
    if (resposta === 'substituir')
      return (await gravar({ nome, substituir: true })) as R;
    // Cancelar: volta ao pedido de nome, com uma sugestão nova.
  }
}

/**
 * Grava com `gravar`. Se o arquivo já existe, pergunta no visual do app:
 * Substituir, Salvar cópia (pede outro nome, ver gravarCopia) ou Cancelar.
 * `copiou`: true quando gravou como cópia.
 */
async function gravarComPergunta<R extends { status: string }>(
  tipo: TipoCopia,
  gravar: (opcoes: OpcoesSalvar) => Promise<R | ArquivoExistente>,
): Promise<{
  r: R | { status: 'cancelado' } | { status: 'erro'; mensagem: string };
  copiou: boolean;
}> {
  const r = await gravar({});
  if (r.status !== 'existe') return { r: r as R, copiou: false };
  const existente = r as ArquivoExistente;
  const resposta = await perguntar({
    titulo: 'Arquivo já existe',
    texto: `O arquivo ${existente.nome} já existe em ${abreviarCaminho(existente.pasta)}. O que fazer?`,
    botoes: [
      { rotulo: 'Cancelar', valor: 'cancelar' },
      { rotulo: 'Salvar cópia...', valor: 'copia' },
      {
        rotulo: 'Substituir',
        valor: 'substituir',
        principal: true,
        perigo: true,
      },
    ],
    cancelar: 'cancelar',
  });
  if (resposta === 'cancelar')
    return { r: { status: 'cancelado' }, copiou: false };
  if (resposta === 'substituir')
    return { r: (await gravar({ substituir: true })) as R, copiou: false };
  return { r: await gravarCopia(tipo, gravar), copiou: true };
}

/** Aviso de PDF salvo, ou a mensagem de erro. true se gravou. */
function avisarPdf(
  r:
    | ResultadoSalvarDanfe
    | { status: 'cancelado' }
    | { status: 'erro'; mensagem: string },
): boolean {
  if (r.status === 'salvo') {
    mostrarSucesso('Salvo', {
      nome: nomeDoCaminho(r.pdf),
      pasta: pastaDoCaminho(r.pdf),
    });
    return true;
  }
  if (r.status === 'erro') mostrarMensagem(r.mensagem, 'erro');
  return false;
}

/**
 * O PDF do Documento quando não é o DANFE da NF-e: nome base, sufixo
 * (src/docfiscal/nomeArquivo.ts) e, na NFC-e, a altura da tira (mm). null:
 * é o DANFE da NF-e (salvarDanfe de sempre) ou não há documento montado.
 */
function saidaDocumento(): {
  base: string | null;
  sufixo: string;
  bobina: number | null;
} | null {
  if (generico)
    return documentoFiscal && danfeMontado
      ? { ...documentoFiscal.arquivo, bobina: null }
      : null;
  if (aberto && notaEhNfce(aberto.texto))
    return {
      base: nomeBaseArquivo(aberto.lido.nota),
      sufixo: '_DANFE-NFCe',
      bobina: alturaBobina(),
    };
  return null;
}

/**
 * Altura da tira do DANFE NFC-e em mm, medida contra uma régua de 100 mm no
 * mesmo lugar (as duas passam pelo mesmo zoom da tela). null sem a tira.
 */
function alturaBobina(): number | null {
  const tira = danfeEl.querySelector<HTMLElement>('.folha--nfce');
  if (!tira) return null;
  const regua = document.createElement('div');
  regua.style.cssText =
    'position:absolute;visibility:hidden;width:1px;height:100mm;';
  danfeEl.append(regua);
  const mm = 100 / regua.getBoundingClientRect().height;
  regua.remove();
  const altura = tira.getBoundingClientRect().height * mm;
  return Number.isFinite(altura) && altura > 0 ? Math.ceil(altura) : null;
}

/** Salva o PDF do Documento que não é o DANFE da NF-e. true se gravou. */
async function salvarDocumento(saida: {
  base: string | null;
  sufixo: string;
  bobina: number | null;
}): Promise<boolean> {
  esconderMensagem();
  if (!pastaDestino && !(await escolherPasta())) return false;
  bloquearAcoes(true, true);
  try {
    const { r } = await gravarComPergunta('documento', (o) =>
      window.psApi.salvarDocumento(saida.base, saida.sufixo, saida.bobina, o),
    );
    return avisarPdf(r);
  } catch (erro) {
    mostrarMensagem('Não foi possível salvar.', 'erro');
    console.error(erro);
    return false;
  } finally {
    bloquearAcoes(false);
  }
}

/** Salva só o PDF do DANFE (<base>_DANFE.pdf). true se gravou. */
async function salvarDanfe(): Promise<boolean> {
  const saida = saidaDocumento();
  if (saida) return salvarDocumento(saida);
  if (!aberto || generico) return false;
  esconderMensagem();
  if (!pastaDestino && !(await escolherPasta())) return false;
  const base = nomeBaseArquivo(aberto.lido.nota);
  bloquearAcoes(true, true);
  try {
    const { r } = await gravarComPergunta('danfe', (o) =>
      window.psApi.salvarDanfe(base, o),
    );
    return avisarPdf(r);
  } catch (erro) {
    mostrarMensagem('Não foi possível salvar.', 'erro');
    console.error(erro);
    return false;
  } finally {
    bloquearAcoes(false);
  }
}

/**
 * Texto do .psxml com as anotações de agora, e a cópia delas que vai ser
 * marcada como salva (não o que for digitado durante a gravação). null se
 * não deu para montar (a mensagem já foi mostrada).
 */
function montarTextoCopia(): { texto: string; gravadas: Anotacoes } | null {
  if (!aberto) return null;
  try {
    const texto = montarCopia(
      aberto.texto,
      anotacoes,
      titulosParaCopia(),
      ordemAtual,
      codigoCasa.paraSalvar(),
    );
    const gravadas: Anotacoes = new Map();
    copiarAnotacoes(anotacoes, gravadas);
    return { texto, gravadas };
  } catch (erro) {
    mostrarMensagem('Não foi possível montar a cópia editada.', 'erro');
    console.error(erro);
    return null;
  }
}

/**
 * Depois de gravar o .psxml: as anotações gravadas passam a ser as salvas e,
 * se foi uma cópia, a janela trabalha nela (nome e título). true se gravou.
 */
function concluirPsxml(
  r:
    | ResultadoSalvar
    | { status: 'cancelado' }
    | { status: 'erro'; mensagem: string },
  gravadas: Anotacoes,
  copia: boolean,
): boolean {
  if (r.status === 'salvo') {
    copiarAnotacoes(gravadas, anotacoesGravadas);
    codigoCasa.marcarSalvas();
    atualizarPendentes();
    // O .psxml salvo passa a ser o arquivo da nota nas recentes.
    salvoAgora = r.copia;
    ultimoRecente = '';
    atualizarAvisos();
    if (copia && aberto) {
      aberto.nome = nomeDoCaminho(r.copia);
      preencherBarra(aberto.lido.nota);
    }
    mostrarSucesso(copia ? 'Cópia salva' : 'Salvo', {
      nome: nomeDoCaminho(r.copia),
      pasta: pastaDoCaminho(r.copia),
    });
    return true;
  }
  if (r.status === 'erro') mostrarMensagem(r.mensagem, 'erro');
  return false;
}

/** Texto de por que a cópia de importação aberta não vira .psxml. */
const SEM_PSXML_IMPORTACAO =
  'Esta é uma cópia para importação: ela não vira .psxml. Para conferir e salvar a Conferência, abra o XML original da nota.';

/**
 * Cópia de importação aberta: o .psxml guardaria a cópia como se fosse a
 * nota original. Mostra o motivo e devolve true (não grava).
 */
function recusarPsxmlDaImportacao(): boolean {
  if (!aberto?.lido.copiaImportacao) return false;
  mostrarMensagem(SEM_PSXML_IMPORTACAO, 'info');
  return true;
}

/**
 * Salvar da Conferência: grava só o .psxml na pasta de destino do botão.
 * true se gravou. O .psxml aberto nessa mesma pasta é regravado sem
 * pergunta; em outra pasta, ou de uma NF-e original, grava
 * <base>_Conferencia.psxml e, se ele já existe, pergunta Substituir, Salvar
 * cópia ou Cancelar.
 */
async function salvarConferencia(): Promise<boolean> {
  if (!aberto) return false;
  if (recusarPsxmlDaImportacao()) return false;
  esconderMensagem();
  if (!pastaDestino && !(await escolherPasta())) return false;
  const montada = montarTextoCopia();
  if (!montada) return false;
  const base = nomeBaseArquivo(aberto.lido.nota);
  bloquearAcoes(true, true);
  try {
    const { r, copiou } = await gravarComPergunta('psxml', (o) =>
      o.nome
        ? window.psApi.salvarCopia(montada.texto, o.nome, o)
        : window.psApi.salvar(montada.texto, base, o),
    );
    return concluirPsxml(r, montada.gravadas, copiou);
  } catch (erro) {
    mostrarMensagem('Não foi possível salvar.', 'erro');
    console.error(erro);
    return false;
  } finally {
    bloquearAcoes(false);
  }
}

/**
 * "Salvar PDF" na Conferência: monta a tabela da folha (orientação, fonte e,
 * se preciso, partes, com a pergunta antes) e grava <base>_Conferencia.pdf
 * (se já existe: Substituir, Salvar cópia ou Cancelar).
 */
async function salvarPdfConferencia(): Promise<boolean> {
  if (!aberto) return false;
  esconderMensagem();
  if (!pastaDestino && !(await escolherPasta())) return false;
  const orientacao = await prepararFolha();
  if (!orientacao) return false;
  const base = nomeBaseArquivo(aberto.lido.nota);
  marcarGeradoEm();
  bloquearAcoes(true, true);
  try {
    const { r } = await gravarComPergunta('conferencia', (o) =>
      window.psApi.salvarPdfConferencia(base, orientacao === 'paisagem', o),
    );
    return avisarPdf(r);
  } catch (erro) {
    mostrarMensagem('Não foi possível salvar.', 'erro');
    console.error(erro);
    return false;
  } finally {
    desmontarFolha();
    bloquearAcoes(false);
  }
}

/**
 * "Salvar cópia...": pede o nome (sugestão <base>_Conferencia_copiaN, na
 * pasta de destino em uso) e grava um .psxml novo. O arquivo aberto não
 * muda; a partir daí a janela trabalha na cópia (título e próximos Salvar).
 * true se gravou.
 */
async function salvarCopia(): Promise<boolean> {
  if (!aberto) return false;
  if (recusarPsxmlDaImportacao()) return false;
  esconderMensagem();
  if (!pastaDestino && !(await escolherPasta())) return false;
  const montada = montarTextoCopia();
  if (!montada) return false;
  bloquearAcoes(true, true);
  try {
    const r = await gravarCopia('psxml', (o) =>
      window.psApi.salvarCopia(montada.texto, o.nome, o),
    );
    return concluirPsxml(r, montada.gravadas, true);
  } catch (erro) {
    mostrarMensagem('Não foi possível salvar a cópia.', 'erro');
    console.error(erro);
    return false;
  } finally {
    bloquearAcoes(false);
  }
}

// ---------- menu da seta do Salvar ----------

function fecharMenuSalvar(focarSeta = false): void {
  if (menuSalvar.hidden) return;
  menuSalvar.hidden = true;
  btnSalvarMais.setAttribute('aria-expanded', 'false');
  if (focarSeta) btnSalvarMais.focus();
}

function abrirMenuSalvar(): void {
  atualizarMenuSalvar();
  menuSalvar.hidden = false;
  btnSalvarMais.setAttribute('aria-expanded', 'true');
  btnMenuSalvar.focus();
}

/** Itens do menu do Salvar que recebem foco, na ordem da tela. */
const itensMenuSalvar = (): HTMLButtonElement[] =>
  [
    btnMenuSalvar,
    btnSalvarPdf,
    btnSalvarCopia,
    btnGerarImportacao,
    btnTrocarPasta,
    btnAbrirPasta,
  ].filter((b) => !b.disabled);

/** O que Salvar e Salvar PDF fazem no modo em que a tela está. */
function atualizarMenuSalvar(): void {
  const danfe = modoAtual === 'danfe';
  const nome = nomeDocumentoAberto() ?? 'DANFE';
  menuSalvarAjuda.textContent = danfe
    ? `PDF do ${nome} na pasta de destino`
    : 'Cópia editada (.psxml) na pasta de destino';
  menuPdfAjuda.textContent = danfe
    ? `PDF do ${nome} na pasta de destino`
    : 'PDF da Conferência na pasta de destino';
  // A cópia editada (.psxml) só existe para NF-e (e nunca de uma cópia de
  // importação).
  btnSalvarCopia.disabled =
    generico !== null || aberto?.lido.copiaImportacao === true;
  const motivo = motivoImportacao();
  btnGerarImportacao.disabled = motivo !== null;
  menuImportacaoAjuda.textContent = motivo ?? AJUDA_IMPORTACAO;
}

/** Por que "Gerar XML de importação" está apagado, ou null. */
function motivoImportacao(): string | null {
  return motivoSemImportacao({
    nfe: aberto !== null && generico === null,
    copiaImportacao: aberto?.lido.copiaImportacao === true,
    comCadastro: codigoCasa.comCadastro(),
    estados: aberto
      ? aberto.lido.nota.itens.map((i) => codigoCasa.estado(i))
      : [],
  });
}

/** O texto do XML da NF-e aberta (de dentro do .psxml, se for uma cópia editada). */
function textoDaNfe(): string {
  if (!aberto) return '';
  if (!aberto.lido.copiaEditada) return aberto.texto;
  const { original } = localizarOriginal(lerDocumento(aberto.texto));
  return new XMLSerializer().serializeToString(original);
}

/**
 * "Gerar XML de importação": monta o plano item a item (o código da casa de
 * cada item e o que o cadastro diz do produto), mostra o resumo e, no Gerar,
 * grava <nome da nota> - importacao.xml na pasta de destino. Já existe:
 * pergunta Substituir ou Cancelar, com o foco em Cancelar. O arquivo aberto
 * e o XML original não mudam. true se gravou.
 */
async function gerarImportacao(): Promise<boolean> {
  if (!aberto) return false;
  const motivo = motivoImportacao();
  if (motivo) {
    mostrarMensagem(`${motivo}.`, 'info');
    return false;
  }
  esconderMensagem();
  if (!pastaDestino && !(await escolherPasta())) return false;
  const nota = aberto.lido.nota;
  const escolhas = new Map<string, EscolhaCodigoCasa>();
  for (const i of nota.itens) {
    const e = codigoCasa.estado(i);
    if (e.situacao === 'definido' && e.escolha?.codigo)
      escolhas.set(i.nItem, e.escolha);
  }
  try {
    const r = await window.psApi.dadosImportacao({
      emitente: nota.emitente.CNPJ,
      itens: nota.itens
        .filter((i) => escolhas.has(i.nItem))
        .map((i) => ({
          nItem: i.nItem,
          cProd: i.cProd,
          cEAN: i.cEAN,
          codigo: escolhas.get(i.nItem)!.codigo!,
        })),
    });
    if (r.status !== 'ok') {
      mostrarMensagem(
        'Carregue o cadastro do sistema de gestão em Documentos de referência.',
        'info',
      );
      return false;
    }
    const dados = new Map<string, DadosCadastroItem>(
      r.itens.map(({ nItem, ...d }) => [nItem, d]),
    );
    const plano = planejarImportacao(nota.itens, escolhas, dados);
    const base = nomeBaseArquivo(nota);
    const nomeArquivo = `${base ?? aberto.nome.replace(/\.[^.]*$/, '').replace(/(-ps|_Conferencia)+$/i, '')}${SUFIXO_IMPORTACAO}`;
    if (!(await confirmarImportacao(plano, nomeArquivo))) return false;
    const texto = montarImportacao(textoDaNfe(), plano, new Date());
    bloquearAcoes(true, true);
    try {
      let g = await window.psApi.salvarImportacao(texto, base);
      if (g.status === 'existe') {
        const resposta = await perguntar({
          titulo: 'Arquivo já existe',
          texto: `O arquivo ${g.nome} já existe em ${abreviarCaminho(g.pasta)}. Substituir pela cópia de importação de agora?`,
          botoes: [
            { rotulo: 'Cancelar', valor: 'cancelar' },
            { rotulo: 'Substituir', valor: 'substituir', perigo: true },
          ],
          cancelar: 'cancelar',
          foco: 'cancelar',
        });
        if (resposta === 'cancelar') return false;
        g = await window.psApi.salvarImportacao(texto, base, {
          substituir: true,
        });
      }
      if (g.status === 'salvo') {
        mostrarSucesso('XML de importação gerado', {
          nome: nomeDoCaminho(g.caminho),
          pasta: pastaDoCaminho(g.caminho),
        });
        return true;
      }
      if (g.status === 'erro') mostrarMensagem(g.mensagem, 'erro');
      return false;
    } finally {
      bloquearAcoes(false);
    }
  } catch (erro) {
    mostrarMensagem('Não foi possível gerar o XML de importação.', 'erro');
    console.error(erro);
    return false;
  }
}

// ---------- arquivo vindo de fora (duplo clique num .psxml) ----------

/** true enquanto salva ou imprime: o arquivo de fora espera terminar. */
let acoesBloqueadas = false;
/** Pergunta de anotações em andamento para um arquivo de fora. */
let abrindoExterno = false;
/** Chegou arquivo de fora enquanto as ações estavam bloqueadas ou abrindo. */
let externoAguardando = false;

/**
 * Abre o arquivo pedido de fora no fluxo normal (carregar: .psxml vai direto
 * para a conferência). Com anotação não salva, faz a pergunta de sempre;
 * Cancelar deixa a nota como está. O processo principal guarda só o último
 * pedido.
 */
async function abrirExterno(): Promise<void> {
  if (acoesBloqueadas || abrindoExterno || boasVindasAberta) {
    externoAguardando = true;
    return;
  }
  abrindoExterno = true;
  try {
    if (!(await podeSair())) return;
    const arquivo = await window.psApi.abrirExterno();
    if (arquivo === null) return;
    if ('status' in arquivo) {
      mostrarMensagem(arquivo.mensagem, 'erro');
      return;
    }
    await carregarArquivo(arquivo, arquivo.modo);
    // .psxml por duplo clique: a pasta dele vale como pasta de destino só nesta
    // janela, até fechá-la. O botão mostra a marca e o aviso explica (depois de
    // carregar, que esconde as mensagens).
    if (arquivo.pastaSessao) {
      atualizarPasta(arquivo.pastaSessao, true);
      if (aberto)
        mostrarMensagem(
          `Nesta janela os arquivos serão salvos em ${arquivo.pastaSessao}, a pasta do arquivo aberto. Sua pasta salva volta quando você fechar esta janela.`,
          'info',
        );
    }
  } catch (erro) {
    mostrarMensagem('Não foi possível ler o arquivo.', 'erro');
    console.error(erro);
  } finally {
    abrindoExterno = false;
    retomarExterno();
  }
}

/**
 * Aviso da abertura do app: as notas que ficaram com anotações não salvas
 * quando o app fechou sem passar pela pergunta de sair (instalador, queda
 * de energia). Só a primeira janela da execução recebe a lista. Recuperar
 * abre a nota aqui (se esta janela está na tela inicial) ou numa janela
 * nova, na Conferência, com a alteração não salva.
 */
async function avisarRascunhos(): Promise<void> {
  let lista: ResumoRascunho[];
  try {
    lista = await window.psRascunhos.avisoAbertura();
  } catch (erro) {
    console.error(erro);
    return;
  }
  if (lista.length === 0) return;
  await mostrarAvisoRascunhos(lista, {
    recuperar: async (r) => {
      const res = await window.psRascunhos.recuperar(r.id);
      if (res.status === 'recusado') {
        mostrarMensagem(res.mensagem, 'erro');
        return true;
      }
      if (res.status === 'aqui') {
        await carregarArquivo(res.arquivo, 'conferencia');
        if (res.pastaSessao && aberto) atualizarPasta(res.pastaSessao, true);
      }
      return true;
    },
    descartar: (r) => window.psRascunhos.descartar(r.id),
  });
}

// ---------- tela de boas-vindas ----------

/**
 * A tela de boas-vindas está aberta (ou a janela ainda não sabe se ela
 * aparece): arquivos de fora e atalhos esperam por ela.
 */
let boasVindasAberta = true;
/** Arquivo solto na janela com a tela aberta: abre depois do Começar. */
let soltoAguardando: File | null = null;

/**
 * Tela de boas-vindas (src/boasVindas.ts), se o processo principal disser
 * que ela aparece (sem CNPJ da loja gravado). Resolve quando a pessoa
 * conclui; um arquivo pedido enquanto isso abre depois.
 */
async function boasVindas(): Promise<void> {
  try {
    const estado = await window.psApi.boasVindas();
    if (!estado) return;
    const r = await mostrarBoasVindas(estado, {
      escolherPasta: () => window.psApi.escolherPastaBoasVindas(),
      abrirDocumentos: () => abrirConfiguracoes('documentos'),
      concluir: (dados) => window.psApi.concluirBoasVindas(dados),
    });
    aplicarPerfis(r.perfis);
    atualizarPasta(r.pasta);
    atualizarConfiguracoes();
  } catch (erro) {
    console.error(erro);
  } finally {
    boasVindasAberta = false;
  }
}

/** O arquivo solto com a tela de boas-vindas aberta, depois dela. */
function abrirSoltoAguardando(): void {
  const arquivo = soltoAguardando;
  soltoAguardando = null;
  if (arquivo) abrirSolto(arquivo);
}

/** Abre o arquivo de fora que chegou enquanto não dava. */
function retomarExterno(): void {
  if (!externoAguardando || acoesBloqueadas || abrindoExterno) return;
  externoAguardando = false;
  void abrirExterno();
}

/**
 * Antes de sair da nota (abrir outro arquivo ou fechar a janela): com
 * anotações alteradas, pergunta Salvar, Descartar ou Cancelar. true = pode
 * seguir; false = fica onde está, com as anotações intactas.
 */
async function podeSair(): Promise<boolean> {
  if (!haAlteracoes()) return true;
  const resposta = await perguntar<RespostaAlteracoes>({
    titulo: 'Anotações não salvas',
    texto:
      'Há anotações não salvas nesta nota. O que fazer antes de continuar?',
    botoes: [
      { rotulo: 'Cancelar', valor: 'cancelar' },
      { rotulo: 'Descartar', valor: 'descartar', perigo: true },
      { rotulo: 'Salvar cópia...', valor: 'copia' },
      { rotulo: 'Salvar', valor: 'salvar', principal: true },
    ],
    cancelar: 'cancelar',
  });
  if (resposta === 'descartar') {
    descartarRascunho();
    return true;
  }
  // Salvar grava só o .psxml (não depende da tela), então vale também no
  // DANFE. Salvar cópia abre o pedido de nome; concluída, a ação segue.
  if (resposta === 'salvar') return salvarConferencia();
  if (resposta === 'copia') return salvarCopia();
  return false;
}

async function imprimir(): Promise<void> {
  if (!aberto && !(generico && documentoFiscal)) return;
  esconderMensagem();
  // Na Conferência, a tabela da folha (orientação, fonte, partes) antes.
  let paisagem = false;
  if (modoAtual === 'conferencia') {
    const orientacao = await prepararFolha();
    if (!orientacao) return;
    paisagem = orientacao === 'paisagem';
  }
  marcarGeradoEm();
  bloquearAcoes(true);
  try {
    const r = await window.psApi.imprimir(
      modoAtual,
      paisagem,
      modoAtual === 'danfe' ? (saidaDocumento()?.bobina ?? null) : null,
    );
    if (r.status === 'erro') mostrarMensagem(r.mensagem, 'erro');
  } catch (erro) {
    mostrarMensagem('Não foi possível imprimir.', 'erro');
    console.error(erro);
  } finally {
    desmontarFolha();
    bloquearAcoes(false);
  }
}

// ---------- início ----------

/**
 * Volta para a tela inicial. Com anotação não salva, faz a mesma pergunta
 * Salvar / Descartar / Cancelar de abrir outro arquivo.
 */
async function irParaInicio(): Promise<void> {
  if (!(await podeSair())) return;
  window.psApi.informarSemNota();
  limparNota();
}

/** Tira a nota desta janela e volta para a tela inicial (sem perguntar). */
function limparNota(): void {
  aberto = null;
  codigoCasa.abrirNota(null, new Map());
  novoDocumento();
  // Respostas atrasadas da busca de avisos não valem mais.
  geracaoAvisos++;
  avisosProntos = false;
  popupsPendentes = false;
  painel.novaNota();
  conferenciaMontada = false;
  danfeMontado = false;
  danfeEl.replaceChildren();
  notaEl.replaceChildren();
  tabelaItensEl = null;
  corposItens.clear();
  ordemAtual = ORDEM_NOTA;
  anotacoes.clear();
  titulosLidos.clear();
  marcarGravadas();
  esconderMensagem();
  document.title = 'PS Reader';
  mostrarTela('vazio');
}

// ---------- menu do botão direito ----------

/**
 * Monta o pedido de menu conforme o lugar do clique e pede ao processo
 * principal para mostrar (ele escreve na área de transferência):
 * - caixa de texto: Recortar, Copiar, Colar, Selecionar tudo;
 * - texto selecionado: Copiar;
 * - célula da tabela de itens: "Copiar <coluna>" e "Copiar linha";
 * - chave de acesso (conferência e DANFE): "Copiar chave".
 */
async function menuContexto(e: MouseEvent): Promise<void> {
  e.preventDefault();
  const alvo = e.target instanceof Element ? e.target : null;
  if (!alvo) return;

  const campoTexto = alvo.closest('input, textarea') as
    | HTMLInputElement
    | HTMLTextAreaElement
    | null;
  const editavel =
    campoTexto !== null && !campoTexto.readOnly && !campoTexto.disabled;
  const selecao = campoTexto
    ? campoTexto.value.slice(
        campoTexto.selectionStart ?? 0,
        campoTexto.selectionEnd ?? 0,
      )
    : (window.getSelection()?.toString() ?? '');

  const itens: ItemMenuCopia[] = [];
  if (aberto && alvo.closest('.campo--chave, .cab__chave-valor')) {
    itens.push({
      rotulo: 'Copiar chave',
      texto: chaveSemEspaco(),
      aviso: 'Chave copiada',
    });
  }
  const linha = alvo.closest('#nota .tabela--itens tr.item__linha');
  const celula = alvo.closest(
    '#nota .tabela--itens tr.item__linha > td',
  ) as HTMLTableCellElement | null;
  if (linha && celula && tabelaItensEl) {
    const titulos = [...tabelaItensEl.querySelectorAll('thead th')];
    // O valor como aparece na tela; na anotação, o texto digitado.
    const valor = (td: Element) =>
      td.querySelector<HTMLInputElement>('input.anotacao__campo')?.value ??
      td.textContent?.trim() ??
      '';
    const idColuna = (titulos[celula.cellIndex] as HTMLElement | undefined)
      ?.dataset.coluna;
    const rotulo = idColuna
      ? (colunasAtuais().find((c) => c.id === idColuna)?.rotulo ?? '')
      : '';
    itens.push({
      rotulo: `Copiar ${rotulo}`,
      texto: valor(celula),
      aviso: 'Copiado',
    });
    itens.push({
      rotulo: 'Copiar linha',
      // Separado por tabulação: no Excel, cada campo vai para uma coluna.
      texto: [...linha.children]
        .map((td) => valor(td).replace(/[\t\r\n]+/g, ' '))
        .join('\t'),
      aviso: 'Copiado',
    });
  }
  if (!editavel && !selecao && itens.length === 0) return;

  try {
    const r = await window.psApi.areaTransferencia({
      tipo: 'menu',
      editavel,
      selecao,
      itens,
    });
    if (r.status === 'copiado') mostrarSucesso(r.aviso);
  } catch (erro) {
    mostrarMensagem('Não foi possível copiar.', 'erro');
    console.error(erro);
  }
}

// ---------- atalhos de teclado ----------

/** Botão na tela (sem ancestral escondido) e habilitado. */
const disponivel = (b: HTMLButtonElement) =>
  !b.disabled && b.offsetParent !== null;

/**
 * Ctrl+O abre arquivo, Ctrl+S salva e Ctrl+P imprime: o mesmo que clicar no
 * botão (com as mesmas perguntas e o aviso de impressora de cupom). Botão fora
 * da tela ou desabilitado: o atalho não faz nada. Ctrl+C, Ctrl+V e Ctrl+X
 * não passam por aqui e seguem normais na anotação.
 */
const ATALHOS: Record<string, () => HTMLButtonElement[]> = {
  o: () => [btnAbrir, btnAbrirOutro],
  s: () => [btnSalvar],
  p: () => [btnImprimir],
};

/** Zoom: Ctrl com +, = ou - (também do teclado numérico) e Ctrl+0. */
function passoZoom(e: KeyboardEvent): -1 | 0 | 1 | null {
  if (e.key === '+' || e.key === '=' || e.code === 'NumpadAdd') return 1;
  if (e.key === '-' || e.code === 'NumpadSubtract') return -1;
  if (e.key === '0' || e.code === 'Numpad0') return 0;
  return null;
}

window.addEventListener('keydown', (e) => {
  // Com o painel de colunas ou a tela de boas-vindas aberta, os atalhos da
  // nota não valem.
  if (!e.ctrlKey || e.altKey || e.metaKey || editorAberto() || boasVindasAberta)
    return;
  const passo = passoZoom(e);
  if (passo !== null) {
    e.preventDefault();
    mudarZoom(passo);
    return;
  }
  const botoes = !e.shiftKey ? ATALHOS[e.key.toLowerCase()] : undefined;
  if (!botoes) return;
  e.preventDefault();
  if (e.repeat) return;
  botoes().find(disponivel)?.click();
});

// ---------- eventos ----------

btnAbrir.addEventListener('click', () => void abrir());
btnAbrirOutro.addEventListener('click', () => void abrir());
btnAbaPsxml.addEventListener('click', () => {
  if (generico) {
    const tipo = documentoFiscal ? COM_ARTIGO[documentoFiscal.tipo] : '';
    void avisarIndisponivel(
      'PSXML indisponível',
      tipo
        ? `Este arquivo é ${tipo}, não uma NF-e de produto. A Conferência (PSXML) só existe para NF-e; use a aba XML.`
        : 'Este XML não é uma NF-e. A Conferência (PSXML) só existe para NF-e; use a aba XML.',
    );
    return;
  }
  if (telaAtual !== 'nota') mostrarConferencia();
});
btnAbaXml.addEventListener('click', () => mostrarAbaXml());
btnInicio.addEventListener('click', () => void irParaInicio());
// Menu Ordenar: fecha ao clicar fora dele.
document.addEventListener('mousedown', (e) => {
  const alvo = e.target as Node;
  if (
    menuOrdenar &&
    !menuOrdenar.contains(alvo) &&
    !botaoOrdenar?.contains(alvo)
  )
    fecharMenuOrdenar();
  if (!menuSalvar.contains(alvo) && !btnSalvarMais.contains(alvo))
    fecharMenuSalvar();
});
window.addEventListener('contextmenu', (e) => void menuContexto(e));
btnImprimir.addEventListener('click', () => void imprimir());
btnSalvar.addEventListener('click', () => void salvar());
btnSalvarMais.addEventListener('click', () => {
  if (menuSalvar.hidden) abrirMenuSalvar();
  else fecharMenuSalvar();
});
btnSalvarPdf.addEventListener('click', () => {
  fecharMenuSalvar();
  void salvarPdf();
});
btnSalvarCopia.addEventListener('click', () => {
  fecharMenuSalvar();
  void salvarCopia();
});
btnGerarImportacao.addEventListener('click', () => {
  fecharMenuSalvar();
  void gerarImportacao();
});
btnMenuSalvar.addEventListener('click', () => {
  fecharMenuSalvar();
  void salvar();
});
menuSalvar.addEventListener('keydown', (e) => {
  const ops = itensMenuSalvar();
  const i = ops.indexOf(document.activeElement as HTMLButtonElement);
  if (e.key === 'Escape') fecharMenuSalvar(true);
  else if (e.key === 'ArrowDown') ops[(i + 1) % ops.length].focus();
  else if (e.key === 'ArrowUp') ops[(i + ops.length - 1) % ops.length].focus();
  else return;
  e.preventDefault();
});
// Fechar a janela com anotações não salvas: a pergunta de sempre; a
// resposta volta ao processo principal, que fecha ou não.
window.psApi.aoPedirFechar(() => {
  podeSair()
    .catch((erro: unknown) => {
      console.error(erro);
      return false;
    })
    .then((pode) => window.psApi.responderFechar(pode));
});
// Configuração mudada em outra janela: aplica aqui também, na hora.
// Perfis mudados em outra janela (outro ativo, colunas aplicadas, perfil
// importado...): aplica aqui também, na hora, e atualiza o painel aberto.
window.psApi.aoMudarPerfis((estado) => {
  aplicarPerfis(estado);
  atualizarEditor(estado);
});
// Pasta de destino salva mudada em outra janela: o botão mostra a nova (ou
// continua com a pasta só desta janela, se houver).
window.psApi.aoMudarPasta(() => {
  window.psApi
    .pastaDestino()
    .then((p) => atualizarPasta(p.caminho, p.sessao))
    .catch((erro: unknown) => console.error(erro));
});
// ---------- ferramenta ST, MVA e CFOP ----------

/** Id da coluna de anotação "CFOP de entrada" do perfil ativo; null se não há. */
function idColunaCfop(): string | null {
  const id = idDaAnotacao(TITULO_COLUNA_CFOP);
  return configAtual.anotacoes.some((a) => a.id === id) ? id : null;
}

/** Situação dos documentos (a ferramenta precisa da planilha de ST). */
let estadoDocumentos: EstadoDocumentos | null = null;

/** Cria uma coluna de anotação no perfil ativo (Aplicar da ferramenta). */
async function criarColunaAnotacao(
  titulo: string,
): Promise<{ id: string } | { erro: string }> {
  const problema = problemaTitulo(titulo, configAtual.anotacoes);
  if (problema) return { erro: problema };
  const id = idDaAnotacao(titulo);
  const nova = structuredClone(configAtual);
  nova.anotacoes.push({ id, titulo });
  nova.colunas.push({ id, visivel: true });
  const r = aoGravar(await window.psApi.gravarConfigConferencia(nova));
  return r.status === 'ok' ? { id } : { erro: r.mensagem };
}

/**
 * Por que a ferramenta "ST, MVA e CFOP" não roda pela empresa: falta a UF.
 * null quando está tudo certo.
 */
function problemaEmpresaST(): string | null {
  return configAvisos.ufEmpresa ? null : MOTIVO_SEM_UF;
}

const ferramentaST: FerramentaJanela = {
  id: 'st-mva-cfop',
  titulo: TITULO_FERRAMENTA_ST,
  descricao: DESCRICAO_FERRAMENTA_ST,
  aviso: () => {
    const atalho = {
      rotulo: 'Documentos de referência',
      executar: () => abrirAreaDocumentos(),
    };
    const empresa = problemaEmpresaST();
    if (empresa)
      return {
        texto: empresa,
        acao: {
          rotulo: 'Configurações',
          executar: () => abrirConfiguracoes('geral'),
        },
      };
    if (!estadoDocumentos?.st)
      return {
        texto: `Carregue ${aPlanilhaST()} para usar esta ferramenta.`,
        acao: atalho,
      };
    const outraUf = mensagemOutraUf(
      estadoDocumentos.st.uf,
      configAvisos.ufEmpresa,
    );
    if (outraUf) return { texto: outraUf, acao: atalho };
    if (!estadoDocumentos.tipi)
      return {
        texto: 'TIPI não carregada: roda sem conferir NCM e IPI.',
        acao: atalho,
      };
    return null;
  },
  podeRodar: () =>
    aberto !== null &&
    estadoDocumentos?.st != null &&
    problemaEmpresaST() === null &&
    mensagemOutraUf(estadoDocumentos.st.uf, configAvisos.ufEmpresa) === null,
  documentos: () => (estadoDocumentos ? botoesDocumento(estadoDocumentos) : []),
  rodar: async () => {
    if (!aberto) return;
    const nota = aberto.lido.nota;
    const r = await window.psApi.analisarST({
      itens: itensParaAnalise(nota.itens),
      uf: nota.emitente.endereco.UF,
      cnpj: nota.emitente.CNPJ,
    });
    if (r.status === 'sem-st') {
      atualizarDocumentos();
      return;
    }
    if (r.status === 'sem-empresa') {
      mostrarMensagem(r.mensagem, 'erro');
      painel.atualizarFerramentas();
      return;
    }
    abrirFerramentaST({
      nota,
      anotacoes,
      resultado: r,
      empresa: {
        atividade: configAvisos.atividadeEmpresa,
        fidelizacao: configAvisos.fidelizacaoEmpresa,
      },
      colunasAnotacao: colunasAtuais().filter((c) => c.anotacao),
      criarColuna: criarColunaAnotacao,
      campos: ferramentasAtivas().camposST,
      aplicado: (mensagem) => {
        aplicarConfig(configAtual);
        atualizarPendentes();
        painel.atualizarFerramentas();
        mostrarSucesso(mensagem);
      },
    });
  },
};

// Documentos de referência: pastilhas da barra da nota e da faixa da tela
// inicial (cada uma um botão que abre o cartão do documento), e a lista do cartão
// "Documentos de referência" (uma coluna por arquivo: os três documentos e o
// cadastro do sistema de gestão, com o ícone do estado; clicar abre o
// detalhe, src/detalheDocumento.ts). Mudou (importação em outra janela,
// verificação ao abrir), atualiza tudo.
const btnDocumentos = $('btn-documentos') as HTMLButtonElement;
const listaDocumentos = $('documentos-lista');
/** Download do Atualizar em andamento, por documento. */
const progressoDocumentos = new Map<TipoArquivo, ProgressoDocumento>();
/** Atualizar ou Carregar que falhou: o motivo fica na linha até a próxima tentativa. */
const erroDocumentos = new Map<TipoArquivo, string>();
/** Atualizar ou Carregar desta janela em andamento. */
const ocupadoDocumentos = new Set<TipoArquivo>();

/**
 * Pastilha de documento clicada (barra da nota ou faixa da tela inicial): o
 * único lugar que decide o que abre. Hoje, a tela de Documentos no cartão
 * dele.
 */
function abrirDocumento(tipo: TipoDocumento): void {
  abrirAreaDocumentos({ cartao: tipo });
}

/** Nome curto de cada documento nas pastilhas do cartão da ferramenta ST. */
const PASTILHA_DOCUMENTO: Partial<Record<TipoDocumento, string>> = {
  st: 'Planilha de ST',
  tipi: 'TIPI',
};

/**
 * Pastilhas da Planilha de ST e da TIPI no cartão da ferramenta "ST, MVA e
 * CFOP": um botão por documento, que abre o cartão dele nos Documentos de
 * referência.
 */
function botoesDocumento(e: EstadoDocumentos): HTMLButtonElement[] {
  return pastilhasDocumentos(e)
    .filter((p) => PASTILHA_DOCUMENTO[p.tipo])
    .map((p) => {
      const b = el(
        'button',
        `pastilha pastilha--documento pastilha--${p.estado}`,
        marcaEstado(p.estado, PASTILHA_DOCUMENTO[p.tipo] ?? p.texto),
      );
      b.type = 'button';
      b.dataset.tipo = p.tipo;
      b.setAttribute(
        'aria-label',
        `${p.texto}. Abrir ${NOME_DOCUMENTO[p.tipo]} nas Configurações, aba Documentos de referência.`,
      );
      b.addEventListener('click', () => abrirDocumento(p.tipo));
      return b;
    });
}

const porcentagem = (p: ProgressoDocumento) =>
  p.total ? Math.min(100, Math.round((p.recebido / p.total) * 100)) : null;

/** Download na linha: barra de progresso e o texto. */
function indicadorProgresso(p: ProgressoDocumento | undefined): HTMLElement {
  const barra = el('progress', 'docs-linha__barra');
  const pct = p ? porcentagem(p) : null;
  if (pct !== null) {
    barra.max = 100;
    barra.value = pct;
  }
  barra.setAttribute('aria-hidden', 'true');
  const texto = el(
    'span',
    'docs-linha__progresso-texto',
    p?.fim
      ? 'Importando...'
      : pct === null
        ? 'Baixando...'
        : `Baixando ${pct}%`,
  );
  texto.setAttribute('role', 'status');
  return el('span', 'docs-linha__progresso', barra, texto);
}

/** Resultado do Atualizar ou do Carregar feito na tela inicial. */
function aoImportarNaLista(
  tipo: TipoDocumento,
  r: ResultadoImportarDocumento,
): void {
  if (r.status === 'cancelado') return;
  if (r.status === 'ok') {
    erroDocumentos.delete(tipo);
    mostrarSucesso(
      `${NOME_DOCUMENTO[tipo]}: ${rotuloDocumento(r.info, r.estado.leitura[tipo]).texto.toLowerCase()}.`,
    );
    return;
  }
  if (r.status === 'erro') erroDocumentos.set(tipo, r.mensagem);
  // Recusado com o que fazer, ou planilha parcial esperando confirmação:
  // a tela de Documentos mostra tudo, no cartão dele (no lugar do detalhe).
  if (r.status === 'parcial' || (r.status === 'erro' && r.oQueFazer)) {
    fecharDetalhe();
    abrirAreaDocumentos({ cartao: tipo, resultado: r });
  }
}

async function acaoDocumento(
  tipo: TipoDocumento,
  fazer: () => Promise<ResultadoImportarDocumento>,
): Promise<void> {
  if (ocupadoDocumentos.has(tipo)) return;
  ocupadoDocumentos.add(tipo);
  erroDocumentos.delete(tipo);
  if (estadoDocumentos) desenharListaDocumentos(estadoDocumentos);
  try {
    aoImportarNaLista(tipo, await fazer());
  } catch (erro) {
    erroDocumentos.set(
      tipo,
      `Não foi possível atualizar: ${erro instanceof Error ? erro.message : String(erro)}`,
    );
    console.error(erro);
  } finally {
    ocupadoDocumentos.delete(tipo);
    progressoDocumentos.delete(tipo);
    await recarregarDocumentos();
  }
}

/**
 * Carregar do cadastro do sistema de gestão na tela inicial (linha do
 * cartão e detalhe): o mesmo canal das Configurações; carregado, pergunta
 * uma vez da coluna Código da casa.
 */
async function carregarCadastroNaLista(): Promise<void> {
  if (ocupadoDocumentos.has('cadastro')) return;
  ocupadoDocumentos.add('cadastro');
  erroDocumentos.delete('cadastro');
  if (estadoDocumentos) desenharListaDocumentos(estadoDocumentos);
  let carregou = false;
  try {
    const r = await window.psApi.importarCadastro();
    if (r.status === 'ok') {
      carregou = true;
      mostrarSucesso(textoCadastroCarregado(r.info));
    } else if (r.status === 'erro') erroDocumentos.set('cadastro', r.mensagem);
  } catch (erro) {
    erroDocumentos.set(
      'cadastro',
      `Não foi possível carregar: ${erro instanceof Error ? erro.message : String(erro)}`,
    );
    console.error(erro);
  } finally {
    ocupadoDocumentos.delete('cadastro');
    await recarregarDocumentos();
  }
  if (carregou) await perguntarColunaCasa();
}

/** O que o detalhe de um arquivo faz (src/detalheDocumento.ts). */
const acoesDetalhe: AcoesDetalhe = {
  estado: () => estadoDocumentos,
  erro: (tipo) => erroDocumentos.get(tipo) ?? null,
  ocupado: (tipo) => ocupadoDocumentos.has(tipo),
  carregar: (tipo) =>
    tipo === 'cadastro'
      ? carregarCadastroNaLista()
      : acaoDocumento(tipo, () => window.psApi.importarDocumento(tipo)),
  atualizar: (tipo) =>
    acaoDocumento(tipo, () => window.psApi.baixarDocumento(tipo)),
  removido: async (tipo) => {
    erroDocumentos.delete(tipo);
    mostrarSucesso(
      tipo === 'cadastro'
        ? `${NOME_CADASTRO} removido`
        : `${NOME_DOCUMENTO[tipo]} removida`,
    );
    await recarregarDocumentos();
  },
  colunaCasa: () => ({
    ligada: colunaCasaLigada(),
    perfil: perfisAtual?.nomeAtivo ?? '',
  }),
  ligarColunaCasa: () => ligarColunaCasa(),
};

/**
 * Abre o detalhe do arquivo (item do cartão, linha do painel). Do cartão, o
 * foco volta ao item ao fechar.
 */
function abrirDetalheArquivo(tipo: TipoArquivo, origem?: HTMLElement): void {
  if (!estadoDocumentos) return;
  abrirDetalhe(tipo, acoesDetalhe, origem);
}

function linhaDocumento(l: LinhaDocumento): HTMLElement {
  const abrir = el(
    'button',
    'docs-linha__abrir',
    iconeEstado(l.estado),
    el(
      'span',
      'docs-linha__meio',
      el('span', 'docs-linha__nome', l.nome),
      el('span', 'docs-linha__detalhe', l.detalhe || l.situacao),
      l.detalhe !== '' &&
        l.estado !== 'ok' &&
        el(
          'span',
          `docs-linha__situacao docs-linha__situacao--${l.estado}`,
          l.situacao,
        ),
    ),
  );
  abrir.type = 'button';
  abrir.setAttribute(
    'aria-label',
    `${l.nome}: ${[l.situacao, l.detalhe].filter(Boolean).join(', ')}. Ver o detalhe.`,
  );
  abrir.addEventListener('click', () => abrirDetalheArquivo(l.tipo, abrir));
  const seta = icone(...ICONES.setaDireita);
  seta.classList.add('docs-linha__seta');
  abrir.append(seta);

  const ocupado = ocupadoDocumentos.has(l.tipo);
  let acao: Element | null = null;
  if (ocupado && progressoDocumentos.has(l.tipo))
    acao = indicadorProgresso(progressoDocumentos.get(l.tipo));
  else if (l.versaoNova && l.tipo !== 'cadastro') {
    const b = botao(
      'botao botao--principal botao--pequeno',
      icone(...ICONES.salvar),
      el('span', '', 'Atualizar'),
    );
    b.disabled = ocupado;
    b.dataset.foco = 'acao';
    b.addEventListener(
      'click',
      () => void acoesDetalhe.atualizar(l.tipo as TipoDocumento),
    );
    acao = b;
  } else if (l.estado === 'faltando' || l.estado === 'opcional') {
    const b = botao(
      'botao botao--claro botao--pequeno',
      icone(...ICONES.enviar),
      el('span', '', 'Carregar'),
    );
    b.disabled = ocupado;
    b.dataset.foco = 'acao';
    b.addEventListener('click', () => void acoesDetalhe.carregar(l.tipo));
    acao = b;
  } else if (ocupado) {
    // Trocar arquivo pelo detalhe: o andamento fica na coluna.
    acao = el('span', 'docs-linha__progresso-texto', 'Carregando...');
    acao.setAttribute('role', 'status');
  }
  const erro = erroDocumentos.get(l.tipo);
  const li = el(
    'li',
    `docs-linha docs-linha--${l.estado}`,
    abrir,
    acao && el('span', 'docs-linha__acao', acao),
    erro !== undefined && avisoErroDocumento(l.tipo, l.nome, erro),
  );
  li.dataset.tipo = l.tipo;
  // A coluna inteira abre o detalhe (o botão, a ação e o aviso cuidam de si).
  li.addEventListener('click', (ev) => {
    if (
      ev.target instanceof Element &&
      ev.target.closest('button, a, input, .docs-linha__erro')
    )
      return;
    abrirDetalheArquivo(l.tipo, abrir);
  });
  return li;
}

/**
 * Aviso de erro da última tentativa, com X. Fechar tira o aviso e devolve o
 * estado de antes da tentativa; ele só volta numa nova tentativa.
 */
function avisoErroDocumento(
  tipo: TipoArquivo,
  nome: string,
  erro: string,
): HTMLElement {
  const fechar = botao('fechar-aviso', icone(...ICONES.fechar));
  fechar.dataset.foco = 'fechar-erro';
  fechar.setAttribute('aria-label', `Fechar o aviso de erro de ${nome}`);
  fechar.addEventListener('click', () => {
    erroDocumentos.delete(tipo);
    if (estadoDocumentos) desenharListaDocumentos(estadoDocumentos);
    const linha = listaDocumentos.querySelector(`[data-tipo="${tipo}"]`);
    (
      linha?.querySelector<HTMLElement>('[data-foco="acao"]') ??
      linha?.querySelector<HTMLElement>('.docs-linha__abrir')
    )?.focus();
    // A recusa some no processo principal; o aviso de mudança redesenha.
    (tipo === 'cadastro'
      ? window.psApi.descartarRecusaCadastro()
      : window.psApi.descartarRecusa(tipo)
    )
      .then(atualizarDocumentos)
      .catch((e: unknown) => console.error(e));
  });
  const aviso = el(
    'div',
    'docs-linha__erro',
    el('p', 'docs-linha__erro-texto', erro),
    fechar,
  );
  aviso.setAttribute('role', 'alert');
  return aviso;
}

/** Aviso fechado na tela de Documentos: some daqui também. */
aoFecharErroDocumento((tipo) => {
  if (!erroDocumentos.delete(tipo)) return;
  if (estadoDocumentos) desenharListaDocumentos(estadoDocumentos);
});

function desenharListaDocumentos(e: EstadoDocumentos): void {
  // O foco volta ao mesmo lugar da mesma linha depois de redesenhar.
  const ativo = document.activeElement;
  let foco: string | null = null;
  if (ativo instanceof HTMLElement && listaDocumentos.contains(ativo)) {
    const tipo = ativo.closest<HTMLElement>('.docs-linha')?.dataset.tipo;
    if (tipo)
      foco = ativo.dataset.foco
        ? `[data-tipo="${tipo}"] [data-foco="acao"]`
        : `[data-tipo="${tipo}"] .docs-linha__abrir`;
  }
  listaDocumentos.replaceChildren(...linhasArquivos(e).map(linhaDocumento));
  atualizarDetalhe();
  if (foco) {
    const alvo =
      listaDocumentos.querySelector<HTMLElement>(foco) ??
      listaDocumentos.querySelector<HTMLElement>(
        foco.replace('[data-foco="acao"]', '.docs-linha__abrir'),
      );
    alvo?.focus();
  }
}

/** Lê a situação dos documentos e redesenha o cartão, o detalhe e o painel. */
async function recarregarDocumentos(): Promise<void> {
  try {
    const e = await window.psApi.documentos();
    estadoDocumentos = e;
    codigoCasa.atualizarDocumentos(e);
    desenharListaDocumentos(e);
    atualizarAreaDocumentos(e);
    // As decisões lembradas marcam os CFOPs manuais no resumo do painel.
    painel.atualizarFerramentas();
  } catch (erro) {
    console.error(erro);
  }
}

function atualizarDocumentos(): void {
  void recarregarDocumentos();
}
btnDocumentos.addEventListener('click', () => abrirAreaDocumentos());
window.psApi.aoProgressoDocumento((p) => {
  progressoAreaDocumentos(p);
  if (!ocupadoDocumentos.has(p.tipo)) return;
  progressoDocumentos.set(p.tipo, p);
  if (estadoDocumentos) desenharListaDocumentos(estadoDocumentos);
});
window.psApi.aoMudarDocumentos(atualizarDocumentos);

/**
 * Primeiro cadastro carregado: pergunta uma vez se a coluna Código da casa
 * entra no perfil ativo, logo depois da Descrição. O perfil só muda com o
 * "Mostrar a coluna"; qualquer resposta (ou Esc) conta como perguntado.
 */
async function perguntarColunaCasa(): Promise<void> {
  try {
    const docs = await window.psApi.documentos();
    if (docs.preferencias.colunaCodigoCasaPerguntada) return;
    const perfis = perfisAtual ?? (await window.psApi.perfis());
    const ligada = perfis.config.colunas.some(
      (c) => c.id === ID_CODIGO_CASA && c.visivel,
    );
    const r = ligada
      ? 'ja'
      : await perguntar({
          titulo: 'Coluna Código da casa',
          texto: `O cadastro do sistema de gestão foi carregado. Mostrar a coluna "Código da casa" no perfil ${perfis.nomeAtivo}, logo depois da Descrição? Ela sugere o produto da loja para cada item da nota.`,
          botoes: [
            { rotulo: 'Agora não', valor: 'nao' },
            { rotulo: 'Mostrar a coluna', valor: 'sim', principal: true },
          ],
          cancelar: 'nao',
        });
    await window.psApi.gravarPreferenciasDocumentos({
      colunaCodigoCasaPerguntada: true,
    });
    if (r !== 'sim') return;
    await ligarColunaCasa();
  } catch (erro) {
    console.error(erro);
  }
}

/** A coluna Código da casa está à mostra no perfil ativo. */
function colunaCasaLigada(): boolean {
  return configAtual.colunas.some((c) => c.id === ID_CODIGO_CASA && c.visivel);
}

/**
 * Liga a coluna Código da casa no perfil ativo, logo depois da Descrição (a
 * pergunta do primeiro cadastro, o detalhe do cadastro e o painel).
 */
async function ligarColunaCasa(): Promise<void> {
  const perfis = perfisAtual ?? (await window.psApi.perfis());
  const nova = structuredClone(perfis.config);
  const colunas = nova.colunas.filter((c) => c.id !== ID_CODIGO_CASA);
  const i = colunas.findIndex((c) => c.id === 'descricao');
  colunas.splice(i < 0 ? colunas.length : i + 1, 0, {
    id: ID_CODIGO_CASA,
    visivel: true,
  });
  nova.colunas = colunas;
  const g = aoGravar(await window.psApi.gravarConfigConferencia(nova));
  if (g.status === 'ok')
    mostrarSucesso(`Coluna Código da casa no perfil ${g.estado.nomeAtivo}`);
  painel.atualizarFerramentas();
  atualizarDetalhe();
}
aoCarregarCadastro(() => void perguntarColunaCasa());

// ---------- Configurações (menu do perfil) ----------

/** Ferramentas do painel de cada perfil (Configurações, aba Ferramentas). */
let ferramentasPerfis: EstadoFerramentas | null = null;

/** As ferramentas do perfil ativo (o padrão até chegarem). */
function ferramentasAtivas(): FerramentasPerfil {
  const ativo = perfisAtual?.ativo ?? ferramentasPerfis?.ativo;
  return (
    ferramentasPerfis?.lista.find((p) => p.id === ativo)?.ferramentas ??
    ferramentasPadrao()
  );
}

function carregarFerramentas(): void {
  window.psApi
    .ferramentasPerfis()
    .then((e) => {
      ferramentasPerfis = e;
      painel.atualizarFerramentas();
    })
    .catch((erro: unknown) => console.error(erro));
}
carregarFerramentas();
window.psApi.aoMudarFerramentas(() => {
  carregarFerramentas();
  atualizarConfiguracoes();
});
// CNPJ e dias dos avisos mudaram (aba Geral, backup): a nota aberta refaz os avisos.
window.psApi.aoMudarAvisos(() => {
  window.psApi
    .configAvisos()
    .then((c) => {
      aplicarConfigAvisos(c);
      // A UF da empresa liga ou apaga a ferramenta "ST, MVA e CFOP".
      painel.atualizarFerramentas();
      if (aberto && avisosProntos) {
        atualizarAvisos();
        atualizarLeitura();
      }
    })
    .catch((erro: unknown) => console.error(erro));
});
window.psApi.aoMudarDocumentos(() => atualizarConfiguracoes());
window.psApi.aoMudarPasta(() => atualizarConfiguracoes());
ligarConfiguracoes({
  editarColunas: () => void editarColunas(),
  escolherPasta,
});
atualizarDocumentos();
// A empresa (UF, atividade): a ferramenta "ST, MVA e CFOP" e os nomes dos
// documentos dependem dela desde a tela inicial.
window.psApi
  .configAvisos()
  .then((c) => {
    aplicarConfigAvisos(c);
    painel.atualizarFerramentas();
  })
  .catch((erro: unknown) => console.error(erro));
// Uma página recarregada começa sem pendências.
window.psApi.informarPendentes(false);
// Duplo clique num .psxml: com o app fechado, o arquivo vem na abertura; com
// ele aberto, chega o aviso e a janela existente abre o arquivo.
window.psApi.aoArquivoExterno(() => void abrirExterno());
$('mensagem-fechar').addEventListener('click', esconderMensagem);
btnZoom.addEventListener('click', () => mudarZoom(0));

window.psApi
  .versao()
  .then((v) => {
    $('versao').textContent = `versão ${v}`;
  })
  .catch((erro: unknown) => console.error(erro));

// A personalização salva da conferência; falha: fica a padrão.
const configCarregada = window.psApi
  .perfis()
  .then((estado) => {
    // O menu do perfil aberto logo no começo (ou a mudança vinda de outra
    // janela) já leu os perfis, depois deste pedido: vale a leitura dele, e
    // o menu aberto não fecha. As duas leituras não voltam em ordem certa.
    if (perfisAtual) {
      configAtual = perfisAtual.config;
      perfilNome.textContent = perfisAtual.nomeAtivo;
      return;
    }
    perfisAtual = estado;
    configAtual = estado.config;
    atualizarSeletorPerfil();
  })
  .catch((erro: unknown) => console.error(erro));

// Primeiro a pasta salva e a personalização, depois o arquivo da linha de
// comando: assim a pasta desta sessão (se o arquivo for um .psxml) não é
// sobrescrita pela salva, e a nota já abre com as colunas do usuário.
window.psApi
  .pastaDestino()
  .then((p) => atualizarPasta(p.caminho, p.sessao))
  .catch((erro: unknown) => {
    atualizarPasta(null);
    console.error(erro);
  })
  .then(() => configCarregada)
  // Sem CNPJ da loja gravado, a tela de boas-vindas vem antes de tudo: o
  // arquivo do duplo clique (ou um solto na janela) espera por ela.
  .then(() => boasVindas())
  .finally(() => {
    // O aviso de recuperar anotações vem depois do arquivo do duplo clique
    // (que já pergunta pelo rascunho dele, se tiver).
    void abrirExterno()
      .then(() => abrirSoltoAguardando())
      .finally(() => void avisarRascunhos());
  });

// Arrastar e soltar: aceito na janela toda. Sem preventDefault o Electron
// tentaria abrir o arquivo como página.
let contadorArraste = 0;

window.addEventListener('dragenter', (e) => {
  e.preventDefault();
  contadorArraste++;
  areaSoltar.classList.add('inicio__soltar--ativa');
});

window.addEventListener('dragover', (e) => {
  e.preventDefault();
  if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
});

window.addEventListener('dragleave', () => {
  contadorArraste = Math.max(0, contadorArraste - 1);
  if (contadorArraste === 0)
    areaSoltar.classList.remove('inicio__soltar--ativa');
});

window.addEventListener('drop', (e) => {
  e.preventDefault();
  contadorArraste = 0;
  areaSoltar.classList.remove('inicio__soltar--ativa');
  const arquivo = e.dataTransfer?.files[0];
  if (!arquivo || editorAberto()) return;
  const nome = arquivo.name.toLowerCase();
  if (!nome.endsWith('.xml') && !nome.endsWith('.psxml')) {
    if (!boasVindasAberta)
      mostrarMensagem('Selecione um arquivo .xml ou .psxml.', 'erro');
    return;
  }
  if (boasVindasAberta) {
    soltoAguardando = arquivo;
    return;
  }
  abrirSolto(arquivo);
});

/** Abre o arquivo solto na janela (o processo principal lê pelo caminho). */
function abrirSolto(arquivo: File): void {
  window.psApi
    .abrirSolto(arquivo)
    .then(tratarAbertura)
    .catch((erro: unknown) => {
      mostrarMensagem('Não foi possível ler o arquivo.', 'erro');
      console.error(erro);
    });
}

// ---------- config.json seguro: início do bloco ----------
// Aviso, uma vez, quando o app recuperou a configuração ou os perfis
// (src/configSeguro.ts).
import { iniciarAvisoConfig } from './avisoConfig';

iniciarAvisoConfig();
// ---------- config.json seguro: fim do bloco ----------
