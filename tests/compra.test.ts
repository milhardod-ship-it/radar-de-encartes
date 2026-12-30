// Compra em um minuto: leitura do texto, necessidade × oferta, marca preferida e link da lista.
import { describe, expect, it } from 'vitest';
import { compararBusca, filtrarCatalogo, montarCatalogo } from '../src/core/comparar';
import { atendeAoEscrito, opcoesDe } from '../src/core/opcoes';
import { montarPlanos } from '../src/core/planos';
import { estaValida } from '../src/core/precos';
import { MAPA_ENCARTES, TODAS_OFERTAS } from '../src/dados';
import { IDS_ILUSTRADOS } from '../src/ui/Ilustracao';
import { codificarLista, decodificarLista } from '../src/core/compartilhar';
import { COMPRAS_PRONTAS } from '../src/core/comprasProntas';
import { SO_UM_MERCADO, calcularLista } from '../src/core/lista';
import { MARCAS_CONHECIDAS } from '../src/core/marcas';
import { NECESSIDADES, candidatas, marcasDoItem } from '../src/core/necessidades';
import { agruparProdutos } from '../src/core/produtos';
import { extrairTamanho } from '../src/core/texto';
import { lerLista } from '../src/core/textoLista';
import type { MercadoId, Oferta } from '../src/core/tipos';

let seq = 0;
function of(mercado: MercadoId, nome: string, marca: string, tam: string, valor: number, app?: number): Oferta {
  const { tamanho, porKg } = extrairTamanho(tam);
  return {
    id: `o${++seq}`, mercado, encarte: 'e', produto: `${nome}-${marca}-${tam}`, nome, marca, original: `${nome} ${marca} ${tam}`,
    categoria: 'Mercearia', tamanho, porKg, revisado: true,
    precos: [{ valor, exige: [] }, ...(app ? [{ valor: app, exige: ['mundial-total' as const] }] : [])],
  };
}
const OFERTAS = [
  of('guanabara', 'Arroz', 'Ouro Nobre', '5kg', 19.95),
  of('dom', 'Arroz LF', 'Rizzitto', '5kg', 18.99),
  of('mundial', 'Arroz Integral', 'Tio João', '1kg', 9.99),
  of('guanabara', 'Café Tradicional', 'Pilão', '500g', 21.9),
  of('dom', 'Café Tradicional', 'Bom Dia', '500g', 15.9),
  of('mundial', 'Café em Cápsulas', 'Pilão', '52g', 16.27),
  of('mundial', 'Café', '3 Corações', '500g', 24.9, 19.9),
  of('guanabara', 'Peito de Frango', 'Sadia', 'kg', 14.95),
  of('dom', 'Filé de Peito de Frango', 'Seara', '800g', 15.92),
  of('dom', 'Sabonete Tab', 'Dove', '85g', 3.49),
  of('guanabara', 'Queijo Mussarela', 'Scala', '150g', 9.9),
];
const NADA = { programas: [] };
const ler = (t: string) => lerLista(t, OFERTAS, MARCAS_CONHECIDAS);
const um = (t: string) => {
  const r = ler(t);
  expect(r, t).toHaveLength(1);
  return { q: r[0].quantidade, rotulo: r[0].rotulo, marcas: r[0].busca.marcas };
};

describe('opções enquanto a pessoa escreve', () => {
  const lista = [
    of('guanabara', 'Coxa com Sobrecoxa de Frango', 'Lar', 'kg', 7.99),
    of('dom', 'Filé de Peito de Frango', 'Seara', 'kg', 17.98),
    of('guanabara', 'Peito de Frango', 'Coopavel', 'kg', 13.98),
    of('mundial', 'Moela de Frango', 'Levida', 'kg', 11.9),
    of('mundial', 'Salsicha Hot Dog', 'Sadia', 'kg', 9.9),
    of('dom', 'Sal Refinado', 'Cisne', '1kg', 2.19),
    of('dom', 'Carne Bovina Acém', '', 'kg', 36.98),
    of('dom', 'Cupim Bovino', 'Friboi', 'kg', 59.9),
  ].map((o) => ({ ...o, categoria: 'Açougue' as const }));
  const op = (t: string) => {
    const o = opcoesDe(ler(t)[0], montarCatalogo(lista, NADA), agruparProdutos(lista).values(), lista, NADA);
    return { tipos: o.tipos.map((x) => x.busca.nec), outras: o.outras.map((p) => p.nome), semOferta: o.semOferta };
  };
  it('"frango" mostra todos os cortes, sem escolher um pela pessoa', () => {
    expect(ler('2 kg de frango')[0]).toMatchObject({ grupo: 'frango', quantidade: 2 });
    const r = op('frango');
    expect(r.tipos).toEqual(['file-peito', 'peito-frango', 'coxa-sobrecoxa']);
    expect(r.outras).toEqual(['Moela de Frango']);
    expect(r.semOferta).toContain('Frango inteiro');
  });
  it('já aparece com a palavra pela metade; corte escrito não é grupo', () => {
    expect(op('fran').tipos).toEqual(expect.arrayContaining(['file-peito', 'coxa-sobrecoxa']));
    expect(ler('peito de frango')[0].grupo).toBeUndefined();
    expect(ler('frango a passarinho')[0]).toMatchObject({ busca: { nec: 'frango-passarinho' } });
  });
  it('"carne" traz cortes sem a palavra no nome e aceita quilos', () => {
    expect(ler('2 kg de carne')[0]).toMatchObject({ grupo: 'carne', quantidade: 2 });
    expect(op('carne')).toMatchObject({ tipos: ['acem'], outras: ['Cupim Bovino'] });
  });
  it('palavra completa não acha outra parecida', () => {
    expect(op('sal')).toMatchObject({ tipos: ['sal'], outras: [] });
  });
  it('o corte escolhido responde ao que foi escrito', () => {
    const [frango] = ler('frango');
    expect(atendeAoEscrito({ produto: '~coxa-sobrecoxa||', quantidade: 1, busca: { nec: 'coxa-sobrecoxa' } }, frango)).toBe(true);
    expect(atendeAoEscrito({ produto: '~arroz||5000', quantidade: 1, busca: { nec: 'arroz' } }, frango)).toBe(false);
  });
});

describe('comparação justa', () => {
  it('não compara versão especial com o produto comum', () => {
    const lista = [
      of('guanabara', 'Leite Condensado Semidesnatado', 'Italac', '395g', 4.99),
      of('mundial', 'Leite Condensado Zero', 'São Lourenço', '335g', 23.5),
      of('guanabara', 'Queijo Minas Frescal', 'Barão', 'kg', 35.98),
      of('mundial', 'Queijo Minas Padrão', 'Cambuquira', 'kg', 63),
      of('guanabara', 'Peito de Frango (frios)', 'Sadia', 'kg', 35.99),
      of('dom', 'Shampoo Kids', 'Huggies', '360ml', 17.99),
    ];
    expect(compararBusca({ nec: 'leite-condensado', tam: 395 }, lista, NADA).map((l) => l.mercado)).toEqual(['guanabara']);
    expect(compararBusca({ nec: 'queijo-minas' }, lista, NADA).map((l) => l.mercado)).toEqual(['guanabara']);
    expect(compararBusca({ nec: 'peito-frango' }, lista, NADA)).toEqual([]);
    expect(compararBusca({ nec: 'shampoo', tam: 350 }, lista, NADA)).toEqual([]);
  });
});

describe('lerLista', () => {
  it.each([
    ['2 leites', 2, 'Leite 1 L'],
    ['arroz 5kg', 1, 'Arroz 5 kg'],
    ['3 kg de açúcar', 3, 'Açúcar 1 kg'],
    ['açúcar cristal', 1, 'Açúcar cristal 1 kg'],
    ['1,5kg de frango', 1.5, 'Frango inteiro'],
    ['500g de mussarela', 0.5, 'Queijo mussarela'],
    ['30 ovos', 1, 'Ovos 30 un'],
    ['duas dúzias de ovos', 1, 'Ovos 24 un'],
    ['- [ ] 3x detergente', 3, 'Detergente 500 ml'],
    ['biscoito água e sal', 1, 'Biscoito cream cracker 170 g'],
    ['coxa e sobrecoxa 2kg', 2, 'Coxa e sobrecoxa'],
    ['pão de queijo', 1, 'Pão de queijo 1 kg'],
    ['queijo coalho', 1, 'Queijo coalho'],
    ['ração', 1, 'Ração'],
  ])('%s', (texto, q, rotulo) => expect(um(texto)).toMatchObject({ q, rotulo }));

  it('separa por linha, vírgula e "e", e junta repetidos', () => {
    expect(ler('arroz, feijão e café\n2 cafés').map((i) => [i.quantidade, i.rotulo])).toEqual([
      [1, 'Arroz 5 kg'], [1, 'Feijão preto 1 kg'], [3, 'Café 500 g'],
    ]);
  });

  it('entende a marca preferida', () => {
    expect(um('café pilão')).toMatchObject({ rotulo: 'Café 500 g', marcas: ['Pilão'] });
    expect(um('2 cafés 3 corações')).toMatchObject({ q: 2, marcas: ['3 Corações'] });
    expect(um('coca cola 2l')).toMatchObject({ rotulo: 'Refrigerante 2 L', marcas: ['Coca-Cola'] });
    expect(um('leite ninho')).toMatchObject({ rotulo: 'Leite em pó 400 g', marcas: ['Ninho'] });
    expect(um('arroz').marcas).toBeUndefined();
  });

  it('não quebra com texto estranho', () => {
    for (const t of ['', '   ', ',,,;', '123', '🛒🛒', '((((', 'x', '9999999 arroz']) expect(() => ler(t)).not.toThrow();
    expect(ler('9999999 arroz')[0].quantidade).toBe(99);
  });
});

describe('necessidade × ofertas', () => {
  const nomes = (nec: string, mais = {}) => candidatas({ nec, ...mais }, OFERTAS).map((c) => c.oferta.marca);
  it('qualquer marca compara mercados diferentes; tipos diferentes ficam fora', () => {
    expect(nomes('arroz')).toEqual(['Ouro Nobre', 'Rizzitto']);
    expect(nomes('cafe')).toEqual(['Pilão', 'Bom Dia', '3 Corações']); // sem a cápsula
    expect(nomes('arroz', { extras: ['integral'], tam: 1000 })).toEqual(['Tio João']);
  });
  it('marca presa só aceita as marcas escolhidas', () => {
    expect(nomes('cafe', { marcas: ['Pilão'] })).toEqual(['Pilão']);
    expect(nomes('cafe', { marcas: ['pilao', '3 Corações'] })).toEqual(['Pilão', '3 Corações']);
    expect(nomes('cafe', { marcas: ['Melitta'] })).toEqual([]);
    expect(marcasDoItem({ nec: 'arroz' }, OFERTAS)).toContain('Rizzitto');
  });
  it('bandeja vira preço por quilo; porção pequena não entra', () => {
    const porQuilo = (nec: string) => candidatas({ nec }, OFERTAS).map((x) => +(x.oferta.precos[0].valor * x.fator).toFixed(2));
    expect(porQuilo('peito-frango')).toEqual([14.95]); // com osso não disputa com filé
    expect(porQuilo('file-peito')).toEqual([19.9]);
    expect(nomes('mussarela')).toEqual([]);
  });
});

describe('calcularLista com necessidades', () => {
  it('escolhe a oferta mais barata de cada mercado e respeita a marca', () => {
    const livre = calcularLista(ler('arroz, 2 cafés'), OFERTAS, NADA);
    expect(livre.melhorUnico).toMatchObject({ mercado: 'dom', total: 50.79, encontrados: 2 });
    const pilao = calcularLista(ler('arroz, 2 cafés pilão'), OFERTAS, NADA);
    expect(pilao.melhorUnico).toMatchObject({ mercado: 'guanabara', total: 63.75, encontrados: 2 });
  });
  it('preço de app só entra para quem tem o app', () => {
    const itens = ler('café 3 corações');
    expect(calcularLista(itens, OFERTAS, NADA).melhorUnico?.total).toBe(24.9);
    expect(calcularLista(itens, OFERTAS, { programas: ['mundial-total'] }).melhorUnico?.total).toBe(19.9);
  });
  it('quem só quer um mercado nunca recebe divisão', () => {
    const itens = ler('café 3 corações, arroz 5kg, peito de frango');
    expect(calcularLista(itens, OFERTAS, NADA).compensaDividir).toBe(true);
    expect(calcularLista(itens, OFERTAS, NADA, SO_UM_MERCADO).compensaDividir).toBe(false);
  });
});

describe('link da lista', () => {
  it('vai e volta igual', () => {
    const itens = ler('2 cafés pilão, 1,5 kg de frango, arroz integral 1kg, queijo coalho');
    expect(decodificarLista(codificarLista(itens, new Map()))).toEqual(
      itens.map(({ produto, quantidade, busca, rotulo }) => ({ produto, quantidade, busca, rotulo })),
    );
  });
  it('ignora link quebrado ou malicioso', () => {
    const cod = (v: unknown) => Buffer.from(JSON.stringify(v)).toString('base64url');
    for (const c of ['', '%%%', 'abc', cod({ a: 1 }), cod([1, null, []]), cod([[1, 'naoexiste', [], 0, []]]), 'a'.repeat(20000)]) expect(decodificarLista(c)).toEqual([]);
    const [i] = decodificarLista(cod([[1e9, 'arroz', [{}, 'x'.repeat(99)], -5, [7]]]));
    expect(i).toMatchObject({ quantidade: 99, busca: { nec: 'arroz' }, rotulo: 'Arroz 5 kg' });
  });
});

describe('dicionário', () => {
  it('ids e termos não se repetem', () => {
    const termos = NECESSIDADES.flatMap((n) => n.termos);
    expect(new Set(NECESSIDADES.map((n) => n.id)).size).toBe(NECESSIDADES.length);
    expect(termos.filter((t, i) => termos.indexOf(t) !== i)).toEqual([]);
  });
  it.each(COMPRAS_PRONTAS.map((c) => [c.nome, c.texto]))('compra pronta "%s" é toda entendida', (_, texto) => {
    const itens = ler(texto);
    expect(itens).toHaveLength(texto.replace(/(\d),(\d)/g, '$1.$2').split(',').length);
    for (const i of itens) expect(i.busca.nec && !i.busca.extras, i.rotulo).toBeTruthy();
  });
});

describe('comparação e planos', () => {
  it('ordena os mercados do mais barato ao mais caro e avisa do preço de app', () => {
    const l = compararBusca({ nec: 'cafe' }, OFERTAS, NADA);
    expect(l.map((x) => [x.mercado, x.melhor.valor])).toEqual([['dom', 15.9], ['guanabara', 21.9], ['mundial', 24.9]]);
    expect(l[2].comApp?.valor).toBe(19.9);
    expect(compararBusca({ nec: 'cafe' }, OFERTAS, { programas: ['mundial-total'] })[1]).toMatchObject({ mercado: 'mundial', melhor: { valor: 19.9 }, comApp: null });
  });
  it('"arroz" e "arroz 5 kg" são o mesmo item na lista', () => {
    expect(ler('arroz\n2 arroz 5kg').map((i) => i.quantidade)).toEqual([3]);
  });
  it('busca acha pelo começo da palavra', () => {
    expect(filtrarCatalogo(montarCatalogo(OFERTAS, NADA), 'arr').map((x) => x.busca.nec)).toEqual(['arroz']);
  });
  it('todo item do dicionário tem desenho', () => {
    expect(NECESSIDADES.filter((n) => !IDS_ILUSTRADOS.includes(n.id)).map((n) => n.id)).toEqual([]);
  });
  // Dados reais: o preço da linha do Início, o da comparação e o da compra têm que ser o mesmo.
  it.each(['2026-12-03', '2026-12-08', '2026-12-30', '2027-01-02'])('números batem em todo o app (%s)', (dia) => {
    const validas = TODAS_OFERTAS.filter((o) => estaValida(o, MAPA_ENCARTES, dia));
    const catalogo = montarCatalogo(validas, NADA);
    expect(catalogo.length).toBeGreaterThan(20);
    const itens = catalogo.map((c, i) => ({ produto: `i${i}`, quantidade: 1, busca: c.busca }));
    const r = calcularLista(itens, validas, NADA);
    catalogo.forEach((c, i) => expect(r.itens[i].opcoes.map((o) => [o.mercado, o.unitario]).sort()).toEqual(c.linhas.map((l) => [l.mercado, l.melhor.valor]).sort()));
    const planos = montarPlanos(r, 10);
    for (const p of planos) {
      expect(p.encontrados + p.faltando.length).toBe(itens.length);
      if (p.mercados.length === 1) expect(p.total).toBeCloseTo(r.porMercado.find((m) => m.mercado === p.mercados[0])!.total, 2);
      else expect(p.total).toBeCloseTo(r.melhorDivisao!.total, 2);
    }
    expect(planos.filter((p) => p.recomendado)).toHaveLength(1);
    expect(planos[0].recomendado).toBe(true);
  });
});
