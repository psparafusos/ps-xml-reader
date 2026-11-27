// Detalhe de um arquivo do app (planilha de ST, TIPI, combustíveis ou o
// cadastro do sistema de gestão), aberto ao clicar no item do cartão
// "Documentos de referência" da tela inicial e pela linha Código da casa do
// painel: janela sobreposta no padrão das outras (cabeça preta com o filete
// amarelo, X no canto, Esc fecha). Mostra a situação em pastilha, os dados
// do arquivo (selecionáveis), quem depende dele ("Usado por"), no cadastro a
// coluna Código da casa no perfil ativo (com "Ligar a coluna") e, no rodapé,
// as ações das Configurações: Remover (com a mesma confirmação), Ver
// relatório da leitura, Atualizar quando houver versão nova e Trocar arquivo
// ou Carregar. Arquivo que falta: o que ele é, de onde vem, e só o Carregar.
// Nenhuma regra mora aqui: carregar e atualizar são os da tela inicial
// (renderer.ts), a confirmação e os relatórios são os de areaDocumentos.ts e
// a leitura é do processo principal.

import {
  confirmarRemocao,
  dataHora,
  paraQue,
  relatorioCadastroLido,
  relatorioLeitura,
} from './areaDocumentos';
import {
  NOME_CADASTRO,
  PARA_QUE_CADASTRO,
  textoExtracao,
  textoQuantidades,
} from './cadastro/documento';
import { botao, botaoFecharPainel, el, icone, marcaEstado } from './dom';
import {
  detalheVersao,
  linhasArquivos,
  USADO_POR,
  type LinhaDocumento,
  type TipoArquivo,
} from './estadoDocumentos';
import { NOME_DOCUMENTO, type TipoDocumento } from './fiscal/documentos';
import { ICONES } from './icones';

export interface AcoesDetalhe {
  estado(): EstadoDocumentos | null;
  /** Erro da última tentativa feita na tela inicial (o mesmo da linha do cartão). */
  erro(tipo: TipoArquivo): string | null;
  /** Carregar ou Atualizar deste arquivo em andamento. */
  ocupado(tipo: TipoArquivo): boolean;
  /** Carregar ou Trocar arquivo: os da tela inicial (diálogo, leitura e resultado). */
  carregar(tipo: TipoArquivo): Promise<void>;
  /** Baixa e importa a versão nova anunciada. */
  atualizar(tipo: TipoDocumento): Promise<void>;
  /** O arquivo saiu: a tela inicial e o painel se atualizam. */
  removido(tipo: TipoArquivo): Promise<void>;
  /** A coluna Código da casa no perfil ativo. */
  colunaCasa(): { ligada: boolean; perfil: string };
  /** Liga a coluna no perfil ativo, logo depois da Descrição. */
  ligarColunaCasa(): Promise<void>;
}

/** Subtítulo da janela: para que o arquivo serve no app. */
const PAPEL: Record<TipoArquivo, string> = {
  st: 'Necessária para a ferramenta ST, MVA e CFOP',
  tipi: 'Usada pela ferramenta ST, MVA e CFOP para conferir NCM e IPI',
  combustiveis: 'Opcional',
  cadastro: 'Opcional',
};

interface Aberto {
  tipo: TipoArquivo;
  d: HTMLDialogElement;
  acoes: AcoesDetalhe;
  /** Quem abriu: recebe o foco de volta ao fechar. */
  origem: HTMLElement | null;
  relatorio: boolean;
  desenhar(): void;
  fechar(): void;
}

let aberto: Aberto | null = null;

/** O tipo do detalhe aberto; null sem janela aberta. */
export function detalheAberto(): TipoArquivo | null {
  return aberto?.tipo ?? null;
}

/** Os documentos mudaram (carregou, removeu, outra janela): redesenha o aberto. */
export function atualizarDetalhe(): void {
  aberto?.desenhar();
}

/** Fecha o detalhe aberto (antes de abrir as Configurações por cima). */
export function fecharDetalhe(): void {
  aberto?.fechar();
}

const nomeArquivo = (tipo: TipoArquivo) =>
  tipo === 'cadastro' ? NOME_CADASTRO : NOME_DOCUMENTO[tipo];

/** Linha rótulo/valor; o valor é dado e seleciona. */
function dado(rotulo: string, valor: string): HTMLElement {
  return el(
    'div',
    'detalhe-doc__dado',
    el('dt', '', rotulo),
    el('dd', '', valor),
  );
}

const tamanho = (bytes: number) =>
  bytes >= 1024 * 1024
    ? `${(bytes / 1024 / 1024).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} MB`
    : `${Math.max(1, Math.round(bytes / 1024)).toLocaleString('pt-BR')} KB`;

/** Os dados do arquivo carregado; vazio se não há arquivo. */
function dados(tipo: TipoArquivo, e: EstadoDocumentos): HTMLElement[] {
  if (tipo === 'cadastro') {
    const info = e.cadastro.info;
    if (!info) return [];
    return [
      dado('Arquivo', info.arquivo),
      dado('Extraído em', textoExtracao(info.extraidoEm)),
      dado(
        'Importado em',
        `${dataHora(info.importadoEm)} (${tamanho(info.tamanhoArquivo)})`,
      ),
      dado('Lido', textoQuantidades(info.quantidades)),
    ];
  }
  const info = e[tipo];
  if (!info) return [];
  return [
    dado('Arquivo', info.arquivo),
    dado('Versão', detalheVersao(tipo, e)),
    dado(
      'Importado em',
      `${dataHora(info.importadoEm)} (${tamanho(info.tamanhoArquivo)})`,
    ),
    dado(
      'Lido',
      info.quantidades
        .map((q) => `${q.valor.toLocaleString('pt-BR')} ${q.rotulo}`)
        .join(' · '),
    ),
  ];
}

const carregado = (tipo: TipoArquivo, e: EstadoDocumentos) =>
  tipo === 'cadastro' ? e.cadastro.info !== null : e[tipo] !== null;

/**
 * Abre o detalhe do arquivo. Com outro detalhe aberto, troca. O foco vai
 * para a ação principal (Trocar arquivo ou Carregar), que não perde nada, e
 * volta para `origem` (ou para o item do cartão) ao fechar.
 */
export function abrirDetalhe(
  tipo: TipoArquivo,
  acoes: AcoesDetalhe,
  origem: HTMLElement | null = document.activeElement instanceof HTMLElement
    ? document.activeElement
    : null,
): void {
  if (aberto) aberto.fechar();

  const titulo = el('h2', 'painel__titulo', nomeArquivo(tipo));
  titulo.id = 'detalhe-doc-titulo';
  const subtitulo = el('p', 'painel__dica', PAPEL[tipo]);
  const corpo = el('div', 'detalhe-doc__corpo');
  const rodape = el('footer', 'painel__rodape detalhe-doc__rodape');
  const d = el(
    'dialog',
    'painel painel--detalhe-doc',
    el(
      'header',
      'painel__cabecalho',
      titulo,
      subtitulo,
      botaoFecharPainel(() => estado.fechar()),
    ),
    corpo,
    rodape,
  );
  d.dataset.tipo = tipo;
  d.setAttribute('aria-labelledby', titulo.id);

  const estado: Aberto = {
    tipo,
    d,
    acoes,
    origem,
    relatorio: false,
    desenhar,
    fechar() {
      if (aberto !== estado) return;
      aberto = null;
      if (d.open) d.close();
      d.remove();
      const volta =
        estado.origem?.isConnected === true
          ? estado.origem
          : document.querySelector<HTMLElement>(
              `.docs-linha[data-tipo="${tipo}"] .docs-linha__abrir`,
            );
      volta?.focus();
    },
  };
  d.addEventListener('cancel', (ev) => {
    ev.preventDefault();
    estado.fechar();
  });

  /** Uma ação por vez; depois redesenha e devolve o foco ao mesmo botão. */
  async function acao(foco: string, fn: () => Promise<void>): Promise<void> {
    for (const b of d.querySelectorAll<HTMLButtonElement>(
      '.detalhe-doc__corpo button, .detalhe-doc__rodape button',
    ))
      b.disabled = true;
    d.setAttribute('aria-busy', 'true');
    try {
      await fn();
    } catch (erro) {
      console.error(erro);
    } finally {
      d.removeAttribute('aria-busy');
      if (aberto === estado) {
        desenhar();
        (
          d.querySelector<HTMLElement>(`[data-foco="${foco}"]`) ??
          d.querySelector<HTMLElement>('[data-foco="principal"]')
        )?.focus();
      }
    }
  }

  function bloco(...filhos: (HTMLElement | false)[]): HTMLElement {
    return el('section', 'detalhe-doc__bloco', ...filhos);
  }

  function blocoColuna(): HTMLElement {
    const c = acoes.colunaCasa();
    const ligar =
      !c.ligada &&
      botao('link detalhe-doc__ligar', el('span', '', 'Ligar a coluna'));
    if (ligar) {
      ligar.dataset.foco = 'ligar-coluna';
      ligar.addEventListener(
        'click',
        () => void acao('principal', () => acoes.ligarColunaCasa()),
      );
    }
    return bloco(
      el('h3', 'titulo-secao', 'Coluna Código da casa'),
      el(
        'div',
        'detalhe-doc__coluna',
        el(
          'span',
          `documento__selo documento__selo--${c.ligada ? 'ok' : 'aviso'}`,
          marcaEstado(
            c.ligada ? 'ok' : 'aviso',
            c.ligada
              ? `Ligada no perfil ${c.perfil}`
              : `Desligada no perfil ${c.perfil}`,
          ),
        ),
        ligar,
      ),
    );
  }

  function desenhar(): void {
    const e = acoes.estado();
    if (!e) return;
    const linha: LinhaDocumento | undefined = linhasArquivos(e).find(
      (l) => l.tipo === tipo,
    );
    if (!linha) return;
    const tem = carregado(tipo, e);
    const ocupado = acoes.ocupado(tipo);
    const erro = acoes.erro(tipo);
    if (!tem) estado.relatorio = false;

    // Situação e dados (ou, sem arquivo, o que ele é e de onde vem).
    const situacao = bloco(
      el(
        'div',
        'detalhe-doc__situacao',
        el(
          'span',
          `documento__selo documento__selo--${linha.estado}`,
          marcaEstado(linha.estado, linha.situacao),
        ),
        ocupado && el('span', 'detalhe-doc__andamento', 'Carregando...'),
      ),
      tem
        ? el('dl', 'detalhe-doc__dados', ...dados(tipo, e))
        : el(
            'p',
            'detalhe-doc__texto',
            tipo === 'cadastro' ? PARA_QUE_CADASTRO : paraQue(tipo),
          ),
      erro !== null &&
        el(
          'div',
          'documento__erro detalhe-doc__erro',
          el('p', '', el('strong', '', erro)),
        ),
    );
    if (erro !== null)
      situacao
        .querySelector('.detalhe-doc__erro')
        ?.setAttribute('role', 'alert');

    const uso = bloco(
      el('h3', 'titulo-secao', 'Usado por'),
      el(
        'ul',
        'detalhe-doc__uso',
        ...USADO_POR[tipo].map((u) => el('li', 'detalhe-doc__chip', u)),
      ),
    );

    let relatorio: HTMLElement | false = false;
    if (tem && estado.relatorio) {
      relatorio =
        tipo === 'cadastro'
          ? relatorioCadastroLido(e.cadastro.info!)
          : relatorioLeitura(tipo, e.leitura[tipo]);
      relatorio.classList.add('detalhe-doc__relatorio');
    }

    corpo.replaceChildren(
      ...[
        situacao,
        uso,
        tipo === 'cadastro' && tem && blocoColuna(),
        relatorio,
      ].filter((x): x is HTMLElement => x !== false),
    );

    // Rodapé: Remover à esquerda; as outras à direita, a principal por último.
    const botoes: HTMLButtonElement[] = [];
    if (tem) {
      const remover = botao(
        'botao botao--perigo detalhe-doc__remover',
        el('span', '', 'Remover'),
      );
      remover.dataset.foco = 'remover';
      remover.addEventListener(
        'click',
        () =>
          void acao('principal', async () => {
            const arquivo =
              tipo === 'cadastro'
                ? e.cadastro.info!.arquivo
                : (e[tipo]?.arquivo ?? '');
            if (!(await confirmarRemocao(tipo, arquivo))) return;
            if (tipo === 'cadastro') await window.psApi.removerCadastro();
            else await window.psApi.removerDocumento(tipo);
            estado.relatorio = false;
            await acoes.removido(tipo);
          }),
      );
      const ver = botao(
        'botao botao--claro',
        el(
          'span',
          '',
          estado.relatorio ? 'Esconder relatório' : 'Ver relatório da leitura',
        ),
      );
      ver.dataset.foco = 'relatorio';
      ver.setAttribute('aria-expanded', String(estado.relatorio));
      ver.addEventListener('click', () => {
        estado.relatorio = !estado.relatorio;
        desenhar();
        d.querySelector<HTMLElement>('[data-foco="relatorio"]')?.focus();
        if (estado.relatorio)
          d.querySelector('.detalhe-doc__relatorio')?.scrollIntoView({
            block: 'nearest',
          });
      });
      botoes.push(remover, ver);
    }
    if (linha.versaoNova && tipo !== 'cadastro') {
      const atualizar = botao(
        'botao botao--claro',
        icone(...ICONES.salvar),
        el('span', '', 'Atualizar'),
      );
      atualizar.dataset.foco = 'atualizar';
      atualizar.addEventListener(
        'click',
        () => void acao('atualizar', () => acoes.atualizar(tipo)),
      );
      botoes.push(atualizar);
    } else if (
      tipo === 'st' &&
      e.preferencias.verificacaoOnline &&
      e.verificacao.st?.estado === 'sem-pagina'
    ) {
      // UF da empresa sem página no portal (ou não informada): o Atualizar
      // fica apagado, com o motivo ao lado.
      const motivo = el('p', 'detalhe-doc__texto', e.verificacao.st.detalhe);
      motivo.id = 'detalhe-atualizar-motivo';
      const atualizar = botao(
        'botao botao--claro',
        icone(...ICONES.salvar),
        el('span', '', 'Atualizar'),
      );
      atualizar.disabled = true;
      atualizar.setAttribute('aria-describedby', motivo.id);
      situacao.append(motivo);
      botoes.push(atualizar);
    }
    const principal = botao(
      'botao botao--principal',
      icone(...ICONES.enviar),
      el('span', '', tem ? 'Trocar arquivo' : 'Carregar'),
    );
    principal.dataset.foco = 'principal';
    principal.addEventListener(
      'click',
      () => void acao('principal', () => acoes.carregar(tipo)),
    );
    botoes.push(principal);
    rodape.replaceChildren(...botoes);
    if (ocupado || d.hasAttribute('aria-busy'))
      for (const b of d.querySelectorAll<HTMLButtonElement>(
        '.detalhe-doc__corpo button, .detalhe-doc__rodape button',
      ))
        b.disabled = true;
  }

  aberto = estado;
  desenhar();
  document.body.append(d);
  d.showModal();
  d.querySelector<HTMLElement>('[data-foco="principal"]')?.focus();
}
