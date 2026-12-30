// Tudo o que os encartes de hoje têm para o que a pessoa está escrevendo: "frango" → filé de peito, coxa, asa…
// Por quê: antes o app escolhia um corte sozinho e as opções só apareciam depois de pôr o item na compra.
import { compararBusca, filtrarCatalogo, type ItemCatalogo } from './comparar';
import { GRUPOS, POR_ID } from './necessidades';
import { menorPrecoDoProduto, type Produto } from './produtos';
import { normalizar } from './texto';
import { chaveDaBusca, singular, type ItemLido } from './textoLista';
import type { ItemLista, Oferta, Perfil } from './tipos';

export interface Opcoes {
  /** Itens que dão para comparar entre mercados, com o melhor preço de cada um. */
  tipos: ItemCatalogo[];
  /** Os outros produtos dos encartes com essas palavras no nome ou na marca. */
  outras: Produto[];
  /** Do grupo escrito, o que nenhum mercado tem hoje ("Frango inteiro"). */
  semOferta: string[];
}

/** `inteiras`: palavra completa ("sal" não acha "salsicha"); senão vale o começo, para quem ainda está digitando. */
const temPalavras = (texto: string, palavras: string[], inteiras: boolean) => {
  const t = normalizar(texto).split(' ').map(singular);
  return palavras.every((p) => t.some((x) => (inteiras ? x === p : x.startsWith(p))));
};
const nomesDe = (nec: string) => [normalizar(POR_ID.get(nec)!.nome), ...POR_ID.get(nec)!.termos];

export function opcoesDe(lido: ItemLido, catalogo: ItemCatalogo[], produtos: Iterable<Produto>, ofertas: Oferta[], perfil: Perfil): Opcoes {
  const palavras = lido.palavras ?? [];
  if (palavras.join('').length < 2) return { tipos: [], outras: [], semOferta: [] };
  const grupo = lido.grupo ? GRUPOS[lido.grupo] : undefined;
  const marcas = lido.busca.marcas;
  const inteiras = !!lido.busca.nec;

  const comparar = (busca: ItemCatalogo['busca']): ItemCatalogo[] => {
    const linhas = compararBusca(busca, ofertas, perfil);
    return linhas.length ? [{ busca, linhas, diferenca: linhas[linhas.length - 1].melhor.valor - linhas[0].melhor.valor }] : [];
  };
  let tipos: ItemCatalogo[];
  if (grupo) {
    tipos = grupo.itens.flatMap((id) => {
      const doDia = catalogo.filter((x) => x.busca.nec === id);
      return marcas?.length ? doDia.flatMap((x) => comparar({ ...x.busca, marcas })) : doDia;
    });
  } else {
    const pedido = lido.busca.nec ? comparar(lido.busca) : [];
    tipos = [...pedido, ...filtrarCatalogo(catalogo, palavras.join(' ')).filter(
      (x) => chaveDaBusca(x.busca) !== lido.produto && nomesDe(x.busca.nec!).some((t) => temPalavras(t, palavras, inteiras)),
    )];
  }

  const jaVistas = new Set(tipos.flatMap((x) => x.linhas.flatMap((l) => [l.melhor, ...l.outras].map((o) => o.oferta.produto))));
  const corredores = new Set((grupo?.itens ?? tipos.map((x) => x.busca.nec!)).map((id) => POR_ID.get(id)?.categoria));
  const peso = (p: Produto) => (corredores.has(p.categoria) ? 0 : 2) + (normalizar(p.nome).startsWith(palavras[0]) ? 0 : 1);
  const outras: { p: Produto; peso: number; preco: number }[] = [];
  for (const p of produtos) {
    if (jaVistas.has(p.id)) continue;
    const preco = menorPrecoDoProduto(p, perfil);
    if (preco === null) continue; // só com app que a pessoa não marcou
    // Ração "sabor carne" não é carne: fora do corredor só entra o que não é de "Outros".
    if (corredores.size && !corredores.has(p.categoria) && p.categoria === 'Outros') continue;
    if (grupo?.fora?.test(normalizar(p.nome))) continue;
    const doGrupo = grupo?.tambem?.test(normalizar(p.nome)) && corredores.has(p.categoria);
    if (!doGrupo && !temPalavras(`${p.nome} ${p.marca}`, palavras, inteiras)) continue;
    outras.push({ p, peso: peso(p), preco });
  }
  outras.sort((a, b) => a.peso - b.peso || a.preco - b.preco || a.p.nome.localeCompare(b.p.nome, 'pt-BR'));

  return {
    tipos,
    outras: outras.map((x) => x.p),
    semOferta: grupo ? grupo.itens.filter((id) => !tipos.some((x) => x.busca.nec === id)).map((id) => POR_ID.get(id)!.nome) : [],
  };
}

/** Este item da compra responde ao que foi escrito? ("Coxa e sobrecoxa" responde a "frango".) */
export function atendeAoEscrito(item: ItemLista & { rotulo?: string }, lido: ItemLido): boolean {
  if (item.produto === lido.produto) return true;
  const nec = item.busca?.nec;
  if (nec && (nec === lido.busca.nec || (lido.grupo && GRUPOS[lido.grupo].itens.includes(nec)))) return true;
  if (nec && nomesDe(nec).some((t) => temPalavras(t, lido.palavras ?? [], !!lido.busca.nec))) return true;
  return !!item.rotulo && !!lido.palavras?.length && temPalavras(item.rotulo, lido.palavras, !!lido.busca.nec);
}
