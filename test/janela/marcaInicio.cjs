// Casos do test:janela para a marca grande da tela inicial: sem documento
// aberto, a logo e o nome ficam grandes dentro do cabeçalho preto (barra de
// título mais faixa) e a barra de título fica sem logo e sem texto; com
// documento aberto, a barra de título de sempre; o Início traz a marca
// grande de volta, sem quadro intermediário e sem mexer no que fica abaixo
// do cabeçalho; na largura mínima (680), a 100% e a 125%, nada fica por
// cima do botão de perfil. NF-e inventada (fixtures). Com
// PS_JANELA_CAPTURAS, capturas em 680, 1024, 1366 e 1920, a 100% e a 125%,
// numa subpasta com o nome de PS_JANELA_MARCA_ROTULO (padrão: depois).
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const FIXTURES = path.join(__dirname, 'fixtures');
const LARGURAS = [680, 1024, 1366, 1920];
const ESCALAS = [1, 1.25];
const DOIS_QUADROS = `new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(true))))`;

/** Medidas da marca, da barra de título, da faixa e do botão de perfil. */
const MEDIR = `(() => {
  const r = (e) => {
    if (!e) return null;
    const c = e.getBoundingClientRect();
    return { esq: c.left, dir: c.right, topo: c.top, baixo: c.bottom, larg: c.width, alt: c.height };
  };
  const vista = (e) => !!e && e.checkVisibility({ visibilityProperty: true });
  const marca = document.getElementById('marca-inicio');
  const logo = marca.querySelector('.marca-inicio__logo');
  const nome = marca.querySelector('.marca-inicio__nome');
  const linhaFrase = marca.querySelector('.marca-inicio__linha-frase');
  const frase = marca.querySelector('.marca-inicio__frase');
  const titulo = document.getElementById('titulo-janela');
  const st = getComputedStyle(titulo);
  const sm = getComputedStyle(marca);
  const sn = getComputedStyle(nome);
  const sf = getComputedStyle(frase);
  const pilula = document.querySelector('#inicio-perfil .perfil-rapido__botao');
  const faixa = document.querySelector('.inicio__faixa');
  const barra = document.getElementById('barra');
  const meio = r(marca);
  const noMeio = meio && meio.larg > 0
    ? document.elementFromPoint(meio.esq + meio.larg / 2, meio.topo + meio.alt / 2)
    : null;
  return {
    largura: document.documentElement.clientWidth,
    marcaVista: vista(marca),
    marca: meio,
    logo: r(logo),
    nome: r(nome),
    nomeCortado: nome.scrollWidth > nome.clientWidth,
    nomeTexto: nome.textContent,
    nomeFonte: { tamanho: sn.fontSize, peso: sn.fontWeight, cor: sn.color },
    fraseVista:
      frase.getBoundingClientRect().top < linhaFrase.getBoundingClientRect().bottom - 1,
    frase: r(frase),
    fraseFonte: { tamanho: sf.fontSize, cor: sf.color },
    fraseTexto: frase.textContent,
    marcaClicavel: sm.pointerEvents !== 'none',
    marcaRegiao: sm.getPropertyValue('app-region') || sm.getPropertyValue('-webkit-app-region'),
    cliqueNoMeioNaMarca: !!noMeio && marca.contains(noMeio),
    titulo: r(titulo),
    tituloArrasta: st.getPropertyValue('app-region') || st.getPropertyValue('-webkit-app-region'),
    tituloLogoVisto: vista(titulo.querySelector('.titulo-janela__logo')),
    tituloLogo: r(titulo.querySelector('.titulo-janela__logo')),
    tituloTextosVisto: vista(document.getElementById('titulo-janela-textos')),
    tituloTexto: [...document.querySelectorAll('#titulo-janela-textos > :not(.titulo-janela__sep)')].map((e) => e.textContent),
    pilula: r(pilula),
    faixa: faixa && !faixa.closest('[hidden]') ? r(faixa) : null,
    barra: barra.hidden ? null : r(barra),
    alturaBarra: getComputedStyle(document.documentElement).getPropertyValue('--altura-barra').trim(),
    perfil: document.getElementById('perfil-nome').textContent,
  };
})()`;

/**
 * @param {object} c contexto de executar.cjs: notas, caso, avaliar,
 *   aguardar, confere, espera, janela (função), visivel, abrirNota, inicio.
 */
async function casosMarcaInicio(c) {
  const { notas, caso, avaliar, aguardar, confere, espera, visivel } = c;
  const janela = () => c.janela();
  const quadros = () => avaliar(DOIS_QUADROS);
  const medir = () => avaliar(MEDIR);
  const perto = (a, b, tol = 1) => Math.abs(a - b) <= tol;

  function copia(nome) {
    const alvo = path.join(notas, nome);
    fs.copyFileSync(path.join(FIXTURES, nome), alvo);
    return alvo;
  }
  const nota = () => copia('t15-frete-cif.xml');

  /** Largura da janela e escala da página (1,25: a de 125% sobre a mesma janela). */
  async function tamanho(largura, escala, altura) {
    const w = janela();
    w.webContents.setZoomFactor(escala);
    w.setContentSize(largura, altura);
    await espera(250);
    await quadros();
  }

  async function comTamanhos(fn) {
    const w = janela();
    const [largura, altura] = w.getContentSize();
    const escala = w.webContents.getZoomFactor();
    try {
      await fn();
    } finally {
      w.webContents.setZoomFactor(escala);
      w.setContentSize(largura, altura);
      await espera(250);
    }
  }

  /** Confere a marca grande e a barra de título vazia na tela inicial. */
  function conferirInicio(m, onde) {
    confere(m.marcaVista, `${onde}: a marca grande não aparece`);
    confere(
      !m.tituloLogoVisto && !m.tituloTextosVisto,
      `${onde}: a barra de título mostra logo ${m.tituloLogoVisto} e texto ${m.tituloTextosVisto}`,
    );
    confere(
      m.tituloArrasta === 'drag',
      `${onde}: barra de título sem arrastar (${m.tituloArrasta})`,
    );
    confere(
      !m.marcaClicavel && m.marcaRegiao !== 'no-drag' && !m.cliqueNoMeioNaMarca,
      `${onde}: a marca recebe clique ou tira a área de arrastar (${m.marcaRegiao})`,
    );
  }

  await caso(
    'Marca na tela inicial: logo de 44, nome de 20 e a frase no cabeçalho preto; barra de título sem logo e sem texto',
    async () => {
      const m = await medir();
      conferirInicio(m, 'tela inicial');
      confere(
        perto(m.logo.larg, 44) && perto(m.logo.alt, 44),
        `logo da marca: ${m.logo.larg} x ${m.logo.alt}`,
      );
      confere(perto(m.logo.esq, 36), `logo a ${m.logo.esq} px da esquerda`);
      // Cabeçalho inteiro: barra de título (36) mais faixa (72), sem a linha.
      const cabecalho = m.titulo.alt + 72;
      confere(cabecalho === 108, `cabeçalho de ${cabecalho} px`);
      confere(
        perto(m.logo.topo + m.logo.alt / 2, cabecalho / 2),
        `centro da logo em ${m.logo.topo + m.logo.alt / 2}`,
      );
      const textos = (m.nome.topo + m.frase.baixo) / 2;
      confere(
        perto(textos, cabecalho / 2, 2),
        `centro do nome e da frase em ${textos}`,
      );
      confere(
        m.nomeTexto === 'PS Reader' &&
          m.nomeFonte.tamanho === '20px' &&
          m.nomeFonte.peso === '700' &&
          m.nomeFonte.cor === 'rgb(255, 255, 255)',
        `nome: ${m.nomeTexto} ${JSON.stringify(m.nomeFonte)}`,
      );
      confere(
        m.fraseVista &&
          m.fraseTexto === 'Conferência de notas fiscais' &&
          m.fraseFonte.tamanho === '12px' &&
          m.fraseFonte.cor === 'rgb(189, 189, 189)' &&
          m.frase.topo >= m.nome.baixo - 1,
        `frase: ${m.fraseTexto} ${JSON.stringify(m.fraseFonte)}`,
      );
      // A faixa e o botão de perfil continuam onde estavam.
      confere(
        m.faixa && m.faixa.topo === 36 && m.faixa.alt === 76,
        `faixa: ${JSON.stringify(m.faixa)}`,
      );
      confere(
        perto((m.pilula.topo + m.pilula.baixo) / 2, 36 + 36),
        `botão de perfil centrado em ${(m.pilula.topo + m.pilula.baixo) / 2}`,
      );
      confere(
        m.marca.dir <= m.pilula.esq,
        `a marca encosta no perfil: ${m.marca.dir} > ${m.pilula.esq}`,
      );
      // O botão de perfil continua respondendo (a marca não o cobre).
      const noPerfil = await avaliar(`(() => {
        const b = document.querySelector('#inicio-perfil .perfil-rapido__botao');
        const c = b.getBoundingClientRect();
        return b.contains(document.elementFromPoint(c.left + c.width / 2, c.top + c.height / 2));
      })()`);
      confere(noPerfil, 'o botão de perfil ficou coberto');
    },
  );

  await caso(
    'Marca na tela inicial: com documento aberto, a barra de título de hoje; o Início traz a marca grande de volta sem piscar',
    async () => {
      const antes = await medir();
      // Registra o estado em cada troca do #vazio (no mesmo quadro).
      await avaliar(`(() => {
        window.__trocasMarca = [];
        const v = document.getElementById('vazio');
        const vista = (e) => e.checkVisibility({ visibilityProperty: true });
        window.__observadorMarca = new MutationObserver(() => {
          const t = document.getElementById('titulo-janela');
          window.__trocasMarca.push({
            vazio: !v.hidden,
            barra: !document.getElementById('barra').hidden,
            logoTitulo: vista(t.querySelector('.titulo-janela__logo')),
            textoTitulo: vista(document.getElementById('titulo-janela-textos')),
            marca: vista(document.getElementById('marca-inicio')),
          });
        });
        window.__observadorMarca.observe(v, { attributes: true, attributeFilter: ['hidden'] });
        return true;
      })()`);
      await c.abrirNota(nota());
      await quadros();
      const aberto = await medir();
      confere(
        !aberto.marcaVista,
        'a marca grande ficou com o documento aberto',
      );
      confere(
        aberto.tituloLogoVisto &&
          aberto.tituloTextosVisto &&
          perto(aberto.tituloLogo.larg, 20),
        `barra de título com documento: logo ${JSON.stringify(aberto.tituloLogo)}`,
      );
      confere(
        aberto.tituloTexto[0] === 'Fornecedor Inventado de Teste' ||
          aberto.tituloTexto.length >= 2,
        `texto da barra de título: ${aberto.tituloTexto.join(' | ')}`,
      );
      // O conteúdo começa na mesma altura nos dois estados.
      confere(
        aberto.barra && perto(aberto.barra.baixo, antes.faixa.baixo, 0.5),
        `pé do cabeçalho: ${antes.faixa.baixo} na tela inicial e ${aberto.barra && aberto.barra.baixo} no documento`,
      );
      confere(
        aberto.alturaBarra === antes.alturaBarra,
        `--altura-barra: ${antes.alturaBarra} e ${aberto.alturaBarra}`,
      );
      // Início: na mesma tarefa do clique a marca grande volta e a barra de
      // título esvazia (nenhum quadro com as duas ou com nenhuma).
      const naHora = await avaliar(`(() => {
        document.getElementById('btn-inicio').click();
        const vista = (e) => e.checkVisibility({ visibilityProperty: true });
        const t = document.getElementById('titulo-janela');
        return {
          vazio: !document.getElementById('vazio').hidden,
          marca: vista(document.getElementById('marca-inicio')),
          logoTitulo: vista(t.querySelector('.titulo-janela__logo')),
          textoTitulo: vista(document.getElementById('titulo-janela-textos')),
        };
      })()`);
      await aguardar(visivel('vazio'));
      await espera(300);
      const trocas = await avaliar(`(() => {
        window.__observadorMarca.disconnect();
        return window.__trocasMarca;
      })()`);
      if (naHora.vazio)
        confere(
          naHora.marca && !naHora.logoTitulo && !naHora.textoTitulo,
          `logo da volta ao Início: ${JSON.stringify(naHora)}`,
        );
      confere(trocas.length >= 2, `trocas vistas: ${JSON.stringify(trocas)}`);
      for (const t of trocas)
        confere(
          t.vazio
            ? t.marca && !t.logoTitulo && !t.textoTitulo && !t.barra
            : !t.marca && t.logoTitulo && t.textoTitulo,
          `estado misturado numa troca: ${JSON.stringify(t)}`,
        );
      const depois = await medir();
      conferirInicio(depois, 'de volta ao Início');
      confere(
        depois.faixa.baixo === antes.faixa.baixo &&
          depois.logo.esq === antes.logo.esq &&
          depois.logo.topo === antes.logo.topo,
        `a marca voltou em outro lugar: ${JSON.stringify(depois.logo)}`,
      );
    },
  );

  await caso(
    'Marca na tela inicial: nada sobreposto em 680, 1024, 1366 e 1920, a 100% e a 125%',
    async () => {
      await comTamanhos(async () => {
        const [, altura] = janela().getContentSize();
        const vistos = [];
        for (const escala of ESCALAS)
          for (const largura of LARGURAS) {
            await tamanho(largura, escala, altura);
            const m = await medir();
            const onde = `${largura} a ${escala * 100}%`;
            conferirInicio(m, onde);
            confere(
              m.marca.dir <= m.pilula.esq &&
                m.nome.dir <= m.pilula.esq &&
                (!m.fraseVista || m.frase.dir <= m.pilula.esq),
              `${onde}: a marca chega no perfil (${JSON.stringify({ marca: m.marca, pilula: m.pilula })})`,
            );
            confere(
              m.pilula.dir <= m.largura,
              `${onde}: o perfil saiu da janela`,
            );
            // A frase some antes de o nome encurtar.
            confere(
              !m.nomeCortado || !m.fraseVista,
              `${onde}: nome encurtado com a frase à mostra`,
            );
            vistos.push(
              `${onde}: frase ${m.fraseVista ? 'à mostra' : 'escondida'}, nome ${m.nomeCortado ? 'com reticências' : 'inteiro'}`,
            );
          }
        console.log(`  marca: ${vistos.join('; ')}`);
        // Mais apertado que qualquer janela de verdade (680 com a página
        // ampliada): primeiro some a frase, depois o nome ganha reticências,
        // e a marca nunca chega no perfil.
        const apertos = [];
        for (const escala of [1.8, 2.4]) {
          await tamanho(680, escala, altura);
          const m = await medir();
          confere(
            m.marca.dir <= m.pilula.esq && m.nome.dir <= m.pilula.esq,
            `680 a ${escala * 100}%: a marca chega no perfil`,
          );
          apertos.push(m);
        }
        confere(
          !apertos[0].fraseVista && !apertos[0].nomeCortado,
          `680 a 180%: ${JSON.stringify({ frase: apertos[0].fraseVista, nomeCortado: apertos[0].nomeCortado })}`,
        );
        confere(
          !apertos[1].fraseVista && apertos[1].nomeCortado,
          `680 a 240%: ${JSON.stringify({ frase: apertos[1].fraseVista, nomeCortado: apertos[1].nomeCortado })}`,
        );
      });
    },
  );

  await caso(
    'Marca na tela inicial: onde a frase some e o nome encurta (perfil de teste)',
    async () => {
      // Medidas na própria página: a largura da área útil da faixa em que a
      // frase deixa de caber e a em que o nome deixa de caber. A largura da
      // janela para cada uma vale a 100%; a 125%, multiplique por 1,25.
      const limites = await avaliar(`(() => {
        const f = document.querySelector('.inicio__faixa');
        const s = getComputedStyle(f);
        const marca = document.getElementById('marca-inicio');
        const sm = getComputedStyle(marca);
        const logo = marca.querySelector('.marca-inicio__logo').getBoundingClientRect().width;
        const espaco = parseFloat(sm.columnGap) || 0;
        const gapFaixa = parseFloat(s.columnGap) || 0;
        const pilula = document.getElementById('inicio-perfil').getBoundingClientRect().width;
        const medirTexto = (el) => {
          const c = el.cloneNode(true);
          c.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;overflow:visible;width:auto;max-width:none';
          document.body.append(c);
          const l = c.getBoundingClientRect().width;
          c.remove();
          return l;
        };
        const nome = medirTexto(marca.querySelector('.marca-inicio__nome'));
        const frase = medirTexto(marca.querySelector('.marca-inicio__frase'));
        const fixo = parseFloat(s.paddingLeft) + parseFloat(s.paddingRight) + logo + espaco + gapFaixa + pilula;
        // Perfil com o nome mais comprido que o botão mostra (max-width do nome).
        const nomePerfil = document.querySelector('#inicio-perfil .perfil-rapido__nome');
        const folga = Math.max(0, parseFloat(getComputedStyle(nomePerfil).maxWidth) - nomePerfil.getBoundingClientRect().width);
        return {
          fraseSomeMax: Math.ceil(fixo + folga + Math.max(nome, frase)),
          nomeEncurtaMax: Math.ceil(fixo + folga + nome),
          perfil: document.getElementById('perfil-nome').textContent,
          pilula: Math.ceil(pilula),
          nome: Math.ceil(nome),
          frase: Math.ceil(frase),
          fraseSome: Math.ceil(fixo + Math.max(nome, frase)),
          nomeEncurta: Math.ceil(fixo + nome),
        };
      })()`);
      console.log(
        `  marca: perfil "${limites.perfil}" (botão de ${limites.pilula} px); nome ${limites.nome} px, frase ${limites.frase} px; ` +
          `a frase some abaixo de ${limites.fraseSome} px de largura útil (janela de ${limites.fraseSome} a 100%, ${Math.ceil(limites.fraseSome * 1.25)} a 125%); ` +
          `o nome encurta abaixo de ${limites.nomeEncurta} px (janela de ${limites.nomeEncurta} a 100%, ${Math.ceil(limites.nomeEncurta * 1.25)} a 125%); ` +
          `com o nome de perfil mais comprido que o botão mostra: frase abaixo de ${limites.fraseSomeMax} px (${Math.ceil(limites.fraseSomeMax * 1.25)} a 125%), nome abaixo de ${limites.nomeEncurtaMax} px (${Math.ceil(limites.nomeEncurtaMax * 1.25)} a 125%)`,
      );
      confere(
        limites.fraseSome > limites.nomeEncurta,
        `a frase não some antes do nome: ${JSON.stringify(limites)}`,
      );
    },
  );

  await caso(
    'Marca na tela inicial: capturas em 680, 1024, 1366 e 1920, a 100% e a 125%, sem e com documento',
    async () => {
      const raiz = process.env.PS_JANELA_CAPTURAS;
      if (!raiz) return;
      const pasta = path.join(
        raiz,
        process.env.PS_JANELA_MARCA_ROTULO || 'depois',
      );
      fs.mkdirSync(pasta, { recursive: true });
      const gravar = async (nome) => {
        await quadros();
        janela().webContents.invalidate();
        await espera(300);
        const img = await janela().webContents.capturePage(undefined, {
          stayHidden: true,
        });
        fs.writeFileSync(path.join(pasta, `${nome}.png`), img.toPNG());
      };
      await comTamanhos(async () => {
        const altura = 768;
        for (const escala of ESCALAS)
          for (const largura of LARGURAS) {
            await tamanho(largura, escala, altura);
            await gravar(`inicio-${largura}-${escala * 100}`);
          }
        await c.abrirNota(nota());
        for (const escala of ESCALAS)
          for (const largura of LARGURAS) {
            await tamanho(largura, escala, altura);
            await gravar(`documento-${largura}-${escala * 100}`);
          }
      });
      await c.inicio();
    },
  );
}

module.exports = { casosMarcaInicio };
