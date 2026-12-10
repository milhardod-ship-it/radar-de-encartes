import { useEffect, useMemo, useRef, useState } from 'react';
import { buscar, menorPrecoDoProduto, mercadosDistintos } from '../../core/produtos';
import { ehSoHoje } from '../../core/precos';
import { CATEGORIAS, type Categoria } from '../../core/tipos';
import { MAPA_ENCARTES } from '../../dados';
import { LinhaProduto, Topo, comparacaoEntreMercados } from '../componentes';
import { useApp } from '../contexto';
import { Icone } from '../Icone';

const SUGESTOES = ['arroz', 'feijão', 'café', 'leite', 'frango', 'azeite', 'cerveja', 'sabão'];
/** Quantos produtos aparecem de cada vez; "Mostrar mais" traz os próximos (nada fica escondido). */
const POR_VEZ = 60;

export function Buscar() {
  const { produtos, perfil, categoriaBusca, focarBusca, textoBusca, compararBusca, soHojeBusca, hoje } = useApp();
  const [soComparaveis, setSoComparaveis] = useState(compararBusca);
  const [soHoje, setSoHoje] = useState(soHojeBusca);
  const [mostrar, setMostrar] = useState(POR_VEZ);
  const [texto, setTexto] = useState(textoBusca?.texto ?? '');
  const [categoria, setCategoria] = useState<Categoria | null>(categoriaBusca);
  const campo = useRef<HTMLInputElement>(null);

  useEffect(() => setCategoria(categoriaBusca), [categoriaBusca]);
  useEffect(() => setSoComparaveis(compararBusca), [compararBusca]);
  useEffect(() => setSoHoje(soHojeBusca), [soHojeBusca]);
  useEffect(() => {
    if (textoBusca) setTexto(textoBusca.texto);
  }, [textoBusca]);
  useEffect(() => {
    if (focarBusca) campo.current?.focus();
  }, [focarBusca]);

  const resultados = useMemo(() => {
    let lista = texto.trim() ? buscar(produtos.values(), texto, perfil) : [...produtos.values()];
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
      // Sem texto: todos os produtos dos encartes. Os que dá para comparar vêm primeiro (maior economia em R$ antes),
      // depois os outros, do mais barato ao mais caro.
      const economia = new Map(lista.map((p) => [p.id, mercadosDistintos(p) > 1 ? (comparacaoEntreMercados(p)?.aMais ?? 0) : -1]));
      lista.sort(
        (a, b) =>
          economia.get(b.id)! - economia.get(a.id)! ||
          (menorPrecoDoProduto(a, perfil) ?? 0) - (menorPrecoDoProduto(b, perfil) ?? 0),
      );
    }
    return lista;
  }, [produtos, texto, categoria, perfil, soComparaveis, soHoje, hoje]);
  useEffect(() => setMostrar(POR_VEZ), [texto, categoria, soComparaveis, soHoje]);

  // A lista aparece sempre: sem filtro nenhum ("Todas"), são todos os produtos de todos os encartes.
  const mostrarResultados = true;

  return (
    <>
      <Topo titulo="Buscar" subtitulo="Ofertas válidas hoje nos encartes">
      <label className="busca">
        <Icone nome="buscar" tamanho={22} grosso />
        <span className="so-leitor">Buscar produto</span>
        <input
          ref={campo}
          type="search"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          placeholder="Quanto tá o… (ex.: arroz 5kg)"
          enterKeyHint="search"
        />
      </label>
      </Topo>

      <div className="rolagem-h" role="group" aria-label="Categoria">
        <button className="filtro" aria-pressed={soHoje} onClick={() => setSoHoje((v) => !v)}>
          ⏰ Só hoje
        </button>
        <button className="filtro" aria-pressed={soComparaveis} onClick={() => setSoComparaveis((v) => !v)}>
          ⚖️ Dá para comparar
        </button>
        <button className="filtro" aria-pressed={categoria === null && !soComparaveis && !soHoje} onClick={() => { setCategoria(null); setSoComparaveis(false); setSoHoje(false); }}>
          Todas
        </button>
        {CATEGORIAS.map((c) => (
          <button key={c} className="filtro" aria-pressed={categoria === c} onClick={() => setCategoria(c)}>
            {c}
          </button>
        ))}
      </div>

      {!texto.trim() && !categoria && !soComparaveis && !soHoje && (
        <section className="secao">
          <h2>Experimente</h2>
          <div className="rolagem-h" style={{ flexWrap: 'wrap' }}>
            {SUGESTOES.map((s) => (
              <button key={s} className="filtro" onClick={() => setTexto(s)}>
                {s}
              </button>
            ))}
          </div>
        </section>
      )}

      {mostrarResultados && (
        <section className="secao" aria-live="polite">
          <p className="apoio">
            {resultados.length === 0
              ? 'Nada encontrado nos encartes válidos hoje.'
              : `${resultados.length} produto${resultados.length > 1 ? 's' : ''}`}
          </p>
          {resultados.slice(0, mostrar).map((p) => (
            <LinhaProduto key={p.id} produto={p} />
          ))}
          {resultados.length > mostrar && (
            <button className="botao bloco" onClick={() => setMostrar((n) => n + POR_VEZ)}>
              Mostrar mais ({resultados.length - mostrar} restantes)
            </button>
          )}
        </section>
      )}
    </>
  );
}
