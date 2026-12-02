import { melhorPreco } from './precos';
import { normalizar } from './texto';
import type { Categoria, Oferta, Perfil, Tamanho } from './tipos';

/** Um produto com todas as ofertas dele (uma ou mais por mercado). */
export interface Produto {
  id: string;
  nome: string;
  marca: string;
  categoria: Categoria;
  tamanho: Tamanho | null;
  porKg: boolean;
  /** Primeira foto disponível entre as ofertas (fonte: site do mercado). */
  imagem?: string;
  ofertas: Oferta[];
}

export function agruparProdutos(ofertas: Oferta[]): Map<string, Produto> {
  const mapa = new Map<string, Produto>();
  for (const o of ofertas) {
    const p = mapa.get(o.produto);
    if (p) {
      p.ofertas.push(o);
      if (!p.imagem && o.imagem) p.imagem = o.imagem;
    } else
      mapa.set(o.produto, {
        id: o.produto,
        nome: o.nome,
        marca: o.marca,
        categoria: o.categoria,
        tamanho: o.tamanho,
        porKg: o.porKg,
        ...(o.imagem ? { imagem: o.imagem } : {}),
        ofertas: [o],
      });
  }
  return mapa;
}

/** Menor preço do produto para o perfil, entre todos os mercados. */
export function menorPrecoDoProduto(produto: Produto, perfil: Perfil): number | null {
  let m: number | null = null;
  for (const o of produto.ofertas) {
    const p = melhorPreco(o, perfil);
    if (p && (m === null || p.valor < m)) m = p.valor;
  }
  return m;
}

/**
 * Busca por texto livre ("arroz 5kg", "leite ninho").
 * Todas as palavras precisam aparecer (como começo de palavra) no nome, marca ou categoria.
 * Produtos em mais mercados aparecem antes (dá para comparar); depois, o mais barato.
 */
export function buscar(produtos: Iterable<Produto>, texto: string, perfil: Perfil): Produto[] {
  const termos = normalizar(texto).split(' ').filter(Boolean);
  if (termos.length === 0) return [];
  const achados: { p: Produto; nomeComeca: boolean; exato: boolean }[] = [];
  for (const p of produtos) {
    const palavras = normalizar(`${p.nome} ${p.marca} ${p.categoria} ${p.ofertas[0].original}`).split(' ').map(sem2);
    if (termos.every((t) => palavras.some((w) => bate(sem2(t), w)))) {
      // Achados por aproximação (erro de digitação) vêm depois dos exatos.
      const exato = termos.every((t) => palavras.some((w) => w.startsWith(sem2(t))));
      achados.push({ p, nomeComeca: normalizar(p.nome).startsWith(termos[0]), exato });
    }
  }
  return achados
    .sort(
      (a, b) =>
        Number(b.exato) - Number(a.exato) ||
        Number(b.nomeComeca) - Number(a.nomeComeca) ||
        mercadosDistintos(b.p) - mercadosDistintos(a.p) ||
        (menorPrecoDoProduto(a.p, perfil) ?? Infinity) - (menorPrecoDoProduto(b.p, perfil) ?? Infinity),
    )
    .map((x) => x.p);
}

/** "maturatta" = "maturata", "massa" = "masa": letras dobradas não atrapalham a busca. */
function sem2(w: string): string {
  return w.replace(/(.)\1+/g, '$1');
}

/** A palavra começa com o termo, aceitando 1 letra errada em termos de 5+ letras ("picanah", "requeijao"→"requijao"). */
function bate(termo: string, palavra: string): boolean {
  if (palavra.startsWith(termo)) return true;
  if (termo.length < 5) return false;
  return distancia(termo, palavra.slice(0, termo.length)) <= 1 || distancia(termo, palavra.slice(0, termo.length + 1)) <= 1;
}

function distancia(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      // Duas letras trocadas de lugar ("picanah") contam como 1 erro.
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  return d[a.length][b.length];
}

export function mercadosDistintos(p: Produto): number {
  return new Set(p.ofertas.map((o) => o.mercado)).size;
}

/**
 * Produtos parecidos e mais baratos por kg/L: mesmo tipo (primeira palavra do nome),
 * mesma unidade de medida, preço por medida pelo menos 5% menor.
 */
export function similaresMaisBaratos(produto: Produto, todos: Iterable<Produto>, perfil: Perfil, limite = 3): Produto[] {
  const base = primeiraPalavra(produto.nome);
  const ref = precoPorBase(produto, perfil);
  if (!base || ref === null || !produto.tamanho) return [];
  const lista: { p: Produto; v: number }[] = [];
  for (const p of todos) {
    if (p.id === produto.id || primeiraPalavra(p.nome) !== base) continue;
    if (!p.tamanho || p.tamanho.unidade !== produto.tamanho.unidade) continue;
    const v = precoPorBase(p, perfil);
    if (v !== null && v < ref * 0.95) lista.push({ p, v });
  }
  return lista.sort((a, b) => a.v - b.v).slice(0, limite).map((x) => x.p);
}

function precoPorBase(p: Produto, perfil: Perfil): number | null {
  const v = menorPrecoDoProduto(p, perfil);
  if (v === null || !p.tamanho || p.tamanho.valor <= 0) return null;
  return v / p.tamanho.valor;
}

function primeiraPalavra(nome: string): string {
  return normalizar(nome).split(' ')[0] ?? '';
}
