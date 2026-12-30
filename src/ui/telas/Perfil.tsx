import { MERCADOS, TODAS_OFERTAS } from '../../dados';
import type { MercadoId } from '../../core/tipos';
import { BotaoIndicar, Topo } from '../componentes';
import { Icone } from '../Icone';
import { DATA_DE_TESTE, definirDataDeTeste, useApp } from '../contexto';
import { EditorRegiao } from '../Regiao';

const COM_PROGRAMAS: MercadoId[] = ['guanabara', 'mundial', 'atacadao', 'prezunic', 'assai', 'dom'];

export function Perfil() {
  const { perfil, alternarPrograma, hoje, irPara } = useApp();
  return (
    <>
      <Topo titulo="Perfil" />

      <section className="secao">
        <h2>Sua região</h2>
        <EditorRegiao />
      </section>

      <section className="secao">
        <h2>Seus apps e cartões</h2>
        <p className="apoio">
          Os mercados dão preços menores para quem usa o app ou o cartão deles. Marque os que você tem e o radar passa a
          comparar pelo preço que <strong>você</strong> paga. Nada é enviado para fora do seu celular.
        </p>
        {COM_PROGRAMAS.map((m) => (
          <div key={m} className="cartao" style={{ padding: 0 }}>
            <p style={{ padding: '12px 14px 0', fontWeight: 700 }}>{MERCADOS[m].nome}</p>
            {MERCADOS[m].programas.map((p) => (
              <label key={p.id} className="opcao">
                <input type="checkbox" checked={perfil.programas.includes(p.id)} onChange={() => alternarPrograma(p.id)} />
                <span style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <span style={{ fontWeight: 600 }}>{p.nome}</span>
                  <span className="apoio">{p.descricao}</span>
                </span>
              </label>
            ))}
          </div>
        ))}
      </section>

      <section className="secao">
        <h2>Mais</h2>
        <button className="cartao linha" onClick={() => irPara('encartes')}>
          <Icone nome="encartes" />
          <span className="cresce">
            <strong>Encartes de onde vêm os preços</strong>
          </span>
          <Icone nome="seta" tamanho={18} />
        </button>
        <BotaoIndicar />
      </section>

      <section className="secao">
        <h2>Sobre esta versão</h2>
        <p className="apoio">
          Versão de teste com {TODAS_OFERTAS.length} ofertas dos encartes de Guanabara, Mundial, Atacadão, Prezunic, Assaí, Dom e Supermarket.
          Os dados foram extraídos automaticamente e ainda não foram revisados. Data usada: {hoje.split('-').reverse().join('/')}.
        </p>
        <label className="cartao opcao">
          <input type="checkbox" checked={hoje === DATA_DE_TESTE} onChange={(e) => definirDataDeTeste(e.target.checked)} />
          <span style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <span style={{ fontWeight: 600 }}>Modo de teste: fingir que hoje é 30/12/2026</span>
            <span className="apoio">Um dia com Assaí, Dom e Guanabara valendo, para ver o app cheio.</span>
          </span>
        </label>
      </section>
    </>
  );
}
