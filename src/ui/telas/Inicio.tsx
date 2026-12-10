// Tela inicial. Ordem pensada para quem abre o app querendo economizar:
// 1. a lista de compras (o carro-chefe: onde a compra sai mais barata);
// 2. atalhos para buscar (produtos do dia a dia e corredores);
// 3. vitrines curtas e roláveis para o lado (Só hoje, Maiores descontos), sem empurrar o resto para baixo;
// 4. onde a diferença de preço entre mercados é maior (o que o app faz de único).
import { useMemo } from 'react';
import { calcularLista } from '../../core/lista';
import { descontoPercentual, ehSoHoje, precoParaTodos } from '../../core/precos';
import { mercadosDistintos, type Produto } from '../../core/produtos';
import { formatarReais } from '../../core/texto';
import { CATEGORIAS, type Oferta } from '../../core/tipos';
import { MAPA_ENCARTES, nomeMercado } from '../../dados';
import { CartaoOferta, LinhaProduto, Topo, comparacaoEntreMercados, dataCurta } from '../componentes';
import { useApp } from '../contexto';
import { Icone, IconeCategoria } from '../Icone';
import { ChipRegiao } from '../Regiao';

const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const BASICOS = ['arroz', 'feijão', 'café', 'leite', 'óleo', 'açúcar', 'frango', 'carne', 'cerveja', 'papel higiênico'];
const NA_VITRINE = 12;

/**
 * Escolhe ofertas variadas para uma vitrine: no máximo 1 por tipo de produto (1ª palavra do nome) e 3 por mercado
 * na primeira passada; se faltar, completa com até 2 por tipo. Evita uma vitrine só de biscoitos de um mercado.
 */
function variadas<T extends { o: Oferta }>(lista: T[], limite: number): T[] {
  const tipo = (o: Oferta) => o.nome.toLowerCase().split(/\s+/)[0];
  const escolhidas: T[] = [];
  for (const [porTipo, porMercado] of [[1, 3], [2, Infinity]] as const) {
    const nTipo = new Map<string, number>();
    const nMercado = new Map<string, number>();
    for (const x of escolhidas) {
      nTipo.set(tipo(x.o), (nTipo.get(tipo(x.o)) ?? 0) + 1);
      nMercado.set(x.o.mercado, (nMercado.get(x.o.mercado) ?? 0) + 1);
    }
    for (const x of lista) {
      if (escolhidas.length >= limite) break;
      if (escolhidas.includes(x)) continue;
      if ((nTipo.get(tipo(x.o)) ?? 0) >= porTipo || (nMercado.get(x.o.mercado) ?? 0) >= porMercado) continue;
      escolhidas.push(x);
      nTipo.set(tipo(x.o), (nTipo.get(tipo(x.o)) ?? 0) + 1);
      nMercado.set(x.o.mercado, (nMercado.get(x.o.mercado) ?? 0) + 1);
    }
  }
  return escolhidas;
}

export function Inicio() {
  const { hoje, ofertas, produtos, irPara, lista, perfil } = useApp();

  // Ofertas de um dia só; as relâmpago do Mundial ("Imperdível") vêm primeiro (pedido do dono), depois as de maior desconto.
  const soHoje = useMemo(
    () =>
      ofertas
        .filter((o) => ehSoHoje(o, MAPA_ENCARTES, hoje))
        .map((o) => ({ o, d: descontoPercentual(o) ?? 0 }))
        .sort((a, b) => Number(!a.o.encarte.endsWith('-imperdivel')) - Number(!b.o.encarte.endsWith('-imperdivel')) || b.d - a.d),
    [ofertas, hoje],
  );

  const descontos = useMemo(() => {
    const vistos = new Set<string>();
    const lista = ofertas
      .map((o) => ({ o, d: descontoPercentual(o) ?? 0 }))
      .filter((x) => x.d >= 15 && !ehSoHoje(x.o, MAPA_ENCARTES, hoje))
      .sort((a, b) => b.d - a.d)
      .filter((x) => !vistos.has(x.o.produto) && vistos.add(x.o.produto));
    return variadas(lista, NA_VITRINE);
  }, [ofertas, hoje]);

  const comparaveis = useMemo(() => [...produtos.values()].filter((p) => mercadosDistintos(p) > 1), [produtos]);
  // Onde escolher o mercado faz mais diferença: maior economia em R$ (mínimo R$ 1), um produto por tipo.
  // Diferença acima de 60% costuma ser junção errada (produtos diferentes): fica de fora da vitrine.
  const maioresDiferencas = useMemo(() => {
    const vistos = new Set<string>();
    return comparaveis
      .map((p) => ({ p, d: comparacaoEntreMercados(p) }))
      .filter((x): x is { p: Produto; d: NonNullable<typeof x.d> } => !!x.d && x.d.aMais >= 1 && x.d.aMais / x.d.valor <= 0.6)
      .sort((a, b) => b.d.aMais - a.d.aMais)
      .filter((x) => {
        const t = x.p.nome.toLowerCase().split(/\s+/)[0];
        return !vistos.has(t) && !!vistos.add(t);
      })
      .slice(0, 5);
  }, [comparaveis]);

  const resumoLista = useMemo(() => (lista.length ? calcularLista(lista, ofertas, perfil) : null), [lista, ofertas, perfil]);
  const nMercados = useMemo(() => new Set(ofertas.map((o) => o.mercado)).size, [ofertas]);

  const dia = new Date(`${hoje}T12:00:00`);
  const vitrineHoje = variadas(soHoje, NA_VITRINE);

  return (
    <>
      <Topo marca>
        <button className="busca" onClick={() => irPara('buscar', { focarBusca: true })}>
          <Icone nome="buscar" tamanho={22} grosso />
          <span>Quanto tá o… arroz, café, frango</span>
        </button>
      </Topo>

      <ChipRegiao />

      {/* 1. A lista de compras: o motivo de abrir o app. */}
      <CartaoLista resumo={resumoLista} n={lista.length} />

      {ofertas.length > 0 && (
        <p className="apoio" style={{ textAlign: 'center', marginTop: -6 }}>
          Hoje: <strong>{ofertas.length.toLocaleString('pt-BR')} ofertas</strong> de {nMercados} mercados, só o que está nos encartes
        </p>
      )}

      {/* 2. Atalhos de busca. */}
      <section className="secao">
        <h2 className="titulo-secao">Quanto tá hoje?</h2>
        <div className="rolagem-h">
          {BASICOS.map((b) => (
            <button key={b} className="filtro" onClick={() => irPara('buscar', { texto: b })}>
              {b}
            </button>
          ))}
        </div>
        <div className="rolagem-h">
          {CATEGORIAS.map((c) => (
            <button key={c} className="atalho-categoria" onClick={() => irPara('buscar', { categoria: c })}>
              <IconeCategoria categoria={c} tamanho={26} />
              {c}
            </button>
          ))}
        </div>
      </section>

      {/* 3. Vitrines curtas. */}
      {soHoje.length > 0 && (
        <section className="secao">
          <div className="linha">
            <span className="chip hoje">
              <Icone nome="relogio" tamanho={18} grosso /> Só hoje
            </span>
            <span className="apoio cresce" style={{ fontSize: 15 }}>
              {DIAS[dia.getDay()]}, {dataCurta(hoje)}
            </span>
            {/* A lista completa fica na Busca (filtro "Só hoje"), no mesmo padrão das outras listas. */}
            <button className="link" onClick={() => irPara('buscar', { soHoje: true })}>
              Ver todas ({new Set(soHoje.map((x) => x.o.produto)).size})
            </button>
          </div>
          <div className="carrossel">
            {vitrineHoje.map(({ o, d }) => (
              <CartaoOferta key={o.id} oferta={o} valor={precoParaTodos(o)?.valor ?? 0} destaque={d >= 15 ? `−${d}%` : undefined} />
            ))}
          </div>
        </section>
      )}

      {descontos.length > 0 && (
        <section className="secao">
          <h2 className="titulo-secao">
            <Icone nome="etiqueta" tamanho={26} grosso /> Maiores descontos
          </h2>
          <div className="carrossel">
            {descontos.map(({ o, d }) => (
              <CartaoOferta key={o.id} oferta={o} valor={precoParaTodos(o)?.valor ?? 0} destaque={`−${d}%`} />
            ))}
          </div>
        </section>
      )}

      {/* 4. O que só o comparador mostra. */}
      {maioresDiferencas.length > 0 && (
        <section className="secao">
          <h2 className="titulo-secao">Escolher o mercado faz diferença</h2>
          <p className="apoio">O mesmo produto, com a maior economia em reais escolhendo o mercado certo hoje.</p>
          {maioresDiferencas.map(({ p }) => (
            <LinhaProduto key={p.id} produto={p} />
          ))}
          <button className="botao bloco" onClick={() => irPara('buscar')}>
            Ver todos os {produtos.size.toLocaleString('pt-BR')} produtos dos encartes
          </button>
          <p className="apoio" style={{ textAlign: 'center', marginTop: -4 }}>
            Os {comparaveis.length} que estão em mais de um mercado aparecem primeiro.
          </p>
        </section>
      )}

      {ofertas.length === 0 && (
        <div className="vazio">
          <p>Nenhum encarte válido hoje. Ative o “modo de teste” no Perfil para ver os encartes desta versão.</p>
        </div>
      )}
    </>
  );
}

function CartaoLista({ resumo, n }: { resumo: ReturnType<typeof calcularLista> | null; n: number }) {
  const { irPara } = useApp();
  if (!resumo || n === 0) {
    return (
      <section className="destaque">
        <span className="rotulo">Sua lista de compras</span>
        <span style={{ fontSize: 20, fontWeight: 700, lineHeight: 1.25 }}>Descubra em qual mercado sua compra sai mais barata</span>
        <span style={{ opacity: 0.85 }}>Adicione os produtos e o radar compara os encartes de todos os mercados.</span>
        <button className="botao bloco botao-claro" style={{ marginTop: 8 }} onClick={() => irPara('buscar', { focarBusca: true })}>
          <Icone nome="lista" /> Montar minha lista
        </button>
      </section>
    );
  }
  const dividir = resumo.compensaDividir && resumo.melhorDivisao;
  const unico = resumo.melhorUnico;
  return (
    <button className="destaque" style={{ textAlign: 'left', border: 0, cursor: 'pointer', font: 'inherit' }} onClick={() => irPara('lista')}>
      <span className="rotulo">
        Sua lista · {n} {n === 1 ? 'item' : 'itens'}
      </span>
      {!unico ? (
        <span style={{ fontSize: 17 }}>Nenhum item da sua lista está nos encartes de hoje.</span>
      ) : dividir ? (
        <>
          <span style={{ fontSize: 17 }}>Mais barato hoje: {resumo.melhorDivisao!.mercados.map(nomeMercado).join(' + ')}</span>
          <span className="valor">{formatarReais(resumo.melhorDivisao!.total)}</span>
          <span style={{ opacity: 0.85 }}>
            {resumo.melhorDivisao!.encontrados} de {n} itens em oferta · economia de {formatarReais(resumo.economiaDivisao)} dividindo
          </span>
        </>
      ) : (
        <>
          <span style={{ fontSize: 17 }}>Mais barato hoje: {nomeMercado(unico.mercado)}</span>
          <span className="valor">{formatarReais(unico.total)}</span>
          <span style={{ opacity: 0.85 }}>
            {unico.encontrados} de {n} itens em oferta
          </span>
        </>
      )}
      <span style={{ fontWeight: 700, marginTop: 6, color: 'var(--ciano)' }}>Ver a lista completa →</span>
    </button>
  );
}
