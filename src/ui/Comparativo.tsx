// Peças da comparação: a linha "Arroz 5 kg" com o preço de cada mercado lado a lado.
import type { ItemCatalogo } from '../core/comparar';
import { POR_ID, ehPorQuilo, formatarAlvo, rotuloDaBusca, tamanhoDaBusca } from '../core/necessidades';
import { formatarReais } from '../core/texto';
import { chaveDaBusca } from '../core/textoLista';
import type { Busca } from '../core/tipos';
import { nomeMercado } from '../dados';
import { useApp } from './contexto';
import { Icone } from './Icone';
import { Ilustracao } from './Ilustracao';

/** "Arroz integral" e "5 kg" separados, para o tamanho não disputar com o nome. */
export function nomeETamanho(b: Busca): { nome: string; tamanho: string } {
  const nec = b.nec ? POR_ID.get(b.nec) : undefined;
  const tam = nec ? tamanhoDaBusca(b) : null;
  const extras = (b.extrasTexto ?? b.extras ?? []).join(' ');
  return {
    nome: nec ? [nec.nome, extras].filter(Boolean).join(' ') : rotuloDaBusca(b),
    tamanho: !nec ? '' : nec.medida === 'kg' ? 'preço por kg' : tam ? formatarAlvo(tam.alvo, nec.medida) : '',
  };
}

export function LinhaComparativa({ item }: { item: ItemCatalogo }) {
  const { abrirComparacao, lista } = useApp();
  const { busca, linhas, diferenca } = item;
  const { nome, tamanho } = nomeETamanho(busca);
  const cat = busca.nec ? POR_ID.get(busca.nec)?.categoria : linhas[0]?.melhor.oferta.categoria;
  const naLista = lista.find((i) => i.produto === chaveDaBusca(busca));
  return (
    <div className="comparativo">
      <button className="comparativo-corpo" onClick={() => abrirComparacao(busca)}>
        <span className="figura">
          <Ilustracao nec={busca.nec} categoria={cat} tamanho={52} />
        </span>
        <span className="comparativo-texto">
          <span className="comparativo-nome">{nome}</span>
          <span className="apoio">
            {[tamanho, busca.marcas?.length ? busca.marcas.join(' ou ') : ''].filter(Boolean).join(' · ')}
          </span>
          {diferenca >= 0.5 && <span className="economia">Economize até {formatarReais(diferenca)}{ehPorQuilo(busca) ? ' por kg' : ''}</span>}
        </span>
      </button>
      <BotaoAdicionar busca={busca} rotulo={rotuloDaBusca(busca)} quantidade={naLista?.quantidade} />
      <button className="precos-lado" onClick={() => abrirComparacao(busca)} aria-label={`Comparar ${rotuloDaBusca(busca)}`}>
        {linhas.slice(0, 3).map((l) => (
          <span key={l.mercado} className={linhas.length > 1 && l.melhor.valor === linhas[0].melhor.valor ? 'preco-lado vence' : 'preco-lado'}>
            <span className="preco-lado-mercado">{nomeMercado(l.mercado).replace(' Atacadista', '')}</span>
            <strong>{formatarReais(l.melhor.valor)}</strong>
          </span>
        ))}
        {linhas.length > 3 && <span className="preco-lado mais">+{linhas.length - 3}</span>}
        {linhas.length === 1 && <span className="so-um">Só este mercado tem em oferta</span>}
      </button>
    </div>
  );
}

function BotaoAdicionar({ busca, rotulo, quantidade }: { busca: Busca; rotulo: string; quantidade?: number }) {
  const { adicionarItens, avisar, marcasLembradas } = useApp();
  const lembradas = busca.marcas ? [] : marcasLembradas(busca.nec);
  return (
    <button
      className={`somar${quantidade ? ' tem' : ''}`}
      aria-label={quantidade ? `${rotulo}: ${quantidade} na compra. Somar mais` : `Pôr ${rotulo} na compra`}
      onClick={() => {
        adicionarItens([{ produto: chaveDaBusca(busca), quantidade: ehPorQuilo(busca) && quantidade ? 0.5 : 1, busca, rotulo }]);
        avisar(`${rotulo}${lembradas.length ? ` (só ${lembradas.join(' ou ')})` : ''} na sua compra`);
      }}
    >
      {quantidade ? quantidade.toLocaleString('pt-BR') : <Icone nome="mais" tamanho={20} grosso />}
    </button>
  );
}

export function Quantidade({ rotulo, valor, porQuilo, mudar }: { rotulo: string; valor: number; porQuilo: boolean; mudar: (delta: number) => void }) {
  const passo = porQuilo ? 0.5 : 1;
  return (
    <div className="quantidade">
      <button aria-label={`Diminuir ${rotulo}`} onClick={() => mudar(-passo)}>
        <Icone nome={valor <= passo ? 'lixeira' : 'menos'} tamanho={18} />
      </button>
      <span>
        {valor.toLocaleString('pt-BR')}
        {porQuilo ? ' kg' : ''}
      </span>
      <button aria-label={`Aumentar ${rotulo}`} onClick={() => mudar(passo)}>
        <Icone nome="mais" tamanho={18} grosso />
      </button>
    </div>
  );
}
