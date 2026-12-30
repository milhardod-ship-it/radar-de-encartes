// A tela principal do app: um item, todos os mercados, do mais barato ao mais caro.
import { useMemo, useState } from 'react';
import { compararBusca, type OfertaComparada } from '../../core/comparar';
import { formatarKm } from '../../core/locais';
import { POR_ID, ehPorQuilo, formatarAlvo, marcasDoItem, rotuloDaBusca, tamanhoDaBusca, tamanhosEmOferta } from '../../core/necessidades';
import { fimDaOferta } from '../../core/precos';
import { formatarReais, formatarTamanho, normalizar } from '../../core/texto';
import { chaveDaBusca } from '../../core/textoLista';
import type { Busca, Oferta } from '../../core/tipos';
import { MAPA_ENCARTES, PROGRAMAS, TODAS_OFERTAS, nomeMercado } from '../../dados';
import { Quantidade, nomeETamanho } from '../Comparativo';
import { FotoProduto, Topo, dataCurta } from '../componentes';
import { useApp } from '../contexto';
import { Icone } from '../Icone';
import { Ilustracao } from '../Ilustracao';

/** "Arroz Camil", sem repetir a marca quando ela já está no nome. */
export function nomeComMarca(o: Oferta): string {
  return !o.marca || normalizar(o.nome).includes(normalizar(o.marca)) ? o.nome : `${o.nome} ${o.marca}`;
}

export function Comparar({ inicial }: { inicial: Busca }) {
  const { ofertas, perfil, lista, adicionarItens, mudarBusca, mudarQuantidade, marcasLembradas, abrirProduto, lojaPerto, redesSemEncarte, avisar, fecharProduto } = useApp();
  // Se o item já está na compra, a tela edita o item; senão, começa pela marca que a pessoa costuma escolher.
  const [busca, setBusca] = useState<Busca>(() => {
    const daLista = lista.find((i) => i.produto === chaveDaBusca(inicial))?.busca;
    return daLista ?? { ...inicial, marcas: inicial.marcas ?? marcasLembradas(inicial.nec) };
  });
  const [aberto, setAberto] = useState<string | null>(null);
  const [todasMarcas, setTodasMarcas] = useState(false);
  const [qtd, setQtd] = useState(1);

  const chave = chaveDaBusca(busca);
  const naLista = lista.find((i) => i.produto === chave);
  const nec = busca.nec ? POR_ID.get(busca.nec) : undefined;
  const porQuilo = ehPorQuilo(busca);
  const presas = busca.marcas ?? [];
  const { nome, tamanho } = nomeETamanho(busca);

  const linhas = useMemo(() => compararBusca(busca, ofertas, perfil), [busca, ofertas, perfil]);
  const semMarca = useMemo(() => compararBusca({ ...busca, marcas: [] }, ofertas, perfil), [busca, ofertas, perfil]);
  const tamanhos = useMemo(() => {
    const comOferta = tamanhosEmOferta({ ...busca, marcas: [] }, ofertas);
    return (nec?.tamanhos ?? []).map((t) => t.alvo).filter((t) => comOferta.includes(t) || t === tamanhoDaBusca(busca)?.alvo);
  }, [busca, ofertas, nec]);

  const marcas = useMemo(() => {
    const menor = new Map<string, number>();
    for (const l of semMarca)
      for (const o of [l.melhor, ...l.outras])
        if (o.oferta.marca && o.valor < (menor.get(o.oferta.marca) ?? Infinity)) menor.set(o.oferta.marca, o.valor);
    const r: { m: string; valor: number | null }[] = [...menor].sort((a, b) => a[1] - b[1]).map(([m, valor]) => ({ m, valor }));
    const vistas = new Set(r.map((x) => normalizar(x.m)));
    for (const m of [...presas, ...marcasDoItem({ ...busca, marcas: [] }, TODAS_OFERTAS)])
      if (!vistas.has(normalizar(m))) {
        vistas.add(normalizar(m));
        r.push({ m, valor: null });
      }
    return r;
  }, [semMarca, busca]); // eslint-disable-line react-hooks/exhaustive-deps
  const comPreco = marcas.filter((x) => x.valor !== null || presas.includes(x.m));
  const marcasVisiveis = todasMarcas ? marcas : comPreco.filter((x, i) => i < 8 || presas.includes(x.m));

  function mudar(m: Partial<Busca>) {
    if (naLista) mudarBusca(chave, m);
    setBusca({ ...busca, ...m });
    setAberto(null);
  }
  const alternarMarca = (m: string) => mudar({ marcas: presas.includes(m) ? presas.filter((x) => x !== m) : [...presas, m] });

  const melhor = linhas[0];
  const maior = linhas[linhas.length - 1]?.melhor.valor ?? 0;
  const semItem = [...new Set(ofertas.map((o) => o.mercado))].filter((m) => !linhas.some((l) => l.mercado === m));
  const aMaisPelaMarca = presas.length && melhor && semMarca[0] ? melhor.melhor.valor - semMarca[0].melhor.valor : 0;

  return (
    <>
      <Topo titulo="Comparar preços" voltar />

      <section className="capa-item">
        <span className="figura grande">
          <Ilustracao nec={busca.nec} categoria={nec?.categoria ?? melhor?.melhor.oferta.categoria} tamanho={84} />
        </span>
        <div>
          <h2>{nome}</h2>
          <p className="apoio">{[tamanho, presas.length ? `só ${presas.join(' ou ')}` : 'qualquer marca'].filter(Boolean).join(' · ')}</p>
          {melhor && (
            <p className="capa-preco">
              <strong className="numero">{formatarReais(melhor.melhor.valor)}</strong> no {nomeMercado(melhor.mercado)}
            </p>
          )}
        </div>
      </section>

      {tamanhos.length > 1 && (
        <div className="rolagem-h" role="group" aria-label="Tamanho">
          {tamanhos.map((t) => (
            <button key={t} className="filtro" aria-pressed={tamanhoDaBusca(busca)?.alvo === t} onClick={() => mudar({ tam: t })}>
              {formatarAlvo(t, nec!.medida)}
            </button>
          ))}
        </div>
      )}

      {marcas.length > 0 && (
        <section className="secao" style={{ gap: 8 }}>
          <div className="linha">
            <h3 className="cresce">Marca</h3>
            {marcas.length > marcasVisiveis.length && (
              <button className="link" onClick={() => setTodasMarcas(true)}>
                Ver todas
              </button>
            )}
          </div>
          <div className={todasMarcas ? 'opcoes' : 'rolagem-h'} role="group" aria-label="Marcas aceitas">
            <button className="filtro" aria-pressed={presas.length === 0} onClick={() => mudar({ marcas: [] })}>
              Qualquer uma
            </button>
            {marcasVisiveis.map(({ m, valor }) => (
              <button key={m} className={`filtro${valor === null ? ' sem-oferta' : ''}`} aria-pressed={presas.includes(m)} onClick={() => alternarMarca(m)}>
                {m} <small>{valor === null ? 'sem oferta' : formatarReais(valor)}</small>
              </button>
            ))}
          </div>
          {aMaisPelaMarca >= 0.5 && (
            <p className="apoio">
              Sua marca custa {formatarReais(aMaisPelaMarca)} a mais que a mais barata hoje ({semMarca[0].melhor.oferta.marca || 'sem marca'}).
            </p>
          )}
        </section>
      )}

      <section className="secao">
        <h3>{linhas.length > 1 ? `Do mais barato ao mais caro` : 'Onde tem em oferta'}</h3>
        {linhas.length === 0 && (
          <div className="vazio">
            <p>Nenhum mercado com {presas.length ? presas.join(' ou ') : rotuloDaBusca(busca)} em oferta hoje{presas.length ? ' neste tamanho' : ''}.</p>
            {semMarca.length > 0 && (
              <button className="botao" onClick={() => mudar({ marcas: [] })}>
                Ver outras marcas, a partir de {formatarReais(semMarca[0].melhor.valor)}
              </button>
            )}
          </div>
        )}
        <ol className="ranking">
          {linhas.map((l, i) => {
            const o = l.melhor.oferta;
            const perto = lojaPerto(o.encarte);
            const todas = [l.melhor, ...l.outras];
            const mostrar = aberto === l.mercado;
            const vence = linhas.length > 1 && l.melhor.valor === melhor.melhor.valor;
            return (
              <li key={l.mercado} className={vence ? 'vence' : ''}>
                <button className="ranking-corpo" aria-expanded={mostrar} onClick={() => setAberto(mostrar ? null : l.mercado)}>
                  <span className="cresce">
                    <span className="ranking-mercado">
                      {nomeMercado(l.mercado)}
                      {vence && <span className="chip melhor">{i === 0 ? 'Mais barato' : 'Mesmo preço'}</span>}
                    </span>
                    <span className="ranking-produto">{nomeComMarca(o)}</span>
                    <span className="apoio">
                      {porQuilo && !o.porKg ? `${formatarTamanho(o.tamanho)} por ${formatarReais(l.melhor.preco.valor)} · ` : ''}
                      até {dataCurta(fimDaOferta(o, MAPA_ENCARTES))}
                      {perto ? ` · ${formatarKm(perto.km, perto.loja.aproximada)}` : ''}
                    </span>
                    {l.melhor.preco.exige.length > 0 && <span className="etiqueta-app">com {l.melhor.preco.exige.map((x) => PROGRAMAS[x].nome).join(' + ')}</span>}
                    {l.comApp && (
                      <span className="valor-app dica-app">
                        {formatarReais(l.comApp.valor)} com {l.comApp.preco.exige.map((x) => PROGRAMAS[x].nome).join(' + ')}
                      </span>
                    )}
                    {o.duvida && <span className="valor-app dica-app">Preço a confirmar na loja</span>}
                  </span>
                  <span className="ranking-preco">
                    <strong className="numero">{formatarReais(l.melhor.valor)}</strong>
                    {!vence && i > 0 ? <span className="a-mais">+ {formatarReais(l.melhor.valor - melhor.melhor.valor)}</span> : porQuilo ? <span className="apoio">por kg</span> : null}
                  </span>
                  <span className="regua" aria-hidden="true">
                    <span style={{ width: `${Math.max(8, (l.melhor.valor / maior) * 100)}%` }} />
                  </span>
                  <span className="abrir">{mostrar ? 'Fechar' : todas.length > 1 ? `Ver as ${todas.length} opções no ${nomeMercado(l.mercado)}` : 'Ver detalhes da oferta'}</span>
                </button>
                {mostrar && (
                  <div className="opcoes-mercado">
                    {todas.slice(0, 12).map((x) => (
                      <OpcaoDoMercado key={x.oferta.id} x={x} porQuilo={porQuilo} abrir={() => abrirProduto(x.oferta.produto)} />
                    ))}
                    {todas.length > 12 && <p className="apoio">E mais {todas.length - 12}. Filtre por marca para achar a sua.</p>}
                  </div>
                )}
              </li>
            );
          })}
        </ol>
        {(semItem.length > 0 || redesSemEncarte.length > 0) && (
          <p className="apoio">
            {semItem.length > 0 && `Sem este item no encarte: ${semItem.map(nomeMercado).join(', ')}. `}
            {redesSemEncarte.length > 0 && `Sem encarte hoje: ${redesSemEncarte.map(nomeMercado).join(', ')}.`}
          </p>
        )}
      </section>

      <div className="barra-acao">
        {naLista ? (
          <>
            <Quantidade rotulo={nome} valor={naLista.quantidade} porQuilo={porQuilo} mudar={(d) => mudarQuantidade(chave, d)} />
            <button className="botao primario cresce" onClick={fecharProduto}>
              <Icone nome="check" tamanho={20} /> Pronto
            </button>
          </>
        ) : (
          <>
            <Quantidade rotulo={nome} valor={qtd} porQuilo={porQuilo} mudar={(d) => setQtd(Math.min(99, Math.max(porQuilo ? 0.5 : 1, qtd + d)))} />
            <button
              className="botao primario cresce"
              onClick={() => {
                adicionarItens([{ produto: chave, quantidade: qtd, busca: { ...busca, marcas: presas }, rotulo: rotuloDaBusca(busca) }]);
                avisar(`${rotuloDaBusca(busca)} na sua compra`);
                fecharProduto();
              }}
            >
              Adicionar {melhor ? formatarReais(melhor.melhor.valor * qtd) : ''}
            </button>
          </>
        )}
      </div>
    </>
  );
}

function OpcaoDoMercado({ x, porQuilo, abrir }: { x: OfertaComparada; porQuilo: boolean; abrir: () => void }) {
  const o = x.oferta;
  return (
    <button className="opcao-mercado" onClick={abrir}>
      <span className="miniatura">
        <FotoProduto src={o.imagem} categoria={o.categoria} nome={o.nome} tamanhoIcone={30} />
      </span>
      <span className="cresce">
        {nomeComMarca(o)}
        <span className="apoio" style={{ display: 'block' }}>
          {formatarTamanho(o.tamanho, o.porKg)}
          {x.preco.condicao && x.preco.exige.length === 0 ? ` · ${x.preco.condicao}` : ''}
        </span>
      </span>
      <strong className="numero">
        {formatarReais(x.valor)}
        {porQuilo && <small>/kg</small>}
      </strong>
    </button>
  );
}
