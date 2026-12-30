// Lista por WhatsApp: um texto legível + um link que abre a mesma lista no app de quem recebe.
// O link leva a lista depois do "#", que o navegador não envia para nenhum servidor.
import { POR_ID, ehPorQuilo, rotuloDaBusca } from './necessidades';
import { chaveDaBusca, type ItemLido } from './textoLista';
import { normalizar } from './texto';
import type { Busca, ItemLista } from './tipos';

export const PREFIXO_LINK = '#lista=';

/** Quantidade para mostrar: "2 ×" ou, em item por peso, "1,5 kg de". */
export function formatarQuantidade(item: ItemLista): string {
  const n = item.quantidade.toLocaleString('pt-BR');
  return ehPorQuilo(item.busca) ? `${n} kg de` : item.quantidade > 1 ? `${n} ×` : '';
}

/** Só os itens genéricos viajam no link; produto exato muda de id conforme o encarte. */
export function codificarLista(itens: ItemLista[], rotulos: Map<string, string>): string {
  const dados = itens.map((i) =>
    i.busca
      ? [i.quantidade, i.busca.nec ?? '', i.busca.extrasTexto ?? i.busca.extras ?? [], i.busca.tam ?? 0, i.busca.marcas ?? []]
      : [i.quantidade, '', (rotulos.get(i.produto) ?? i.produto).split(/\s+/).slice(0, 6), 0, []],
  );
  const bytes = new TextEncoder().encode(JSON.stringify(dados));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** Lê o link. Vem de fora: confere tudo e descarta o que não for válido. */
export function decodificarLista(codigo: string): ItemLido[] {
  if (codigo.length > 12000) return [];
  let dados: unknown;
  try {
    const bin = atob(codigo.replace(/-/g, '+').replace(/_/g, '/'));
    dados = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))));
  } catch {
    return [];
  }
  if (!Array.isArray(dados)) return [];
  const textos = (v: unknown, max: number) =>
    Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && x.length > 0 && x.length <= 40).slice(0, max) : [];
  const r = new Map<string, ItemLido>();
  for (const linha of dados.slice(0, 80)) {
    if (!Array.isArray(linha)) continue;
    const [q, nec, extras, tam, marcas] = linha as unknown[];
    const busca: Busca = {};
    if (typeof nec === 'string' && POR_ID.has(nec)) busca.nec = nec;
    const palavras = textos(extras, 6)
      .map((x) => ({ norm: normalizar(x).split(' ')[0], x }))
      .filter((p) => p.norm);
    if (palavras.length) {
      busca.extras = palavras.map((p) => p.norm);
      busca.extrasTexto = palavras.map((p) => p.x);
    }
    if (typeof tam === 'number' && tam > 0 && tam <= 100000) busca.tam = tam;
    const m = textos(marcas, 8);
    if (m.length) busca.marcas = m;
    if (!busca.nec && !busca.extras) continue;
    const passo = ehPorQuilo(busca) ? 0.5 : 1;
    const quantidade = typeof q === 'number' && Number.isFinite(q) ? Math.min(99, Math.max(passo, Math.round(q / passo) * passo)) : 1;
    const produto = chaveDaBusca(busca);
    r.set(produto, { produto, quantidade, busca, rotulo: rotuloDaBusca(busca) });
  }
  return [...r.values()];
}
