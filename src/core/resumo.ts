// Fonte única dos preços que o app mostra de um produto (02/12/2026).
// A linha do produto (busca, início) e a tela do produto usam ESTAS funções, para nunca mostrarem números
// diferentes. tests/consistencia.test.ts confere isso com os dados reais a cada build.
import { PERFIL_VAZIO, melhorPreco, precoParaTodos } from './precos';
import type { Produto } from './produtos';
import type { MercadoId, Oferta, Perfil, Preco } from './tipos';

export interface PrecoDoMercado {
  mercado: MercadoId;
  oferta: Oferta;
  preco: Preco;
  /** Outras ofertas do mesmo mercado com preço diferente (outro encarte: regional, "só hoje"…). A tela do produto
   * mostra todas, para que qualquer preço visto no app (vitrine, linha) apareça também ao abrir o produto. */
  outras: { oferta: Oferta; preco: Preco }[];
}

/**
 * Um preço por mercado (o menor que o perfil consegue pagar, entre todas as ofertas daquele mercado),
 * do mais barato para o mais caro. É exatamente o que a tela do produto lista.
 */
export function precosPorMercado(produto: Produto, perfil: Perfil): PrecoDoMercado[] {
  const porMercado = new Map<MercadoId, PrecoDoMercado>();
  for (const oferta of produto.ofertas) {
    const preco = melhorPreco(oferta, perfil);
    if (!preco) continue;
    const atual = porMercado.get(oferta.mercado);
    if (!atual) porMercado.set(oferta.mercado, { mercado: oferta.mercado, oferta, preco, outras: [] });
    else if (preco.valor < atual.preco.valor) {
      porMercado.set(oferta.mercado, { mercado: oferta.mercado, oferta, preco, outras: [...atual.outras, { oferta: atual.oferta, preco: atual.preco }] });
    } else atual.outras.push({ oferta, preco });
  }
  for (const m of porMercado.values()) {
    // Só as que têm preço diferente do principal, uma por valor, da mais barata para a mais cara.
    const vistos = new Set([m.preco.valor]);
    m.outras = m.outras
      .sort((a, b) => a.preco.valor - b.preco.valor)
      .filter((x) => !vistos.has(x.preco.valor) && !!vistos.add(x.preco.valor));
  }
  return [...porMercado.values()].sort((a, b) => a.preco.valor - b.preco.valor || a.mercado.localeCompare(b.mercado));
}

export interface ResumoLinha {
  /** Menor preço possível (com app, se for o caso). Igual ao 1º da aba "Com app" da tela do produto. */
  melhor: PrecoDoMercado | null;
  melhorComApp: boolean;
  /** Menor preço para todos. Igual ao 1º da aba "Sem app". */
  semApp: PrecoDoMercado | null;
  /** Comparação (só com 2+ mercados): mais caro − mais barato, ambos da aba "Com app". */
  comparacao: { mais: PrecoDoMercado; aMais: number; outros: MercadoId[] } | null;
  /** Desconto do encarte em R$: "de" − preço para todos, da mesma oferta (o "de" do encarte é sempre sobre o preço sem app). */
  economiaDesconto: number;
}

export function resumoLinha(produto: Produto, todos: Perfil): ResumoLinha {
  const comApp = precosPorMercado(produto, todos);
  const semApp = precosPorMercado(produto, PERFIL_VAZIO);
  const melhor = comApp[0] ?? null;
  const comparacao =
    comApp.length >= 2
      ? { mais: comApp[comApp.length - 1], aMais: comApp[comApp.length - 1].preco.valor - comApp[0].preco.valor, outros: comApp.slice(1).map((x) => x.mercado) }
      : null;
  const de = melhor?.oferta.precoDe;
  const porDaOferta = melhor ? precoParaTodos(melhor.oferta)?.valor : undefined;
  return {
    melhor,
    melhorComApp: !!melhor && melhor.preco.exige.length > 0,
    semApp: semApp[0] ?? null,
    comparacao,
    economiaDesconto: de && porDaOferta != null && de > porDaOferta ? de - porDaOferta : 0,
  };
}
