// Cartão "Documentos de referência" da tela inicial: a linha do cadastro do
// sistema de gestão (quarto item) e o "Usado por" do detalhe. Dados
// inventados: nenhum cadastro real.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { InfoCadastro } from '../src/cadastro/documento.ts';
import {
  linhaCadastro,
  linhasArquivos,
  USADO_POR,
} from '../src/estadoDocumentos.ts';

const infoCadastro = (p: Partial<InfoCadastro> = {}): InfoCadastro => ({
  formato: 1,
  arquivo: 'cadastro-inventado.json',
  tamanhoArquivo: 2048,
  importadoEm: '2026-11-24T13:04:00.000Z',
  origem: 'Sistema inventado',
  extraidoEm: '2026-11-14T12:30:00',
  quantidades: {
    fornecedores: 7,
    produtos: 20,
    produtosAtivos: 18,
    vinculos: 16,
    fatores: 3,
    notasLancadas: 2,
  },
  pontos: [],
  totalPontos: 0,
  observacoes: [],
  ...p,
});

function estado(cadastro: EstadoDocumentos['cadastro']): EstadoDocumentos {
  return {
    st: null,
    tipi: null,
    combustiveis: null,
    leitura: { st: null, tipi: null, combustiveis: null },
    recusado: { st: false, tipi: false, combustiveis: false },
    preferencias: { verificacaoOnline: false, verificarAoAbrir: false },
    verificacao: { st: null, tipi: null },
    verificando: false,
    stSemProtocolos: false,
    decisoes: [],
    cadastro,
  } as EstadoDocumentos;
}

describe('cartão da tela inicial: linha do cadastro', () => {
  it('sem cadastro: opcional, não carregado, sem detalhe (o botão Carregar)', () => {
    const l = linhaCadastro(estado({ info: null, recusado: false }));
    assert.deepEqual(l, {
      tipo: 'cadastro',
      nome: 'Cadastro do sistema de gestão',
      estado: 'opcional',
      situacao: 'Opcional, não carregado',
      detalhe: '',
      versaoNova: false,
    });
  });

  it('carregado: ok, com a data da extração (sem a hora) no detalhe', () => {
    const l = linhaCadastro(estado({ info: infoCadastro(), recusado: false }));
    assert.equal(l.estado, 'ok');
    assert.equal(l.situacao, 'Carregado');
    assert.equal(l.detalhe, 'Extraído em 14/11/2026');
  });

  it('extração só com a data: a data inteira', () => {
    const l = linhaCadastro(
      estado({
        info: infoCadastro({ extraidoEm: '2026-10-02' }),
        recusado: false,
      }),
    );
    assert.equal(l.detalhe, 'Extraído em 02/10/2026');
  });

  it('carregado com pontos de atenção: aviso, como no cartão das Configurações', () => {
    const l = linhaCadastro(
      estado({ info: infoCadastro({ totalPontos: 2 }), recusado: false }),
    );
    assert.equal(l.estado, 'aviso');
    assert.equal(l.situacao, 'Carregado com 2 pontos de atenção');
  });

  it('arquivo recusado sem cadastro: faltando, "Incompatível"', () => {
    const l = linhaCadastro(estado({ info: null, recusado: true }));
    assert.equal(l.estado, 'faltando');
    assert.equal(l.situacao, 'Incompatível');
  });

  it('quatro itens, o cadastro por último', () => {
    const tipos = linhasArquivos(estado({ info: null, recusado: false })).map(
      (l) => l.tipo,
    );
    assert.deepEqual(tipos, ['st', 'tipi', 'combustiveis', 'cadastro']);
  });
});

describe('detalhe: quem usa cada arquivo', () => {
  it('ST e TIPI: a ferramenta; combustíveis: nos lubrificantes; cadastro: coluna e XML de importação', () => {
    assert.deepEqual(USADO_POR, {
      st: ['ST, MVA e CFOP'],
      tipi: ['ST, MVA e CFOP'],
      combustiveis: ['ST, MVA e CFOP nos lubrificantes'],
      cadastro: ['Coluna Código da casa', 'XML de importação'],
    });
  });
});
