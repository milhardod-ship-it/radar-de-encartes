import { useMemo, useState } from 'react';
import { PREFIXO_LINK, codificarLista, formatarQuantidade } from '../../core/compartilhar';
import { SO_UM_MERCADO, calcularLista, type Opcao } from '../../core/lista';
import { mercadosDistintos } from '../../core/produtos';
import { formatarReais } from '../../core/texto';
import type { Perfil, ProgramaId } from '../../core/tipos';
import { PROGRAMAS, nomeMercado } from '../../dados';
import { useApp } from '../contexto';
import { formatarKm } from '../../core/locais';
import { Topo } from '../componentes';
import { lojaDaRedeMaisPerto } from '../Regiao';
import { EntradaRapida } from '../EntradaRapida';
import { ItemDaLista } from '../ItemDaLista';
import { AvisoRedes } from '../AvisoRedes';
import { dataCurta } from '../componentes';
import { Icone } from '../Icone';

const TODOS_PROGRAMAS: Perfil = { programas: Object.keys(PROGRAMAS) as ProgramaId[] };

export function Lista() {
  const { lista, ofertas, perfil, produtos, limparLista, irPara, adicionar, regiao, economiaMinima, definirEconomiaMinima, avisar, hoje } = useApp();

  const [confirmarLimpar, setConfirmarLimpar] = useState(false);
  const r = useMemo(() => calcularLista(lista, ofertas, perfil, economiaMinima), [lista, ofertas, perfil, economiaMinima]);
  const comTudo = useMemo(() => calcularLista(lista, ofertas, TODOS_PROGRAMAS, economiaMinima), [lista, ofertas, economiaMinima]);

  const sugestoes = useMemo(
    () => [...produtos.values()].filter((p) => mercadosDistintos(p) > 1 && !lista.some((i) => i.produto === p.id)).slice(0, 8),
    [produtos, lista],
  );

  if (lista.length === 0) {
    return (
      <>
        <Cabecalho total={0} />
        <section className="destaque">
          <span className="chamada">Escreva sua compra e veja onde sai mais barato</span>
          <EntradaRapida />
        </section>
        <AvisoRedes />
        {sugestoes.length > 0 && <Sugestoes ids={sugestoes.map((p) => p.id)} />}
      </>
    );
  }

  const dividir = r.compensaDividir && r.melhorDivisao;
  const unico = r.melhorUnico;
  const n = lista.length;

  /** Onde comprar cada item no plano recomendado. */
  function opcaoEscolhida(opcoes: Opcao[], produto: string): Opcao | undefined {
    if (dividir) return opcoes.find((o) => o.mercado === r.melhorDivisao!.onde[produto]);
    return opcoes.find((o) => o.mercado === unico?.mercado);
  }

  async function enviar() {
    const plano = dividir ? r.melhorDivisao!.mercados : unico ? [unico.mercado] : [];
    const linhas = ['*Minha compra* (Radar de Encartes)'];
    const achados = new Set<string>();
    for (const m of plano) {
      const doMercado = r.itens
        .map(({ item, opcoes }) => ({ item, op: opcaoEscolhida(opcoes, item.produto) }))
        .filter((x) => x.op?.mercado === m);
      const total = doMercado.reduce((s, x) => s + x.op!.subtotal, 0);
      linhas.push('', `*${nomeMercado(m)}: ${formatarReais(total)}*`);
      for (const { item, op } of doMercado) {
        achados.add(item.produto);
        const rotulo = lista.find((i) => i.produto === item.produto)!.rotulo;
        const marca = item.busca && op!.oferta.marca ? `, ${op!.oferta.marca}` : '';
        linhas.push(`- ${`${formatarQuantidade(item)} ${rotulo}`.trim()}${marca}: ${formatarReais(op!.subtotal)}${op!.preco.exige.length ? ' (com app)' : ''}`);
      }
    }
    const faltam = lista.filter((i) => !achados.has(i.produto));
    if (faltam.length) linhas.push('', '*Sem oferta neste plano*', ...faltam.map((i) => `- ${`${formatarQuantidade(i)} ${i.rotulo}`.trim()}`));
    linhas.push('', `Preços dos encartes em ${dataCurta(hoje)}. Confira a validade antes de ir.`);
    const url = `${location.origin}${location.pathname}${PREFIXO_LINK}${codificarLista(lista, new Map(lista.map((i) => [i.produto, i.rotulo])))}`;
    const texto = `${linhas.join('\n')}\n\nAbrir esta lista: ${url}`;
    try {
      if (navigator.share) await navigator.share({ text: texto });
      else {
        await navigator.clipboard.writeText(texto);
        avisar('Lista copiada');
      }
    } catch (e) {
      if ((e as Error).name !== 'AbortError') avisar('Não consegui compartilhar neste aparelho');
    }
  }

  const economiaComTudo =
    perfil.programas.length < TODOS_PROGRAMAS.programas.length && comTudo.melhorDivisao && r.melhorDivisao && comTudo.melhorDivisao.encontrados === r.melhorDivisao.encontrados
      ? r.melhorDivisao.total - comTudo.melhorDivisao.total
      : 0;
  const maiorTotal = Math.max(...r.porMercado.map((m) => m.total), 1);

  return (
    <>
      <Cabecalho total={n} />

      {!unico ? (
        <div className="aviso">Nenhum item da sua lista está nos encartes válidos hoje.</div>
      ) : (
        <section className="destaque" aria-live="polite">
          <span className="rotulo">Melhor opção para sua lista</span>
          {dividir ? (
            <>
              <span style={{ fontSize: 18, fontWeight: 600 }}>
                Dividir: {r.melhorDivisao!.mercados.map(nomeMercado).join(' + ')}
              </span>
              <span className="valor">{formatarReais(r.melhorDivisao!.total)}</span>
              <span>
                {r.melhorDivisao!.encontrados} de {n} itens em oferta
              </span>
              <span className="nota">
                {r.divisaoCobreMais
                  ? `Assim você encontra mais ${plural(r.melhorDivisao!.encontrados - unico.encontrados)} que o ${nomeMercado(unico.mercado)} não tem em oferta${
                      r.economiaMesmosItens > 0 ? ` e economiza ${formatarReais(r.economiaMesmosItens)} nos outros` : ''
                    }.`
                  : `Economia de ${formatarReais(r.economiaDivisao)} em relação a comprar tudo no ${nomeMercado(unico.mercado)}.`}
              </span>
            </>
          ) : (
            <>
              <span style={{ fontSize: 18, fontWeight: 600 }}>Tudo no {nomeMercado(unico.mercado)}</span>
              <span className="valor">{formatarReais(unico.total)}</span>
              <span>
                {unico.encontrados} de {n} itens em oferta
              </span>
              {r.melhorDivisao && r.melhorDivisao.mercados.length > 1 && r.divisaoCobreMais && (
                <span className="nota">
                  Indo a dois mercados ({r.melhorDivisao.mercados.map(nomeMercado).join(' + ')}), você acharia mais{' '}
                  {plural(r.melhorDivisao.encontrados - unico.encontrados)}.
                </span>
              )}
              {r.melhorDivisao && r.melhorDivisao.mercados.length > 1 && r.economiaDivisao > 0 && (
                <span className="nota">
                  Dividir com o {nomeMercado(r.melhorDivisao.mercados.find((m) => m !== unico.mercado)!)} economiza só{' '}
                  {formatarReais(r.economiaDivisao)}. Não compensa a viagem.
                </span>
              )}
            </>
          )}
          <button className="botao bloco botao-claro" style={{ marginTop: 10 }} onClick={enviar}>
            <Icone nome="compartilhar" /> Enviar lista no WhatsApp
          </button>
        </section>
      )}

      <AvisoRedes />

      <section className="secao viagem">
        <span id="rotulo-viagem">Ir a dois mercados só se economizar:</span>
        <div className="opcoes" role="group" aria-labelledby="rotulo-viagem">
          {[5, 10, 20, 30].map((v) => (
            <button key={v} className="filtro" aria-pressed={economiaMinima === v} onClick={() => definirEconomiaMinima(v)}>
              R$ {v}
            </button>
          ))}
          <button className="filtro" aria-pressed={economiaMinima >= SO_UM_MERCADO} onClick={() => definirEconomiaMinima(SO_UM_MERCADO)}>
            Só vou a um
          </button>
        </div>
        <span className="apoio" style={{ fontWeight: 400 }}>
          Também sugerimos dois quando o segundo tem itens que faltam no primeiro.
        </span>
      </section>

      {economiaComTudo >= 1 && (
        <div className="aviso linha" style={{ alignItems: 'flex-start' }}>
          <Icone nome="cartao" />
          <span className="cresce">
            <strong>Com apps e cartões dos mercados</strong> sua lista cairia para {formatarReais(comTudo.melhorDivisao!.total)} (−
            {formatarReais(economiaComTudo)}).{' '}
            <button className="filtro" style={{ height: 32, marginTop: 6 }} onClick={() => irPara('perfil')}>
              Marcar os que eu tenho
            </button>
          </span>
        </div>
      )}

      {r.porMercado.length > 0 && (
        <section className="secao">
          <h2>Sua lista em cada mercado</h2>
          {r.porMercado.map((m) => (
            <div key={m.mercado} className="cartao" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div className="linha">
                <span className="cresce" style={{ fontWeight: 600 }}>{nomeMercado(m.mercado)}</span>
                <span className="numero">{formatarReais(m.total)}</span>
              </div>
              <div className="barra">
                <div className={m.mercado === unico?.mercado ? 'melhor' : ''} style={{ width: `${Math.max(4, (m.total / maiorTotal) * 100)}%` }} />
              </div>
              <span className="apoio">
                {m.encontrados} de {n} itens em oferta
                {m.faltando.length > 0 && m.faltando.length <= 3
                  ? ` · faltam ${m.faltando.map((id) => lista.find((i) => i.produto === id)?.rotulo).join(', ')}`
                  : m.faltando.length > 3
                    ? ` · faltam ${m.faltando.length}`
                    : ''}
              </span>
              {regiao &&
                (() => {
                  const perto = lojaDaRedeMaisPerto(m.mercado, regiao.ponto);
                  return perto ? (
                    <span className="linha" style={{ gap: 6, color: 'var(--marinho)', fontSize: 13, fontWeight: 600 }}>
                      <Icone nome="local" tamanho={16} /> Loja {perto.nome} · {formatarKm(perto.km, perto.aprox)}
                    </span>
                  ) : null;
                })()}
            </div>
          ))}
        </section>
      )}

      <section className="secao">
        <div className="linha">
          <h2 className="cresce" style={{ fontSize: 16 }}>Itens</h2>
          <button className="filtro" onClick={() => irPara('buscar', { focarBusca: true })}>Buscar produto</button>
        </div>
        <EntradaRapida compacta />
        {r.itens.map(({ item, opcoes }) => (
          <ItemDaLista
            key={item.produto}
            item={lista.find((i) => i.produto === item.produto)!}
            opcoes={opcoes}
            escolhida={opcaoEscolhida(opcoes, item.produto)}
          />
        ))}
        {confirmarLimpar ? (
          <div className="cartao linha">
            <span className="cresce">Apagar todos os itens?</span>
            <button className="botao pequeno" onClick={() => setConfirmarLimpar(false)}>Cancelar</button>
            <button
              className="botao pequeno primario"
              onClick={() => {
                limparLista();
                setConfirmarLimpar(false);
              }}
            >
              Apagar
            </button>
          </div>
        ) : (
          <button className="botao bloco" onClick={() => setConfirmarLimpar(true)}>
            Limpar lista
          </button>
        )}
      </section>

      {sugestoes.length > 0 && <Sugestoes ids={sugestoes.slice(0, 4).map((p) => p.id)} />}
    </>
  );

  function Sugestoes({ ids }: { ids: string[] }) {
    return (
      <section className="secao">
        <h2>Sugestões para testar (estão em 2+ mercados)</h2>
        {ids.map((id) => {
          const p = produtos.get(id)!;
          return (
            <div key={id} className="cartao linha">
              <span className="cresce">
                {p.nome} <span className="apoio">{p.marca}</span>
              </span>
              <button className="botao pequeno" onClick={() => adicionar(p)}>
                <Icone nome="mais" tamanho={18} grosso /> Lista
              </button>
            </div>
          );
        })}
      </section>
    );
  }
}

function plural(n: number): string {
  return n === 1 ? '1 item' : `${n} itens`;
}

function Cabecalho({ total }: { total: number }) {
  return (
    <Topo
      titulo="Minha lista"
      subtitulo={total === 0 ? 'Monte sua lista de compras' : `${total} ${total === 1 ? 'item' : 'itens'} · encartes válidos hoje`}
    />
  );
}
