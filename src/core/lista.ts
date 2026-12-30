import { candidatas, type Candidata } from './necessidades';
import { melhorPreco } from './precos';
import type { ItemLista, MercadoId, Oferta, Perfil, Preco } from './tipos';

/** Abaixo desta economia, dividir a compra entre 2 mercados "não compensa a viagem". */
export const ECONOMIA_MINIMA_PARA_DIVIDIR = 10;

/** Valor de `economiaMinima` para quem só quer ir a um mercado. */
export const SO_UM_MERCADO = 9999;

export interface Opcao {
  mercado: MercadoId;
  oferta: Oferta;
  preco: Preco;
  /** Preço que entra na conta: o da embalagem ou, em item por peso, o do quilo. */
  unitario: number;
  /** unitário × quantidade */
  subtotal: number;
}

export interface ResultadoItem {
  item: ItemLista;
  /** Melhor opção em cada mercado que tem o produto, do mais barato ao mais caro. */
  opcoes: Opcao[];
}

export interface ResultadoMercado {
  mercado: MercadoId;
  total: number;
  encontrados: number;
  faltando: string[];
}

export interface Divisao {
  mercados: MercadoId[];
  total: number;
  encontrados: number;
  /** Em qual mercado comprar cada produto. */
  onde: Record<string, MercadoId>;
}

export interface ResultadoLista {
  itens: ResultadoItem[];
  porMercado: ResultadoMercado[];
  /** Melhor compra num mercado só (mais itens; empate → menor total). */
  melhorUnico: ResultadoMercado | null;
  /** Melhor compra em até 2 mercados. */
  melhorDivisao: Divisao | null;
  /** Quanto a divisão economiza em relação ao melhor mercado único (mesmos itens). */
  economiaDivisao: number;
  /** Economia só nos itens que o mercado único também tem (vale mesmo quando a divisão encontra mais itens). */
  economiaMesmosItens: number;
  /** A divisão encontra itens que o mercado único não tem. */
  divisaoCobreMais: boolean;
  compensaDividir: boolean;
}

/**
 * Calcula a lista de compras: quanto custa em cada mercado e a melhor forma de comprar.
 * `ofertas` deve conter só ofertas válidas (e da região do usuário).
 */
export function calcularLista(
  itens: ItemLista[],
  ofertas: Oferta[],
  perfil: Perfil,
  economiaMinima = ECONOMIA_MINIMA_PARA_DIVIDIR,
): ResultadoLista {
  const porProduto = new Map<string, Oferta[]>();
  for (const o of ofertas) {
    const l = porProduto.get(o.produto);
    if (l) l.push(o);
    else porProduto.set(o.produto, [o]);
  }

  const resultadoItens: ResultadoItem[] = itens.map((item) => {
    const melhorPorMercado = new Map<MercadoId, Opcao>();
    const possiveis: Candidata[] = item.busca
      ? candidatas(item.busca, ofertas)
      : (porProduto.get(item.produto) ?? []).map((oferta) => ({ oferta, fator: 1 }));
    for (const { oferta, fator } of possiveis) {
      const preco = melhorPreco(oferta, perfil);
      if (!preco) continue;
      const unitario = arred(preco.valor * fator);
      const atual = melhorPorMercado.get(oferta.mercado);
      if (!atual || unitario < atual.unitario) {
        melhorPorMercado.set(oferta.mercado, {
          mercado: oferta.mercado,
          oferta,
          preco,
          unitario,
          subtotal: arred(unitario * item.quantidade),
        });
      }
    }
    const opcoes = [...melhorPorMercado.values()].sort((a, b) => a.subtotal - b.subtotal);
    return { item, opcoes };
  });

  const mercados = [...new Set(resultadoItens.flatMap((r) => r.opcoes.map((o) => o.mercado)))].sort();

  const porMercado: ResultadoMercado[] = mercados
    .map((mercado) => {
      let total = 0;
      let encontrados = 0;
      const faltando: string[] = [];
      for (const r of resultadoItens) {
        const op = r.opcoes.find((o) => o.mercado === mercado);
        if (op) {
          total += op.subtotal;
          encontrados++;
        } else faltando.push(r.item.produto);
      }
      return { mercado, total: arred(total), encontrados, faltando };
    })
    .sort((a, b) => b.encontrados - a.encontrados || a.total - b.total);

  const melhorUnico = porMercado[0] ?? null;

  // Testa todos os pares de mercados (e cada mercado sozinho).
  let melhorDivisao: Divisao | null = null;
  const combinacoes: MercadoId[][] = mercados.map((m) => [m]);
  for (let i = 0; i < mercados.length; i++)
    for (let j = i + 1; j < mercados.length; j++) combinacoes.push([mercados[i], mercados[j]]);

  for (const combo of combinacoes) {
    let total = 0;
    let encontrados = 0;
    const onde: Record<string, MercadoId> = {};
    for (const r of resultadoItens) {
      const op = r.opcoes.find((o) => combo.includes(o.mercado)); // opcoes já ordenadas
      if (op) {
        total += op.subtotal;
        encontrados++;
        onde[r.item.produto] = op.mercado;
      }
    }
    // Só conta como divisão se os 2 mercados forem realmente usados.
    const usados = combo.filter((m) => Object.values(onde).includes(m));
    const candidato: Divisao = { mercados: usados, total: arred(total), encontrados, onde };
    if (
      !melhorDivisao ||
      candidato.encontrados > melhorDivisao.encontrados ||
      (candidato.encontrados === melhorDivisao.encontrados && candidato.total < melhorDivisao.total - 0.001)
    ) {
      melhorDivisao = candidato;
    }
  }

  let economiaDivisao = 0;
  let economiaMesmosItens = 0;
  let divisaoCobreMais = false;
  if (melhorDivisao && melhorUnico && melhorDivisao.mercados.length > 1) {
    divisaoCobreMais = melhorDivisao.encontrados > melhorUnico.encontrados;
    if (!divisaoCobreMais) economiaDivisao = arred(melhorUnico.total - melhorDivisao.total);
    for (const r of resultadoItens) {
      const noUnico = r.opcoes.find((o) => o.mercado === melhorUnico.mercado);
      const naDivisao = r.opcoes.find((o) => o.mercado === melhorDivisao!.onde[r.item.produto]);
      if (noUnico && naDivisao) economiaMesmosItens += noUnico.subtotal - naDivisao.subtotal;
    }
    economiaMesmosItens = arred(economiaMesmosItens);
  }
  const compensaDividir =
    economiaMinima < SO_UM_MERCADO &&
    !!melhorDivisao && melhorDivisao.mercados.length > 1 && (divisaoCobreMais || economiaDivisao >= economiaMinima);

  return {
    itens: resultadoItens,
    porMercado,
    melhorUnico,
    melhorDivisao,
    economiaDivisao,
    economiaMesmosItens,
    divisaoCobreMais,
    compensaDividir,
  };
}

function arred(n: number): number {
  return Math.round(n * 100) / 100;
}
