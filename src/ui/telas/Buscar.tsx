import { useEffect, useMemo, useRef, useState } from 'react';
import { buscar, menorPrecoDoProduto, mercadosDistintos } from '../../core/produtos';
import { CATEGORIAS, type Categoria } from '../../core/tipos';
import { LinhaProduto, Topo, comparacaoEntreMercados } from '../componentes';
import { useApp } from '../contexto';
import { Icone } from '../Icone';

const SUGESTOES = ['arroz', 'feijão', 'café', 'leite', 'frango', 'azeite', 'cerveja', 'sabão'];
const LIMITE = 120;

export function Buscar() {
  const { produtos, perfil, categoriaBusca, focarBusca, textoBusca, compararBusca } = useApp();
  const [soComparaveis, setSoComparaveis] = useState(compararBusca);
  const [texto, setTexto] = useState(textoBusca?.texto ?? '');
  const [categoria, setCategoria] = useState<Categoria | null>(categoriaBusca);
  const campo = useRef<HTMLInputElement>(null);

  useEffect(() => setCategoria(categoriaBusca), [categoriaBusca]);
  useEffect(() => setSoComparaveis(compararBusca), [compararBusca]);
  useEffect(() => {
    if (textoBusca) setTexto(textoBusca.texto);
  }, [textoBusca]);
  useEffect(() => {
    if (focarBusca) campo.current?.focus();
  }, [focarBusca]);

  const resultados = useMemo(() => {
    let lista = texto.trim() ? buscar(produtos.values(), texto, perfil) : [...produtos.values()];
    if (categoria) lista = lista.filter((p) => p.categoria === categoria);
    if (soComparaveis) {
      lista = lista.filter((p) => mercadosDistintos(p) > 1);
      // Maior diferença entre mercados primeiro: é onde escolher o mercado mais pesa no bolso.
      if (!texto.trim()) {
        const dif = (p: (typeof lista)[number]) => {
          const c = comparacaoEntreMercados(p, perfil);
          return c ? c.aMais / c.valor : 0;
        };
        return lista.sort((a, b) => dif(b) - dif(a));
      }
    }
    if (!texto.trim()) {
      // Sem texto: produtos comparáveis primeiro, depois os mais baratos.
      lista.sort(
        (a, b) =>
          mercadosDistintos(b) - mercadosDistintos(a) ||
          (menorPrecoDoProduto(a, perfil) ?? 0) - (menorPrecoDoProduto(b, perfil) ?? 0),
      );
    }
    return lista;
  }, [produtos, texto, categoria, perfil, soComparaveis]);

  const mostrarResultados = texto.trim() || categoria || soComparaveis;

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
        <button className="filtro" aria-pressed={soComparaveis} onClick={() => setSoComparaveis((v) => !v)}>
          ⚖️ Dá para comparar
        </button>
        <button className="filtro" aria-pressed={categoria === null && !soComparaveis} onClick={() => { setCategoria(null); setSoComparaveis(false); }}>
          Todas
        </button>
        {CATEGORIAS.map((c) => (
          <button key={c} className="filtro" aria-pressed={categoria === c} onClick={() => setCategoria(c)}>
            {c}
          </button>
        ))}
      </div>

      {!mostrarResultados && (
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
              : `${resultados.length} produto${resultados.length > 1 ? 's' : ''}${resultados.length > LIMITE ? ` (mostrando ${LIMITE})` : ''}`}
          </p>
          {resultados.slice(0, LIMITE).map((p) => (
            <LinhaProduto key={p.id} produto={p} />
          ))}
        </section>
      )}
    </>
  );
}
