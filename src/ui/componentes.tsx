import { useState, type ReactNode } from 'react';
import { desenhoDoNome } from '../core/necessidades';
import { ehSoHoje, melhorPreco } from '../core/precos';
import { type Produto } from '../core/produtos';
import { resumoLinha } from '../core/resumo';
import { formatarPorMedida, formatarReais, formatarTamanho } from '../core/texto';
import type { Categoria, Oferta, Perfil } from '../core/tipos';
import { MAPA_ENCARTES, PROGRAMAS, nomeMercado } from '../dados';
import { useApp } from './contexto';
import { Icone, IconeCategoria } from './Icone';
import { Ilustracao } from './Ilustracao';

/** Melhor oferta do produto para o perfil (e o mercado dela). */
export function melhorOfertaDoProduto(p: Produto, perfil: Perfil): { oferta: Oferta; valor: number; comApp: boolean } | null {
  let melhor: { oferta: Oferta; valor: number; comApp: boolean } | null = null;
  for (const o of p.ofertas) {
    const preco = melhorPreco(o, perfil);
    if (preco && (!melhor || preco.valor < melhor.valor)) melhor = { oferta: o, valor: preco.valor, comApp: preco.exige.length > 0 };
  }
  return melhor;
}

export function descricaoCurta(p: Pick<Produto, 'marca' | 'tamanho' | 'porKg'>): string {
  return [p.marca, formatarTamanho(p.tamanho, p.porKg)].filter(Boolean).join(' · ');
}

/**
 * Foto do produto (publicada pelo próprio mercado). Sem foto, ou se ela não carregar,
 * mostra o desenho do item (sem marca) ou o ícone da categoria.
 */
export function FotoProduto({ src, categoria, nome, tamanhoIcone = 40 }: { src?: string; categoria: Categoria; nome?: string; tamanhoIcone?: number }) {
  const [falhou, setFalhou] = useState(false);
  if (!src || falhou) {
    return (
      <span className="foto-vazia">
        {nome && desenhoDoNome(nome) ? (
          <Ilustracao nec={desenhoDoNome(nome)} tamanho={tamanhoIcone * 1.35} />
        ) : (
          <IconeCategoria categoria={categoria} tamanho={tamanhoIcone} />
        )}
      </span>
    );
  }
  return (
    <img
      className="foto-produto"
      src={src}
      alt=""
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFalhou(true)}
    />
  );
}

/** Topo branco, igual em todas as telas (fica preso no alto ao rolar). */
export function Topo({ titulo, subtitulo, voltar, children }: { titulo: string; subtitulo?: string; voltar?: boolean; children?: ReactNode }) {
  const { fecharProduto } = useApp();
  return (
    <header className="topo">
      <div className="barra-topo">
        {voltar && (
          <button className="botao-topo" aria-label="Voltar" onClick={fecharProduto}>
            <Icone nome="voltar" tamanho={24} grosso />
          </button>
        )}
        <div className="cresce">
          <h1 className="titulo-tela">{titulo}</h1>
          {subtitulo && <p className="subtitulo">{subtitulo}</p>}
        </div>
      </div>
      {children}
    </header>
  );
}

/** Indica o app para outra pessoa (fica no Perfil). */
export function BotaoIndicar() {
  const { avisar } = useApp();
  async function compartilhar() {
    const dados = { title: 'Radar de Encartes', text: 'Compare os encartes dos mercados do Rio e veja onde sua lista sai mais barata.', url: location.origin + location.pathname };
    try {
      if (navigator.share) await navigator.share(dados);
      else {
        await navigator.clipboard.writeText(dados.url);
        avisar('Link copiado');
      }
    } catch {
      /* usuário cancelou */
    }
  }
  return (
    <button className="botao bloco" onClick={compartilhar}>
      <Icone nome="compartilhar" tamanho={20} /> Indicar o app para alguém
    </button>
  );
}

/** Todos os apps, clubes e cartões: a vitrine mostra o menor preço possível (com app, avisando). Decisão do dono, 02/12. */
export const TODOS_PROGRAMAS: Perfil = { programas: Object.keys(PROGRAMAS) as Perfil['programas'] };

/** Comparação entre mercados (menor preço possível de cada um). Vem de core/resumo, a mesma conta da tela do produto. */
export function comparacaoEntreMercados(p: Produto): { mercado: Oferta['mercado']; valor: number; comApp: boolean; aMais: number; outros: Oferta['mercado'][] } | null {
  const r = resumoLinha(p, TODOS_PROGRAMAS);
  if (!r.comparacao || !r.melhor) return null;
  return { mercado: r.melhor.mercado, valor: r.melhor.preco.valor, comApp: r.melhorComApp, aMais: r.comparacao.aMais, outros: r.comparacao.outros };
}

/**
 * Linha de produto (busca, início, parecidos). Mesmo padrão em todo o app:
 * em cima, nome + MENOR preço (com app, se for o caso, marcado em âmbar com "com app") e o mercado;
 * embaixo, uma faixa: verde = comparação entre mercados em R$; amarela = desconto do encarte em R$.
 * Quando o menor preço é com app, uma linha discreta mostra o preço sem app (tocar nela abre a aba "Sem app").
 * Todos os números vêm de resumoLinha (core/resumo.ts), a mesma fonte da tela do produto.
 */
export function LinhaProduto({ produto }: { produto: Produto }) {
  const { abrirProduto, hoje } = useApp();
  const r = resumoLinha(produto, TODOS_PROGRAMAS);
  const soHoje = !!r.melhor && ehSoHoje(r.melhor.oferta, MAPA_ENCARTES, hoje);
  const melhor = r.melhor;
  const comp = r.comparacao;
  const mostrarSemApp = r.melhorComApp && r.semApp;
  const outros = comp ? (comp.outros.length === 1 ? `no ${nomeMercado(comp.outros[0])}` : `nos outros ${comp.outros.length} mercados`) : '';

  return (
    <button
      className="cartao linha-produto"
      onClick={(e) =>
        abrirProduto(produto.id, (e.target as HTMLElement).closest('.linha-sem-app') ? 'todos' : r.melhorComApp ? 'app' : 'todos')
      }
    >
      <span className="linha" style={{ padding: 14, alignItems: 'center' }}>
        <span className="miniatura">
          <FotoProduto src={produto.imagem} categoria={produto.categoria} nome={produto.nome} tamanhoIcone={34} />
        </span>
        <span className="cresce" style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
          <span style={{ fontWeight: 600 }}>{produto.nome}</span>
          <span className="apoio">{descricaoCurta(produto)}</span>
          {soHoje && (
            <span className="chip hoje" style={{ alignSelf: 'flex-start', fontSize: 12, padding: '2px 10px' }}>⏰ Só hoje</span>
          )}
          {mostrarSemApp && (
            <span className="apoio linha-sem-app">
              Sem app: {formatarReais(r.semApp!.preco.valor)} no {nomeMercado(r.semApp!.mercado)}
            </span>
          )}
        </span>
        <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 3, flexShrink: 0 }}>
          {melhor && (
            <>
              {r.economiaDesconto > 0 && <span className="preco-de" style={{ fontSize: 12 }}>{formatarReais(melhor.oferta.precoDe!)}</span>}
              <span className={r.melhorComApp ? 'numero valor-app' : 'numero'} style={{ fontSize: 18 }}>{formatarReais(melhor.preco.valor)}</span>
              {r.melhorComApp ? (
                <span className="etiqueta-app">com app</span>
              ) : (
                <span className="apoio" style={{ fontSize: 12 }}>{formatarPorMedida(melhor.preco.valor, produto.tamanho)}</span>
              )}
              <span className={r.melhorComApp ? 'chip com-app' : 'chip'}>{nomeMercado(melhor.mercado)}</span>
            </>
          )}
        </span>
      </span>
      {comp && melhor ? (
        <span className="faixa faixa-comparar">
          {comp.aMais >= 0.01 ? (
            <>
              No <strong>{nomeMercado(melhor.mercado)}</strong>
              {r.melhorComApp ? ' (com app)' : ''} sai até <strong>{formatarReais(comp.aMais)}</strong> mais barato que {outros}
            </>
          ) : (
            <>Mesmo preço em {comp.outros.length + 1} mercados</>
          )}
        </span>
      ) : r.economiaDesconto >= 0.5 && melhor ? (
        <span className="faixa faixa-desconto">
          <strong>{formatarReais(r.economiaDesconto)} a menos</strong> no encarte do {nomeMercado(melhor.mercado)} (só ele tem hoje)
        </span>
      ) : null}
    </button>
  );
}

/** Cartão de oferta com foto (Só hoje, descontos). */
export function CartaoOferta({ oferta, valor, destaque }: { oferta: Oferta; valor: number; destaque?: string }) {
  const { abrirProduto, produtos } = useApp();
  const foto = oferta.imagem ?? produtos.get(oferta.produto)?.imagem;
  return (
    <button className="cartao-oferta" onClick={() => abrirProduto(oferta.produto)}>
      <span className="foto">
        <FotoProduto src={foto} categoria={oferta.categoria} nome={oferta.nome} tamanhoIcone={64} />
        {destaque && <span className="chip desconto">{destaque}</span>}
      </span>
      <span className="linha" style={{ gap: 6, alignItems: 'baseline', flexWrap: 'wrap' }}>
        <span className="numero preco">{formatarReais(valor)}</span>
        {oferta.precoDe && <span className="preco-de">{formatarReais(oferta.precoDe)}</span>}
      </span>
      <span className="nome">{oferta.nome}</span>
      <span className="apoio">{descricaoCurta(oferta)}</span>
      <span className="chip">{nomeMercado(oferta.mercado)}</span>
    </button>
  );
}

export function dataCurta(iso: string): string {
  const [, m, d] = iso.split('-');
  return `${d}/${m}`;
}
