// Escrever ou colar a compra inteira, ou partir de uma compra pronta.
import { useEffect, useMemo, useRef, useState } from 'react';
import { formatarQuantidade } from '../core/compartilhar';
import { COMPRAS_PRONTAS } from '../core/comprasProntas';
import { MARCAS_CONHECIDAS } from '../core/marcas';
import { lerLista } from '../core/textoLista';
import { TODAS_OFERTAS } from '../dados';
import { useApp } from './contexto';
import { Ilustracao } from './Ilustracao';

const CAPA: Record<string, string[]> = {
  'Compra da semana': ['ovos', 'leite', 'banana'],
  'Compra do mês': ['arroz', 'cafe', 'sabao-po'],
  'Limpeza e higiene': ['multiuso', 'papel-higienico', 'sabonete'],
};

export function EntradaRapida({ focar, aoUsar }: { focar?: boolean; aoUsar?: () => void }) {
  const { adicionarItens, avisar } = useApp();
  const [texto, setTexto] = useState('');
  const campo = useRef<HTMLTextAreaElement>(null);
  const itens = useMemo(() => (texto.trim() ? lerLista(texto, TODAS_OFERTAS, MARCAS_CONHECIDAS) : []), [texto]);
  useEffect(() => {
    if (focar) campo.current?.focus();
  }, [focar]);

  function usar(novos: typeof itens) {
    if (novos.length === 0) return;
    adicionarItens(novos);
    setTexto('');
    avisar(novos.length === 1 ? '1 item na sua compra' : `${novos.length} itens na sua compra`);
    aoUsar?.();
    scrollTo(0, 0);
  }

  return (
    <div className="entrada-rapida">
      <label htmlFor="texto-lista">Escreva ou cole sua lista</label>
      <textarea
        id="texto-lista"
        ref={campo}
        rows={3}
        value={texto}
        maxLength={5000}
        onChange={(e) => setTexto(e.target.value)}
        placeholder="arroz 5kg, 2 cafés pilão, 4 leites, 1 kg de carne moída…"
      />
      {itens.length > 0 && (
        <p className="entendi" aria-live="polite">
          <strong>Entendi:</strong>{' '}
          {itens.map((i) => `${formatarQuantidade(i)} ${i.rotulo}${i.busca.marcas?.length ? ` (${i.busca.marcas.join(' ou ')})` : ''}`.trim()).join(' · ')}
        </p>
      )}
      <button className="botao primario bloco" disabled={itens.length === 0} onClick={() => usar(itens)}>
        {itens.length > 1 ? `Pôr ${itens.length} itens na compra` : 'Pôr na compra'}
      </button>
      <h3>Ou comece por uma pronta</h3>
      {COMPRAS_PRONTAS.map((c) => {
        const lidos = lerLista(c.texto, TODAS_OFERTAS, MARCAS_CONHECIDAS);
        return (
          <button key={c.nome} className="cartao linha pronta" onClick={() => usar(lidos)}>
            <span className="pronta-figuras">
              {(CAPA[c.nome] ?? []).map((n) => (
                <Ilustracao key={n} nec={n} tamanho={34} />
              ))}
            </span>
            <span className="cresce">
              <strong>{c.nome}</strong>
              <span className="apoio" style={{ display: 'block' }}>
                {lidos.length} itens, você tira o que não quiser
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
