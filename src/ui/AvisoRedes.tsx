// Honestidade: se uma rede está sem encarte no Radar, o resultado compara só as outras, e a pessoa precisa saber.
import { nomeMercado } from '../dados';
import { useApp } from './contexto';

export function AvisoRedes() {
  const { redesSemEncarte, ofertas } = useApp();
  if (redesSemEncarte.length === 0 || ofertas.length === 0) return null;
  const nomes = redesSemEncarte.map(nomeMercado);
  const texto = nomes.length === 1 ? nomes[0] : `${nomes.slice(0, -1).join(', ')} e ${nomes[nomes.length - 1]}`;
  return (
    <p className="aviso" style={{ margin: 0 }}>
      <strong>Sem encarte no Radar hoje:</strong> {texto}. A comparação vale só para os outros mercados.
    </p>
  );
}
