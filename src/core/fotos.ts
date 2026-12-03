// Fotos dos produtos (03/12/2026). Só o Mundial publica foto junto com a oferta; os outros encartes são imagem.
// Para não deixar quase tudo com o ícone da categoria, o robô guarda um CATÁLOGO de fotos oficiais publicadas pelos
// próprios mercados (lista de produtos do site do Guanabara, ofertas do Mundial…) em data/fotos-catalogo.json, e cada
// oferta sem foto procura ali o MESMO produto: mesma marca, mesmo tamanho, todas as palavras do nome, e nenhuma
// palavra de variação a mais (integral, zero, morango…). Na dúvida (dois candidatos diferentes), fica sem foto:
// foto errada engana mais do que ícone.
import { VARIACOES, palavrasDoProduto } from './canonico';
import { extrairTamanho } from './texto';
import type { Oferta } from './tipos';

export interface FotoCatalogo {
  /** Texto do produto como o mercado escreveu, com marca e tamanho ("Arroz Camil 5kg"). */
  texto: string;
  url: string;
  /** Arquivo padronizado em public/fotos/. */
  arquivo: string;
  origem: string;
}

interface Indexada {
  foto: FotoCatalogo;
  palavras: Set<string>;
  tamanho: string;
}

/**
 * Palavras que a foto do catálogo pode ter A MAIS sem mudar o produto (abreviações e embalagem). Qualquer outra palavra
 * a mais barra a foto: linha de produto ("Maturatta", "Black Label", "Napolitano", "Folha Dupla"…) é outro produto
 * (dono, 03/12: Coração da Alcatra Friboi estava com a foto do Coração da Alcatra Maturatta).
 */
const NEUTRAS = new Set([
  'bov', 'bovino', 'bovina', 'suino', 'suina', 'uht', 'lt', 'trad', 'tradicional', 'esp', 'especial', 'tp', 'pet',
  'pacote', 'pct', 'bandeja', 'peca', 'vacuo', 'embalagem', 'sache', 'garrafa', 'lata', 'caixa', 'cx', 'unidade', 'un',
  'cada', 'kg', 'litro', 'congelado', 'congelada', 'resfriado', 'resfriada', 'nacional',
]);

const chaveTamanho = (t: { valor: number; unidade: string } | null, porKg: boolean) =>
  porKg ? 'kg' : t ? `${t.valor}${t.unidade}` : '';

export function indexarCatalogo(fotos: FotoCatalogo[]): Indexada[] {
  return fotos.map((foto) => {
    const tam = extrairTamanho(foto.texto);
    return { foto, palavras: new Set(palavrasDoProduto(foto.texto, '')), tamanho: chaveTamanho(tam.tamanho, tam.porKg) };
  });
}

/** Foto do catálogo para a oferta, ou null se não houver uma (e só uma) que seja claramente o mesmo produto. */
export function fotoDaOferta(o: Pick<Oferta, 'nome' | 'marca' | 'tamanho' | 'porKg'>, catalogo: Indexada[]): FotoCatalogo | null {
  // "Alcatra ou Coração da Alcatra": a oferta vale para mais de um produto; uma foto só seria de um deles.
  if (/\bou\b/i.test(o.nome)) return null;
  const doNome = palavrasDoProduto(o.nome, o.marca);
  const daMarca = palavrasDoProduto(o.marca, '');
  if (!doNome.length) return null;
  const precisa = new Set([...doNome, ...daMarca]);
  // "kg" casa com "1 kg": encarte por quilo e foto da embalagem de 1 kg são o mesmo produto.
  const tam = chaveTamanho(o.tamanho, o.porKg);
  const tamanhosOk = new Set([tam, ...(o.porKg ? ['1000g'] : tam === '1000g' ? ['kg'] : [])]);
  let melhor: { foto: FotoCatalogo; sobra: number }[] = [];
  for (const c of catalogo) {
    if (!tamanhosOk.has(c.tamanho)) continue;
    if (![...precisa].every((w) => c.palavras.has(w))) continue;
    const extras = [...c.palavras].filter((w) => !precisa.has(w));
    if (extras.some((w) => VARIACOES.has(w) || !NEUTRAS.has(w))) continue;
    const sobra = extras.length;
    // Oferta sem marca ("Steak de Frango"): só aceita foto sem nenhuma palavra a mais (senão pode ser de outra marca).
    if (!daMarca.length && sobra > 0) continue;
    if (!melhor.length || sobra < melhor[0].sobra) melhor = [{ foto: c.foto, sobra }];
    else if (sobra === melhor[0].sobra) melhor.push({ foto: c.foto, sobra });
  }
  const arquivos = new Set(melhor.map((m) => m.foto.arquivo));
  return arquivos.size === 1 ? melhor[0].foto : null;
}
