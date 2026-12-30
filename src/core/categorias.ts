import { normalizar } from './texto';
import type { Categoria } from './tipos';

// Palavras que indicam a categoria. A primeira regra que casar vence, então a ordem importa
// (ex.: "suco de uva" é Bebidas antes de "uva" virar Hortifrúti).
// Cada termo casa com palavras inteiras; termo terminado em "*" casa com o começo da palavra.
const REGRAS: [Categoria, string[]][] = [
  // Nomes compostos que enganam as regras abaixo ("Feijão Panela de Barro", "Pão de Alho", "Molho de Tomate Pizza").
  ['Mercearia', ['feijao', 'molho', 'molhos', 'passata', 'tomates triturados', 'extrato de tomate', 'pao de alho', 'pao de hamburguer']],
  ['Frios e Laticínios', ['peito de frango frios', 'cream cheese']],
  ['Outros', ['ventilador', 'air fryer', 'toalha de banho', 'toalha de piso', 'travesseiro', 'cabide', 'garrafa termica', 'garrafa new york', 'guarda sol', 'cadeira', 'caixa termica', 'planta', 'orquidea', 'poinsetia', 'azaleia', 'dipladenia', 'roseira', 'kalanchoe', 'livro', 'pilha', 'chinelo', 'carvao vegetal', 'bifinho para cao', 'talher descartavel']],
  ['Bebidas', ['cerveja', 'refrigerante', 'suco', 'nectar', 'agua mineral', 'agua de coco', 'vinho', 'espumante', 'whisky', 'vodka', 'gin', 'aperitivo', 'cha', 'energetico', 'refresco', 'xarope', 'coquetel', 'sidra', 'isotonico', 'licor', 'cachaca', 'bebida', 'h2oh', 'gatorade', 'powerade', 'rum', 'conhaque', 'aguardente', 'ice']],
  ['Limpeza', ['detergente', 'sabao', 'lava roupa*', 'amaciante', 'desinfetante', 'limpador', 'agua sanitaria', 'alvejante', 'multiuso', 'esponja', 'saponaceo', 'desengordurante', 'inseticida', 'lustra moveis', 'odorizador', 'desodorizador', 'pedra sanitaria', 'saco p lixo', 'saco para lixo', 'pano*', 'limpa*', 'tira manchas', 'lava loucas', 'repelente', 'neutralizador', 'antimofo', 'aromatizante', 'purificador de ar', 'alcool']],
  ['Higiene', ['shampoo', 'condicionador', 'sabonete', 'creme dental', 'escova dental', 'desodorante', 'absorvente', 'papel higienico', 'fralda*', 'antisseptico', 'hidratante', 'protetor solar', 'mascara capilar', 'creme de tratamento', 'oleo de rosa', 'agua micelar', 'coloracao', 'serum', 'kit shampoo', 'body splash', 'oleo capilar', 'oleo extraordinario', 'tintura', 'descolorante', 'carga mach']],
  ['Outros', ['pneu', 'mop', 'balde', 'copo descartavel', 'alimento para caes', 'racao', 'assadeira', 'sanduicheira', 'conjunto de potes', 'panela']],
  ['Congelados', ['lasanha', 'hamburguer', 'nuggets', 'empanad*', 'pizza', 'sorvete', 'batata pre frita', 'batata palito', 'pao de queijo', 'hot bowls', 'mac n cheese', 'mini chicken', 'tirinhas', 'steak', 'nhoque', 'meu menu', 'bolinho de bacalhau', 'iscas', 'waffle', 'salgado congelado', 'morango congelado']],
  ['Açougue', ['carne', 'bovin*', 'frango', 'peito de frango', 'coxa', 'sobrecoxa', 'file de peito', 'filezinho', 'alcatra', 'contra file', 'contrafile', 'picanha', 'costela', 'pernil', 'bisteca', 'suin*', 'linguica', 'peixe', 'tilapia', 'salmao', 'polaca', 'bacalhau', 'paleta', 'tender', 'coxinhas da asa', 'passarinho', 'cupim', 'maminha', 'file de costela', 'ave festiva', 'avefest', 'chester', 'almondega', 'file de panga', 'camarao', 'file de merluza']],
  ['Frios e Laticínios', ['queijo', 'presunto', 'mortadela', 'salame', 'salsicha', 'requeijao', 'iogurte', 'manteiga', 'margarina', 'creme de ricota', 'petit suisse', 'danoninho', 'bacon', 'peito de peru', 'mussarela', 'leite fermentado']],
  ['Mercearia', ['salgadinho', 'batata palha', 'chips', 'biscoito', 'macarrao', 'massa', 'espaguete', 'pipoca', 'milho']],
  ['Hortifrúti', ['alho', 'cebola', 'batata', 'tomate', 'banana', 'maca', 'manga', 'abacate', 'laranja', 'limao', 'mamao', 'uva', 'melancia', 'cenoura', 'alface', 'ovo', 'ovos', 'passas', 'nozes', 'amendoas', 'ameixas secas', 'tamaras', 'castanha*', 'morango']],
];

export function categorizar(texto: string): Categoria {
  const t = ` ${normalizar(texto)} `;
  for (const [cat, termos] of REGRAS) {
    for (const termo of termos) {
      const prefixo = termo.endsWith('*');
      const p = prefixo ? termo.slice(0, -1) : termo;
      if (t.includes(prefixo ? ` ${p}` : ` ${p} `)) return cat;
    }
  }
  return 'Mercearia';
}
