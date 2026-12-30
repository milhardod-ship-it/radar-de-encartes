import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { buscar, mercadosDistintos, type Produto } from '../../core/produtos';
import { ehSoHoje } from '../../core/precos';
import { CATEGORIAS, type Categoria, type MercadoId } from '../../core/tipos';
import { compararBusca, filtrarCatalogo, type ItemCatalogo } from '../../core/comparar';
import { MARCAS_CONHECIDAS } from '../../core/marcas';
import { POR_ID } from '../../core/necessidades';
import { chaveDaBusca, lerLista } from '../../core/textoLista';
import { fimDaOferta } from '../../core/precos';
import { MAPA_ENCARTES, TODAS_OFERTAS, nomeMercado } from '../../dados';
import { LinhaProduto, Topo, comparacaoEntreMercados, dataCurta } from '../componentes';
import { LinhaComparativa } from '../Comparativo';
import { Ilustracao } from '../Ilustracao';
import { NOME_CURTO } from './Inicio';
import { useApp } from '../contexto';
import { Icone } from '../Icone';

/** Quantos produtos aparecem de cada vez; "Mostrar mais" traz os próximos (nada fica escondido). */
const POR_VEZ = 60;

/** Grupo de um produto na lista sem texto: com app/clube primeiro, depois o corredor. */
const temApp = (p: Produto) => p.ofertas.some((o) => o.precos.some((x) => x.exige.length > 0));
function grupoDe(p: Produto): string {
  return temApp(p) ? `Com app ou clube · ${p.categoria}` : p.categoria;
}
function ordemGrupo(p: Produto): number {
  return (temApp(p) ? 0 : 100) + CATEGORIAS.indexOf(p.categoria);
}

export function Buscar() {
  const { produtos, perfil, categoriaBusca, focarBusca, textoBusca, compararBusca: compararInicial, soHojeBusca, mercadoBusca, hoje, catalogo, ofertas } = useApp();
  const [soComparaveis, setSoComparaveis] = useState(compararInicial);
  const [mercado, setMercado] = useState<MercadoId | null>(mercadoBusca);
  const [maisComparados, setMaisComparados] = useState(false);
  const [soHoje, setSoHoje] = useState(soHojeBusca);
  const [mostrar, setMostrar] = useState(POR_VEZ);
  const [texto, setTexto] = useState(textoBusca?.texto ?? '');
  const [categoria, setCategoria] = useState<Categoria | null>(categoriaBusca);
  const campo = useRef<HTMLInputElement>(null);

  useEffect(() => setCategoria(categoriaBusca), [categoriaBusca]);
  useEffect(() => setSoComparaveis(compararInicial), [compararInicial]);
  useEffect(() => setMercado(mercadoBusca), [mercadoBusca]);
  useEffect(() => setSoHoje(soHojeBusca), [soHojeBusca]);
  useEffect(() => {
    if (textoBusca) setTexto(textoBusca.texto);
  }, [textoBusca]);
  useEffect(() => {
    if (focarBusca) campo.current?.focus();
  }, [focarBusca]);

  const resultados = useMemo(() => {
    // Vendo um mercado só, cada produto entra só com as ofertas dele.
    const base = mercado
      ? [...produtos.values()].flatMap((p) => {
          const dele = p.ofertas.filter((o) => o.mercado === mercado);
          return dele.length ? [{ ...p, ofertas: dele }] : [];
        })
      : [...produtos.values()];
    let lista = texto.trim() ? buscar(base, texto, perfil) : base;
    if (categoria) lista = lista.filter((p) => p.categoria === categoria);
    if (soHoje) lista = lista.filter((p) => p.ofertas.some((o) => ehSoHoje(o, MAPA_ENCARTES, hoje)));
    if (soComparaveis) {
      lista = lista.filter((p) => mercadosDistintos(p) > 1);
      // Maior economia em reais primeiro: é onde escolher o mercado mais pesa no bolso.
      if (!texto.trim()) {
        const dif = (p: (typeof lista)[number]) => {
          const c = comparacaoEntreMercados(p);
          return c ? c.aMais : 0;
        };
        return lista.sort((a, b) => dif(b) - dif(a));
      }
    }
    if (!texto.trim()) {
      // Sem texto (dono, 10/12): primeiro os que têm preço de app ou clube; depois por corredor (na ordem dos
      // corredores) e, dentro de cada um, por marca e nome. A tela mostra um título a cada grupo.
      lista.sort(
        (a, b) =>
          ordemGrupo(a) - ordemGrupo(b) ||
          Number(!a.marca.trim()) - Number(!b.marca.trim()) || // sem marca no fim do grupo
          a.marca.localeCompare(b.marca, 'pt-BR') ||
          a.nome.localeCompare(b.nome, 'pt-BR'),
      );
    }
    return lista;
  }, [produtos, texto, categoria, perfil, soComparaveis, soHoje, hoje, mercado]);
  useEffect(() => setMostrar(POR_VEZ), [texto, categoria, soComparaveis, soHoje, mercado]);
  useEffect(() => setMaisComparados(false), [texto, categoria]);

  // Os itens comparáveis ("Café 500 g" em cada mercado) vêm antes dos produtos soltos.
  const comparativos = useMemo<ItemCatalogo[]>(() => {
    if (mercado || soHoje || soComparaveis) return [];
    const doCorredor = (l: ItemCatalogo[]) => (categoria ? l.filter((x) => POR_ID.get(x.busca.nec!)!.categoria === categoria) : l);
    if (!texto.trim()) return categoria ? doCorredor(catalogo) : [];
    const achados = doCorredor(filtrarCatalogo(catalogo, texto));
    // "arroz integral", "café pilão", "leite 1l": lido do mesmo jeito que a lista de compras.
    const lido = lerLista(texto, TODAS_OFERTAS, MARCAS_CONHECIDAS)[0]?.busca;
    if (lido?.nec && (lido.extras || lido.marcas || lido.tam || achados.length === 0)) {
      const linhas = compararBusca(lido, ofertas, perfil);
      const chave = chaveDaBusca(lido);
      if (linhas.length)
        return [
          { busca: lido, linhas, diferenca: linhas[linhas.length - 1].melhor.valor - linhas[0].melhor.valor },
          ...achados.filter((x) => chaveDaBusca(x.busca) !== chave),
        ];
    }
    return achados;
  }, [catalogo, texto, categoria, mercado, soHoje, soComparaveis, ofertas, perfil]);
  const LIMITE_COMPARATIVOS = 6;

  const validade = useMemo(() => {
    if (!mercado) return null;
    const fins = ofertas.filter((o) => o.mercado === mercado).map((o) => fimDaOferta(o, MAPA_ENCARTES)).sort();
    return fins.length ? fins[fins.length - 1] : null;
  }, [ofertas, mercado]);
  const landing = !texto.trim() && !categoria && !soComparaveis && !soHoje && !mercado;

  return (
    <>
      <Topo titulo={mercado ? nomeMercado(mercado) : 'Buscar'} subtitulo={mercado && validade ? `Ofertas valendo hoje, encarte até ${dataCurta(validade)}` : undefined}>
      <label className="busca">
        <Icone nome="buscar" tamanho={20} grosso />
        <span className="so-leitor">Buscar produto</span>
        <input
          ref={campo}
          type="search"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          placeholder={mercado ? `Buscar no ${nomeMercado(mercado)}` : 'Arroz 5kg, café pilão, picanha…'}
          enterKeyHint="search"
        />
      </label>
      </Topo>

      {landing && (
        <nav className="corredores" aria-label="Corredores">
          {CATEGORIAS.filter((c) => c !== 'Outros').map((c) => (
            <button key={c} onClick={() => setCategoria(c)}>
              <span className="figura">
                <Ilustracao categoria={c} tamanho={46} />
              </span>
              {NOME_CURTO[c] ?? c}
            </button>
          ))}
        </nav>
      )}
      <div className="rolagem-h" role="group" aria-label="Filtros">
        {mercado && (
          <button className="filtro" aria-pressed onClick={() => setMercado(null)}>
            Só {nomeMercado(mercado)} ✕
          </button>
        )}
        <button className="filtro" aria-pressed={soHoje} onClick={() => setSoHoje((v) => !v)}>
          Só hoje
        </button>
        {!landing &&
          CATEGORIAS.map((c) => (
            <button key={c} className="filtro" aria-pressed={categoria === c} onClick={() => setCategoria(categoria === c ? null : c)}>
              {NOME_CURTO[c] ?? c}
            </button>
          ))}
        {!mercado && (
          <button className="filtro" aria-pressed={soComparaveis} onClick={() => setSoComparaveis((v) => !v)}>
            Em 2 ou mais mercados
          </button>
        )}
      </div>

      {comparativos.length > 0 && (
        <section className="secao">
          <div>
            <h2>Compare entre mercados</h2>
            <p className="apoio">Menor preço de cada mercado{texto.trim() ? '' : ', em qualquer marca'}</p>
          </div>
          <div className="pilha">
            {(maisComparados ? comparativos : comparativos.slice(0, LIMITE_COMPARATIVOS)).map((x) => (
              <LinhaComparativa key={chaveDaBusca(x.busca)} item={x} />
            ))}
          </div>
          {!maisComparados && comparativos.length > LIMITE_COMPARATIVOS && (
            <button className="botao bloco" onClick={() => setMaisComparados(true)}>
              Ver mais itens ({comparativos.length - LIMITE_COMPARATIVOS})
            </button>
          )}
        </section>
      )}

        <section className="secao" aria-live="polite">
          <div>
            <h2>{comparativos.length ? 'Cada oferta dos encartes' : 'Ofertas dos encartes'}</h2>
            <p className="apoio">
              {resultados.length === 0
                ? 'Nada encontrado nos encartes válidos hoje.'
                : `${resultados.length.toLocaleString('pt-BR')} produto${resultados.length > 1 ? 's' : ''}`}
            </p>
          </div>
          {resultados.slice(0, mostrar).map((p, i, lista) => {
            const comTitulo = !texto.trim() && !soComparaveis && (i === 0 || grupoDe(lista[i - 1]) !== grupoDe(p));
            return (
              <Fragment key={p.id}>
                {comTitulo && <h3 className="titulo-grupo" style={{ marginTop: i ? 10 : 0 }}>{grupoDe(p)}</h3>}
                <LinhaProduto produto={p} />
              </Fragment>
            );
          })}
          {resultados.length > mostrar && (
            <button className="botao bloco" onClick={() => setMostrar((n) => n + POR_VEZ)}>
              Mostrar mais ({resultados.length - mostrar} restantes)
            </button>
          )}
        </section>
    </>
  );
}
