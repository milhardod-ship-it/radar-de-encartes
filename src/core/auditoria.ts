// Auditoria dos preços (02/12/2026): confere cada oferta e cada produto antes de chegarem ao app.
// - "erro": dado impossível (preço zerado, app mais caro que sem app, "de" menor que o "por"…). Sai do app.
// - "alerta": suspeito, precisa de olho humano (diferença enorme entre mercados, mesmo mercado com 2 preços…).
// Usado pelo importador (tira as ofertas com erro e grava data/auditoria.json) e pelos testes.
import { precoParaTodos } from './precos';
import { agruparProdutos } from './produtos';
import type { Oferta } from './tipos';

export interface Achado {
  nivel: 'erro' | 'alerta';
  regra: string;
  produto: string;
  ofertas: string[];
  detalhe: string;
}

const PRECO_MAXIMO = 3000;
/** Diferença entre o mais caro e o mais barato (preço para todos) acima disso = provável junção errada. */
const RAZAO_SUSPEITA = 2.2;
/** Acima disso (mas abaixo da separação automática) vira alerta para o dono conferir no painel. */
const RAZAO_ALERTA = 1.6;

const reais = (v: number) => `R$ ${v.toFixed(2).replace('.', ',')}`;

/** Erros de uma oferta sozinha. */
export function errosDaOferta(o: Oferta): Achado[] {
  const achados: Achado[] = [];
  const erro = (regra: string, detalhe: string) => achados.push({ nivel: 'erro', regra, produto: o.produto, ofertas: [o.id], detalhe });
  if (!o.precos.length) erro('sem-preco', `${o.nome}: oferta sem nenhum preço`);
  for (const p of o.precos) {
    if (!Number.isFinite(p.valor) || p.valor <= 0) erro('preco-invalido', `${o.nome}: preço ${p.valor}`);
    else if (p.valor > PRECO_MAXIMO) erro('preco-alto-demais', `${o.nome}: ${reais(p.valor)}`);
  }
  const todos = precoParaTodos(o);
  for (const p of o.precos) {
    if (todos && p.exige.length > 0 && p.valor > todos.valor + 0.001)
      erro('app-mais-caro', `${o.nome}: com ${p.exige.join('+')} ${reais(p.valor)} > sem app ${reais(todos.valor)}`);
  }
  if (o.precoDe != null && todos && o.precoDe <= todos.valor + 0.001)
    erro('de-menor-que-por', `${o.nome}: "de" ${reais(o.precoDe)} ≤ "por" ${reais(todos.valor)}`);
  return achados;
}

/** Alertas que só aparecem olhando o produto inteiro (várias ofertas, vários mercados). */
export function alertasDosProdutos(ofertas: Oferta[]): Achado[] {
  const achados: Achado[] = [];
  for (const p of agruparProdutos(ofertas).values()) {
    const alerta = (regra: string, os: Oferta[], detalhe: string) =>
      achados.push({ nivel: 'alerta', regra, produto: p.id, ofertas: os.map((o) => o.id), detalhe });

    // Diferença enorme entre mercados (preço para todos): costuma ser junção de produtos diferentes.
    const menorPorMercado = new Map<string, { o: Oferta; v: number }>();
    for (const o of p.ofertas) {
      const v = precoParaTodos(o)?.valor;
      if (v == null) continue;
      const a = menorPorMercado.get(o.mercado);
      if (!a || v < a.v) menorPorMercado.set(o.mercado, { o, v });
    }
    if (menorPorMercado.size >= 2) {
      const ordem = [...menorPorMercado.values()].sort((a, b) => a.v - b.v);
      const [min, max] = [ordem[0], ordem[ordem.length - 1]];
      if (max.v / min.v > RAZAO_ALERTA)
        alerta('diferenca-suspeita', [min.o, max.o], `${p.nome} ${p.marca}: ${reais(min.v)} (${min.o.mercado}) × ${reais(max.v)} (${max.o.mercado})`);
    }

    // Mesmo mercado, mesmo encarte, preços diferentes para o mesmo produto: leitura duplicada ou variação mal separada.
    const porEncarte = new Map<string, Oferta[]>();
    for (const o of p.ofertas) porEncarte.set(o.encarte, [...(porEncarte.get(o.encarte) ?? []), o]);
    for (const [enc, os] of porEncarte) {
      const valores = new Set(os.map((o) => precoParaTodos(o)?.valor ?? 0));
      if (os.length > 1 && valores.size > 1)
        alerta('dois-precos-no-encarte', os, `${p.nome} ${p.marca} no ${enc}: ${[...valores].map(reais).join(' e ')}`);
    }
  }
  return achados;
}

/**
 * Trava contra comparação errada (roda no importador, depois da junção):
 * 1. o mesmo produto aparece 2+ vezes no MESMO encarte com preços diferentes ("Mortadela Aurora" tradicional e
 *    defumada, Salton brut e zero álcool…): são produtos diferentes que o nome não separou. Cada preço vira um
 *    produto à parte (id + "~1", "~2"…), que não compara com outros mercados;
 * 2. um preço 2,2× acima ou abaixo da mediana do produto (preço para todos): quase sempre junção errada. Cada
 *    mercado (ou só a oferta fora da curva) vira um produto à parte, até o dono juntar no painel
 *    (data/juncoes.json, "juntar").
 */
export function separarConflitos(ofertas: Oferta[], confirmados: Set<string> = new Set()): Oferta[] {
  const novoId = new Map<string, string>(); // oferta.id → produto novo
  for (const p of agruparProdutos(ofertas).values()) {
    const porEncarte = new Map<string, Oferta[]>();
    for (const o of p.ofertas) porEncarte.set(o.encarte, [...(porEncarte.get(o.encarte) ?? []), o]);
    let conflito = false;
    for (const os of porEncarte.values()) {
      const valores = [...new Set(os.map((o) => precoParaTodos(o)?.valor ?? 0))].sort((a, b) => a - b);
      if (os.length > 1 && valores.length > 1) {
        conflito = true;
        for (const o of os) novoId.set(o.id, `${p.id}~${valores.indexOf(precoParaTodos(o)?.valor ?? 0) + 1}`);
      }
    }
    if (conflito) continue;
    // Preço fora da curva: mais de 2,2× acima ou abaixo da mediana do produto. Com 3+ ofertas, só a fora da curva
    // sai (ex.: "Kit Limpador c/2" junto com o limpador avulso). Com 2 ofertas não dá para saber qual está errada:
    // cada mercado vira um produto à parte.
    if (confirmados.has(p.id)) continue;
    const comValor = p.ofertas.map((o) => ({ o, v: precoParaTodos(o)?.valor })).filter((x): x is { o: Oferta; v: number } => x.v != null);
    if (new Set(comValor.map((x) => x.o.mercado)).size < 2) continue;
    const ordenados = comValor.map((x) => x.v).sort((a, b) => a - b);
    const mediana = ordenados[Math.floor((ordenados.length - 1) / 2)];
    const fora = comValor.filter((x) => x.v / mediana > RAZAO_SUSPEITA || mediana / x.v > RAZAO_SUSPEITA);
    if (!fora.length) continue;
    if (comValor.length >= 3 && fora.length < comValor.length / 2) for (const x of fora) novoId.set(x.o.id, `${p.id}~fora-${x.o.mercado}`);
    else for (const x of comValor) novoId.set(x.o.id, `${p.id}~${x.o.mercado}`);
  }
  return ofertas.map((o) => (novoId.has(o.id) ? { ...o, produto: novoId.get(o.id)! } : o));
}

export function auditar(ofertas: Oferta[]): { erros: Achado[]; alertas: Achado[] } {
  return { erros: ofertas.flatMap(errosDaOferta), alertas: alertasDosProdutos(ofertas) };
}
