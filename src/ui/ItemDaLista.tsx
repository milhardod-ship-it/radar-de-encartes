// Um item da lista. Item genérico abre um painel para escolher marca e tamanho; produto exato abre a tela dele.
import { useMemo, useState } from 'react';
import type { Opcao } from '../core/lista';
import { POR_ID, candidatas, ehPorQuilo, formatarAlvo, marcasDoItem, tamanhoDaBusca, tamanhosEmOferta } from '../core/necessidades';
import { melhorPreco } from '../core/precos';
import { formatarReais, formatarTamanho, normalizar } from '../core/texto';
import type { Busca, Oferta } from '../core/tipos';
import { TODAS_OFERTAS, nomeMercado } from '../dados';
import { useApp, type ItemSalvo } from './contexto';
import { Icone } from './Icone';

/** Menor preço de um pedido hoje, em qualquer mercado (por unidade ou por quilo). */
function menorPreco(b: Busca, ofertas: ReturnType<typeof useApp>['ofertas'], perfil: ReturnType<typeof useApp>['perfil']) {
  let m: { valor: number; marca: string } | null = null;
  for (const { oferta, fator } of candidatas(b, ofertas)) {
    const p = melhorPreco(oferta, perfil);
    if (p && (!m || p.valor * fator < m.valor)) m = { valor: p.valor * fator, marca: oferta.marca };
  }
  return m;
}

/** "Arroz Camil", sem repetir a marca quando ela já está no nome. */
function nomeComMarca(o: Oferta): string {
  return !o.marca || normalizar(o.nome).includes(normalizar(o.marca)) ? o.nome : `${o.nome} ${o.marca}`;
}

export function ItemDaLista({ item, opcoes, escolhida }: { item: ItemSalvo; opcoes: Opcao[]; escolhida: Opcao | undefined }) {
  const { ofertas, perfil, produtos, abrirProduto, mudarQuantidade, remover, mudarBusca } = useApp();
  const [aberto, setAberto] = useState(false);
  const b = item.busca;
  const porQuilo = ehPorQuilo(b);
  const passo = porQuilo ? 0.5 : 1;
  const maisBarata = opcoes[0];
  const presa = b?.marcas ?? [];

  // Sem oferta do jeito pedido: o que dá para fazer hoje.
  const saidas = useMemo(() => {
    if (!b || opcoes.length > 0) return null;
    const outraMarca = presa.length ? menorPreco({ ...b, marcas: [] }, ofertas, perfil) : null;
    const tamanhos = outraMarca
      ? []
      : tamanhosEmOferta(b, ofertas).map((t) => ({ t, preco: menorPreco({ ...b, tam: t }, ofertas, perfil) })).filter((x) => x.preco);
    return { outraMarca, tamanhos };
  }, [b, opcoes.length, ofertas, perfil]); // eslint-disable-line react-hooks/exhaustive-deps

  const condicao = escolhida?.preco.condicao;
  const unidade = porQuilo ? '/kg' : item.quantidade > 1 ? ' cada' : '';

  return (
    <div className="cartao item-lista">
      <div className="linha" style={{ alignItems: 'flex-start' }}>
        <button
          className="cresce item-nome"
          aria-expanded={b ? aberto : undefined}
          onClick={() => (b ? setAberto(!aberto) : produtos.has(item.produto) && abrirProduto(item.produto))}
        >
          <strong>{item.rotulo}</strong>
          {escolhida ? (
            <>
              {b && (
                <span className="apoio">
                  {nomeComMarca(escolhida.oferta)}
                  {porQuilo && !escolhida.oferta.porKg ? ` (${formatarTamanho(escolhida.oferta.tamanho)})` : ''}
                </span>
              )}
              <span className="apoio">
                {formatarReais(escolhida.unitario)}
                {unidade}
                {escolhida.preco.exige.length ? ' · com app' : ''}
                {condicao && !escolhida.preco.exige.length && /\d/.test(condicao) ? ` · ${condicao}` : ''}
                {escolhida.oferta.duvida ? ' · preço a confirmar' : ''}
              </span>
              {maisBarata && escolhida.mercado !== maisBarata.mercado && maisBarata.unitario < escolhida.unitario && (
                <span className="apoio">
                  {nomeMercado(maisBarata.mercado)}: {formatarReais(maisBarata.unitario)}
                </span>
              )}
            </>
          ) : maisBarata ? (
            <span className="apoio">
              Fora deste plano. No {nomeMercado(maisBarata.mercado)}: {formatarReais(maisBarata.unitario)}
              {unidade}
            </span>
          ) : (
            <span className="apoio">Sem oferta{presa.length ? ` de ${presa.join(' ou ')}` : ''} nos encartes de hoje</span>
          )}
          {b && (
            <span className={`marca-escolhida${presa.length ? ' presa' : ''}`}>
              {presa.length ? `Só ${presa.join(' ou ')}` : 'Qualquer marca'} · {aberto ? 'fechar' : 'mudar'}
            </span>
          )}
        </button>
        {escolhida && (
          <span className="item-preco">
            <span className="numero">{formatarReais(escolhida.subtotal)}</span>
            <span className="chip">{nomeMercado(escolhida.mercado)}</span>
          </span>
        )}
      </div>

      {saidas?.outraMarca && (
        <button className="saida" onClick={() => mudarBusca(item.produto, { marcas: [] })}>
          Aceitar outra marca: {saidas.outraMarca.marca || 'sem marca'} por {formatarReais(saidas.outraMarca.valor)}
        </button>
      )}
      {saidas?.tamanhos.slice(0, 2).map(({ t, preco }) => (
        <button key={t} className="saida" onClick={() => mudarBusca(item.produto, { tam: t })}>
          Trocar para {formatarAlvo(t, POR_ID.get(b!.nec!)!.medida)}: {formatarReais(preco!.valor)}
        </button>
      ))}

      {b && aberto && <Escolhas item={item} b={b} />}

      <div className="linha">
        <div className="quantidade">
          <button aria-label={`Diminuir ${item.rotulo}`} onClick={() => mudarQuantidade(item.produto, -passo)}>−</button>
          <span>
            {item.quantidade.toLocaleString('pt-BR')}
            {porQuilo ? ' kg' : ''}
          </span>
          <button aria-label={`Aumentar ${item.rotulo}`} onClick={() => mudarQuantidade(item.produto, passo)}>+</button>
        </div>
        <span className="cresce" />
        <button className="botao-icone" aria-label={`Remover ${item.rotulo}`} onClick={() => remover(item.produto)}>
          <Icone nome="lixeira" tamanho={20} />
        </button>
      </div>
    </div>
  );
}

function Escolhas({ item, b }: { item: ItemSalvo; b: Busca }) {
  const { ofertas, perfil, mudarBusca } = useApp();
  const [todas, setTodas] = useState(false);
  const nec = b.nec ? POR_ID.get(b.nec) : undefined;
  const presas = b.marcas ?? [];

  const marcas = useMemo(() => {
    const base = { ...b, marcas: [] };
    const hoje = new Map<string, number>();
    for (const { oferta, fator } of candidatas(base, ofertas)) {
      const p = melhorPreco(oferta, perfil);
      if (!p || !oferta.marca) continue;
      const v = p.valor * fator;
      if (v < (hoje.get(oferta.marca) ?? Infinity)) hoje.set(oferta.marca, v);
    }
    const lista: { m: string; valor: number | null }[] = [...hoje].sort((x, y) => x[1] - y[1]).map(([m, valor]) => ({ m, valor }));
    const vistos = new Set(lista.map((x) => normalizar(x.m)));
    for (const m of [...presas, ...marcasDoItem(base, TODAS_OFERTAS)])
      if (!vistos.has(normalizar(m))) {
        vistos.add(normalizar(m));
        lista.push({ m, valor: null });
      }
    // As que a pessoa escolheu vêm primeiro.
    return lista.sort((x, y) => Number(presas.includes(y.m)) - Number(presas.includes(x.m)));
  }, [b, ofertas, perfil]); // eslint-disable-line react-hooks/exhaustive-deps

  const alternar = (m: string) => mudarBusca(item.produto, { marcas: presas.includes(m) ? presas.filter((x) => x !== m) : [...presas, m] });
  const tamAtual = tamanhoDaBusca(b)?.alvo;
  const visiveis = todas ? marcas : marcas.slice(0, Math.max(6, presas.length));

  return (
    <div className="escolhas">
      {marcas.length > 0 && (
        <>
          <span className="apoio">Quais marcas você aceita? Pode marcar mais de uma.</span>
          <div className="opcoes">
            <button className="filtro" aria-pressed={presas.length === 0} onClick={() => mudarBusca(item.produto, { marcas: [] })}>
              Qualquer marca
            </button>
            {visiveis.map(({ m, valor }) => (
              <button key={m} className={`filtro${valor === null ? ' sem-oferta' : ''}`} aria-pressed={presas.includes(m)} onClick={() => alternar(m)}>
                {m} <small>{valor === null ? 'sem oferta hoje' : formatarReais(valor)}</small>
              </button>
            ))}
            {visiveis.length < marcas.length && (
              <button className="link" onClick={() => setTodas(true)}>
                Mais {marcas.length - visiveis.length} marcas
              </button>
            )}
          </div>
        </>
      )}
      {nec && nec.tamanhos.length > 1 && (
        <>
          <span className="apoio">Tamanho</span>
          <div className="opcoes">
            {nec.tamanhos.map((t) => (
              <button key={t.alvo} className="filtro" aria-pressed={tamAtual === t.alvo} onClick={() => mudarBusca(item.produto, { tam: t.alvo })}>
                {formatarAlvo(t.alvo, nec.medida)}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
