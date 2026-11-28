/// <reference types="@electron-forge/plugin-vite/forge-vite-env" />
declare module '*.css';

/** Empresa e ajustes dos avisos da nota lidos do config.json. */
interface ConfigAvisos {
  /** CNPJ da empresa, só dígitos; null se ainda não foi gravado. */
  cnpjEmpresa: string | null;
  /** UF da empresa (sigla); null se ainda não foi informada. */
  ufEmpresa: string | null;
  /** Comércio (padrão) ou indústria: a finalidade com que os itens abrem. */
  atividadeEmpresa: import('./fiscal/entrada').Atividade;
  /** Vende com índice de fidelização de montadora (concessionária). */
  fidelizacaoEmpresa: boolean;
  diasAvisoVencimento: number;
  diasNotaAntiga: number;
}

/** .psxml com a mesma chave da nota aberta (aviso de nota já conferida). */
interface ArquivoConferido {
  caminho: string;
  nome: string;
  /** Data de modificação (ISO). */
  modificado: string;
}

interface ArquivoAberto {
  /** Nome do arquivo, com extensão. */
  nome: string;
  texto: string;
  /**
   * Onde a nota abre, decidido pelo processo principal: a cópia editada
   * (.psxml) na Conferência; o XML da NF-e pelo "NF-e abre em" do perfil.
   */
  modoInicial: ModoImpressao;
  /** Rascunho de anotações não salvas desta nota (src/rascunhos.ts). */
  rascunho?: RascunhoNaAbertura;
}

/** Uma nota com rascunho, para o aviso da abertura do app. */
interface ResumoRascunho {
  id: string;
  fornecedor: string;
  numero: string;
  serie: string;
  /** Data e hora da última alteração (ISO). */
  alteradoEm: string;
}

/**
 * Rascunho que acompanha o arquivo aberto. `recuperar`: a pessoa já escolheu
 * recuperar (aviso da abertura do app); senão a janela pergunta antes de
 * mostrar a nota.
 */
interface RascunhoNaAbertura extends ResumoRascunho {
  /** O .psxml que a nota teria: anotações, títulos e ordem. */
  psxml: string;
  recuperar: boolean;
  /**
   * O arquivo não estava mais no caminho gravado (ou era outra nota): a
   * janela abriu a nota guardada dentro do rascunho.
   */
  semOriginal: boolean;
  /** Caminho do arquivo gravado no rascunho. */
  caminho: string;
}

/** Estado da nota que a janela manda para o rascunho. */
interface DadosRascunhoJanela {
  psxml: string;
  chave: string;
  fornecedor: string;
  numero: string;
  serie: string;
}

type ResultadoRecuperarRascunho =
  | { status: 'aqui'; arquivo: ArquivoAberto; pastaSessao: string | null }
  | { status: 'nova-janela' | 'outra-janela' }
  | ArquivoRecusado;

/** Ponte dos rascunhos (window.psRascunhos, bloco em src/preload.ts). */
interface PsRascunhosApi {
  /** Grava o rascunho da nota desta janela (sem resposta). */
  gravar(dados: DadosRascunhoJanela): void;
  /** Apaga o rascunho da nota desta janela (salvou, descartou, desfez). */
  apagar(): void;
  /** Apaga um rascunho pelo id (Descartar do aviso, Abrir sem elas). */
  descartar(id: string): Promise<boolean>;
  /**
   * Rascunhos para o aviso da abertura: só a primeira janela que pede, uma
   * vez por execução, leva a lista; depois vem vazia.
   */
  avisoAbertura(): Promise<ResumoRascunho[]>;
  /** Abre a nota do rascunho, recuperada (aqui ou numa janela nova). */
  recuperar(id: string): Promise<ResultadoRecuperarRascunho>;
}

/**
 * O arquivo a gravar já existe e não foi substituído: o renderer pergunta
 * Substituir, Salvar cópia ou Cancelar e chama de novo.
 */
type ArquivoExistente = { status: 'existe'; nome: string; pasta: string };

/** Salvar e Salvar cópia: substituir sem perguntar, ou gravar com outro nome. */
interface OpcoesSalvar {
  substituir?: boolean;
  /** Nome do arquivo (sem extensão), no lugar do nome padrão. */
  nome?: string;
}

/** O que o Salvar cópia está copiando: o .psxml ou um dos PDFs. */
type TipoCopia = 'psxml' | 'conferencia' | 'danfe' | 'documento';

type ResultadoSalvar =
  | { status: 'salvo'; copia: string }
  | ArquivoExistente
  | { status: 'cancelado' }
  | { status: 'erro'; mensagem: string };

type ResultadoSalvarDanfe =
  | { status: 'salvo'; pdf: string }
  | ArquivoExistente
  | { status: 'cancelado' }
  | { status: 'erro'; mensagem: string };

/**
 * Arquivo pedido de fora para esta janela (duplo clique, Nova janela).
 * `pastaSessao`: a pasta do .psxml aberto por duplo clique, que passou a ser
 * a pasta de destino só desta janela; null se esta abertura não mudou a
 * pasta. `modo`: abrir direto nele (nota já conferida: Conferência).
 */
type ArquivoExterno = ArquivoAberto & {
  pastaSessao: string | null;
  modo: ModoImpressao | null;
};

/**
 * Arquivo que o processo principal recusou antes de mandar para a janela
 * (grande demais ou com DOCTYPE, src/seguranca/xml.ts). `mensagem` é para a
 * pessoa.
 */
type ArquivoRecusado = { status: 'recusado'; mensagem: string };

/**
 * O que aconteceu ao pedir para abrir um arquivo nesta janela:
 * - aqui: abriu nesta janela (estava na tela inicial);
 * - nova-janela: abriu numa janela nova (havia nota aberta nesta);
 * - outra-janela / ja-aberto: o arquivo já estava aberto (aquela janela veio
 *   para a frente, ou é esta mesma).
 */
type ResultadoAbrir =
  | { status: 'aqui'; arquivo: ArquivoAberto }
  /** `leitor`: XML que não é NF-e, aberto no leitor genérico desta janela. */
  | {
      status:
        | 'nova-janela'
        | 'outra-janela'
        | 'ja-aberto'
        | 'cancelado'
        | 'leitor';
    }
  | ArquivoRecusado;

/**
 * Pasta onde o Salvar grava. `sessao`: true se é a pasta de um .psxml aberto
 * por duplo clique, que vale só até o app fechar e não fica salva.
 */
interface PastaDestino {
  caminho: string | null;
  sessao: boolean;
}

type ResultadoAbrirPasta =
  | { status: 'aberta' }
  | { status: 'erro'; mensagem: string };

type ModoImpressao = 'conferencia' | 'danfe';

type ResultadoImprimir =
  | { status: 'impresso' }
  | { status: 'cancelado' }
  | { status: 'erro'; mensagem: string };

/** Resposta à pergunta de alterações não salvas (no visual do app). */
type RespostaAlteracoes = 'salvar' | 'copia' | 'descartar' | 'cancelar';

/** Nome sugerido do Salvar cópia e a pasta onde ela vai. */
type SugestaoCopia =
  | { status: 'ok'; pasta: string; nome: string }
  | { status: 'erro'; mensagem: string };

/** Texto do aviso de sucesso de uma cópia. */
type AvisoCopia = 'Copiado' | 'Chave copiada' | 'Recortado';

/** Item extra do menu do botão direito: copia `texto` e mostra `aviso`. */
interface ItemMenuCopia {
  rotulo: string;
  texto: string;
  aviso: AvisoCopia;
}

/**
 * Pedido à área de transferência (escrita feita pelo processo principal):
 * copiar um texto direto, ou mostrar o menu do botão direito.
 */
type PedidoAreaTransferencia =
  | { tipo: 'copiar'; texto: string; aviso: AvisoCopia }
  | {
      tipo: 'menu';
      editavel: boolean;
      selecao: string;
      itens: ItemMenuCopia[];
    };

type ResultadoAreaTransferencia =
  | { status: 'copiado'; aviso: AvisoCopia }
  | { status: 'nada' };

/** Personalização da conferência (src/nfe/config.ts). */
type ConfigConferencia = import('./nfe/config').ConfigConferencia;

/**
 * Perfis de configuração (src/nfe/perfis.ts), como o renderer vê: a lista
 * (id e nome), o perfil ativo e a configuração dele.
 */
interface EstadoPerfis {
  lista: { id: string; nome: string }[];
  ativo: string;
  nomeAtivo: string;
  config: ConfigConferencia;
}

type ResultadoPerfis =
  | {
      status: 'ok';
      estado: EstadoPerfis;
      /**
       * Caminho da cópia em perfis-excluidos, quando a ação guardou uma
       * (excluir, substituir por um importado, voltar ao padrão).
       */
      copia?: string;
    }
  | { status: 'erro'; mensagem: string };

/** Perfil lido de um arquivo, ainda não acrescentado à lista. */
type PerfilImportado = import('./nfe/perfis').PerfilImportado;

type ResultadoImportarPerfil =
  | {
      status: 'lido';
      perfil: PerfilImportado;
      /** Já há um perfil com esse nome (a tela pergunta o que fazer). */
      existe: boolean;
      /** O nome que ele recebe no Importar como cópia ("<nome> (2)"). */
      nomeCopia: string;
    }
  | { status: 'cancelado' }
  | { status: 'erro'; mensagem: string };

type ResultadoExportarConfig =
  | { status: 'exportado'; caminho: string }
  | { status: 'cancelado' }
  | { status: 'erro'; mensagem: string };

/** Documentos de referência (src/fiscal/documentos.ts e src/documentos.ts). */
type TipoDocumento = import('./fiscal/documentos').TipoDocumento;
type InfoDocumento = import('./fiscal/documentos').InfoDocumento;
type ResultadoVerificacao = import('./fiscal/online').ResultadoVerificacao;

/** Verificação online: desligada por padrão; nada roda sem a pessoa ligar. */
interface PreferenciasDocumentos {
  verificacaoOnline: boolean;
  verificarAoAbrir: boolean;
  /** Já perguntou se a coluna Código da casa entra no perfil ativo. */
  colunaCodigoCasaPerguntada: boolean;
}

type LeituraDocumento = import('./leituraDocumentos').LeituraDocumento;

interface EstadoDocumentos {
  st: InfoDocumento | null;
  tipi: InfoDocumento | null;
  /** Apêndice XIV (lubrificantes): opcional. */
  combustiveis: InfoDocumento | null;
  /** Ignorado de propósito, problemas e segmentos incompletos (<tipo>-leitura.json). */
  leitura: Record<TipoDocumento, LeituraDocumento | null>;
  /** Última tentativa recusada e nenhum documento carregado (vermelho "incompatível"). */
  recusado: Record<TipoDocumento, boolean>;
  preferencias: PreferenciasDocumentos;
  /** Última verificação de cada um (enquanto o app está aberto). */
  verificacao: {
    st: ResultadoVerificacao | null;
    tipi: ResultadoVerificacao | null;
  };
  verificando: boolean;
  /** Planilha de ST importada antes da leitura das colunas de estados (protocolos). */
  stSemProtocolos: boolean;
  /** Decisões lembradas da ferramenta ST, MVA e CFOP. */
  decisoes: DecisaoLembrada[];
  /** Decisões lembradas do código da casa (coluna Código da casa). */
  codigosCasa: DecisaoCodigoCasa[];
  /** Cadastro do sistema de gestão (opcional; src/cadastroGestao.ts). */
  cadastro: EstadoCadastro;
}

type DecisaoCodigoCasa = import('./cadastro/codigoCasa').DecisaoCodigoCasa;

/** Sugestões do motor para os itens da nota (coluna Código da casa). */
type ResultadoSugestaoCasa =
  | { status: 'sem-cadastro' }
  | {
      status: 'ok';
      itens: import('./cadastro/casamento').SugestaoItem[];
      /** Código de barras de cada candidato, pelo código da casa. */
      barras: Record<string, string>;
      emitenteConhecido: boolean;
    };

/** Produto achado na busca do quadro de escolha, com o fator do par. */
type ProdutoBuscaCasa = import('./cadastro/codigoCasa').ProdutoBusca & {
  fator: import('./cadastro/casamento').FatorSugerido | null;
};

type ResultadoBuscaCasa =
  | { status: 'sem-cadastro' }
  | { status: 'ok'; produtos: ProdutoBuscaCasa[] };

/** O que o cadastro diz do produto escolhido em cada item (XML de importação). */
type ResultadoDadosImportacao =
  | { status: 'sem-cadastro' }
  | {
      status: 'ok';
      itens: ({
        nItem: string;
      } & import('./nfe/importacao').DadosCadastroItem)[];
    };

/** Gravar o XML de importação. */
type ResultadoSalvarImportacao =
  | { status: 'salvo'; caminho: string }
  | ArquivoExistente
  | { status: 'erro'; mensagem: string };

type EstadoCadastro = import('./cadastro/documento').EstadoCadastro;
type InfoCadastro = import('./cadastro/documento').InfoCadastro;

/** Carregar o cadastro: o carregado só muda com status ok. */
type ResultadoImportarCadastro =
  | { status: 'ok'; info: InfoCadastro; estado: EstadoDocumentos }
  | {
      status: 'erro';
      mensagem: string;
      /** O que o validador recusou, registro a registro (pode vir vazio). */
      erros: string[];
      estado: EstadoDocumentos;
    }
  | { status: 'cancelado' };

type AnaliseItem = import('./fiscal/analise').AnaliseItem;
type DecisaoLembrada = import('./fiscal/entrada').DecisaoLembrada;

/** Item como vai para a análise: os campos fiscais e o código do produto. */
interface ItemParaAnalise {
  nItem: string;
  cProd: string;
  xProd: string;
  NCM: string;
  CEST: string;
  orig: string;
  CST: string;
  CSOSN: string;
  pICMS: string;
  /** ICMS-ST retido pelo fornecedor: base e valor. */
  vBCST: string;
  vST: string;
  /** ICMS-ST retido antes (CST 60, CSOSN 500): base e valor. */
  vBCSTRet: string;
  vICMSSTRet: string;
  CFOP: string;
  cstIPI: string;
  pIPI: string;
}

/**
 * sem-st: a planilha de ST não foi carregada; sem-empresa: falta a UF da
 * empresa, ou a planilha carregada é de outra UF (a ferramenta não roda).
 */
type ResultadoAnaliseST =
  | { status: 'sem-st' }
  | { status: 'sem-empresa'; mensagem: string }
  | {
      status: 'ok';
      itens: { analise: AnaliseItem; lembrada: DecisaoLembrada | null }[];
      /** TIPI não carregada: a análise roda sem a parte da TIPI. */
      semTipi: boolean;
      /** Todas as decisões lembradas, para a sugestão pelo histórico. */
      historico: DecisaoLembrada[];
    };

/**
 * Importar ou baixar um documento. `formato`: arquivo não reconhecido (o
 * documento anterior ficou como estava).
 */
type ResultadoImportarDocumento =
  | { status: 'ok'; info: InfoDocumento; estado: EstadoDocumentos }
  | {
      status: 'erro';
      formato: boolean;
      mensagem: string;
      /** Arquivo errado: o que fazer (vai em destaque). */
      oQueFazer?: string;
      estado: EstadoDocumentos;
    }
  /** Planilha com segmentos não lidos: espera a confirmação (confirmarParcial). */
  | {
      status: 'parcial';
      token: string;
      arquivo: string;
      segmentos: string[];
      estado: EstadoDocumentos;
    }
  | { status: 'cancelado' };

/** Andamento do download do Atualizar (versão nova de um documento). */
interface ProgressoDocumento {
  tipo: TipoDocumento;
  recebido: number;
  /** null quando o servidor não informa o tamanho. */
  total: number | null;
  /** Download terminou (bem ou mal); a importação vem em seguida. */
  fim: boolean;
}

/** Nota recente da tela inicial (src/nfe/recentes.ts) e se o arquivo ainda existe. */
type NotaRecenteTela = import('./nfe/recentes').NotaRecente & {
  existe: boolean;
};

/** O que a tela manda ao registrar a nota aberta nas recentes. */
interface DadosRecente {
  chave: string;
  fornecedor: string;
  numero: string;
  itens: number;
  situacao: import('./nfe/recentes').SituacaoRecente;
  alerta: string;
  /** Logo depois de salvar: o .psxml salvo passa a ser o arquivo da entrada. */
  salvo?: string;
}

interface PsApi {
  recentes(): Promise<NotaRecenteTela[]>;
  registrarRecente(dados: DadosRecente): Promise<void>;
  abrirRecente(caminho: string): Promise<ResultadoAbrir>;
  /** Sem caminho: limpa a lista. Com caminho: tira só aquela entrada. */
  limparRecentes(caminho?: string): Promise<NotaRecenteTela[]>;
  aoMudarRecentes(callback: () => void): void;
  /** Situação dos documentos de referência e da verificação online. */
  documentos(): Promise<EstadoDocumentos>;
  /** Escolhe o arquivo, valida e importa no lugar do anterior. */
  importarDocumento(tipo: TipoDocumento): Promise<ResultadoImportarDocumento>;
  gravarPreferenciasDocumentos(
    p: Partial<PreferenciasDocumentos>,
  ): Promise<EstadoDocumentos>;
  /** Só com a verificação online ligada. */
  verificarDocumentos(): Promise<EstadoDocumentos>;
  /** Baixa a versão nova achada na verificação e importa (mesma validação). */
  baixarDocumento(tipo: TipoDocumento): Promise<ResultadoImportarDocumento>;
  /** "Os segmentos com problema não afetam meu trabalho. Usar o resto." */
  confirmarParcial(token: string): Promise<ResultadoImportarDocumento>;
  cancelarParcial(token: string): Promise<void>;
  /** Aviso de erro fechado: esquece a recusa (o documento volta ao estado de antes). */
  descartarRecusa(tipo: TipoDocumento): Promise<EstadoDocumentos>;
  /** Tira o documento da base (volta a faltar). */
  removerDocumento(tipo: TipoDocumento): Promise<EstadoDocumentos>;
  /** Abre no navegador a página oficial do documento. */
  abrirPaginaDocumento(tipo: TipoDocumento): Promise<void>;
  /** Escolhe o arquivo do cadastro, valida e grava no lugar do anterior. */
  importarCadastro(): Promise<ResultadoImportarCadastro>;
  /** Tira o cadastro da pasta de dados. */
  removerCadastro(): Promise<EstadoDocumentos>;
  /** Aviso de erro do cadastro fechado: esquece a recusa. */
  descartarRecusaCadastro(): Promise<EstadoDocumentos>;
  aoMudarDocumentos(callback: () => void): void;
  /** Andamento do download do Atualizar, em qualquer janela. */
  aoProgressoDocumento(callback: (p: ProgressoDocumento) => void): void;
  /** Ferramenta ST, MVA e CFOP: analisa os itens com a base carregada. */
  analisarST(pedido: {
    itens: ItemParaAnalise[];
    uf: string;
    cnpj: string;
  }): Promise<ResultadoAnaliseST>;
  /** Guarda (ou troca) a decisão do produto deste fornecedor. */
  lembrarDecisao(d: DecisaoLembrada): Promise<boolean>;
  /** Apaga a decisão lembrada (chave: raiz do CNPJ + "|" + código do produto). */
  esquecerDecisao(chave: string): Promise<boolean>;
  /** Coluna Código da casa: o motor para os itens da nota aberta. */
  sugerirCodigosCasa(pedido: {
    cnpj: string;
    cpf: string;
    chave: string;
    itens: {
      nItem: string;
      cProd: string;
      cEAN: string;
      xProd: string;
      NCM: string;
      uCom: string;
      vUnCom: string;
    }[];
  }): Promise<ResultadoSugestaoCasa>;
  /** Busca no cadastro (código, descrição ou código de barras), ou um código direto. */
  buscarCadastro(pedido: {
    texto: string;
    codigo?: string;
    emitente: string;
    uCom: string;
  }): Promise<ResultadoBuscaCasa>;
  /**
   * Para o XML de importação: o código de barras e a unidade de venda do
   * produto escolhido em cada item e os produtos para os quais o emitente
   * tem vínculo exato do cProd, e se o cEAN da nota é o código de barras
   * de outro produto.
   */
  dadosImportacao(pedido: {
    emitente: string;
    itens: { nItem: string; cProd: string; cEAN: string; codigo: string }[];
  }): Promise<ResultadoDadosImportacao>;
  /**
   * Grava <base> - importacao.xml na pasta de destino. Já existe: volta
   * 'existe' (o renderer pergunta) e só substitui outra cópia de importação,
   * nunca outro XML.
   */
  salvarImportacao(
    texto: string,
    base: string | null,
    opcoes?: OpcoesSalvar,
  ): Promise<ResultadoSalvarImportacao>;
  /** Guarda (ou troca) o código da casa do produto deste fornecedor. */
  lembrarCodigoCasa(d: DecisaoCodigoCasa): Promise<boolean>;
  /** Apaga a decisão do código da casa (chave: raiz do CNPJ + "|" + código do item). */
  esquecerCodigoCasa(chave: string): Promise<boolean>;
  /** Abre o diálogo de arquivo (.xml ou .psxml) e decide onde ele abre. */
  abrirArquivo(): Promise<ResultadoAbrir>;
  /** Arquivo solto na janela (arrastar e soltar): mesmas regras do botão. */
  abrirSolto(arquivo: File): Promise<ResultadoAbrir>;
  /** A janela voltou para a tela inicial (sem nota aberta). */
  informarSemNota(): void;
  /** Os perfis (ou o perfil ativo, ou a configuração dele) mudaram em outra janela. */
  aoMudarPerfis(callback: (estado: EstadoPerfis) => void): void;
  /** A pasta de destino salva mudou em outra janela. */
  aoMudarPasta(callback: () => void): void;
  /**
   * Lê o arquivo pedido de fora (duplo clique num .psxml, linha de comando),
   * ou null se não há. Chamar só depois de perguntar sobre anotações.
   */
  abrirExterno(): Promise<ArquivoExterno | ArquivoRecusado | null>;
  /** Chamado quando chega um arquivo de fora com o app já aberto. */
  aoArquivoExterno(callback: () => void): void;
  /**
   * Pasta onde o Salvar grava: a desta sessão (duplo clique num .psxml) ou a
   * salva na configuração.
   */
  pastaDestino(): Promise<PastaDestino>;
  /** Abre o diálogo de pasta e salva a escolha. null se cancelado. */
  escolherPasta(): Promise<string | null>;
  /** Abre a pasta de destino no Explorer (erro se ela não existe mais). */
  abrirPastaDestino(): Promise<ResultadoAbrirPasta>;
  /**
   * Salvar da Conferência: grava só o .psxml (<base>_Conferencia.psxml, ou o
   * .psxml aberto se ele está na pasta de destino). `base` vem dos dados da
   * nota (nfe/nome.ts); null usa o nome do arquivo aberto.
   */
  salvar(
    textoCopia: string,
    base: string | null,
    opcoes?: OpcoesSalvar,
  ): Promise<ResultadoSalvar>;
  /**
   * Nome sugerido do Salvar cópia (<base>_Conferencia_copiaN ou
   * <base>_DANFE_copiaN, sem extensão) e a pasta onde ele vai.
   */
  sugerirCopia(
    base: string | null,
    tipo: TipoCopia,
    sufixo?: string,
  ): Promise<SugestaoCopia>;
  /**
   * Grava a cópia <nome>.psxml na pasta de destino; depois a janela trabalha
   * nela.
   */
  salvarCopia(
    textoCopia: string,
    nome: string,
    opcoes?: OpcoesSalvar,
  ): Promise<ResultadoSalvar>;
  /**
   * Grava só <base>_Conferencia.pdf (da tela atual) na pasta de destino, em
   * retrato ou paisagem.
   */
  salvarPdfConferencia(
    base: string | null,
    paisagem: boolean,
    opcoes?: OpcoesSalvar,
  ): Promise<ResultadoSalvarDanfe>;
  /**
   * Grava só <base>_DANFE.pdf (da tela atual, A4 sem margem) na pasta de
   * destino.
   */
  salvarDanfe(
    base: string | null,
    opcoes?: OpcoesSalvar,
  ): Promise<ResultadoSalvarDanfe>;
  /**
   * Grava o PDF do documento do modo Documento que não é o DANFE da NF-e
   * (<base><sufixo>.pdf: _DACTE, _DANFSe, _Evento-CCe, _DANFE-NFCe...): A4
   * sem margem, ou a bobina de 80 mm com `bobina` mm de altura (NFC-e).
   */
  salvarDocumento(
    base: string | null,
    sufixo: string,
    bobina: number | null,
    opcoes?: OpcoesSalvar,
  ): Promise<ResultadoSalvarDanfe>;
  /** Versão do app (package.json). */
  versao(): Promise<string>;
  /** Ajustes dos avisos da nota (config.json, ou os padrões). */
  configAvisos(): Promise<ConfigAvisos>;
  /**
   * Tela de boas-vindas: o que ela mostra, ou null se não aparece (CNPJ da
   * loja já gravado, ou o app aberto pelo instalador).
   */
  boasVindas(): Promise<EstadoBoasVindas | null>;
  /** Diálogo de pasta da tela de boas-vindas (não grava nada). */
  escolherPastaBoasVindas(): Promise<string | null>;
  /** Grava o que a tela de boas-vindas pediu (CNPJ por último). */
  concluirBoasVindas(dados: DadosBoasVindas): Promise<ResultadoBoasVindas>;
  /** .psxml da pasta de destino em uso com a mesma chave (nota já conferida). */
  buscarConferidos(chave: string, nNF: string): Promise<ArquivoConferido[]>;
  /** Abre numa janela nova um .psxml achado por buscarConferidos. */
  abrirConferido(caminho: string): Promise<boolean>;
  /** Abre o diálogo de impressão do Windows com a tela atual. */
  imprimir(
    modo: ModoImpressao,
    paisagem: boolean,
    /** Altura da tira da NFC-e (mm): imprime na bobina de 80 mm. */
    bobina?: number | null,
  ): Promise<ResultadoImprimir>;
  /** Avisa o processo principal se há anotações alteradas e não salvas. */
  informarPendentes(pendentes: boolean): void;
  /** Chamado quando o usuário tenta fechar a janela com anotações pendentes. */
  aoPedirFechar(callback: () => void): void;
  /** Resposta ao pedido de fechar: true = pode fechar (salvou ou descartou). */
  responderFechar(pode: boolean): void;
  /** Perfis salvos (na primeira vez, migra a configuração anterior). */
  perfis(): Promise<EstadoPerfis>;
  /** Valida e salva a configuração no perfil ativo. */
  gravarConfigConferencia(config: ConfigConferencia): Promise<ResultadoPerfis>;
  /** Passa a usar outro perfil (em todas as janelas). */
  ativarPerfil(id: string): Promise<ResultadoPerfis>;
  /** Perfil novo, cópia do ativo, que passa a ser o ativo. */
  criarPerfil(nome: string): Promise<ResultadoPerfis>;
  renomearPerfil(id: string, nome: string): Promise<ResultadoPerfis>;
  /** Exclui um perfil (nunca o último). */
  excluirPerfil(id: string): Promise<ResultadoPerfis>;
  /** Grava o perfil ativo em "PS Reader - perfil <nome>.json". */
  exportarPerfil(): Promise<ResultadoExportarConfig>;
  /** O Explorer na pasta do perfil que esta janela acabou de exportar. */
  mostrarPerfilExportado(): Promise<ResultadoAbrirPasta>;
  /** Lê e valida um perfil (ou configuração da Parte A), sem gravar. */
  importarPerfil(): Promise<ResultadoImportarPerfil>;
  /** Acrescenta o perfil importado; nome repetido: substituir ou manter os dois. */
  adicionarPerfil(
    perfil: PerfilImportado,
    modo: 'substituir' | 'manter',
  ): Promise<ResultadoPerfis>;
  /** Volta o perfil ativo ao padrão (a tela confirma antes). */
  restaurarConfig(): Promise<ResultadoPerfis>;
  /** Copia um texto ou mostra o menu do botão direito (Recortar, Copiar...). */
  areaTransferencia(
    pedido: PedidoAreaTransferencia,
  ): Promise<ResultadoAreaTransferencia>;
  // ---------- Configurações ----------
  /** Ferramentas do painel de cada perfil (ordem, visíveis, campos da ST). */
  ferramentasPerfis(): Promise<EstadoFerramentas>;
  gravarFerramentasPerfil(
    id: string,
    ferramentas: FerramentasPerfil,
  ): Promise<ResultadoFerramentas>;
  aoMudarFerramentas(callback: () => void): void;
  /** Empresa (CNPJ, UF, atividade, fidelização) e dias dos avisos (aba Geral). */
  gravarConfigAvisos(p: Partial<ConfigAvisos>): Promise<ResultadoConfigAvisos>;
  aoMudarAvisos(callback: () => void): void;
  /** Arquivos que o app guarda na pasta de dados. */
  dadosApp(): Promise<EstadoDadosApp>;
  abrirPastaDados(): Promise<ResultadoAbrirPasta>;
  exportarBackup(): Promise<ResultadoExportarConfig>;
  /** Escolhe e valida um .psbackup, sem gravar: devolve o que vai substituir. */
  lerBackup(): Promise<ResultadoLerBackup>;
  confirmarBackup(token: string): Promise<ResultadoImportarBackup>;
  cancelarBackup(token: string): Promise<void>;
}

type FerramentasPerfil = import('./nfe/ferramentasPerfil').FerramentasPerfil;

interface EstadoFerramentas {
  ativo: string;
  lista: { id: string; nome: string; ferramentas: FerramentasPerfil }[];
}

type ResultadoFerramentas =
  | { status: 'ok'; estado: EstadoFerramentas }
  | { status: 'erro'; mensagem: string };

type ResultadoConfigAvisos =
  | { status: 'ok'; config: ConfigAvisos }
  | { status: 'erro'; mensagem: string };

/** O que a tela de boas-vindas (src/boasVindas.ts) já mostra preenchido. */
interface EstadoBoasVindas {
  /** Nome do perfil ativo (na primeira abertura, o usuário do Windows). */
  nomePerfil: string;
  /** Pasta de destino gravada, ou a sugerida (Documentos\PS Reader). */
  pasta: string;
  /** `pasta` é a sugerida (ainda não existe pasta gravada). */
  pastaSugerida: boolean;
  /** Destinatário que mais aparece nas notas recentes (só dígitos). */
  cnpjSugerido: string | null;
  /**
   * Quem já tem o CNPJ e não tem a UF da empresa: a tela pede só a UF
   * (o CNPJ, o perfil e a pasta ficam como estão).
   */
  soUf: boolean;
  /** UF do destinatário que mais aparece nas notas recentes. */
  ufSugerida: string | null;
}

/** Pasta de destino da tela: a gravada, a sugerida ou a do diálogo. */
type EscolhaPastaBoasVindas = 'atual' | 'sugerida' | 'escolhida';

interface DadosBoasVindas {
  /** Vazio na tela que pede só a UF. */
  cnpj: string;
  nomePerfil: string;
  pasta: EscolhaPastaBoasVindas;
  uf: string;
  /** Ausentes na tela que pede só a UF (ficam como estão). */
  atividade?: import('./fiscal/entrada').Atividade;
  fidelizacao?: boolean;
}

type ResultadoBoasVindas =
  | { status: 'ok'; perfis: EstadoPerfis; pasta: string | null }
  | {
      status: 'erro';
      campo: 'cnpj' | 'uf' | 'perfil' | 'pasta' | 'geral';
      mensagem: string;
    };

interface EstadoDadosApp {
  /** A pasta de dados de verdade (app.getPath('userData')). */
  pasta: string;
  itens: import('./dadosApp').ItemDadosApp[];
}

type ResumoBackup = import('./dadosApp').ResumoBackup;

type ResultadoLerBackup =
  | { status: 'cancelado' }
  | { status: 'erro'; mensagem: string }
  | {
      status: 'lido';
      token: string;
      arquivo: string;
      novo: ResumoBackup;
      atual: ResumoBackup;
    };

type ResultadoImportarBackup =
  | { status: 'cancelado' }
  | { status: 'erro'; mensagem: string }
  | { status: 'ok'; pastaAntes: string };

interface Window {
  psApi: PsApi;
  psRascunhos: PsRascunhosApi;
}
