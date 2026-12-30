// Tela inicial, em ordem de uso: buscar → corredores → comparar os itens mais comprados → ofertas do dia → mercados.
// A compra montada aparece na barra fixa de baixo (App.tsx), como uma sacola.
import { useMemo, useState } from 'react';
import { descontoPercentual, ehSoHoje, precoParaTodos } from '../../core/precos';
import { POR_ID } from '../../core/necessidades';
import { CATEGORIAS, type Categoria, type MercadoId, type Oferta } from '../../core/tipos';
import { MAPA_ENCARTES, nomeMercado } from '../../dados';
import { CartaoOferta, dataCurta } from '../componentes';
import { LinhaComparativa } from '../Comparativo';
import { useApp } from '../contexto';
import { Icone, Logo } from '../Icone';
import { Ilustracao } from '../Ilustracao';
import { ChipRegiao } from '../Regiao';

const NA_VITRINE = 12;
const DE_CADA_VEZ = 8;
export const NOME_CURTO: Partial<Record<Categoria, string>> = { 'Frios e Laticínios': 'Frios e leite' };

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
  const { hoje, ofertas, irPara, lista, catalogo, redesSemEncarte } = useApp();
  const [corredor, setCorredor] = useState<Categoria | null>(null);
  const [mostrar, setMostrar] = useState(DE_CADA_VEZ);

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
    const l = ofertas
      .map((o) => ({ o, d: descontoPercentual(o) ?? 0 }))
      .filter((x) => x.d >= 15 && !ehSoHoje(x.o, MAPA_ENCARTES, hoje))
      .sort((a, b) => b.d - a.d)
      .filter((x) => !vistos.has(x.o.produto) && vistos.add(x.o.produto));
    return variadas(l, NA_VITRINE);
  }, [ofertas, hoje]);

  const mercados = useMemo(() => {
    const m = new Map<MercadoId, number>();
    for (const o of ofertas) m.set(o.mercado, (m.get(o.mercado) ?? 0) + 1);
    return [...m].sort((a, b) => b[1] - a[1]);
  }, [ofertas]);

  const comparaveis = useMemo(() => catalogo.filter((x) => x.linhas.length > 1), [catalogo]);
  const corredores = CATEGORIAS.filter((c) => comparaveis.some((x) => POR_ID.get(x.busca.nec!)!.categoria === c));
  const visiveis = corredor ? comparaveis.filter((x) => POR_ID.get(x.busca.nec!)!.categoria === corredor) : comparaveis;

  return (
    <>
      <header className="topo topo-inicio">
        <div className="barra-topo">
          <Logo tamanho={30} />
          <ChipRegiao />
        </div>
        <button className="busca" onClick={() => irPara('buscar', { focarBusca: true })}>
          <Icone nome="buscar" tamanho={20} grosso />
          <span>Buscar produto ou marca</span>
        </button>
      </header>

      {lista.length === 0 && (
        <button className="convite" onClick={() => irPara('lista')}>
          <span className="cresce">
            <strong>Monte sua compra</strong>
            <span>e veja em qual mercado ela sai mais barata</span>
            <span className="convite-botao">Começar</span>
          </span>
          <span className="convite-figuras" aria-hidden="true">
            <Ilustracao nec="leite" tamanho={62} />
            <Ilustracao nec="arroz" tamanho={74} />
            <Ilustracao nec="tomate" tamanho={46} />
          </span>
        </button>
      )}

      <nav className="corredores" aria-label="Corredores">
        {CATEGORIAS.filter((c) => c !== 'Outros').map((c) => (
          <button key={c} onClick={() => irPara('buscar', { categoria: c })}>
            <span className="figura">
              <Ilustracao categoria={c} tamanho={46} />
            </span>
            {NOME_CURTO[c] ?? c}
          </button>
        ))}
      </nav>

      {comparaveis.length > 0 && (
        <section className="secao">
          <div>
            <h2>Compare hoje</h2>
            <p className="apoio">Menor preço de cada mercado, em qualquer marca</p>
          </div>
          <div className="rolagem-h" role="group" aria-label="Filtrar por corredor">
            <button className="filtro" aria-pressed={!corredor} onClick={() => { setCorredor(null); setMostrar(DE_CADA_VEZ); }}>
              Mais comprados
            </button>
            {corredores.map((c) => (
              <button key={c} className="filtro" aria-pressed={corredor === c} onClick={() => { setCorredor(c); setMostrar(DE_CADA_VEZ); }}>
                {NOME_CURTO[c] ?? c}
              </button>
            ))}
          </div>
          <div className="pilha">
            {visiveis.slice(0, mostrar).map((x) => (
              <LinhaComparativa key={x.busca.nec} item={x} />
            ))}
          </div>
          {visiveis.length > mostrar && (
            <button className="botao bloco" onClick={() => setMostrar((n) => n + 12)}>
              Ver mais itens ({visiveis.length - mostrar})
            </button>
          )}
        </section>
      )}

      {soHoje.length > 0 && (
        <section className="secao">
          <div className="linha">
            <h2 className="cresce">Só hoje, {dataCurta(hoje)}</h2>
            <button className="link" onClick={() => irPara('buscar', { soHoje: true })}>
              Ver todas
            </button>
          </div>
          <div className="carrossel">
            {variadas(soHoje, NA_VITRINE).map(({ o, d }) => (
              <CartaoOferta key={o.id} oferta={o} valor={precoParaTodos(o)?.valor ?? 0} destaque={d >= 15 ? `−${d}%` : undefined} />
            ))}
          </div>
        </section>
      )}

      {descontos.length > 0 && (
        <section className="secao">
          <h2>Maiores descontos</h2>
          <div className="carrossel">
            {descontos.map(({ o, d }) => (
              <CartaoOferta key={o.id} oferta={o} valor={precoParaTodos(o)?.valor ?? 0} destaque={`−${d}%`} />
            ))}
          </div>
        </section>
      )}

      {ofertas.length > 0 ? (
        <section className="secao">
          <h2>Mercados</h2>
          <div className="mercados">
            {mercados.map(([m, n]) => (
              <button key={m} onClick={() => irPara('buscar', { mercado: m })}>
                <span className="cresce">
                  <strong>{nomeMercado(m)}</strong>
                  <span className="apoio">{n} ofertas hoje</span>
                </span>
                <Icone nome="seta" tamanho={18} />
              </button>
            ))}
            {redesSemEncarte.map((m) => (
              <div key={m}>
                <strong>{nomeMercado(m)}</strong>
                <span className="apoio">Sem encarte hoje, fora da comparação</span>
              </div>
            ))}
          </div>
        </section>
      ) : (
        <div className="vazio">
          <p>Nenhum encarte válido hoje na sua região.</p>
        </div>
      )}
    </>
  );
}
