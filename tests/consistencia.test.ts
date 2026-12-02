// Trava contra preço errado na tela (02/12/2026): roda com os DADOS REAIS (data/ofertas.json) em cada dia com
// encarte valendo. Se falhar, o build falha e nada vai para o ar.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { auditar } from '../src/core/auditoria';
import { PERFIL_VAZIO, estaValida } from '../src/core/precos';
import { agruparProdutos } from '../src/core/produtos';
import { precosPorMercado, resumoLinha } from '../src/core/resumo';
import { extrairTamanho } from '../src/core/texto';
import type { Encarte, Oferta, Perfil, ProgramaId } from '../src/core/tipos';
import { PROGRAMAS } from '../src/dados';

const RAIZ = join(__dirname, '..');
const ofertas: Oferta[] = JSON.parse(readFileSync(join(RAIZ, 'data/ofertas.json'), 'utf8'));
const encartes: Encarte[] = JSON.parse(readFileSync(join(RAIZ, 'data/encartes.json'), 'utf8'));
const mapa = new Map(encartes.map((e) => [e.id, e]));
const TODOS: Perfil = { programas: Object.keys(PROGRAMAS) as ProgramaId[] };
const dias = [...new Set(encartes.map((e) => e.inicio))].sort();

describe('dados reais: o que a linha mostra é o que a tela do produto mostra', () => {
  it.each(dias)('dia %s', (dia) => {
    const validas = ofertas.filter((o) => estaValida(o, mapa, dia));
    for (const p of agruparProdutos(validas).values()) {
      const r = resumoLinha(p, TODOS);
      const telaComApp = precosPorMercado(p, TODOS);
      const telaSemApp = precosPorMercado(p, PERFIL_VAZIO);
      const ctx = `${dia} ${p.id}`;
      // Preço grande da linha = 1º da aba "Com app"; "Sem app: …" = 1º da aba "Sem app".
      expect(r.melhor?.preco.valor, ctx).toBe(telaComApp[0]?.preco.valor);
      expect(r.melhor?.mercado, ctx).toBe(telaComApp[0]?.mercado);
      expect(r.semApp?.preco.valor, ctx).toBe(telaSemApp[0]?.preco.valor);
      expect(r.semApp?.mercado, ctx).toBe(telaSemApp[0]?.mercado);
      // Faixa verde: diferença = mais caro − mais barato da aba "Com app"; os mercados citados são os da tela.
      if (r.comparacao) {
        expect(r.comparacao.aMais, ctx).toBeCloseTo(telaComApp.at(-1)!.preco.valor - telaComApp[0].preco.valor, 6);
        expect(r.comparacao.outros, ctx).toEqual(telaComApp.slice(1).map((x) => x.mercado));
      } else expect(telaComApp.length, ctx).toBeLessThan(2);
      // Todo preço para todos de qualquer oferta (o que aparece nas vitrines) está na tela do produto, aba "Sem app".
      const naTela = new Set(telaSemApp.flatMap((m) => [m.preco.valor, ...m.outras.map((x) => x.preco.valor)]));
      for (const o of p.ofertas) {
        const v = o.precos.filter((x) => x.exige.length === 0).reduce((m, x) => Math.min(m, x.valor), Infinity);
        if (Number.isFinite(v)) expect(naTela.has(v), `${ctx} ${o.id} R$ ${v} não aparece na tela do produto`).toBe(true);
      }
      // Faixa amarela: o "de" só vale sobre o preço sem app da mesma oferta.
      if (r.economiaDesconto > 0) expect(r.melhor!.oferta.precoDe! - r.economiaDesconto, ctx).toBeGreaterThan(0);
    }
  });
});

describe('dados reais: auditoria', () => {
  const { erros, alertas } = auditar(ofertas);
  it('nenhuma oferta com preço impossível (o importador tira as com erro)', () => {
    expect(erros.map((e) => e.detalhe)).toEqual([]);
  });
  it('nenhum produto com dois preços no mesmo encarte (o importador separa)', () => {
    expect(alertas.filter((a) => a.regra === 'dois-precos-no-encarte').map((a) => a.detalhe)).toEqual([]);
  });
});

describe('telas usam a fonte única de preços', () => {
  // Se alguém voltar a calcular preço direto na linha ou na tela do produto, os números podem divergir de novo.
  it('LinhaProduto não calcula preço por conta própria', () => {
    const fonte = readFileSync(join(RAIZ, 'src/ui/componentes.tsx'), 'utf8');
    const linha = fonte.slice(fonte.indexOf('export function LinhaProduto'), fonte.indexOf('/** Cartão de oferta com foto'));
    expect(linha).not.toMatch(/melhorPreco|menorPrecoPossivel|precoParaTodos|melhorOfertaDoProduto/);
    expect(linha).toMatch(/resumoLinha/);
  });
  it('a tela do produto lista os mercados com precosPorMercado', () => {
    const fonte = readFileSync(join(RAIZ, 'src/ui/telas/Produto.tsx'), 'utf8');
    expect(fonte).toMatch(/precosPorMercado\(produto, perfilUsado\)/);
  });
});

describe('pacote com várias unidades não se mistura com a unidade avulsa', () => {
  it.each([
    ['Cerveja HEINEKEN Lata 473ml c/12 Unids.', 5676],
    ['Água Mineral Perrier Vidro 330ml c/4 Unids.', 1320],
    ['Cerveja HEINEKEN Lata 473ml', 473],
  ])('%s', (texto, ml) => {
    expect(extrairTamanho(texto).tamanho).toEqual({ valor: ml, unidade: 'ml' });
  });
});
