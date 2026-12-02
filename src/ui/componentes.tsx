import { useState, type ReactNode } from 'react';
import { PERFIL_VAZIO, melhorPreco, menorPrecoPossivel } from '../core/precos';
import { type Produto } from '../core/produtos';
import { formatarPorMedida, formatarReais, formatarTamanho } from '../core/texto';
import type { Categoria, Oferta, Perfil } from '../core/tipos';
import { PROGRAMAS, nomeMercado } from '../dados';
import { useApp } from './contexto';
import { Icone, IconeCategoria, Logo } from './Icone';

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
 * mostra o ícone da categoria.
 */
export function FotoProduto({ src, categoria, tamanhoIcone = 40 }: { src?: string; categoria: Categoria; tamanhoIcone?: number }) {
  const [falhou, setFalhou] = useState(false);
  if (!src || falhou) {
    return (
      <span className="foto-vazia">
        <IconeCategoria categoria={categoria} tamanho={tamanhoIcone} />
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

/** Topo azul com a curva. `marca` mostra o logo e o nome do app (tela inicial). */
export function Topo({ titulo, subtitulo, marca, voltar, children }: { titulo?: string; subtitulo?: string; marca?: boolean; voltar?: boolean; children?: ReactNode }) {
  const { fecharProduto, irPara, avisar } = useApp();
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
    <header className="topo">
      <div className="barra-topo">
        {voltar && (
          <button className="botao-topo" aria-label="Voltar" onClick={fecharProduto}>
            <Icone nome="voltar" tamanho={26} />
          </button>
        )}
        {marca ? (
          <>
            <Logo tamanho={58} claro />
            <span className="nome-app">
              Radar de
              <br />
              Encartes
            </span>
          </>
        ) : (
          <div className="cresce">
            <h1 className="titulo-tela">{titulo}</h1>
            {subtitulo && <p className="subtitulo">{subtitulo}</p>}
          </div>
        )}
        <button className="botao-topo" aria-label="Compartilhar o app" onClick={compartilhar}>
          <Icone nome="compartilhar" tamanho={24} />
        </button>
        {marca && (
          <button className="botao-topo" aria-label="Perfil e configurações" onClick={() => irPara('perfil')}>
            <Icone nome="menu" tamanho={26} grosso />
          </button>
        )}
      </div>
      {children}
    </header>
  );
}

/** Todos os apps, clubes e cartões: a vitrine mostra o menor preço possível (com app, avisando). Decisão do dono, 02/12. */
export const TODOS_PROGRAMAS: Perfil = { programas: Object.keys(PROGRAMAS) as Perfil['programas'] };

/**
 * Comparação entre mercados pelo menor preço de cada um (com app, se houver): o mais barato e quanto os outros
 * cobram a mais. `comApp` diz se o preço vencedor exige app/clube/cartão.
 */
export function comparacaoEntreMercados(p: Produto): { mercado: Oferta['mercado']; valor: number; comApp: boolean; aMais: number; outros: Oferta['mercado'][] } | null {
  const porMercado = new Map<Oferta['mercado'], { v: number; app: boolean }>();
  for (const o of p.ofertas) {
    const preco = menorPrecoPossivel(o);
    if (!preco) continue;
    const atual = porMercado.get(o.mercado);
    if (!atual || preco.valor < atual.v) porMercado.set(o.mercado, { v: preco.valor, app: preco.exige.length > 0 });
  }
  if (porMercado.size < 2) return null;
  const ordem = [...porMercado.entries()].sort((a, b) => a[1].v - b[1].v);
  return {
    mercado: ordem[0][0],
    valor: ordem[0][1].v,
    comApp: ordem[0][1].app,
    aMais: ordem[ordem.length - 1][1].v - ordem[0][1].v,
    outros: ordem.slice(1).map(([m]) => m),
  };
}

/**
 * Linha de produto (busca, início, parecidos). Mesmo padrão em todo o app:
 * em cima, nome + MENOR preço (com app, se for o caso, marcado em âmbar com "com app") e o mercado;
 * embaixo, uma faixa: verde = comparação entre mercados em R$; amarela = desconto do encarte em R$.
 * Quando o menor preço é com app, uma linha discreta mostra o preço sem app (tocar nela abre a aba "Sem app").
 */
export function LinhaProduto({ produto }: { produto: Produto }) {
  const { abrirProduto } = useApp();
  const melhor = melhorOfertaDoProduto(produto, TODOS_PROGRAMAS);
  const semApp = melhorOfertaDoProduto(produto, PERFIL_VAZIO);
  const mostrarSemApp = melhor?.comApp && semApp;
  const comp = comparacaoEntreMercados(produto);
  const economiaDesconto = melhor?.oferta.precoDe && melhor.oferta.precoDe > melhor.valor ? melhor.oferta.precoDe - melhor.valor : 0;
  const outros = comp ? (comp.outros.length === 1 ? `no ${nomeMercado(comp.outros[0])}` : `nos outros ${comp.outros.length} mercados`) : '';

  return (
    <button
      className="cartao linha-produto"
      onClick={(e) =>
        abrirProduto(produto.id, (e.target as HTMLElement).closest('.linha-sem-app') ? 'todos' : melhor?.comApp ? 'app' : 'todos')
      }
    >
      <span className="linha" style={{ padding: 14, alignItems: 'center' }}>
        <span className="miniatura">
          <FotoProduto src={produto.imagem} categoria={produto.categoria} tamanhoIcone={28} />
        </span>
        <span className="cresce" style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
          <span style={{ fontWeight: 600 }}>{produto.nome}</span>
          <span className="apoio">{descricaoCurta(produto)}</span>
          {mostrarSemApp && (
            <span className="apoio linha-sem-app">
              Sem app: {formatarReais(semApp!.valor)} no {nomeMercado(semApp!.oferta.mercado)}
            </span>
          )}
        </span>
        <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 3, flexShrink: 0 }}>
          {melhor && (
            <>
              {melhor.oferta.precoDe && melhor.oferta.precoDe > melhor.valor && (
                <span className="preco-de" style={{ fontSize: 12 }}>{formatarReais(melhor.oferta.precoDe)}</span>
              )}
              <span className={melhor.comApp ? 'numero valor-app' : 'numero'} style={{ fontSize: 18 }}>{formatarReais(melhor.valor)}</span>
              {melhor.comApp ? (
                <span className="etiqueta-app">com app</span>
              ) : (
                <span className="apoio" style={{ fontSize: 12 }}>{formatarPorMedida(melhor.valor, produto.tamanho)}</span>
              )}
              <span className={melhor.comApp ? 'chip com-app' : 'chip'}>{nomeMercado(melhor.oferta.mercado)}</span>
            </>
          )}
        </span>
      </span>
      {comp ? (
        <span className="faixa faixa-comparar">
          {comp.aMais >= 0.01 ? (
            <>
              No <strong>{nomeMercado(comp.mercado)}</strong>
              {comp.comApp ? ' (com app)' : ''} sai até <strong>{formatarReais(comp.aMais)}</strong> mais barato que {outros}
            </>
          ) : (
            <>Mesmo preço em {comp.outros.length + 1} mercados</>
          )}
        </span>
      ) : economiaDesconto >= 0.5 ? (
        <span className="faixa faixa-desconto">
          <strong>{formatarReais(economiaDesconto)} a menos</strong> no encarte do {nomeMercado(melhor!.oferta.mercado)}
          {melhor!.comApp ? ' (com app)' : ''} · só nele hoje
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
    <button className="cartao cartao-oferta" onClick={() => abrirProduto(oferta.produto)}>
      <span className="nome">
        {destaque && (
          <>
            <span className="chip desconto">{destaque}</span>
            <br />
          </>
        )}
        {oferta.nome}
      </span>
      <span className="info">
        <span className="apoio">{descricaoCurta(oferta)}</span>
        {oferta.precoDe && <span className="preco-de">{formatarReais(oferta.precoDe)}</span>}
      </span>
      <span className="foto">
        <FotoProduto src={foto} categoria={oferta.categoria} tamanhoIcone={38} />
      </span>
      <span className="numero preco">{formatarReais(valor)}</span>
      <span className="rodape">
        <span className="chip">{nomeMercado(oferta.mercado)}</span>
      </span>
    </button>
  );
}

export function dataCurta(iso: string): string {
  const [, m, d] = iso.split('-');
  return `${d}/${m}`;
}
