// Lê uma lista escrita do jeito que as pessoas escrevem (digitada ou colada do WhatsApp):
// "2 leites, arroz 5kg, café pilão e 1,5kg de frango" → itens da compra.
import { GRUPOS, NECESSIDADES, POR_ID, ehPorQuilo, marcasDoItem, rotuloDaBusca, type Necessidade, tamanhoDaBusca } from './necessidades';
import { normalizar } from './texto';
import type { Busca, ItemLista, Oferta } from './tipos';

export interface ItemLido extends ItemLista {
  busca: Busca;
  rotulo: string;
  /** Palavras que identificam o produto, sem quantidade, tamanho nem "de/com". Servem para listar as opções. */
  palavras?: string[];
  /** As mesmas palavras do jeito que foram escritas, para mostrar na tela. */
  escrito?: string;
  /** Escreveu só o grupo ("frango", "carne"): falta a pessoa dizer qual. */
  grupo?: string;
}

const NUMEROS: Record<string, number> = { um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10, meio: 0.5, meia: 0.5 };
/** Palavras que não ajudam a achar a oferta. */
const IGNORAR = new Set(
  ('a o as os de da do das dos em no na para pra com c e ou x por un und unid unidade unidades pct pcts pacote pacotes caixa caixas cx lata latas ' +
    'garrafa garrafas pet bandeja cartela saco sacos fardo vidro pote potes frasco rolo rolos barra barras litro litros kg kgs quilo quilos g gramas ml l ' +
    'tipo branco comum normal tradicional qualquer marca barato bom boa grande pequeno pequena fresco bovino bovina resfriado resfriada comprar preciso').split(' '),
);

/** Quando a pessoa escreve só a marca, já se sabe o produto. */
const PELA_MARCA: [termo: string, nec: string, marca: string][] = [
  ['coca cola', 'refrigerante', 'Coca-Cola'],
  ['coca', 'refrigerante', 'Coca-Cola'],
  ['guarana antarctica', 'refrigerante', 'Guaraná Antarctica'],
  ['guarana', 'refrigerante', 'Guaraná Antarctica'],
  ['pepsi', 'refrigerante', 'Pepsi'],
  ['fanta', 'refrigerante', 'Fanta'],
  ['omo', 'sabao-po', 'Omo'],
  ['nescau', 'achocolatado', 'Nescau'],
  ['toddy', 'achocolatado', 'Toddy'],
  ['leite ninho', 'leite-po', 'Ninho'],
  ['ninho', 'leite-po', 'Ninho'],
  ['colgate', 'creme-dental', 'Colgate'],
];

/** Palavras amplas demais: com outra palavra junto ("queijo coalho", "molho inglês") viram busca livre. */
const AMPLOS = new Set(['queijo', 'molho', 'biscoito', 'bolacha', 'massa', 'farinha', 'pao', 'suco', 'vinho', 'extrato']);
/** São marcas em alguns encartes, mas na lista de compras costumam ser o tipo do produto. */
const NAO_E_MARCA = new Set(['cristal', 'macio']);

const TERMOS = NECESSIDADES.flatMap((nec) => nec.termos.map((t) => ({ nec, t }))).sort((a, b) => b.t.length - a.t.length);

/** Singular simples, palavra por palavra: "leites" → "leite", "cafes" → "cafe", "paes" → "pao". */
export function singular(p: string): string {
  if (p === 'paes') return 'pao';
  if (/(oes|aes)$/.test(p)) return p.slice(0, -3) + 'ao';
  if (/ais$/.test(p) && p.length > 5) return p.slice(0, -2) + 'l';
  if (/(res|zes)$/.test(p) && p.length > 5) return p.slice(0, -2);
  return p.length > 3 && /[aeio]s$/.test(p) && p !== 'gas' ? p.slice(0, -1) : p;
}

/** Procura uma sequência de palavras; devolve a posição ou −1. */
function achar(palavras: string[], alvo: string[]): number {
  for (let i = 0; i + alvo.length <= palavras.length; i++) if (alvo.every((a, k) => palavras[i + k] === a)) return i;
  return -1;
}

export function separarLinhas(texto: string): string[] {
  return texto
    .replace(/(\d)\s*,\s*(\d)/g, '$1§$2') // vírgula decimal ("1,5 kg") não separa itens
    .split(/[\n;,•·|]+|\s\+\s/)
    .flatMap((l) => {
      const t = l.replace(/§/g, ',');
      const chato = normalizar(t).split(' ').map(singular).join(' ');
      // "água e sal", "coxa e sobrecoxa" são um item só.
      if (TERMOS.some((x) => x.t.includes(' e ') && ` ${chato} `.includes(` ${x.t} `))) return [t];
      return t.split(/\s+e\s+/i);
    })
    .map((l) => l.replace(/^[\s\-–—*✅☑️✔️▪️▫️◻️🔲➡️\u200b[\]()]+/u, '').trim())
    .filter((l) => /[a-zà-ú]/i.test(l));
}

interface Medida {
  valor: number;
  unidade: 'g' | 'ml';
}

/** Lê UMA linha da lista. `ofertas` serve para reconhecer as marcas que existem para o item. */
export function lerItem(linha: string, ofertas: Oferta[], marcasConhecidas: readonly string[] = []): ItemLido | null {
  // "1,5kg" → "1p5 kg" protege o decimal da limpeza de pontuação.
  let t = ` ${normalizar(linha.replace(/(\d)[.,](\d)/g, '$1p$2')).replace(/(\d)p(\d)/g, '$1.$2')} `.replace(/ (3|tres) coracoes /, ' trescoracoes ');

  let medida: Medida | null = null;
  t = t.replace(/ (\d+(?:\.\d+)?|meio|um|uma|dois|duas|tres) ?(kgs?|quilos?|gramas?|gr?|mls?|litros?|lts?|l) /, (_, q: string, u: string) => {
    const v = NUMEROS[q] ?? Number(q);
    if (/^(k|q)/.test(u)) medida = { valor: v * 1000, unidade: 'g' };
    else if (/^g/.test(u)) medida = { valor: v, unidade: 'g' };
    else if (/^m/.test(u)) medida = { valor: v, unidade: 'ml' };
    else medida = { valor: v * 1000, unidade: 'ml' };
    return ' ';
  });
  const med = medida as Medida | null;

  let pacote: number | null = null;
  t = t.replace(/ (?:(\d+|uma|duas|meia) )?duzias? /, (_, q?: string) => {
    pacote = 12 * (q ? (NUMEROS[q] ?? Number(q)) : 1);
    return ' ';
  });
  t = t.replace(/ (?:c|com) (\d+) | (\d+) (?:rolos?|unidades?|unids?|un) /, (_, a?: string, b?: string) => {
    pacote = Number(a ?? b);
    return ' ';
  });

  let quantidade: number | null = null;
  t = t.replace(/ (\d+(?:\.\d+)?) ?x | x ?(\d+) | (\d+(?:\.\d+)?) /, (_, a?: string, b?: string, c?: string) => {
    quantidade = Number(a ?? b ?? c);
    return ' ';
  });
  let palavras = t.trim().split(/\s+/).filter(Boolean);
  if (quantidade === null && palavras.length > 1 && palavras[0] in NUMEROS) quantidade = NUMEROS[palavras.shift()!];

  palavras = palavras.map(singular);
  const uteis = palavras.filter((p) => !IGNORAR.has(p) && !(p in NUMEROS) && !/^[\d.]+$/.test(p) && p.length > 1);
  const originais = linha.split(/[\s,;()]+/).filter(Boolean);

  const busca: Busca = {};
  let nec: Necessidade | undefined;
  let termoUsado = '';
  const tirar = (alvo: string[]) => {
    const i = achar(palavras, alvo);
    if (i >= 0) palavras.splice(i, alvo.length);
    return i >= 0;
  };

  for (const x of TERMOS) if (tirar(x.t.split(' ').map(singular))) {
    nec = x.nec;
    termoUsado = x.t;
    break;
  }
  const porMarca = PELA_MARCA.find(([termo, id]) => (!nec || nec.id === id || termo.startsWith(nec.id)) && achar(palavras, termo.split(' ')) >= 0) ??
    (nec?.id === 'leite' && achar(palavras, ['ninho']) >= 0 ? PELA_MARCA.find((x) => x[0] === 'ninho') : undefined);
  if (porMarca) {
    tirar(porMarca[0].split(' '));
    nec = POR_ID.get(porMarca[1]);
    busca.marcas = [porMarca[2]];
  }
  if (tirar(['trescoracao'])) busca.marcas = ['3 Corações'];

  // Marca escrita junto ("café pilão"): primeiro as que existem para o item, depois as conhecidas em geral.
  if (nec && !busca.marcas) {
    const doItem = marcasDoItem({ nec: nec.id }, ofertas);
    const porTamanho = (l: readonly string[]) => [...l].sort((a, b) => normalizar(b).length - normalizar(a).length);
    for (const m of [...porTamanho(doItem), ...porTamanho(marcasConhecidas)]) {
      const alvo = normalizar(m).split(' ').map(singular);
      if (alvo.join('').length < 3 || nec.exclui.includes(alvo[0]) || NAO_E_MARCA.has(alvo[0])) continue;
      if (tirar(alvo)) {
        busca.marcas = [m];
        break;
      }
    }
  }

  let extras = palavras.filter((p) => !IGNORAR.has(p) && !(p in NUMEROS) && !/^[\d.]+$/.test(p) && p.length > 1);
  if (nec && AMPLOS.has(termoUsado) && extras.length) {
    nec = undefined;
    extras = [termoUsado, ...extras];
  }
  const grupo = nec ? (extras.length === 0 && termoUsado in GRUPOS ? termoUsado : undefined) : extras.length === 1 && extras[0] in GRUPOS ? extras[0] : undefined;
  if (nec) busca.nec = nec.id;
  if (extras.length) {
    busca.extras = extras;
    busca.extrasTexto = extras.map((e) => (originais.find((o) => singular(normalizar(o)) === e) ?? e).toLowerCase());
  }
  if (!nec && !extras.length) return null;

  let q: number = quantidade ?? 1;
  const porPeso = ehPorQuilo(busca) || (!!grupo && ehPorQuilo({ nec: GRUPOS[grupo].itens[0] }));
  if (porPeso) {
    // "500g de mussarela" = 0,5 kg; "2 bandejas de 500g" = 1 kg.
    if (med && med.unidade === 'g') q = Math.max(0.5, Math.round((q * med.valor) / 500) / 2);
  } else if (nec && med && nec.medida === med.unidade) {
    const cabe = nec.tamanhos.find((x) => med.valor >= x.min && med.valor <= x.max);
    if (cabe) busca.tam = cabe.alvo;
    else {
      // "3 kg de açúcar" = 3 pacotes de 1 kg; senão respeita o tamanho escrito.
      const partes = nec.tamanhos.find((x) => med.valor > x.alvo && med.valor % x.alvo === 0 && med.valor / x.alvo <= 12);
      if (partes) {
        busca.tam = partes.alvo;
        q *= med.valor / partes.alvo;
      } else busca.tam = med.valor;
    }
  } else if (nec?.medida === 'un') {
    const u = pacote ?? (quantidade !== null && nec.tamanhos.some((x) => quantidade! > 6 && quantidade! >= x.min && quantidade! <= x.max) ? quantidade : null);
    if (u !== null) {
      busca.tam = nec.tamanhos.find((x) => u >= x.min && u <= x.max)?.alvo ?? u;
      if (u === quantidade) q = 1;
    }
  } else if (!nec && med) busca.tam = med.valor;
  else if (pacote && quantidade === null) q = pacote;

  if (!porPeso) q = Math.round(q);
  q = Math.min(99, Math.max(porPeso ? 0.5 : 1, q));
  return { produto: chaveDaBusca(busca), quantidade: q, busca, rotulo: rotuloDaBusca(busca), palavras: uteis, escrito: uteis.map((e) => (originais.find((o) => singular(normalizar(o)) === e) ?? e).toLowerCase()).join(' '), ...(grupo ? { grupo } : {}) };
}

/** Chave estável do pedido na lista (a marca não entra: trocar a marca não cria outro item). */
export function chaveDaBusca(b: Busca): string {
  // O tamanho mais comum e o não informado são o mesmo pedido ("arroz" = "arroz 5 kg").
  return `~${b.nec ?? ''}|${(b.extras ?? []).join('-')}|${tamanhoDaBusca(b)?.alvo ?? ''}`;
}

/** Lê a lista inteira, juntando itens repetidos. */
export function lerLista(texto: string, ofertas: Oferta[], marcasConhecidas: readonly string[] = []): ItemLido[] {
  const itens = new Map<string, ItemLido>();
  for (const linha of separarLinhas(texto.slice(0, 5000)).slice(0, 80)) {
    const item = lerItem(linha, ofertas, marcasConhecidas);
    if (!item) continue;
    const igual = itens.get(item.produto);
    if (igual) {
      igual.quantidade += item.quantidade;
      if (!item.grupo) delete igual.grupo;
      const marcas = [...new Set([...(igual.busca.marcas ?? []), ...(item.busca.marcas ?? [])])];
      if (marcas.length) igual.busca.marcas = marcas;
    } else itens.set(item.produto, item);
  }
  return [...itens.values()];
}
