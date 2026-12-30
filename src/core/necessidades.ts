// "Necessidade" = o que a pessoa precisa comprar ("arroz 5 kg"), sem depender da marca que cada mercado anuncia.
// Por quê: os mercados quase nunca anunciam a MESMA marca e tamanho na mesma semana (em 08/12 só 3% dos produtos
// davam para comparar). Comparando a necessidade, 18 de 21 itens comuns de uma compra davam.
// Quem faz questão de marca informa em `marcas`; vazio = qualquer marca.
import { normalizar } from './texto';
import type { Busca, Categoria, Oferta } from './tipos';

/** Tamanho aceito: `alvo` é o que aparece na tela; `min`–`max` é a faixa que consideramos equivalente. */
export interface TamanhoAceito {
  alvo: number;
  min: number;
  max: number;
}

export interface Necessidade {
  id: string;
  nome: string;
  /** Como as pessoas escrevem (já normalizado: minúsculas, sem acento). */
  termos: string[];
  inclui: RegExp;
  /** Começos de palavra que mostram ser OUTRO produto ("integral", "capsul"). Escritos pela pessoa, deixam de excluir. */
  exclui: string[];
  /** 'kg' = vendido por peso: a quantidade é em quilos e o preço é por quilo. */
  medida: 'g' | 'ml' | 'un' | 'kg' | 'livre';
  tamanhos: TamanhoAceito[];
  categoria: Categoria;
}

type T = number | [alvo: number, min: number, max: number];

function n(
  id: string,
  nome: string,
  termos: string,
  inclui: RegExp,
  exclui: string,
  medida: Necessidade['medida'],
  tamanhos: T[],
  categoria: Categoria,
): Necessidade {
  return {
    id,
    nome,
    termos: termos.split(',').map((t) => t.trim()),
    inclui,
    exclui: exclui.split(' ').filter(Boolean),
    medida,
    tamanhos: tamanhos.map((t) =>
      typeof t === 'number' ? { alvo: t, min: medida === 'un' ? t : t * 0.95, max: medida === 'un' ? t : t * 1.05 } : { alvo: t[0], min: t[1], max: t[2] },
    ),
    categoria,
  };
}

const AVE = 'empan defumad steak nugget peru chester hamb salsich lingui caldo racao petisco tender bolinho';
const BOI = 'hamb caldo racao petisco jerked charque seca suin frango almond kibe';

export const NECESSIDADES: Necessidade[] = [
  // Mercearia
  n('arroz', 'Arroz', 'arroz', /^arroz\b/, 'integral doce arbor parbo sushi japon pronto biscoito negro sete selvagem basmat jasmin', 'g', [5000, 1000, 2000], 'Mercearia'),
  n('feijao-preto', 'Feijão preto', 'feijao preto,feijao', /^feijao\b/, 'carioca branco fradinho vermelho manteiga pronto tropeiro corda rajado roxinho jalo tempera', 'g', [1000], 'Mercearia'),
  n('feijao-carioca', 'Feijão carioca', 'feijao carioca,feijao carioquinha', /^feijao.*carioc/, 'pronto tropeiro', 'g', [1000], 'Mercearia'),
  n('cafe', 'Café', 'cafe em po,po de cafe,cafe moido,cafe', /^cafe\b/, 'soluv instant caps grao graos cappuc descafe leite drip sache bala', 'g', [[500, 450, 550], 250, 1000], 'Mercearia'),
  n('cafe-soluvel', 'Café solúvel', 'cafe soluvel,cafe instantaneo,nescafe', /^cafe.*(soluv|instant)|^nescafe/, 'caps cappuc', 'g', [[50, 38, 52], [100, 90, 110]], 'Mercearia'),
  n('acucar', 'Açúcar', 'acucar refinado,acucar', /^acucar\b/, 'demerara mascavo organic confeit light sache baunilha vanil', 'g', [1000, 5000, 2000], 'Mercearia'),
  n('oleo', 'Óleo de soja', 'oleo de soja,oleo de cozinha,oleo', /^oleo (de |vegetal de )?soja|^oleo$/, 'girass milho canola corpo capil', 'ml', [[900, 850, 1000]], 'Mercearia'),
  n('azeite', 'Azeite', 'azeite de oliva,azeite', /^azeite\b/, 'dende compost spray', 'ml', [[500, 450, 510], 250, [400, 390, 410]], 'Mercearia'),
  n('leite', 'Leite', 'leite integral,leite uht,leite de caixa,leite', /^leite\b/, 'po condens coco ferment rosa lactose cabra amend soja aveia instant hidrat magnes instantaneo castanha colonia limpeza', 'ml', [1000], 'Frios e Laticínios'),
  n('leite-sem-lactose', 'Leite sem lactose', 'leite sem lactose,leite zero lactose', /^leite.*lactose/, 'po condens creme', 'ml', [1000], 'Frios e Laticínios'),
  n('leite-po', 'Leite em pó', 'leite em po', /^leite.*\bpo\b/, 'coco', 'g', [[400, 350, 410], [800, 700, 820], [200, 180, 210]], 'Mercearia'),
  n('leite-condensado', 'Leite condensado', 'leite condensado', /^leite condens|^mistura.*condens/, 'zero diet', 'g', [[395, 300, 400]], 'Mercearia'),
  n('creme-leite', 'Creme de leite', 'creme de leite', /^creme de leite|^mistura.*creme de leite/, 'fresco', 'g', [[200, 180, 210]], 'Mercearia'),
  n('leite-coco', 'Leite de coco', 'leite de coco', /^leite de coco/, '', 'ml', [200, 500], 'Mercearia'),
  n('macarrao', 'Macarrão', 'macarrao,espaguete,massa', /^(macarrao|massa|espaguete|spaghetti|talharim|penne|parafuso)\b/, 'instant lamen pastel pizza lasanha bolo tomate fresc nhoque gnocchi integral gluten panqueca yakis model pao recheada capelet ravioli', 'g', [[500, 400, 510], 1000], 'Mercearia'),
  n('miojo', 'Macarrão instantâneo', 'macarrao instantaneo,miojo,lamen', /^(macarrao|massa).*(instant|lamen)|^(lamen|miojo)/, '', 'g', [[85, 70, 100]], 'Mercearia'),
  n('molho-tomate', 'Molho de tomate', 'molho de tomate,molho', /^molho.*tomate|^molho (tradicional|refogado)/, 'pizza', 'g', [[300, 240, 350]], 'Mercearia'),
  n('extrato-tomate', 'Extrato de tomate', 'extrato de tomate,extrato,massa de tomate', /^extrato/, '', 'g', [[300, 250, 350], [130, 120, 200]], 'Mercearia'),
  n('farinha-trigo', 'Farinha de trigo', 'farinha de trigo,farinha', /^farinha.*trigo/, 'integral', 'g', [1000, 5000], 'Mercearia'),
  n('farinha-mandioca', 'Farinha de mandioca', 'farinha de mandioca,farinha de mesa', /^farinha.*(mandioca|mesa)/, 'temper', 'g', [1000, 500], 'Mercearia'),
  n('fuba', 'Fubá', 'fuba', /^fuba/, '', 'g', [1000, 500], 'Mercearia'),
  n('sal', 'Sal', 'sal refinado,sal', /^sal\b/, 'gross churras himal light fruta amonia rosa marinho', 'g', [1000], 'Mercearia'),
  n('sal-grosso', 'Sal grosso', 'sal grosso,sal para churrasco', /^sal\b.*(gross|churras)/, '', 'g', [1000], 'Mercearia'),
  n('vinagre', 'Vinagre', 'vinagre', /^vinagre/, 'balsam maca vinho arroz', 'ml', [[750, 700, 760], 500], 'Mercearia'),
  n('maionese', 'Maionese', 'maionese', /^maionese/, '', 'g', [[500, 450, 550], [250, 190, 260], 1000], 'Mercearia'),
  n('ketchup', 'Ketchup', 'ketchup,catchup', /^(ketchup|catchup)/, '', 'g', [[400, 350, 450]], 'Mercearia'),
  n('mostarda', 'Mostarda', 'mostarda', /^mostarda/, '', 'g', [[200, 170, 260]], 'Mercearia'),
  n('milho', 'Milho verde', 'milho verde,milho', /^milho\b/, 'pipoca canjica', 'g', [[170, 160, 210]], 'Mercearia'),
  n('ervilha', 'Ervilha', 'ervilha', /^ervilha/, 'congel', 'g', [[170, 160, 210]], 'Mercearia'),
  n('sardinha', 'Sardinha em lata', 'sardinha em lata,sardinha', /^sardinha/, 'congel fresca eviscer', 'g', [[125, 110, 130], [250, 240, 260]], 'Mercearia'),
  n('atum', 'Atum', 'atum', /^atum/, 'congel', 'g', [[170, 130, 180]], 'Mercearia'),
  n('biscoito-recheado', 'Biscoito recheado', 'biscoito recheado,bolacha recheada,biscoito', /^(biscoito|bisc|bolacha)\b.*rechead/, 'mini wafer', 'g', [[130, 80, 165]], 'Mercearia'),
  n('biscoito-salgado', 'Biscoito cream cracker', 'cream cracker,agua e sal,biscoito de agua e sal,biscoito agua e sal,biscoito salgado,bolacha', /^(biscoito|bisc|bolacha)\b.*(cream|cracker|agua e sal)/, '', 'g', [[170, 140, 200], [350, 300, 400]], 'Mercearia'),
  n('achocolatado', 'Achocolatado em pó', 'achocolatado em po,achocolatado', /^achocolatado/, 'liquid pronto uht bebida', 'g', [[350, 300, 400], [700, 650, 800], [1000, 900, 1050]], 'Mercearia'),
  n('aveia', 'Aveia', 'aveia em flocos,aveia', /^(aveia|farelo de aveia|flocos de aveia)/, 'bebida leite', 'g', [[170, 160, 210], 500], 'Mercearia'),
  n('pao-forma', 'Pão de forma', 'pao de forma,pao', /^pao de forma|^pao (tradicional|branco|integral|leite)\b/, 'alho queijo hamb', 'g', [[450, 350, 550]], 'Mercearia'),
  n('pao-queijo', 'Pão de queijo', 'pao de queijo', /^pao de queijo/, '', 'g', [[1000, 900, 1050], [400, 350, 410]], 'Congelados'),
  n('batata-palha', 'Batata palha', 'batata palha', /^batata palha/, '', 'g', [[100, 90, 130]], 'Mercearia'),
  // Frios e laticínios
  n('ovos', 'Ovos', 'ovos,ovo', /^ovos?\b/, 'pascoa chocol codorna caipir organic', 'un', [20, 30, 12, 10], 'Hortifrúti'),
  n('manteiga', 'Manteiga', 'manteiga', /^manteiga/, 'amend cacau corpo garrafa', 'g', [200, 500], 'Frios e Laticínios'),
  n('margarina', 'Margarina', 'margarina', /^margarina/, '', 'g', [500, 250, 1000], 'Frios e Laticínios'),
  n('requeijao', 'Requeijão', 'requeijao cremoso,requeijao', /^requeijao/, 'bufal', 'g', [[200, 180, 220], [400, 380, 420]], 'Frios e Laticínios'),
  n('mussarela', 'Queijo mussarela', 'queijo mussarela,mussarela,mucarela,mozarela,muzzarela,queijo', /mussarela|mucarela|muzzarela|mozzarela/, 'bufala pao pizza ralad empan lasanha palito burrata', 'kg', [], 'Frios e Laticínios'),
  n('queijo-prato', 'Queijo prato', 'queijo prato', /^queijo.*prato/, 'mussarela mucarela', 'kg', [], 'Frios e Laticínios'),
  n('queijo-minas', 'Queijo minas', 'queijo minas', /^queijo.*minas/, 'padrao', 'kg', [], 'Frios e Laticínios'),
  n('presunto', 'Presunto', 'presunto', /^presunto/, 'parma cru serrano', 'kg', [], 'Frios e Laticínios'),
  n('mortadela', 'Mortadela', 'mortadela', /^mortadela/, '', 'kg', [], 'Frios e Laticínios'),
  // Açougue (por quilo)
  n('file-peito', 'Filé de peito de frango', 'file de peito de frango,file de peito,file de frango,peito de frango sem osso,filezinho de frango,sassami', /^file.*(peito|frango)|frango.*\bfile\b|^filezinho|^peito.*\bfile\b/, `${AVE} frios moid temper marin tilapia merluza peixe suin mignon coxa sobrecoxa pato bovin`, 'kg', [], 'Açougue'),
  n('peito-frango', 'Peito de frango', 'peito de frango,peito', /^peito|frango.*\bpeito\b/, `${AVE} file filezinho frios moid temper marin tilapia merluza peixe suin mignon coxa sobrecoxa pato bovin`, 'kg', [], 'Açougue'),
  n('coxa-sobrecoxa', 'Coxa e sobrecoxa', 'coxa e sobrecoxa de frango,coxa e sobrecoxa,coxa com sobrecoxa,sobrecoxa,coxa', /^(coxas?|sobrecoxas?)\b|frango.*\b(coxas?|sobrecoxas?)\b/, `${AVE} pato`, 'kg', [], 'Açougue'),
  n('coxinha-asa', 'Coxinha da asa', 'coxinha da asa de frango,coxinha da asa,coxinha de frango', /^coxinhas? (de frango|da asa)/, `${AVE} catup massa`, 'kg', [], 'Açougue'),
  n('asa-frango', 'Asa de frango', 'asa de frango,asinha,tulipa,asa', /\basas?\b|^tulipa/, `${AVE} coxinh catup massa`, 'kg', [], 'Açougue'),
  n('frango-passarinho', 'Frango a passarinho', 'frango a passarinho,frango passarinho', /^frango.*passar/, `${AVE}`, 'kg', [], 'Açougue'),
  n('frango-inteiro', 'Frango inteiro', 'frango inteiro,frango', /^frango\b/, `${AVE} passar peito coxa sobrecoxa file asa desfi temper`, 'kg', [], 'Açougue'),
  n('coracao-frango', 'Coração de frango', 'coracao de frango,coracao de galinha', /^coracao.*(frango|galinha)/, '', 'kg', [], 'Açougue'),
  n('carne-moida', 'Carne moída', 'carne moida', /^(carne|patinho|acem|musculo|bovin).*moid/, 'hamb kibe frango suin', 'kg', [], 'Açougue'),
  n('acem', 'Acém', 'acem', /\bacem\b/, BOI, 'kg', [], 'Açougue'),
  n('patinho', 'Patinho', 'patinho', /\bpatinho\b/, BOI, 'kg', [], 'Açougue'),
  n('alcatra', 'Alcatra', 'alcatra', /\balcatra\b/, `${BOI} contrafile`, 'kg', [], 'Açougue'),
  n('contrafile', 'Contrafilé', 'contra file,contrafile', /contra ?file/, BOI, 'kg', [], 'Açougue'),
  n('picanha', 'Picanha', 'picanha', /^picanha|bovina picanha/, `${BOI} lingui`, 'kg', [], 'Açougue'),
  n('musculo', 'Músculo', 'musculo', /\bmusculo\b/, BOI, 'kg', [], 'Açougue'),
  n('coxao-mole', 'Coxão mole (chã)', 'coxao mole,cha de dentro', /coxao mole|cha de dentro/, BOI, 'kg', [], 'Açougue'),
  n('linguica', 'Linguiça toscana', 'linguica toscana,linguica', /^linguica/, 'calabres paio portug defum frango', 'kg', [], 'Açougue'),
  n('calabresa', 'Linguiça calabresa', 'linguica calabresa,calabresa', /^linguica.*calabres/, 'pizza', 'kg', [], 'Açougue'),
  n('salsicha', 'Salsicha', 'salsicha', /^salsicha/, 'lata', 'kg', [], 'Frios e Laticínios'),
  n('bacon', 'Bacon', 'bacon', /^bacon/, '', 'kg', [], 'Frios e Laticínios'),
  n('bisteca', 'Bisteca suína', 'bisteca suina,bisteca', /^bisteca/, 'bovin', 'kg', [], 'Açougue'),
  n('pernil', 'Pernil suíno', 'pernil suino,pernil', /^pernil/, 'lingui', 'kg', [], 'Açougue'),
  // Hortifrúti (por quilo)
  n('batata', 'Batata', 'batata inglesa,batata', /^batata( inglesa| lavada| branca| especial| escovada| a granel)*$/, '', 'kg', [], 'Hortifrúti'),
  n('batata-doce', 'Batata doce', 'batata doce', /^batata doce/, 'chips', 'kg', [], 'Hortifrúti'),
  n('cebola', 'Cebola', 'cebola', /^cebola\b/, 'congel conserva crisp empan', 'kg', [], 'Hortifrúti'),
  n('tomate', 'Tomate', 'tomate', /^tomate\b/, 'pele seco cereja grape lata picado', 'kg', [], 'Hortifrúti'),
  n('cenoura', 'Cenoura', 'cenoura', /^cenoura/, 'congel ralad baby', 'kg', [], 'Hortifrúti'),
  n('alho', 'Alho', 'alho', /^alho\b/, 'poro congel frito pasta descasc', 'kg', [], 'Hortifrúti'),
  n('banana', 'Banana', 'banana prata,banana', /^banana\b/, 'passa chips doce terra figo', 'kg', [], 'Hortifrúti'),
  n('maca', 'Maçã', 'maca', /^maca\b/, 'cha', 'kg', [], 'Hortifrúti'),
  n('laranja', 'Laranja', 'laranja pera,laranja', /^laranja\b/, '', 'kg', [], 'Hortifrúti'),
  n('limao', 'Limão', 'limao', /^limao\b/, '', 'kg', [], 'Hortifrúti'),
  n('mamao', 'Mamão', 'mamao', /^mamao\b/, '', 'kg', [], 'Hortifrúti'),
  n('manga', 'Manga', 'manga', /^manga\b/, '', 'kg', [], 'Hortifrúti'),
  n('chuchu', 'Chuchu', 'chuchu', /^chuchu/, '', 'kg', [], 'Hortifrúti'),
  n('abobora', 'Abóbora', 'abobora', /^abobora/, 'doce', 'kg', [], 'Hortifrúti'),
  // Bebidas
  n('refrigerante', 'Refrigerante', 'refrigerante,refri', /^refrigerante|^refrig\b/, '', 'ml', [[2000, 1950, 2050], [1500, 1450, 1550], [350, 340, 360], [2500, 2200, 3000]], 'Bebidas'),
  n('cerveja', 'Cerveja', 'cerveja,cerva', /^cerveja/, 'zero alcool', 'ml', [[350, 340, 360], [269, 265, 275], [473, 470, 475], [330, 325, 335], [600, 590, 610]], 'Bebidas'),
  n('agua', 'Água mineral', 'agua mineral,agua', /^agua mineral/, '', 'ml', [1500, [500, 500, 515], 5000], 'Bebidas'),
  n('suco', 'Suco', 'suco de caixa,suco', /^(suco|nectar)\b/, 'po concentr conc tomate', 'ml', [[1000, 900, 1050], [1500, 1300, 1550]], 'Bebidas'),
  n('vinho', 'Vinho', 'vinho', /^vinho/, 'vinagre', 'ml', [750], 'Bebidas'),
  // Limpeza
  n('detergente', 'Detergente', 'detergente,lava loucas,lava louca', /^detergente|^lava ?loucas?/, 'maquina po tablet secante', 'ml', [[500, 450, 550]], 'Limpeza'),
  n('sabao-po', 'Sabão em pó', 'sabao em po,lava roupas em po,lava roupa em po,sabao', /^(sabao|lava ?roupas?|detergente).*\bpo\b/, 'loucas louca', 'g', [[1600, 1400, 1650], [800, 750, 1000], [2200, 2000, 2400], [4000, 3500, 5000]], 'Limpeza'),
  n('sabao-liquido', 'Sabão líquido', 'sabao liquido,lava roupas liquido,lava roupa liquido,lava roupas,lava roupa', /^(sabao|lava ?roupas?).*liq/, 'loucas louca', 'ml', [[3000, 2700, 3100], [1000, 900, 1100], 5000], 'Limpeza'),
  n('amaciante', 'Amaciante', 'amaciante de roupa,amaciante', /^amaciante/, 'carne', 'ml', [[2000, 1800, 2100], [500, 450, 550], [1000, 900, 1050], 5000], 'Limpeza'),
  n('agua-sanitaria', 'Água sanitária', 'agua sanitaria,candida,cloro', /^agua sanitaria/, '', 'ml', [2000, 5000, 1000], 'Limpeza'),
  n('desinfetante', 'Desinfetante', 'desinfetante', /^desinfetante/, '', 'ml', [[500, 450, 550], [2000, 1750, 2050], 1000, 5000], 'Limpeza'),
  n('multiuso', 'Limpador multiuso', 'limpador multiuso,multiuso', /^(limpador|limpeza).*multi ?uso|^multi ?uso/, 'esponja pano', 'ml', [[500, 450, 550]], 'Limpeza'),
  n('esponja', 'Esponja de louça', 'esponja de louca,esponja de cozinha,esponja', /^esponja/, 'banho aco maqui', 'un', [[4, 3, 4], 1], 'Limpeza'),
  n('saco-lixo', 'Saco de lixo', 'saco de lixo,saco para lixo,saco lixo', /^sacos? (p |para |de )?lixo/, '', 'livre', [], 'Limpeza'),
  // Higiene
  n('papel-higienico', 'Papel higiênico', 'papel higienico', /^papel higienico/, 'umedec', 'un', [[12, 11, 12], [16, 15, 16], 4, 8, [24, 20, 24]], 'Higiene'),
  n('papel-toalha', 'Papel toalha', 'papel toalha,toalha de papel', /^papel toalha|^toalha de papel/, 'umedec', 'livre', [], 'Limpeza'),
  n('guardanapo', 'Guardanapo', 'guardanapo', /^guardanapo/, 'pano tecido', 'un', [50, 100], 'Limpeza'),
  n('sabonete', 'Sabonete', 'sabonete em barra,sabonete', /^sabonete/, 'liquid intim', 'g', [[85, 75, 95]], 'Higiene'),
  n('creme-dental', 'Creme dental', 'creme dental,pasta de dente,pasta de dentes', /^(creme|gel) dental|^pasta de dente/, 'infantil kids', 'g', [[90, 70, 100], [120, 115, 130], [180, 150, 210]], 'Higiene'),
  n('shampoo', 'Shampoo', 'shampoo,xampu', /^shampoo/, 'pet cao caes automot kids baby infantil', 'ml', [[350, 300, 400], [200, 180, 250]], 'Higiene'),
  n('condicionador', 'Condicionador', 'condicionador', /^condicionador/, 'pet kids baby infantil', 'ml', [[350, 300, 400], [200, 170, 250]], 'Higiene'),
  n('desodorante', 'Desodorante', 'desodorante', /^desodorante/, 'pes', 'ml', [[150, 145, 155], [200, 195, 250], [50, 50, 85]], 'Higiene'),
  n('absorvente', 'Absorvente', 'absorvente', /^absorvente/, 'interno', 'un', [8, 16, [32, 28, 32]], 'Higiene'),
  n('fralda', 'Fralda', 'fralda descartavel,fralda', /^fraldas?\b/, 'geriat adulto pano', 'livre', [], 'Higiene'),
];

/**
 * Palavras que são um grupo, não um produto: "frango" pode ser peito, coxa, asa… O app mostra as opções e a pessoa
 * escolhe; nunca decide sozinho por um corte (dono, 30/12).
 */
export const GRUPOS: Record<string, { itens: string[]; tambem?: RegExp; fora?: RegExp }> = {
  frango: { itens: ['file-peito', 'peito-frango', 'coxa-sobrecoxa', 'coxinha-asa', 'asa-frango', 'frango-passarinho', 'frango-inteiro', 'coracao-frango'], fora: /^(sopa|massa|caldo|tempero|condimento)|\bcaes\b/ },
  carne: {
    itens: ['carne-moida', 'acem', 'patinho', 'alcatra', 'contrafile', 'picanha', 'musculo', 'coxao-mole'],
    tambem: /\b(bovin[ao]|costela|fraldinha|maminha|cupim|lagarto|file mignon|coxao duro)\b/,
    fora: /suin|^(sopa|massa|caldo|tempero|condimento|linguica|vinho)|\bcaes\b/,
  },
  porco: { itens: ['bisteca', 'pernil'], tambem: /\b(suin[ao]|lombo|costelinha|panceta)\b/, fora: /bovina|bacalhau|^(condimento|linguica|charque)/ },
  queijo: { itens: ['mussarela', 'queijo-prato', 'queijo-minas'] },
  biscoito: { itens: ['biscoito-recheado', 'biscoito-salgado'] },
  bolacha: { itens: ['biscoito-recheado', 'biscoito-salgado'], tambem: /^bisc/ },
  farinha: { itens: ['farinha-trigo', 'farinha-mandioca'] },
};

export const POR_ID = new Map(NECESSIDADES.map((x) => [x.id, x]));

const normais = new WeakMap<Oferta, { nome: string; tudo: string; palavras: string[]; marca: string }>();
function norm(o: Oferta) {
  let v = normais.get(o);
  if (!v) {
    const nome = normalizar(o.nome);
    const tudo = normalizar(`${o.nome} ${o.marca} ${o.original}`);
    v = { nome, tudo, palavras: tudo.split(' '), marca: normalizar(o.marca) };
    normais.set(o, v);
  }
  return v;
}

/** Quantas unidades vêm no pacote, quando o tamanho não foi lido: "c/20", "12 rolos", "leve 16 pague 15", "L12 P11". */
export function unidadesNoPacote(o: Oferta): number | null {
  if (o.tamanho?.unidade === 'un') return o.tamanho.valor;
  const t = normalizar(o.original);
  const m =
    t.match(/\bleve ?(\d+)/) ?? t.match(/\bl(\d+) ?p\d+/) ?? t.match(/(\d+) ?(?:rolos|unids|unidades|un)\b/) ?? t.match(/\b(?:c|com) (\d+)\b(?! ?(?:folhas|m|g|ml|kg|l)\b)/);
  return m ? Number(m[1]) : null;
}

/** A oferta é do tipo pedido, sem olhar marca nem tamanho? */
function ehDoTipo(o: Oferta, b: Busca): boolean {
  const t = norm(o);
  const extras = b.extras ?? [];
  const nec = b.nec ? POR_ID.get(b.nec) : undefined;
  if (nec) {
    if (!nec.inclui.test(t.nome)) return false;
    // O que a pessoa escreveu ("integral") deixa de ser motivo para excluir.
    const exclui = nec.exclui.filter((x) => !extras.some((e) => e.startsWith(x)));
    const doNome = t.nome.split(' ');
    // "Zero"/"diet" às vezes só aparece no texto completo do encarte, não no nome.
    if (exclui.some((x) => (x === 'zero' || x === 'diet' ? t.palavras : doNome).some((p) => (x.length <= 3 ? p === x : p.startsWith(x))))) return false;
  } else if (extras.length === 0 || !t.nome.split(' ').some((p) => p.startsWith(extras[0]))) return false;
  return extras.every((e) => t.palavras.some((p) => p.startsWith(e)));
}

/** Ofertas do tipo pedido, em qualquer tamanho e marca. */
export function ofertasDoTipo(b: Busca, ofertas: Oferta[]): Oferta[] {
  return ofertas.filter((o) => ehDoTipo(o, b));
}

const porNome = new Map<string, string | undefined>();
/** Que item do dicionário é um produto, só pelo nome (para escolher o desenho de quem não tem foto). */
export function necessidadeDoNome(nome: string): string | undefined {
  if (!porNome.has(nome)) {
    const t = normalizar(nome);
    const palavras = t.split(' ');
    const achou = NECESSIDADES.find(
      (nec) => nec.inclui.test(t) && !nec.exclui.some((x) => palavras.some((p) => (x.length <= 3 ? p === x : p.startsWith(x)))),
    );
    porNome.set(nome, achou?.id);
  }
  return porNome.get(nome);
}

/** Produtos fora do dicionário que têm um desenho parecido. Só para ilustrar: não entram em comparação. */
const DESENHO_PARECIDO: [RegExp, string][] = [
  [/^(guarana|pepsi|coca|fanta|sprite|soda|kuat|energetico)/, 'refrigerante'],
  [/bovin|^(lagarto|costela|cupim|fraldinha|maminha|ancho|file mignon|carne|pa|figado)\b/, 'acem'],
  [/suin|^(lombo|panceta|costelinha)/, 'bisteca'],
  [/frango|^(galinha|sobrecoxa)/, 'coxa-sobrecoxa'],
  [/^(biscoito|bisc|bolacha|cookie|rosquinha|wafer)/, 'biscoito-salgado'],
  [/^(queijo|gorgonzola|parmesao|provolone)/, 'queijo-prato'],
  [/^(vodka|whisky|gin|cachaca|espumante|licor|rum|aperitivo)/, 'vinho'],
  [/^(suco|refresco|nectar|cha|bebida)/, 'suco'],
  [/^(massa|macarrao|lasanha)/, 'macarrao'],
  [/^(lava roupas?|sabao|tira manchas?)/, 'sabao-liquido'],
  [/^(limpador|limpa|desengordurante|inseticida|lustra)/, 'multiuso'],
  [/^(creme para|creme de tratamento|hidratante|tratamento|kit|mascara)/, 'condicionador'],
  [/^(molho|catchup|polpa)/, 'molho-tomate'],
  [/^(farinha|mistura|polvilho|amido|granola|cereal)/, 'farinha-trigo'],
  [/^(iogurte|leite|bebida lactea|creme)/, 'requeijao'],
  [/^(pao|torrada|bolo)/, 'pao-forma'],
];
export function desenhoDoNome(nome: string): string | undefined {
  const t = normalizar(nome);
  return necessidadeDoNome(nome) ?? DESENHO_PARECIDO.find(([r]) => r.test(t))?.[1];
}

/** Tamanho escolhido (ou o 1º da lista, que é o mais comum numa compra). */
export function tamanhoDaBusca(b: Busca): TamanhoAceito | null {
  const nec = b.nec ? POR_ID.get(b.nec) : undefined;
  if (!nec) return b.tam ? { alvo: b.tam, min: b.tam * 0.95, max: b.tam * 1.05 } : null;
  if (nec.tamanhos.length === 0) return null;
  if (!b.tam) return nec.tamanhos[0];
  return nec.tamanhos.find((x) => x.alvo === b.tam) ?? { alvo: b.tam, min: b.tam * 0.95, max: b.tam * 1.05 };
}

/**
 * Por quanto multiplicar o preço da oferta para comparar: 1 na maioria; em item por quilo, converte a bandeja
 * ("800 g por R$ 15,90") em preço por quilo. null = tamanho diferente do pedido.
 */
function fatorDeTamanho(o: Oferta, b: Busca): number | null {
  const nec = b.nec ? POR_ID.get(b.nec) : undefined;
  if (nec?.medida === 'kg') {
    if (o.porKg) return 1;
    // Fatiado e porção pequena (100 g, 150 g) custam bem mais por quilo: não são a mesma compra.
    if (o.tamanho?.unidade !== 'g' || o.tamanho.valor < 400) return null;
    return 1000 / o.tamanho.valor;
  }
  const tam = tamanhoDaBusca(b);
  if (!tam) return 1;
  if (nec?.medida === 'un') {
    const u = unidadesNoPacote(o);
    return u !== null && u >= tam.min && u <= tam.max ? 1 : null;
  }
  if (!o.tamanho || o.porKg) return null;
  // Leva-vários ("sabonete 85 g c/8") é preço do conjunto, não de uma unidade.
  if (nec && /\b(pack|(c|com) ?\d+( un| unid| unids| unidades)?$|(c|com) ?\d+ un)/.test(normalizar(o.original)) && o.tamanho.valor < tam.max) return null;
  if (nec && nec.medida !== 'livre' && o.tamanho.unidade !== nec.medida) return null;
  return o.tamanho.valor >= tam.min && o.tamanho.valor <= tam.max ? 1 : null;
}

function ehDaMarca(o: Oferta, marcas: string[] | undefined): boolean {
  if (!marcas || marcas.length === 0) return true;
  const m = norm(o).marca;
  return marcas.some((x) => {
    const y = normalizar(x);
    // "Ypê" aceita "Tixan Ypê"; "Pilão" não aceita "Pilar".
    return m === y || (` ${m} `).includes(` ${y} `);
  });
}

export interface Candidata {
  oferta: Oferta;
  /** Multiplica o preço da oferta (só ≠ 1 em item por quilo vendido em bandeja). */
  fator: number;
}

/** Ofertas que atendem o pedido: tipo, tamanho e marca (se a pessoa fizer questão). */
export function candidatas(b: Busca, ofertas: Oferta[]): Candidata[] {
  const r: Candidata[] = [];
  for (const oferta of ofertas) {
    if (!ehDoTipo(oferta, b) || !ehDaMarca(oferta, b.marcas)) continue;
    const fator = fatorDeTamanho(oferta, b);
    if (fator !== null) r.push({ oferta, fator });
  }
  return r;
}

/** Marcas que existem para este item (qualquer tamanho), das mais frequentes para as menos. */
export function marcasDoItem(b: Busca, ofertas: Oferta[]): string[] {
  const conta = new Map<string, number>();
  for (const o of ofertas) if (o.marca && ehDoTipo(o, b)) conta.set(o.marca, (conta.get(o.marca) ?? 0) + 1);
  return [...conta].sort((a, z) => z[1] - a[1] || a[0].localeCompare(z[0])).map(([m]) => m);
}

/** Tamanhos do item que estão em oferta (para sugerir quando o pedido não tem). */
export function tamanhosEmOferta(b: Busca, ofertas: Oferta[]): number[] {
  const nec = b.nec ? POR_ID.get(b.nec) : undefined;
  if (!nec) return [];
  return nec.tamanhos.filter((t) => candidatas({ ...b, tam: t.alvo }, ofertas).length > 0).map((t) => t.alvo);
}

export function formatarAlvo(valor: number, medida: Necessidade['medida']): string {
  if (medida === 'un') return `${valor} un`;
  if (medida === 'livre') return '';
  const br = (x: number) => x.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
  if (valor >= 1000) return `${br(valor / 1000)} ${medida === 'ml' ? 'L' : 'kg'}`;
  return `${br(valor)} ${medida === 'ml' ? 'ml' : 'g'}`;
}

/** Nome do item na lista: "Arroz integral 5 kg", "Café 500 g". */
export function rotuloDaBusca(b: Busca): string {
  const nec = b.nec ? POR_ID.get(b.nec) : undefined;
  const extras = (b.extrasTexto ?? b.extras ?? []).join(' ');
  if (!nec) return extras.charAt(0).toUpperCase() + extras.slice(1);
  const tam = tamanhoDaBusca(b);
  return [nec.nome, extras, tam ? formatarAlvo(tam.alvo, nec.medida) : ''].filter(Boolean).join(' ');
}

/** Item por peso: a quantidade é em quilos (anda de meio em meio). */
export function ehPorQuilo(b: Busca | undefined): boolean {
  return !!b?.nec && POR_ID.get(b.nec)?.medida === 'kg';
}
