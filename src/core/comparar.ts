// Comparação por necessidade: "Arroz 5 kg" em cada mercado, do mais barato ao mais caro.
// Mesma regra da lista de compras (melhorPreco do perfil × fator de peso), para os números baterem em todo o app.
import { GRUPOS, NECESSIDADES, candidatas, ofertasDoTipo } from './necessidades';
import { melhorPreco, menorPrecoPossivel } from './precos';
import { normalizar } from './texto';
import type { Busca, MercadoId, Oferta, Perfil, Preco } from './tipos';

export interface OfertaComparada {
  oferta: Oferta;
  preco: Preco;
  /** Preço comparável: da embalagem ou, em item por peso, do quilo. */
  valor: number;
}

export interface LinhaMercado {
  mercado: MercadoId;
  melhor: OfertaComparada;
  /** As outras ofertas do mesmo mercado que atendem ao pedido, da mais barata à mais cara. */
  outras: OfertaComparada[];
  /** Preço menor que existe neste mercado para quem tem o app/clube (só quando a pessoa ainda não marcou no Perfil). */
  comApp: OfertaComparada | null;
}

const arred = (x: number) => Math.round(x * 100) / 100;

export function compararBusca(busca: Busca, ofertas: Oferta[], perfil: Perfil): LinhaMercado[] {
  const porMercado = new Map<MercadoId, { pagas: OfertaComparada[]; app: OfertaComparada | null }>();
  for (const { oferta, fator } of candidatas(busca, ofertas)) {
    const g = porMercado.get(oferta.mercado) ?? { pagas: [], app: null };
    porMercado.set(oferta.mercado, g);
    const preco = melhorPreco(oferta, perfil);
    if (preco) g.pagas.push({ oferta, preco, valor: arred(preco.valor * fator) });
    const menor = menorPrecoPossivel(oferta);
    if (menor && menor.exige.length > 0) {
      const valor = arred(menor.valor * fator);
      if (!g.app || valor < g.app.valor) g.app = { oferta, preco: menor, valor };
    }
  }
  const linhas: LinhaMercado[] = [];
  for (const [mercado, g] of porMercado) {
    if (g.pagas.length === 0) continue;
    g.pagas.sort((a, b) => a.valor - b.valor);
    const [melhor, ...outras] = g.pagas;
    linhas.push({ mercado, melhor, outras, comApp: g.app && g.app.valor < melhor.valor - 0.001 ? g.app : null });
  }
  return linhas.sort((a, b) => a.melhor.valor - b.melhor.valor || a.mercado.localeCompare(b.mercado));
}

export interface ItemCatalogo {
  busca: Busca;
  linhas: LinhaMercado[];
  /** Diferença em R$ entre o mercado mais caro e o mais barato (0 com um mercado só). */
  diferenca: number;
}

/** Itens que mais entram numa compra de casa vêm primeiro na vitrine. */
export const MAIS_COMPRADOS = [
  'arroz', 'cafe', 'leite', 'feijao-preto', 'ovos', 'file-peito', 'peito-frango', 'carne-moida', 'oleo', 'acucar', 'papel-higienico', 'mussarela',
  'sabao-po', 'coxa-sobrecoxa', 'detergente', 'linguica', 'macarrao', 'molho-tomate', 'margarina', 'pao-forma', 'presunto',
  'achocolatado', 'refrigerante', 'banana', 'tomate', 'batata', 'cebola', 'amaciante', 'sabonete', 'creme-dental', 'cerveja',
];

/**
 * Um cartão por item do dicionário que está em oferta hoje, no tamanho que mais mercados anunciam.
 * Ordem: dá para comparar (2+ mercados) primeiro; dentro disso, os mais comprados.
 */
export function montarCatalogo(ofertas: Oferta[], perfil: Perfil): ItemCatalogo[] {
  const itens: ItemCatalogo[] = [];
  for (const nec of NECESSIDADES) {
    const doTipo = ofertasDoTipo({ nec: nec.id }, ofertas);
    if (doTipo.length === 0) continue;
    let melhor: ItemCatalogo | null = null;
    for (const tam of nec.tamanhos.length ? nec.tamanhos.map((t) => t.alvo) : [undefined]) {
      const busca: Busca = tam === undefined ? { nec: nec.id } : { nec: nec.id, tam };
      const linhas = compararBusca(busca, doTipo, perfil);
      if (linhas.length > (melhor?.linhas.length ?? 0))
        melhor = { busca, linhas, diferenca: arred(linhas[linhas.length - 1].melhor.valor - linhas[0].melhor.valor) };
    }
    if (melhor) itens.push(melhor);
  }
  const posicao = (x: ItemCatalogo) => {
    const i = MAIS_COMPRADOS.indexOf(x.busca.nec!);
    return i < 0 ? MAIS_COMPRADOS.length : i;
  };
  return itens.sort((a, b) => Number(b.linhas.length > 1) - Number(a.linhas.length > 1) || posicao(a) - posicao(b));
}

/** Itens do catálogo cujo nome ou apelido começa com as palavras digitadas ("caf" acha Café e Café solúvel). */
export function filtrarCatalogo(catalogo: ItemCatalogo[], texto: string): ItemCatalogo[] {
  const palavras = normalizar(texto).split(' ').filter((p) => p.length > 1);
  if (palavras.length === 0) return [];
  const grupo = GRUPOS[palavras.join(' ')] ?? GRUPOS[palavras.join(' ').replace(/s$/, '')];
  if (grupo) return grupo.itens.flatMap((id) => catalogo.filter((x) => x.busca.nec === id));
  return catalogo.filter(({ busca }) => {
    const nec = NECESSIDADES.find((x) => x.id === busca.nec)!;
    return [normalizar(nec.nome), ...nec.termos].some((t) => palavras.every((p) => t.split(' ').some((x) => x.startsWith(p))));
  });
}
