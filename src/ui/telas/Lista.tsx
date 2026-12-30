// Minha compra: escolha a forma de comprar (cartões no alto) e veja os itens separados por mercado.
import { useMemo, useReducer, useState } from 'react';
import { PREFIXO_LINK, codificarLista, formatarQuantidade } from '../../core/compartilhar';
import { SO_UM_MERCADO, calcularLista, type Opcao } from '../../core/lista';
import { formatarKm } from '../../core/locais';
import { ehPorQuilo } from '../../core/necessidades';
import { montarPlanos, type Plano } from '../../core/planos';
import { formatarReais } from '../../core/texto';
import { PROGRAMAS, nomeMercado } from '../../dados';
import { Quantidade } from '../Comparativo';
import { FotoProduto, TODOS_PROGRAMAS, Topo, dataCurta } from '../componentes';
import { useApp, type ItemSalvo } from '../contexto';
import { EntradaRapida, rascunho } from '../EntradaRapida';
import { Icone } from '../Icone';
import { Ilustracao } from '../Ilustracao';
import { lojaDaRedeMaisPerto } from '../Regiao';
import { nomeComMarca } from './Comparar';

const itens = (n: number) => (n === 1 ? '1 item' : `${n} itens`);
const nomes = (p: Plano) => p.mercados.map(nomeMercado).join(' + ');

export function Lista() {
  const { lista, ofertas, resultado: r, planos, limparLista, regiao, economiaMinima, definirEconomiaMinima, avisar, hoje, irPara, redesSemEncarte } = useApp();
  const [escolhido, setEscolhido] = useState<string | null>(null);
  const [acrescentando, setAcrescentando] = useState(false);
  const [, redesenhar] = useReducer((x: number) => x + 1, 0);
  const [confirmarLimpar, setConfirmarLimpar] = useState(false);
  const plano = planos.find((p) => p.id === escolhido) ?? planos[0];

  // Quanto a mesma compra cairia com todos os apps e clubes (só compara com a mesma quantidade de itens).
  const economiaComApps = useMemo(() => {
    const comTudo = montarPlanos(calcularLista(lista, ofertas, TODOS_PROGRAMAS, economiaMinima), economiaMinima)[0];
    return comTudo && planos[0] && comTudo.encontrados === planos[0].encontrados ? planos[0].total - comTudo.total : 0;
  }, [lista, ofertas, economiaMinima, planos]);

  // Escrevendo itens: tela própria, para as opções terem espaço. Continua aqui até a pessoa terminar o que escreveu.
  if (lista.length === 0 || acrescentando || rascunho.texto.trim()) {
    const terminar = () => {
      rascunho.texto = '';
      setAcrescentando(false);
      redesenhar();
      scrollTo(0, 0);
    };
    return (
      <>
        <Topo titulo={lista.length ? 'Acrescentar itens' : 'Minha compra'} subtitulo={lista.length ? `${itens(lista.length)} na compra` : 'Escreva e escolha entre as ofertas de hoje'} />
        <EntradaRapida focar={acrescentando} aoUsar={terminar} />
        {lista.length > 0 && (
          <button className="link" style={{ alignSelf: 'center' }} onClick={terminar}>
            Ver minha compra
          </button>
        )}
      </>
    );
  }

  async function enviar() {
    const linhas = ['*Minha compra* (Radar de Encartes)'];
    const nome = (produto: string) => lista.find((i) => i.produto === produto)!.rotulo;
    for (const g of plano?.grupos ?? []) {
      linhas.push('', `*${nomeMercado(g.mercado)}: ${formatarReais(g.total)}*`);
      for (const { item, opcao } of g.itens) {
        const marca = item.busca && opcao.oferta.marca ? `, ${opcao.oferta.marca}` : '';
        linhas.push(`- ${`${formatarQuantidade(item)} ${nome(item.produto)}`.trim()}${marca}: ${formatarReais(opcao.subtotal)}${opcao.preco.exige.length ? ' (com app)' : ''}`);
      }
    }
    const faltam = plano ? plano.faltando.map((x) => x.item) : lista;
    if (faltam.length) linhas.push('', '*Sem oferta neste plano*', ...faltam.map((i) => `- ${`${formatarQuantidade(i)} ${nome(i.produto)}`.trim()}`));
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

  return (
    <>
      <Topo titulo="Minha compra" subtitulo={`${itens(lista.length)}, preços de ${dataCurta(hoje)}`} />

      {plano ? (
        <section className="secao">
          <h2>Onde comprar</h2>
          <div className="planos" role="group" aria-label="Formas de fazer a compra">
            {planos.map((p) => (
              <button key={p.id} className="plano" aria-pressed={p === plano} onClick={() => setEscolhido(p.id)}>
                <span className="plano-selo">{p.recomendado ? 'Recomendado' : p.mercados.length > 1 ? 'Dois mercados' : 'Um mercado só'}</span>
                <strong className="plano-nome">{nomes(p)}</strong>
                <span className="numero plano-total">{formatarReais(p.total)}</span>
                <span className={p.faltando.length ? 'apoio' : 'economia'}>
                  {p.faltando.length ? `${p.encontrados} de ${lista.length} itens` : lista.length === 1 ? 'Tem o item' : `Tem os ${lista.length} itens`}
                </span>
              </button>
            ))}
          </div>
          <p className="porque">{explicar(plano, planos, r)}</p>
        </section>
      ) : (
        <div className="vazio">
          <p>Nenhum item da sua compra está nos encartes de hoje.</p>
        </div>
      )}

      {plano?.grupos.map((g) => {
        const perto = regiao ? lojaDaRedeMaisPerto(g.mercado, regiao.ponto) : null;
        return (
          <section key={g.mercado} className="grupo-mercado">
            <header>
              <span className="cresce">
                <h2>{nomeMercado(g.mercado)}</h2>
                <span className="apoio">
                  {itens(g.itens.length)}
                  {perto ? ` · ${perto.nome}, ${formatarKm(perto.km, perto.aprox)}` : ''}
                </span>
              </span>
              <strong className="numero">{formatarReais(g.total)}</strong>
            </header>
            {g.itens.map(({ item, opcao }) => (
              <ItemDaCompra key={item.produto} item={lista.find((i) => i.produto === item.produto)!} opcao={opcao} />
            ))}
          </section>
        );
      })}

      {(plano ? plano.faltando.length > 0 : true) && (
        <section className="grupo-mercado falta">
          <header>
            <span className="cresce">
              <h2>Sem oferta {plano ? `em ${nomes(plano)}` : 'hoje'}</h2>
              <span className="apoio">Fora do total acima</span>
            </span>
          </header>
          {(plano ? plano.faltando : r.itens).map(({ item, opcoes }) => (
            <ItemDaCompra key={item.produto} item={lista.find((i) => i.produto === item.produto)!} alternativa={opcoes[0]} />
          ))}
        </section>
      )}

      <button className="botao bloco" onClick={() => { setAcrescentando(true); scrollTo(0, 0); }}>
        <Icone nome="mais" tamanho={20} grosso /> Acrescentar itens
      </button>

      {economiaComApps >= 1 && (
        <button className="cartao linha aviso-apps" onClick={() => irPara('perfil')}>
          <span className="cresce">
            Com os apps e clubes dos mercados, esta compra cairia mais <strong>{formatarReais(economiaComApps)}</strong>. Marque os que você tem.
          </span>
          <Icone nome="seta" tamanho={18} />
        </button>
      )}

      {redesSemEncarte.length > 0 && <p className="apoio">Fora da comparação, sem encarte hoje: {redesSemEncarte.map(nomeMercado).join(', ')}.</p>}

      <details className="ajuste">
        <summary>Quando vale ir a dois mercados?</summary>
        <div className="opcoes" role="group" aria-label="Economia mínima para ir a dois mercados">
          {[5, 10, 20, 30].map((v) => (
            <button key={v} className="filtro" aria-pressed={economiaMinima === v} onClick={() => { definirEconomiaMinima(v); setEscolhido(null); }}>
              Se economizar R$ {v}
            </button>
          ))}
          <button className="filtro" aria-pressed={economiaMinima >= SO_UM_MERCADO} onClick={() => { definirEconomiaMinima(SO_UM_MERCADO); setEscolhido(null); }}>
            Nunca, só um
          </button>
        </div>
        <p className="apoio">Dois mercados também são sugeridos quando o segundo tem itens que faltam no primeiro.</p>
      </details>

      {confirmarLimpar ? (
        <div className="linha">
          <button className="botao cresce" onClick={() => setConfirmarLimpar(false)}>Cancelar</button>
          <button className="botao primario cresce" onClick={() => { limparLista(); setConfirmarLimpar(false); }}>Esvaziar</button>
        </div>
      ) : (
        <button className="link" style={{ alignSelf: 'center' }} onClick={() => setConfirmarLimpar(true)}>
          Esvaziar compra
        </button>
      )}

      <div className="barra-acao sobre-navegacao">
        <span className="cresce">
          <span className="apoio" style={{ display: 'block' }}>{plano ? (plano.mercados.length > 1 ? "Dois mercados" : nomes(plano)) : "Sem ofertas hoje"}</span>
          <strong className="numero" style={{ fontSize: 20 }}>{formatarReais(plano?.total ?? 0)}</strong>
        </span>
        <button className="botao primario" onClick={enviar}>
          <Icone nome="compartilhar" tamanho={20} /> Enviar no WhatsApp
        </button>
      </div>
    </>
  );
}

/** Uma frase com o motivo, comparando com o melhor mercado sozinho. */
function explicar(p: Plano, planos: Plano[], r: ReturnType<typeof calcularLista>): string {
  const unico = r.melhorUnico!;
  if (p.mercados.length > 1) {
    const aMais = p.encontrados - unico.encontrados;
    const partes = [
      aMais > 0 ? `tem ${itens(aMais)} que o ${nomeMercado(unico.mercado)} não tem` : '',
      r.economiaMesmosItens >= 0.01 ? `sai ${formatarReais(r.economiaMesmosItens)} mais barato nos itens iguais` : '',
    ].filter(Boolean);
    const frase = partes.join(' e ');
    return `${p.recomendado ? '' : 'Não compensa a segunda viagem pela sua regra, mas '}${frase ? `${frase}, comparado a comprar tudo no ${nomeMercado(unico.mercado)}` : 'dá na mesma que um mercado só'}.`.replace(/^./, (c) => c.toUpperCase());
  }
  if (p.mercados[0] === unico.mercado) {
    const outro = planos.find((x) => x.mercados.length === 1 && x !== p);
    if (!outro) return 'É o único mercado com itens da sua compra em oferta hoje.';
    return outro.encontrados === p.encontrados
      ? `É o mais barato indo a um mercado só: ${formatarReais(outro.total - p.total)} a menos que no ${nomeMercado(outro.mercados[0])}.`
      : 'É o mercado que tem mais itens da sua compra em oferta.';
  }
  return `Tem ${itens(unico.encontrados - p.encontrados)} a menos que o ${nomeMercado(unico.mercado)}, por isso o total não dá para comparar direto.`.replace(/^Tem 0 itens a menos que o (.*), por isso.*$/, 'Tem a mesma quantidade de itens que o $1, por um total maior.');
}

function ItemDaCompra({ item, opcao, alternativa }: { item: ItemSalvo; opcao?: Opcao; alternativa?: Opcao }) {
  const { abrirComparacao, abrirProduto, produtos, mudarQuantidade } = useApp();
  const porQuilo = ehPorQuilo(item.busca);
  const o = opcao?.oferta;
  const presas = item.busca?.marcas ?? [];
  return (
    <div className="item-compra">
      <button
        className="item-compra-corpo"
        onClick={() => (item.busca ? abrirComparacao(item.busca) : produtos.has(item.produto) && abrirProduto(item.produto))}
      >
        <span className="figura pequena">
          {o?.imagem || !item.busca ? (
            <FotoProduto src={o?.imagem ?? produtos.get(item.produto)?.imagem} categoria={o?.categoria ?? 'Mercearia'} nome={o?.nome ?? item.rotulo} tamanhoIcone={30} />
          ) : (
            <Ilustracao nec={item.busca.nec} categoria={o?.categoria} tamanho={40} />
          )}
        </span>
        <span className="cresce">
          <strong>{item.rotulo}</strong>
          <span className="apoio">
            {o
              ? item.busca
                ? nomeComMarca(o)
                : ''
              : alternativa
                ? `${formatarReais(alternativa.unitario)} no ${nomeMercado(alternativa.mercado)}`
                : `Nenhum mercado${presas.length ? ` com ${presas.join(' ou ')}` : ''} hoje`}
          </span>
          {opcao && opcao.preco.exige.length > 0 && <span className="etiqueta-app">com {opcao.preco.exige.map((x) => PROGRAMAS[x].nome).join(' + ')}</span>}
          {opcao?.oferta.duvida && <span className="valor-app dica-app">Preço a confirmar na loja</span>}
          {item.busca && <span className="trocar">{presas.length ? `Só ${presas.join(' ou ')}` : 'Trocar marca'}</span>}
        </span>
      </button>
      <span className="item-compra-lado">
        {opcao && (
          <span>
            <strong className="numero">{formatarReais(opcao.subtotal)}</strong>
            {(porQuilo || item.quantidade > 1) && (
              <span className="apoio">
                {formatarReais(opcao.unitario)}
                {porQuilo ? '/kg' : ' cada'}
              </span>
            )}
          </span>
        )}
        <Quantidade rotulo={item.rotulo} valor={item.quantidade} porQuilo={porQuilo} mudar={(d) => mudarQuantidade(item.produto, d)} />
      </span>
    </div>
  );
}
