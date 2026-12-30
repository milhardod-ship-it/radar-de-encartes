// Formas de fazer a compra: tudo num mercado só ou dividida em dois. A tela mostra uma por vez, com os itens por mercado.
import { SO_UM_MERCADO, type Opcao, type ResultadoLista } from './lista';
import type { ItemLista, MercadoId } from './tipos';

export interface Plano {
  id: string;
  mercados: MercadoId[];
  total: number;
  encontrados: number;
  recomendado: boolean;
  grupos: { mercado: MercadoId; total: number; itens: { item: ItemLista; opcao: Opcao }[] }[];
  /** Itens sem oferta neste plano, com as opções que existem em outros mercados. */
  faltando: { item: ItemLista; opcoes: Opcao[] }[];
}

export function montarPlanos(r: ResultadoLista, economiaMinima: number): Plano[] {
  const planos: Plano[] = [];
  const criar = (mercados: MercadoId[], recomendado: boolean, onde?: Record<string, MercadoId>) => {
    const grupos = mercados.map((mercado) => ({ mercado, total: 0, itens: [] as Plano['grupos'][0]['itens'] }));
    const faltando: Plano['faltando'] = [];
    for (const { item, opcoes } of r.itens) {
      const opcao = opcoes.find((o) => o.mercado === (onde ? onde[item.produto] : mercados[0]));
      if (opcao) grupos.find((g) => g.mercado === opcao.mercado)!.itens.push({ item, opcao });
      else faltando.push({ item, opcoes });
    }
    for (const g of grupos) g.total = Math.round(g.itens.reduce((s, x) => s + x.opcao.subtotal, 0) * 100) / 100;
    planos.push({
      id: mercados.join('+'),
      mercados,
      recomendado,
      grupos,
      faltando,
      total: Math.round(grupos.reduce((s, g) => s + g.total, 0) * 100) / 100,
      encontrados: r.itens.length - faltando.length,
    });
  };
  const d = r.melhorDivisao;
  const temDivisao = !!d && d.mercados.length > 1 && economiaMinima < SO_UM_MERCADO;
  if (temDivisao && r.compensaDividir) criar(d.mercados, true, d.onde);
  r.porMercado.forEach((m, i) => criar([m.mercado], i === 0 && planos.length === 0));
  // Dividir existe mas não compensa: fica disponível logo depois do recomendado, sem ser sugerido.
  if (temDivisao && !r.compensaDividir) {
    criar(d.mercados, false, d.onde);
    planos.splice(1, 0, planos.pop()!);
  }
  return planos;
}
