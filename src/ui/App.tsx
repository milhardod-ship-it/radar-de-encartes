import { VERSAO_DE_TESTE, DATA_DE_TESTE, definirDataDeTeste, useApp, type Aba } from './contexto';
import { Icone } from './Icone';
import { Buscar } from './telas/Buscar';
import { Encartes } from './telas/Encartes';
import { Inicio } from './telas/Inicio';
import { Lista } from './telas/Lista';
import { Perfil } from './telas/Perfil';
import { Produto } from './telas/Produto';
import { Revisao } from './telas/Revisao';
import { formatarReais } from '../core/texto';
import { nomeMercado } from '../dados';
import { dataCurta } from './componentes';
import { Comparar } from './telas/Comparar';
import { ListaRecebida } from './ListaRecebida';
import { useEffect, useState } from 'react';

const ABAS: { id: Aba; rotulo: string; icone: string }[] = [
  { id: 'inicio', rotulo: 'Início', icone: 'inicio' },
  { id: 'buscar', rotulo: 'Buscar', icone: 'buscar' },
  { id: 'lista', rotulo: 'Compra', icone: 'sacola' },
  { id: 'perfil', rotulo: 'Perfil', icone: 'perfil' },
];

export function App() {
  const { aba, irPara, tela, lista, aviso, hoje, ofertas } = useApp();
  // Painel de revisão do dono: <app>/#revisao (não aparece para os clientes).
  const [revisao, setRevisao] = useState(() => location.hash === '#revisao');
  useEffect(() => {
    const ver = () => setRevisao(location.hash === '#revisao');
    addEventListener('hashchange', ver);
    return () => removeEventListener('hashchange', ver);
  }, []);
  if (revisao) return <Revisao />;

  return (
    <div className={`app${tela ? ' com-tela' : ''}`}>
      {VERSAO_DE_TESTE && !tela && (
        <div className="faixa-teste">
          {hoje === DATA_DE_TESTE ? `Teste: preços do dia ${dataCurta(DATA_DE_TESTE)}, com ${new Set(ofertas.map((o) => o.mercado)).size} mercados` : 'Teste: preços de hoje'}
          <button onClick={() => definirDataDeTeste(hoje !== DATA_DE_TESTE)}>{hoje === DATA_DE_TESTE ? 'Ver hoje' : `Ver ${dataCurta(DATA_DE_TESTE)}`}</button>
        </div>
      )}
      {/* A aba continua montada por baixo da tela aberta: ao voltar, filtros e rolagem estão como a pessoa deixou. */}
      <main className="conteudo" hidden={!!tela}>
        {aba === 'inicio' ? <Inicio /> : aba === 'buscar' ? <Buscar /> : aba === 'lista' ? <Lista /> : aba === 'encartes' ? <Encartes /> : <Perfil />}
      </main>
      {tela && (
        <main className="conteudo">
          {tela.tipo === 'produto' ? <Produto key={tela.id} id={tela.id} /> : <Comparar key={JSON.stringify(tela.busca)} inicial={tela.busca} />}
        </main>
      )}

      {!tela && aba !== 'lista' && <BarraDaCompra />}

      {!tela && (
        <nav className="navegacao" aria-label="Navegação principal">
          <div>
            {ABAS.map((a) => (
              <button key={a.id} aria-current={aba === a.id ? 'page' : undefined} onClick={() => irPara(a.id)}>
                <Icone nome={a.icone} tamanho={24} />
                {a.rotulo}
                {a.id === 'lista' && lista.length > 0 && <span className="contador">{lista.length}</span>}
              </button>
            ))}
          </div>
        </nav>
      )}

      <ListaRecebida />

      {aviso && (
        <div className="toast" role="status">
          {aviso}
        </div>
      )}
    </div>
  );
}

/** A "sacola": quanto a compra dá e onde, sempre à vista. */
function BarraDaCompra() {
  const { lista, planos, irPara } = useApp();
  if (lista.length === 0) return null;
  const p = planos[0];
  return (
    <button className="barra-compra" onClick={() => irPara('lista')}>
      <Icone nome="sacola" tamanho={24} />
      <span className="cresce">
        <span>{p ? p.mercados.map(nomeMercado).join(' + ') : 'Sua compra'}</span>
        <small>{p ? `${p.encontrados} de ${lista.length} ${lista.length === 1 ? 'item' : 'itens'} em oferta` : 'Nenhum item em oferta hoje'}</small>
      </span>
      {p && <strong className="numero">{formatarReais(p.total)}</strong>}
      <Icone nome="seta" tamanho={18} grosso />
    </button>
  );
}
