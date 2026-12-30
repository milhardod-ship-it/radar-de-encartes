// Escrever ou colar a compra inteira, ou partir de uma compra pronta.
// Enquanto a pessoa escreve, as opções de hoje aparecem logo abaixo, com preço, para escolher na hora (dono, 30/12).
import { useEffect, useMemo, useRef, useState } from 'react';
import type { ItemCatalogo } from '../core/comparar';
import { formatarQuantidade } from '../core/compartilhar';
import { COMPRAS_PRONTAS } from '../core/comprasProntas';
import { MARCAS_CONHECIDAS } from '../core/marcas';
import { GRUPOS, ehPorQuilo, rotuloDaBusca } from '../core/necessidades';
import { atendeAoEscrito, opcoesDe } from '../core/opcoes';
import { melhorPreco } from '../core/precos';
import type { Produto } from '../core/produtos';
import { formatarReais, formatarTamanho } from '../core/texto';
import { chaveDaBusca, lerLista, type ItemLido } from '../core/textoLista';
import type { Perfil } from '../core/tipos';
import { TODAS_OFERTAS, nomeMercado } from '../dados';
import { FotoProduto } from './componentes';
import { useApp } from './contexto';
import { Icone } from './Icone';
import { Ilustracao } from './Ilustracao';

const CAPA: Record<string, string[]> = {
  'Compra da semana': ['ovos', 'leite', 'banana'],
  'Compra do mês': ['arroz', 'cafe', 'sabao-po'],
  'Limpeza e higiene': ['multiuso', 'papel-higienico', 'sabonete'],
};
const OUTRAS_POR_VEZ = 6;

/** O que está escrito continua aqui quando a pessoa abre uma opção para comparar e volta. */
export const rascunho: { texto: string; antes: Map<string, number> } = { texto: '', antes: new Map() };

export function EntradaRapida({ focar, aoUsar }: { focar?: boolean; aoUsar?: () => void }) {
  const { adicionarItens, avisar, lista, catalogo, produtos, ofertas, perfil } = useApp();
  const [texto, setTextoTela] = useState(rascunho.texto);
  const campo = useRef<HTMLTextAreaElement>(null);
  const itens = useMemo(() => (texto.trim() ? lerLista(texto, TODAS_OFERTAS, MARCAS_CONHECIDAS) : []), [texto]);
  useEffect(() => {
    if (!focar) return;
    campo.current?.focus({ preventScroll: true });
  }, [focar]);

  function setTexto(novo: string) {
    // Começou a escrever: guarda como a compra estava, para saber o que foi escolhido a partir daqui.
    if (!rascunho.texto.trim()) rascunho.antes = new Map(lista.map((i) => [i.produto, i.quantidade]));
    rascunho.texto = novo;
    setTextoTela(novo);
  }

  const novosNaCompra = lista.filter((i) => i.quantidade > (rascunho.antes.get(i.produto) ?? 0));
  const jaEscolhido = (lido: ItemLido) => novosNaCompra.some((i) => atendeAoEscrito(i, lido));
  const opcoesDoItem = useMemo(() => {
    const m = new Map<string, ReturnType<typeof opcoesDe>>();
    return (lido: ItemLido) => {
      if (!m.has(lido.produto)) m.set(lido.produto, opcoesDe(lido, catalogo, produtos.values(), ofertas, perfil));
      return m.get(lido.produto)!;
    };
  }, [itens, catalogo, produtos, ofertas, perfil]);
  // "frango" ou uma palavra pela metade ("fran"): o app não adivinha, a pessoa escolhe.
  const faltaDizerQual = (i: ItemLido) => !!i.grupo || (!i.busca.nec && opcoesDoItem(i).tipos.length > 0);

  const pendentes = itens.filter((i) => !jaEscolhido(i) && faltaDizerQual(i));
  const prontos = itens.filter((i) => !jaEscolhido(i) && !faltaDizerQual(i));
  const ativo = pendentes[0] ?? itens[itens.length - 1];
  const opcoes = ativo ? opcoesDoItem(ativo) : null;
  const temOpcoes = !!opcoes && opcoes.tipos.length + opcoes.outras.length > 0;

  function terminar() {
    setTexto('');
    campo.current?.blur();
    aoUsar?.();
    scrollTo(0, 0);
  }
  function usar(novos: ItemLido[]) {
    if (novos.length) {
      adicionarItens(novos.map(({ produto, quantidade, busca, rotulo }) => ({ produto, quantidade, busca, rotulo })));
      avisar(novos.length === 1 ? '1 item na sua compra' : `${novos.length} itens na sua compra`);
    }
    if (pendentes.length === 0) return terminar();
    // O que falta escolher continua escrito, com as opções na tela.
    rascunho.texto = '';
    setTexto(pendentes.map((p) => (p.quantidade === 1 ? p.escrito! : `${p.quantidade.toLocaleString('pt-BR')} ${ehPorQuilo({ nec: GRUPOS[p.grupo ?? '']?.itens[0] }) ? 'kg de ' : ''}${p.escrito}`)).join('\n'));
  }

  const descrever = (i: ItemLido) => `${formatarQuantidade(i)} ${i.rotulo}${i.busca.marcas?.length ? ` (${i.busca.marcas.join(' ou ')})` : ''}`.trim();
  const nomeDoAtivo = ativo ? (ativo.escrito ?? '') : '';

  return (
    <div className="entrada-rapida">
      <label htmlFor="texto-lista">Escreva ou cole sua lista</label>
      <textarea
        id="texto-lista"
        ref={campo}
        rows={Math.min(5, Math.max(2, texto.split('\n').length))}
        value={texto}
        maxLength={5000}
        onChange={(e) => setTexto(e.target.value)}
        placeholder="arroz 5kg, 2 cafés pilão, 4 leites, frango…"
      />
      {itens.length > 1 && (
        <p className="entendi" aria-live="polite">
          {prontos.length > 0 && (
            <>
              <strong>Entendi:</strong> {prontos.map(descrever).join(' · ')}
            </>
          )}
          {pendentes.length > 0 && (
            <span className="falta-escolher">
              <strong>Falta escolher:</strong> {pendentes.map((p) => p.escrito).join(', ')}
            </span>
          )}
          {prontos.length + pendentes.length === 0 && <strong>Tudo na sua compra</strong>}
        </p>
      )}
      {prontos.length > 0 ? (
        <button className="botao primario bloco" onClick={() => usar(prontos)}>
          {prontos.length > 1 ? `Pôr ${prontos.length} itens na compra` : `Pôr ${prontos[0].rotulo} na compra`}
        </button>
      ) : itens.length > 0 && pendentes.length === 0 ? (
        <div className="barra-acao sobre-navegacao">
          <button className="botao primario bloco" onClick={terminar}>
            <Icone nome="check" tamanho={20} /> Pronto
          </button>
        </div>
      ) : null}

      {ativo && opcoes && temOpcoes && (
        <section className="opcoes-escrita" aria-label={`Opções de ${nomeDoAtivo}`}>
          <h3>{faltaDizerQual(ativo) ? `Escolha: ${nomeDoAtivo}` : `Opções de ${nomeDoAtivo}`}</h3>
          {opcoes.tipos.map((x) => (
            <OpcaoTipo key={chaveDaBusca(x.busca)} item={x} quantidade={ativo.quantidade} />
          ))}
          <OutrasOpcoes key={ativo.produto} produtos={opcoes.outras} comTitulo={opcoes.tipos.length > 0} quantidade={ativo.quantidade} />
          {opcoes.semOferta.length > 0 && <p className="apoio">Sem oferta hoje{ativo.busca.marcas?.length ? ` com ${ativo.busca.marcas.join(' ou ')}` : ''}: {opcoes.semOferta.join(', ')}.</p>}
        </section>
      )}
      {ativo && !temOpcoes && nomeDoAtivo.length > 2 && <p className="apoio">Nenhum mercado tem {nomeDoAtivo} no encarte de hoje.</p>}

      {!texto.trim() && (
        <>
          <h3>Ou comece por uma pronta</h3>
          {COMPRAS_PRONTAS.map((c) => {
            const lidos = lerLista(c.texto, TODAS_OFERTAS, MARCAS_CONHECIDAS);
            return (
              <button
                key={c.nome}
                className="cartao linha pronta"
                onClick={() => {
                  adicionarItens(lidos.map(({ produto, quantidade, busca, rotulo }) => ({ produto, quantidade, busca, rotulo })));
                  avisar(`${lidos.length} itens na sua compra`);
                  terminar();
                }}
              >
                <span className="pronta-figuras">
                  {(CAPA[c.nome] ?? []).map((n) => (
                    <Ilustracao key={n} nec={n} tamanho={34} />
                  ))}
                </span>
                <span className="cresce">
                  <strong>{c.nome}</strong>
                  <span className="apoio" style={{ display: 'block' }}>
                    {lidos.length} itens, você tira o que não quiser
                  </span>
                </span>
              </button>
            );
          })}
        </>
      )}
    </div>
  );
}

/** "Coxa e sobrecoxa, a partir de R$ 7,99/kg no Guanabara": + põe na compra; tocar no nome compara os mercados. */
function OpcaoTipo({ item, quantidade }: { item: ItemCatalogo; quantidade: number }) {
  const { abrirComparacao, adicionarItens, avisar, lista, marcasLembradas } = useApp();
  const { busca, linhas } = item;
  const rotulo = rotuloDaBusca(busca);
  const porQuilo = ehPorQuilo(busca);
  const chave = chaveDaBusca(busca);
  const naCompra = lista.find((i) => i.produto === chave)?.quantidade;
  const lembradas = busca.marcas ? [] : marcasLembradas(busca.nec);
  return (
    <div className="opcao-escrita">
      <button className="opcao-escrita-corpo" onClick={() => abrirComparacao(busca)}>
        <span className="figura pequena">
          <Ilustracao nec={busca.nec} tamanho={38} />
        </span>
        <span className="cresce">
          <strong>{rotulo}</strong>
          <span className="opcao-escrita-preco">
            {formatarReais(linhas[0].melhor.valor)}
            {porQuilo ? '/kg' : ''} <span className="apoio">no {nomeMercado(linhas[0].mercado)}</span>
          </span>
          <span className="trocar">{linhas.length > 1 ? `Comparar ${linhas.length} mercados` : 'Ver oferta'}</span>
        </span>
      </button>
      <Somar
        rotulo={rotulo}
        naCompra={naCompra}
        porQuilo={porQuilo}
        aoSomar={() => {
          adicionarItens([{ produto: chave, quantidade: naCompra ? (porQuilo ? 0.5 : 1) : quantidade, busca, rotulo }]);
          avisar(`${rotulo}${lembradas.length ? ` (só ${lembradas.join(' ou ')})` : ''} na sua compra`);
        }}
      />
    </div>
  );
}

function OutrasOpcoes({ produtos, comTitulo, quantidade }: { produtos: Produto[]; comTitulo: boolean; quantidade: number }) {
  const { perfil } = useApp();
  const [mostrar, setMostrar] = useState(OUTRAS_POR_VEZ);
  if (produtos.length === 0) return null;
  return (
    <>
      {comTitulo && <h4>Outros produtos dos encartes</h4>}
      {produtos.slice(0, mostrar).map((p) => (
        <OpcaoProduto key={p.id} produto={p} perfil={perfil} quantidade={quantidade} />
      ))}
      {produtos.length > mostrar && (
        <button className="botao bloco" onClick={() => setMostrar(produtos.length)}>
          Ver mais {produtos.length - mostrar}
        </button>
      )}
    </>
  );
}

function OpcaoProduto({ produto, perfil, quantidade }: { produto: Produto; perfil: Perfil; quantidade: number }) {
  const { abrirProduto, adicionar, lista } = useApp();
  const melhor = produto.ofertas
    .flatMap((o) => {
      const preco = melhorPreco(o, perfil);
      return preco ? [{ o, preco }] : [];
    })
    .sort((a, b) => a.preco.valor - b.preco.valor)[0];
  const naCompra = lista.find((i) => i.produto === produto.id)?.quantidade;
  const detalhe = [produto.marca, produto.porKg ? '' : formatarTamanho(produto.tamanho)].filter(Boolean).join(' · ');
  return (
    <div className="opcao-escrita">
      <button className="opcao-escrita-corpo" onClick={() => abrirProduto(produto.id)}>
        <span className="figura pequena">
          <FotoProduto src={produto.imagem} categoria={produto.categoria} nome={produto.nome} tamanhoIcone={30} />
        </span>
        <span className="cresce">
          <strong>{produto.nome}</strong>
          {detalhe && <span className="apoio">{detalhe}</span>}
          <span className="opcao-escrita-preco">
            {formatarReais(melhor.preco.valor)}
            {produto.porKg ? '/kg' : ''} <span className="apoio">no {nomeMercado(melhor.o.mercado)}</span>
          </span>
          {melhor.o.duvida && <span className="valor-app dica-app">Preço a confirmar na loja</span>}
        </span>
      </button>
      <Somar
        rotulo={produto.nome}
        naCompra={naCompra}
        porQuilo={false}
        aoSomar={() => adicionar(produto, naCompra ? 1 : Math.max(1, Math.round(quantidade)))}
      />
    </div>
  );
}

function Somar({ rotulo, naCompra, porQuilo, aoSomar }: { rotulo: string; naCompra?: number; porQuilo: boolean; aoSomar: () => void }) {
  return (
    <button
      className={`somar${naCompra ? ' tem' : ''}`}
      aria-label={naCompra ? `${rotulo}: ${naCompra} na compra. Somar mais` : `Pôr ${rotulo} na compra`}
      onClick={aoSomar}
    >
      {naCompra ? `${naCompra.toLocaleString('pt-BR')}${porQuilo ? 'kg' : ''}` : <Icone nome="mais" tamanho={20} grosso />}
    </button>
  );
}
