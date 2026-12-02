import { useState, type ReactNode } from 'react';
import { melhorPreco, menorPrecoPossivel } from '../core/precos';
import { type Produto } from '../core/produtos';
import { formatarPorMedida, formatarReais, formatarTamanho } from '../core/texto';
import type { Categoria, Oferta, Perfil } from '../core/tipos';
import { nomeMercado } from '../dados';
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

/**
 * Comparação entre mercados pelo preço que ESTE cliente paga (perfil): o mais barato e quanto os outros cobram a mais.
 * Um preço por mercado (o menor dele).
 */
export function comparacaoEntreMercados(p: Produto, perfil: Perfil): { mercado: Oferta['mercado']; valor: number; aMais: number; outros: Oferta['mercado'][] } | null {
  const porMercado = new Map<Oferta['mercado'], number>();
  for (const o of p.ofertas) {
    const v = melhorPreco(o, perfil)?.valor;
    if (v == null) continue;
    if (!porMercado.has(o.mercado) || v < porMercado.get(o.mercado)!) porMercado.set(o.mercado, v);
  }
  if (porMercado.size < 2) return null;
  const ordem = [...porMercado.entries()].sort((a, b) => a[1] - b[1]);
  return { mercado: ordem[0][0], valor: ordem[0][1], aMais: ordem[ordem.length - 1][1] - ordem[0][1], outros: ordem.slice(1).map(([m]) => m) };
}

/**
 * Linha de produto (busca, início, parecidos). Mesmo padrão em todo o app:
 * em cima, nome + preço e mercado; embaixo, uma faixa com o que importa para decidir:
 * verde = comparação entre mercados; amarela = desconto do encarte (quando só um mercado tem).
 * O preço com app aparece numa etiqueta à parte, sempre com o mercado; tocar nela abre o produto na aba "Com app".
 */
export function LinhaProduto({ produto }: { produto: Produto }) {
  const { perfil, abrirProduto } = useApp();
  const melhor = melhorOfertaDoProduto(produto, perfil);
  let comApp: { valor: number; mercado: Oferta['mercado'] } | null = null;
  for (const o of produto.ofertas) {
    const p = menorPrecoPossivel(o);
    if (p && p.exige.length > 0 && (!comApp || p.valor < comApp.valor)) comApp = { valor: p.valor, mercado: o.mercado };
  }
  const mostrarApp = comApp && (!melhor || comApp.valor < melhor.valor - 0.001);
  const comp = comparacaoEntreMercados(produto, perfil);
  const desconto = melhor?.oferta.precoDe && melhor.oferta.precoDe > melhor.valor ? Math.round((1 - melhor.valor / melhor.oferta.precoDe) * 100) : 0;
  const outros = comp ? (comp.outros.length === 1 ? `no ${nomeMercado(comp.outros[0])}` : `nos outros ${comp.outros.length} mercados`) : '';

  return (
    <button
      className="cartao linha-produto"
      onClick={(e) => abrirProduto(produto.id, (e.target as HTMLElement).closest('.preco-app') ? 'app' : undefined)}
    >
      <span className="linha" style={{ padding: 14, alignItems: 'center' }}>
        <span className="miniatura">
          <FotoProduto src={produto.imagem} categoria={produto.categoria} tamanhoIcone={28} />
        </span>
        <span className="cresce" style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
          <span style={{ fontWeight: 600 }}>{produto.nome}</span>
          <span className="apoio">{descricaoCurta(produto)}</span>
          {mostrarApp && (
            <span className="preco-app" style={{ alignSelf: 'flex-start', whiteSpace: 'normal' }}>
              <span><strong>{formatarReais(comApp!.valor)}</strong> com app no {nomeMercado(comApp!.mercado)}</span>
            </span>
          )}
        </span>
        <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 3, flexShrink: 0 }}>
          {melhor ? (
            <>
              {melhor.oferta.precoDe && melhor.oferta.precoDe > melhor.valor && (
                <span className="preco-de" style={{ fontSize: 12 }}>{formatarReais(melhor.oferta.precoDe)}</span>
              )}
              <span className="numero" style={{ fontSize: 18 }}>{formatarReais(melhor.valor)}</span>
              <span className="apoio" style={{ fontSize: 12 }}>{formatarPorMedida(melhor.valor, produto.tamanho)}</span>
              <span className={melhor.comApp ? 'chip com-app' : 'chip'}>
                {nomeMercado(melhor.oferta.mercado)}
                {melhor.comApp ? ' · app' : ''}
              </span>
            </>
          ) : (
            <span className="apoio" style={{ fontSize: 12, textAlign: 'right' }}>só com<br />app ou clube</span>
          )}
        </span>
      </span>
      {comp ? (
        <span className="faixa faixa-comparar">
          {comp.aMais >= 0.01
            ? <>No <strong>{nomeMercado(comp.mercado)}</strong> sai até <strong>{formatarReais(comp.aMais)} ({Math.round((comp.aMais / (comp.valor + comp.aMais)) * 100)}%)</strong> mais barato que {outros}</>
            : <>Mesmo preço em {comp.outros.length + 1} mercados</>}
        </span>
      ) : desconto >= 5 ? (
        <span className="faixa faixa-desconto">
          <strong>−{desconto}% ({formatarReais(melhor!.oferta.precoDe! - melhor!.valor)} a menos)</strong> no encarte do {nomeMercado(melhor!.oferta.mercado)} · só nele hoje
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
