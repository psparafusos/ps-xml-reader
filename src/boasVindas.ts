// Tela de boas-vindas (visual Bancada): aparece na primeira abertura normal
// quando não há CNPJ da empresa gravado no config.json (o processo principal
// decide, canal boas-vindas). Pede o CNPJ, obrigatório e conferido com os
// dígitos verificadores, e a UF da empresa, obrigatória; a atividade
// (comércio ou indústria) e a fidelização de montadora vêm com o padrão
// (comércio, não). O nome do perfil e a pasta de destino já vêm preenchidos
// e podem ficar como estão. Os documentos de referência são só um link para
// as Configurações. Sem CNPJ e UF válidos a tela não fecha (nem com Esc);
// fechar o app continua valendo. As sugestões (o CNPJ e a UF do
// destinatário que mais aparece nas notas recentes) só preenchem o campo
// quando a pessoa clica em Usar: nada é gravado sem o Começar.
//
// Quem já tem o CNPJ gravado e não tem a UF (versão de antes da UF) vê a
// mesma tela pedindo só a UF (estado.soUf).

import { botao, el, icone } from './dom';
import {
  OPCOES_ATIVIDADE,
  PERGUNTA_FIDELIZACAO,
  TEXTO_ATIVIDADE,
  TEXTO_FIDELIZACAO,
  TEXTO_UF,
  opcoesUf,
} from './empresa';
import type { Atividade } from './fiscal/entrada';
import { ICONES } from './icones';
import { criarMenuEscolha } from './menuEscolha';
import {
  ligarMascara,
  mascaraCnpj as mascaraCampoCnpj,
  preencherComMascara,
} from './mascaras';
import { CNPJ_SO_NUMEROS, mascaraCnpj, problemaCnpj } from './nfe/cnpj';

export const TITULO_BOAS_VINDAS = 'Boas-vindas ao PS Reader';
export const TITULO_SO_UF = 'Falta a UF da empresa';
export const TEXTO_CNPJ =
  'Serve para conferir se as notas abertas são da empresa: nota para outro CNPJ ganha aviso.';
/** Erro da UF não escolhida. */
export const MENSAGEM_SEM_UF = 'Escolha a UF da empresa.';

export interface AcoesBoasVindas {
  /** Diálogo de pasta (nada é gravado); null se cancelou. */
  escolherPasta(): Promise<string | null>;
  /** Abre as Configurações na aba dos documentos de referência. */
  abrirDocumentos(): void;
  concluir(dados: DadosBoasVindas): Promise<ResultadoBoasVindas>;
}

/** Campo com rótulo, ajuda e a linha de erro embaixo. */
function campo(
  id: string,
  rotulo: string,
  entrada: HTMLElement,
  ajuda: string,
  ...extra: HTMLElement[]
): { bloco: HTMLElement; erro: HTMLParagraphElement } {
  const l = el('label', 'boas-vindas__rotulo', rotulo);
  l.htmlFor = id;
  const a = el('p', 'boas-vindas__ajuda boas-vindas__texto', ajuda);
  a.id = `${id}-ajuda`;
  const erro = el('p', 'boas-vindas__erro');
  erro.id = `${id}-erro`;
  erro.setAttribute('role', 'alert');
  erro.hidden = true;
  entrada.setAttribute('aria-describedby', `${a.id} ${erro.id}`);
  return {
    bloco: el('div', 'boas-vindas__campo', l, entrada, a, ...extra, erro),
    erro,
  };
}

function mostrarErro(
  p: HTMLParagraphElement,
  entrada: HTMLElement | null,
  texto: string | null,
): void {
  p.textContent = texto ?? '';
  p.hidden = !texto;
  if (entrada) {
    if (texto) entrada.setAttribute('aria-invalid', 'true');
    else entrada.removeAttribute('aria-invalid');
  }
}

/**
 * Mostra a tela e resolve quando a configuração foi gravada (Começar com
 * CNPJ válido). Devolve o resultado da gravação, para a janela aplicar o
 * perfil e a pasta.
 */
export function mostrarBoasVindas(
  estado: EstadoBoasVindas,
  acoes: AcoesBoasVindas,
): Promise<Extract<ResultadoBoasVindas, { status: 'ok' }>> {
  return new Promise((resolve) => {
    const soUf = estado.soUf;
    const titulo = el(
      'h1',
      'boas-vindas__titulo',
      soUf ? TITULO_SO_UF : TITULO_BOAS_VINDAS,
    );
    titulo.id = 'boas-vindas-titulo';
    // Seletores no visual do app; o menu fica dentro da tela (camada de cima).
    const camadaMenus = el('div', 'boas-vindas__menus');
    const menus = criarMenuEscolha(camadaMenus);

    // UF da empresa (obrigatória).
    let uf = '';
    const selUf = menus.seletor({
      rotulo: 'UF da empresa',
      opcoes: opcoesUf(),
      valor: '',
      vazio: 'Escolha a UF',
      classe: 'boas-vindas__seletor',
      semDica: true,
      aoMudar: (v) => {
        uf = v;
        mostrarErro(campoUf.erro, selUf.botao, null);
      },
    });
    selUf.botao.id = 'boas-vindas-uf';
    let sugestaoUf: HTMLElement | null = null;
    const ufSugerida = estado.ufSugerida;
    if (ufSugerida) {
      const texto = opcoesUf().find((o) => o.valor === ufSugerida)?.texto;
      const usar = botao(
        'botao botao--claro botao--pequeno',
        el('span', '', 'Usar esta UF'),
      );
      usar.addEventListener('click', () => {
        uf = ufSugerida;
        selUf.definirOpcoes(opcoesUf(), ufSugerida);
        mostrarErro(campoUf.erro, selUf.botao, null);
        selUf.botao.focus();
      });
      sugestaoUf = el(
        'div',
        'boas-vindas__sugestao',
        el(
          'p',
          'boas-vindas__sugestao-texto boas-vindas__texto',
          'Sugestão: a UF do destinatário que mais aparece nas suas notas recentes.',
        ),
        el('span', 'boas-vindas__sugestao-cnpj', texto ?? ufSugerida),
        usar,
      );
    }
    const campoUf = campo(
      selUf.botao.id,
      'UF da empresa',
      selUf.botao,
      TEXTO_UF,
      ...(sugestaoUf ? [sugestaoUf] : []),
    );

    // Atividade e fidelização (já com o padrão).
    let atividade: Atividade = 'comercio';
    const selAtividade = menus.seletor({
      rotulo: 'Atividade da empresa',
      opcoes: OPCOES_ATIVIDADE,
      valor: atividade,
      classe: 'boas-vindas__seletor',
      semDica: true,
      aoMudar: (v) => {
        atividade = v as Atividade;
      },
    });
    selAtividade.botao.id = 'boas-vindas-atividade';
    const campoAtividade = campo(
      selAtividade.botao.id,
      'Atividade',
      selAtividade.botao,
      TEXTO_ATIVIDADE,
    );
    const fidelizacao = el('input', 'documentos__chave');
    fidelizacao.type = 'checkbox';
    fidelizacao.id = 'boas-vindas-fidelizacao';
    fidelizacao.setAttribute('role', 'switch');
    const rotuloFidelizacao = el(
      'label',
      'documentos__opcao',
      fidelizacao,
      el('span', '', PERGUNTA_FIDELIZACAO),
    );
    rotuloFidelizacao.htmlFor = fidelizacao.id;
    const ajudaFidelizacao = el(
      'p',
      'boas-vindas__ajuda boas-vindas__texto',
      TEXTO_FIDELIZACAO,
    );
    ajudaFidelizacao.id = 'boas-vindas-fidelizacao-ajuda';
    fidelizacao.setAttribute('aria-describedby', ajudaFidelizacao.id);

    // CNPJ da empresa (obrigatório).
    const cnpj = el('input', 'boas-vindas__entrada boas-vindas__entrada--cnpj');
    cnpj.id = 'boas-vindas-cnpj';
    cnpj.inputMode = CNPJ_SO_NUMEROS ? 'numeric' : 'text';
    cnpj.autocomplete = 'off';
    cnpj.spellcheck = false;
    cnpj.maxLength = 18;
    cnpj.required = true;
    cnpj.placeholder = '00.000.000/0000-00';
    let sugestao: HTMLElement | null = null;
    if (estado.cnpjSugerido) {
      const usar = botao(
        'botao botao--claro botao--pequeno',
        el('span', '', 'Usar este CNPJ'),
      );
      usar.addEventListener('click', () => {
        preencherComMascara(cnpj, mascaraCampoCnpj, estado.cnpjSugerido!);
        mostrarErro(campoCnpj.erro, cnpj, null);
        cnpj.focus();
      });
      sugestao = el(
        'div',
        'boas-vindas__sugestao',
        el(
          'p',
          'boas-vindas__sugestao-texto boas-vindas__texto',
          'Sugestão: o destinatário que mais aparece nas suas notas recentes.',
        ),
        el(
          'span',
          'boas-vindas__sugestao-cnpj',
          mascaraCnpj(estado.cnpjSugerido),
        ),
        usar,
      );
    }
    const campoCnpj = campo(
      cnpj.id,
      'CNPJ da empresa',
      cnpj,
      TEXTO_CNPJ,
      ...(sugestao ? [sugestao] : []),
    );
    // A máscara formata ao digitar e ao colar; colar texto com outro
    // caractere não entra e a frase diz o que fazer.
    ligarMascara(cnpj, mascaraCampoCnpj, (frase) =>
      mostrarErro(campoCnpj.erro, cnpj, frase),
    );
    cnpj.addEventListener('input', () => {
      if (!campoCnpj.erro.hidden) mostrarErro(campoCnpj.erro, cnpj, null);
    });

    // Nome do perfil (opcional, já preenchido).
    const perfil = el('input', 'boas-vindas__entrada');
    perfil.id = 'boas-vindas-perfil';
    perfil.autocomplete = 'off';
    perfil.maxLength = 40;
    perfil.value = estado.nomePerfil;
    const campoPerfil = campo(
      perfil.id,
      'Nome do perfil',
      perfil,
      'O perfil guarda as colunas e as ferramentas da conferência. Pode ficar como está.',
    );
    perfil.addEventListener('input', () =>
      mostrarErro(campoPerfil.erro, perfil, null),
    );

    // Pasta de destino (opcional, já preenchida).
    let pasta: 'atual' | 'sugerida' | 'escolhida' = estado.pastaSugerida
      ? 'sugerida'
      : 'atual';
    const caminho = el('span', 'boas-vindas__caminho', estado.pasta);
    const marca = el('span', 'boas-vindas__marca', 'sugerida');
    marca.hidden = pasta !== 'sugerida';
    const trocar = botao(
      'botao botao--claro botao--pequeno',
      icone(...ICONES.pastaTrocar),
      el('span', '', 'Trocar...'),
    );
    trocar.id = 'boas-vindas-pasta';
    const linhaPasta = el(
      'div',
      'boas-vindas__pasta',
      el('span', 'boas-vindas__pasta-caminho', caminho, marca),
      trocar,
    );
    const rotuloPasta = el('p', 'boas-vindas__rotulo', 'Pasta de destino');
    rotuloPasta.id = 'boas-vindas-pasta-rotulo';
    const ajudaPasta = el(
      'p',
      'boas-vindas__ajuda boas-vindas__texto',
      'Onde o Salvar grava o PDF e a cópia editada (.psxml).',
    );
    ajudaPasta.id = 'boas-vindas-pasta-ajuda';
    const erroPasta = el('p', 'boas-vindas__erro');
    erroPasta.setAttribute('role', 'alert');
    erroPasta.hidden = true;
    trocar.setAttribute(
      'aria-describedby',
      `${rotuloPasta.id} ${ajudaPasta.id}`,
    );
    trocar.addEventListener('click', () => {
      mostrarErro(erroPasta, null, null);
      void acoes.escolherPasta().then((p) => {
        if (!p) return;
        pasta = 'escolhida';
        caminho.textContent = p;
        marca.hidden = true;
      });
    });

    // Documentos de referência: só o link.
    const docs = botao('link', 'Configurações');
    docs.addEventListener('click', () => acoes.abrirDocumentos());

    const erroGeral = el('p', 'boas-vindas__erro');
    erroGeral.setAttribute('role', 'alert');
    erroGeral.hidden = true;

    const comecar = botao(
      'botao botao--principal boas-vindas__comecar',
      el('span', '', soUf ? 'Salvar' : 'Começar'),
    );

    const d = el(
      'dialog',
      'boas-vindas',
      el(
        'header',
        'boas-vindas__faixa',
        titulo,
        el(
          'p',
          'boas-vindas__subtitulo',
          'Conferência de NF-e antes do lançamento no sistema de gestão.',
        ),
      ),
      el(
        'div',
        'boas-vindas__corpo',
        soUf
          ? el(
              'section',
              'cartao cartao--grande boas-vindas__cartao',
              el(
                'p',
                'boas-vindas__intro boas-vindas__texto',
                'O app agora usa a UF da empresa para decidir o CFOP de entrada e qual planilha de ST vale. Até você informar, a ferramenta "ST, MVA e CFOP" fica apagada. A atividade e a fidelização ficam nas Configurações, seção Empresa.',
              ),
              campoUf.bloco,
              erroGeral,
              el('footer', 'boas-vindas__rodape', comecar),
            )
          : el(
              'section',
              'cartao cartao--grande boas-vindas__cartao',
              el(
                'p',
                'boas-vindas__intro boas-vindas__texto',
                'Antes de começar, informe o CNPJ e a UF da empresa. O resto já vem preenchido e pode ser trocado depois nas Configurações.',
              ),
              campoCnpj.bloco,
              campoUf.bloco,
              campoAtividade.bloco,
              el(
                'div',
                'boas-vindas__campo',
                rotuloFidelizacao,
                ajudaFidelizacao,
              ),
              el('h2', 'titulo-secao boas-vindas__secao', 'Opcional'),
              campoPerfil.bloco,
              el(
                'div',
                'boas-vindas__campo',
                rotuloPasta,
                linhaPasta,
                ajudaPasta,
                erroPasta,
              ),
              el(
                'p',
                'boas-vindas__docs boas-vindas__texto',
                'Documentos de referência (planilha de ST e TIPI) não são obrigatórios. Para importar agora ou depois: ',
                docs,
                '.',
              ),
              erroGeral,
              el('footer', 'boas-vindas__rodape', comecar),
            ),
      ),
      camadaMenus,
    );
    d.setAttribute('aria-labelledby', titulo.id);
    // Sem CNPJ e UF a tela não fecha: o Esc não vale (o menu aberto fecha
    // com o Esc dele).
    d.addEventListener('cancel', (e) => e.preventDefault());

    let enviando = false;
    const concluir = async () => {
      if (enviando) return;
      mostrarErro(erroGeral, null, null);
      const problema = soUf ? null : problemaCnpj(cnpj.value);
      if (!soUf) mostrarErro(campoCnpj.erro, cnpj, problema);
      if (problema) {
        cnpj.focus();
        return;
      }
      if (!uf) {
        mostrarErro(campoUf.erro, selUf.botao, MENSAGEM_SEM_UF);
        selUf.botao.focus();
        return;
      }
      enviando = true;
      comecar.disabled = true;
      try {
        const r = await acoes.concluir(
          soUf
            ? { cnpj: '', nomePerfil: perfil.value, pasta, uf }
            : {
                cnpj: cnpj.value,
                nomePerfil: perfil.value,
                pasta,
                uf,
                atividade,
                fidelizacao: fidelizacao.checked,
              },
        );
        if (r.status === 'ok') {
          if (d.open) d.close();
          d.remove();
          resolve(r);
          return;
        }
        if (r.campo === 'cnpj') {
          mostrarErro(campoCnpj.erro, cnpj, r.mensagem);
          cnpj.focus();
        } else if (r.campo === 'uf') {
          mostrarErro(campoUf.erro, selUf.botao, r.mensagem);
          selUf.botao.focus();
        } else if (r.campo === 'perfil') {
          mostrarErro(campoPerfil.erro, perfil, r.mensagem);
          perfil.focus();
        } else if (r.campo === 'pasta') {
          mostrarErro(erroPasta, null, r.mensagem);
          trocar.focus();
        } else mostrarErro(erroGeral, null, r.mensagem);
      } catch (erro) {
        console.error(erro);
        mostrarErro(erroGeral, null, 'Não foi possível salvar. Tente de novo.');
      } finally {
        enviando = false;
        comecar.disabled = false;
      }
    };
    comecar.addEventListener('click', () => void concluir());
    for (const entrada of [cnpj, perfil])
      entrada.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          void concluir();
        }
      });

    document.body.append(d);
    d.showModal();
    if (soUf) selUf.botao.focus();
    else cnpj.focus();
  });
}
