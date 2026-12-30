// Entrada rápida da compra: escrever ou colar a lista inteira, ou partir de uma compra pronta.
import { useMemo, useState } from 'react';
import { formatarQuantidade } from '../core/compartilhar';
import { COMPRAS_PRONTAS } from '../core/comprasProntas';
import { MARCAS_CONHECIDAS } from '../core/marcas';
import { lerLista } from '../core/textoLista';
import { TODAS_OFERTAS } from '../dados';
import { useApp } from './contexto';
import { Icone } from './Icone';

export function EntradaRapida({ compacta }: { compacta?: boolean }) {
  const { adicionarItens, irPara, avisar } = useApp();
  const [texto, setTexto] = useState('');
  const itens = useMemo(() => (texto.trim() ? lerLista(texto, TODAS_OFERTAS, MARCAS_CONHECIDAS) : []), [texto]);

  function usar(novos: typeof itens) {
    if (novos.length === 0) return;
    adicionarItens(novos);
    setTexto('');
    avisar(novos.length === 1 ? '1 item na lista' : `${novos.length} itens na lista`);
    if (!compacta) irPara('lista');
  }

  return (
    <div className="entrada-rapida">
      <label htmlFor="texto-lista" className={compacta ? 'so-leitor' : ''}>
        Escreva ou cole sua lista
      </label>
      <textarea
        id="texto-lista"
        rows={compacta ? 2 : 3}
        value={texto}
        maxLength={5000}
        onChange={(e) => setTexto(e.target.value)}
        placeholder={compacta ? 'Acrescentar: 2 cafés pilão, 1 kg de alho…' : 'arroz 5kg, 2 cafés, 4 leites, 1 kg de carne moída…'}
      />
      {itens.length > 0 && (
        <p className="entendi" aria-live="polite">
          <strong>Entendi:</strong>{' '}
          {itens.map((i) => `${formatarQuantidade(i)} ${i.rotulo}${i.busca.marcas?.length ? ` (${i.busca.marcas.join(' ou ')})` : ''}`.trim()).join(' · ')}
        </p>
      )}
      {(!compacta || itens.length > 0) && (
        <button className={`botao bloco ${compacta ? 'primario' : 'botao-ciano'}`} disabled={itens.length === 0} onClick={() => usar(itens)}>
          <Icone nome={compacta ? 'mais' : 'lista'} /> {compacta ? 'Acrescentar à lista' : 'Ver onde sai mais barato'}
        </button>
      )}
      {!compacta && (
        <div className="prontas">
          <span>Ou comece por uma compra pronta:</span>
          {COMPRAS_PRONTAS.map((c) => (
            <button key={c.nome} onClick={() => usar(lerLista(c.texto, TODAS_OFERTAS, MARCAS_CONHECIDAS))}>
              {c.nome}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
