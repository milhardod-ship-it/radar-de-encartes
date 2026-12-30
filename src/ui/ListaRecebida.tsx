// Alguém abriu um link de lista (WhatsApp): pergunta antes de mexer na lista que já existe.
import { useEffect, useState } from 'react';
import { PREFIXO_LINK, decodificarLista, formatarQuantidade } from '../core/compartilhar';
import type { ItemLido } from '../core/textoLista';
import { useApp } from './contexto';

export function ListaRecebida() {
  const { lista, adicionarItens, substituirLista, irPara, avisar } = useApp();
  const [recebida, setRecebida] = useState<ItemLido[] | null>(null);

  useEffect(() => {
    const ver = () => {
      if (!location.hash.startsWith(PREFIXO_LINK)) return;
      const itens = decodificarLista(location.hash.slice(PREFIXO_LINK.length));
      // Tira o código do endereço para não perguntar de novo ao recarregar.
      history.replaceState(null, '', location.pathname + location.search);
      if (itens.length) setRecebida(itens);
      else avisar('Este link de lista não funcionou');
    };
    ver();
    addEventListener('hashchange', ver);
    return () => removeEventListener('hashchange', ver);
  }, [avisar]);

  if (!recebida) return null;
  const concluir = (acao: () => void) => {
    acao();
    setRecebida(null);
    irPara('lista');
  };
  return (
    <div className="fundo-folha">
      <div className="folha" role="dialog" aria-modal="true" aria-labelledby="titulo-recebida">
        <h2 id="titulo-recebida">Você recebeu uma lista</h2>
        <p className="itens-recebidos">
          {recebida.map((i) => `${formatarQuantidade(i)} ${i.rotulo}`.trim()).join(' · ')}
        </p>
        {lista.length > 0 ? (
          <>
            <button className="botao bloco primario" autoFocus onClick={() => concluir(() => adicionarItens(recebida))}>
              Juntar com a minha lista
            </button>
            <button className="botao bloco" onClick={() => concluir(() => substituirLista(recebida))}>
              Trocar a minha por esta
            </button>
          </>
        ) : (
          <button className="botao bloco primario" autoFocus onClick={() => concluir(() => substituirLista(recebida))}>
            Usar esta lista
          </button>
        )}
        <button className="botao bloco" onClick={() => setRecebida(null)}>
          Agora não
        </button>
      </div>
    </div>
  );
}
