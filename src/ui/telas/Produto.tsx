import { useMemo, useState } from 'react';
import { PERFIL_VAZIO, fimDaOferta, melhorPreco } from '../../core/precos';
import { similaresMaisBaratos } from '../../core/produtos';
import { precosPorMercado } from '../../core/resumo';
import { formatarKm } from '../../core/locais';
import { formatarPorMedida, formatarReais, formatarTamanho } from '../../core/texto';
import type { Perfil, ProgramaId } from '../../core/tipos';
import { MAPA_ENCARTES, PROGRAMAS, nomeMercado } from '../../dados';
import { FotoProduto, LinhaProduto, Topo, dataCurta } from '../componentes';
import { useApp } from '../contexto';
import { Quantidade } from '../Comparativo';
import { Icone } from '../Icone';
import { Ilustracao } from '../Ilustracao';
import { POR_ID, candidatas, necessidadeDoNome, rotuloDaBusca } from '../../core/necessidades';

/** Todos os apps, clubes e cartões: a aba "Com app" mostra o preço de cada mercado com o programa dele. */
const TODOS_PROGRAMAS: Perfil = { programas: Object.keys(PROGRAMAS) as ProgramaId[] };

export function Produto({ id }: { id: string }) {
  const { produtos, perfil, ofertas, lista, adicionar, mudarQuantidade, lojaPerto, modoProduto, alternarPrograma, avisar, abrirComparacao, fecharProduto } = useApp();
  const produto = produtos.get(id);
  const temApps = perfil.programas.length > 0;
  // Abre em "Com app" se a pessoa tocou no preço com app, ou se ela já marcou algum app no Perfil.
  const [modo, setModo] = useState<'todos' | 'app'>(modoProduto ?? (temApps ? 'app' : 'todos'));
  const perfilUsado = modo === 'app' ? TODOS_PROGRAMAS : PERFIL_VAZIO;

  // Mesma conta da linha do produto (core/resumo): um preço por mercado, do mais barato ao mais caro.
  const linhas = useMemo(() => (produto ? precosPorMercado(produto, perfilUsado) : []), [produto, perfilUsado]);

  const similares = useMemo(
    () => (produto ? similaresMaisBaratos(produto, produtos.values(), perfilUsado) : []),
    [produto, produtos, perfilUsado],
  );

  // Ofertas que só valem com clube/app que o perfil (ou o modo "para todos") não tem.
  const soComPrograma = useMemo(() => {
    if (!produto) return [];
    const comPreco = new Set(linhas.map((l) => l.oferta.mercado));
    return produto.ofertas.filter((o) => !comPreco.has(o.mercado) && !melhorPreco(o, perfilUsado));
  }, [produto, linhas, perfilUsado]);

  const mercadosSemOferta = useMemo(() => {
    const ativos = new Set(ofertas.map((o) => o.mercado));
    for (const l of linhas) ativos.delete(l.oferta.mercado);
    for (const o of soComPrograma) ativos.delete(o.mercado);
    return [...ativos].map(nomeMercado);
  }, [ofertas, linhas, soComPrograma]);

  // O mesmo tipo e tamanho, em qualquer marca ("Café 500 g").
  const necessidade = useMemo(() => {
    const nec = produto ? necessidadeDoNome(produto.nome) : undefined;
    if (!nec || !produto) return null;
    const tams = POR_ID.get(nec)!.tamanhos;
    const b = (tams.length ? tams.map((x) => ({ nec, tam: x.alvo })) : [{ nec }]).find((x) => candidatas(x, produto.ofertas).length > 0);
    return b ?? null;
  }, [produto]);

  if (!produto) {
    return (
      <>
        <Topo titulo="Comparar preços" voltar />
        <div className="vazio">
          <p>Esta oferta não está mais valendo.</p>
        </div>
      </>
    );
  }

  const naLista = lista.find((i) => i.produto === id);
  const menor = linhas[0]?.preco.valor;

  return (
    <>
      <Topo titulo="Produto do encarte" voltar />

      <section className="linha" style={{ gap: 14 }}>
        <span className="miniatura" style={{ width: 96, height: 96, borderRadius: 18 }}>
          <FotoProduto src={produto.imagem} categoria={produto.categoria} nome={produto.nome} tamanhoIcone={56} />
        </span>
        <div className="cresce" style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <h2 className="titulo-tela" style={{ fontSize: 21, lineHeight: 1.2, color: 'var(--marinho)' }}>{produto.nome}</h2>
          <p className="subtitulo">
            {[produto.marca, formatarTamanho(produto.tamanho, produto.porKg), produto.categoria].filter(Boolean).join(' · ')}
          </p>
        </div>
      </section>

      <div>
        <div className="segmentado" role="group" aria-label="Qual preço mostrar">
          <button aria-pressed={modo === 'todos'} onClick={() => setModo('todos')}>Sem app</button>
          <button aria-pressed={modo === 'app'} onClick={() => setModo('app')}>Com app</button>
        </div>
        <p className="apoio" style={{ marginTop: 8 }}>
          {modo === 'todos'
            ? 'O que qualquer pessoa paga no caixa, sem app, clube nem cartão.'
            : 'Preço usando o app, clube ou cartão de cada mercado. Toque em “Tenho esse app” para a sua lista usar esse preço.'}
        </p>
      </div>

      <section className="secao">
        {linhas.map(({ oferta, preco, outras }) => {
          const melhor = preco.valor === menor && linhas.length > 1;
          // Os outros preços da mesma oferta (sem app e cada nível de app/cartão), para ver tudo num lugar só.
          const extras = oferta.precos.filter((p) => p !== preco && Math.abs(p.valor - preco.valor) > 0.001).sort((a, b) => b.valor - a.valor);
          const enc = MAPA_ENCARTES.get(oferta.encarte);
          return (
            <article
              key={oferta.id}
              className="cartao"
              style={{ display: 'flex', flexDirection: 'column', gap: 6, border: melhor ? '2px solid var(--bom)' : undefined }}
            >
              <div className="linha">
                <span className="cresce" style={{ fontSize: 16, fontWeight: 700 }}>{nomeMercado(oferta.mercado)}</span>
                {melhor && <span className="chip melhor">Mais barato</span>}
              </div>
              {oferta.precoDe && <span className="preco-de">de {formatarReais(oferta.precoDe)}</span>}
              <div className="linha" style={{ alignItems: 'baseline' }}>
                <span className="numero" style={{ fontSize: 28 }}>{formatarReais(preco.valor)}</span>
                <span className="apoio" style={{ fontSize: 14 }}>{formatarPorMedida(preco.valor, oferta.tamanho)}</span>
              </div>
              {oferta.duvida && (
                <span className="aviso" style={{ padding: '6px 10px', fontSize: 13 }}>
                  <strong>Preço a confirmar:</strong> {oferta.duvida}.
                </span>
              )}
              {preco.exige.length > 0 && (
                <div className="linha" style={{ flexWrap: 'wrap', gap: 6 }}>
                  <span className="chip com-app" style={{ whiteSpace: "normal" }}>com {preco.exige.map((x) => PROGRAMAS[x].nome).join(' + ')}</span>
                  {preco.exige.every((x) => perfil.programas.includes(x)) ? (
                    <span className="chip comparar">✓ você tem</span>
                  ) : (
                    <button
                      className="filtro"
                      style={{ height: 30, fontSize: 13 }}
                      onClick={() => {
                        for (const x of preco.exige) if (!perfil.programas.includes(x)) alternarPrograma(x);
                        avisar('Anotado: sua lista vai usar o preço com esse app');
                      }}
                    >
                      Tenho esse app
                    </button>
                  )}
                </div>
              )}
              {preco.condicao && preco.exige.length === 0 && <span className="chip com-app" style={{ alignSelf: 'flex-start' }}>{preco.condicao}</span>}
              {extras.length > 0 && (
                <div className="escada-precos">
                  {extras.map((p, i) =>
                    p.exige.length === 0 ? (
                      <span key={i}>Sem app: <strong>{formatarReais(p.valor)}</strong></span>
                    ) : (
                      <button key={i} className="preco-app" style={{ alignSelf: 'flex-start', cursor: 'pointer', whiteSpace: 'normal', textAlign: 'left' }} onClick={() => setModo('app')}>
                        <span><strong>{formatarReais(p.valor)}</strong> com {p.exige.map((x) => PROGRAMAS[x].nome).join(' + ')}</span>
                      </button>
                    ),
                  )}
                </div>
              )}
              <span className="apoio">
                {enc?.titulo} · até {dataCurta(fimDaOferta(oferta, MAPA_ENCARTES))}
                {enc && enc.lojas.length > 0 ? ` · ${enc.lojas.length} lojas` : ''}
              </span>
              {(() => {
                const perto = lojaPerto(oferta.encarte);
                return perto ? (
                  <span className="linha" style={{ gap: 6, color: 'var(--marinho)', fontSize: 13, fontWeight: 600 }}>
                    <Icone nome="local" tamanho={16} /> Loja {perto.loja.nome} · {formatarKm(perto.km, perto.loja.aproximada)}
                  </span>
                ) : null;
              })()}
              {oferta.limite && <span className="apoio">{oferta.limite}</span>}
              {outras.length > 0 && (
                <div className="escada-precos">
                  <span className="apoio">Em outros encartes deste mercado:</span>
                  {outras.map((x) => (
                    <span key={x.oferta.id} style={{ fontSize: 14 }}>
                      <strong>{formatarReais(x.preco.valor)}</strong>
                      {x.preco.exige.length > 0 ? ` com ${x.preco.exige.map((e) => PROGRAMAS[e].nome).join(' + ')}` : ''} ·{' '}
                      {MAPA_ENCARTES.get(x.oferta.encarte)?.titulo} · até {dataCurta(fimDaOferta(x.oferta, MAPA_ENCARTES))}
                    </span>
                  ))}
                </div>
              )}
              <span className="apoio" style={{ fontSize: 12 }}>No encarte: “{oferta.original}”</span>
            </article>
          );
        })}
        {soComPrograma.map((o) => {
          const p = o.precos[0];
          return (
            <article key={o.id} className="cartao" style={{ display: 'flex', flexDirection: 'column', gap: 6, opacity: 0.85 }}>
              <span style={{ fontSize: 16, fontWeight: 700 }}>{nomeMercado(o.mercado)}</span>
              <span className="numero" style={{ fontSize: 24 }}>{formatarReais(p.valor)}</span>
              <span className="chip com-app" style={{ alignSelf: 'flex-start' }}>
                só para quem tem {p.exige.map((x) => PROGRAMAS[x].nome).join(' + ')}
              </span>
              {p.condicao && <span className="apoio">{p.condicao}</span>}
              <span className="apoio" style={{ fontSize: 12 }}>O encarte não mostra o preço para quem não tem.</span>
            </article>
          );
        })}
        {mercadosSemOferta.length > 0 && (
          <p className="apoio">Não está no encarte de: {mercadosSemOferta.join(', ')}.</p>
        )}
      </section>

      {necessidade && (
        <button className="cartao linha" onClick={() => abrirComparacao(necessidade)}>
          <Ilustracao nec={necessidade.nec} tamanho={44} />
          <span className="cresce">
            <strong>Comparar com outras marcas</strong>
            <span className="apoio" style={{ display: 'block' }}>{rotuloDaBusca(necessidade)} em todos os mercados</span>
          </span>
          <Icone nome="seta" />
        </button>
      )}

      {similares.length > 0 && (
        <section className="secao">
          <h2>Parecido e mais barato</h2>
          {similares.map((p) => (
            <LinhaProduto key={p.id} produto={p} />
          ))}
        </section>
      )}

      <p className="apoio" style={{ fontSize: 12 }}>
        Preços tirados dos encartes oficiais. Valem enquanto durarem os estoques; confira na loja. Dados ainda não revisados.
      </p>

      <div className="barra-acao">
        {naLista ? (
          <>
            <Quantidade rotulo={produto.nome} valor={naLista.quantidade} porQuilo={false} mudar={(d) => mudarQuantidade(id, d)} />
            <button className="botao primario cresce" onClick={fecharProduto}>
              <Icone nome="check" tamanho={20} /> Pronto
            </button>
          </>
        ) : (
          <button className="botao primario bloco" onClick={() => adicionar(produto)}>
            Adicionar só este produto
          </button>
        )}
      </div>
    </>
  );
}
