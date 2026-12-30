// Desenhos próprios dos itens genéricos ("Arroz 5 kg", qualquer marca). São embalagens SEM marca de propósito:
// mostrar o pacote de uma marca ao lado do preço de outra enganaria quem compara. Oferta específica usa a foto real.
import type { ReactNode } from 'react';
import type { Categoria } from '../core/tipos';

const SOMBRA = 'rgba(0,0,0,.13)';
const LUZ = 'rgba(255,255,255,.38)';

type Forma = (c: string, d: string) => ReactNode;

const rotulo = (d: string, y = 34, r = 9) => (
  <>
    <circle cx="32" cy={y} r={r} fill="#fff" />
    <circle cx="32" cy={y} r={r * 0.52} fill={d} />
  </>
);

const FORMAS: Record<string, Forma> = {
  saco: (c, d) => (
    <>
      <path d="M15 9h34l-2 6c3 13 3 25 1 38l2 4H14l2-4c-2-13-2-25 1-38z" fill={c} />
      <path d="M17 15h30M16 53h32" stroke={SOMBRA} strokeWidth="2" />
      <path d="M43 15c3 13 3 25 1 38h4c2-13 2-25-1-38z" fill={SOMBRA} />
      {rotulo(d)}
    </>
  ),
  garrafa: (c, d) => (
    <>
      <rect x="27" y="5" width="10" height="6" rx="1.5" fill={d} />
      <path d="M28 11h8v6c0 5 8 6 8 14v24a4 4 0 0 1-4 4H24a4 4 0 0 1-4-4V31c0-8 8-9 8-14z" fill={c} />
      <path d="M20 34h24v14H20z" fill="#fff" />
      <path d="M20 39h24v4H20z" fill={d} />
      <path d="M24 30c0-5 5-7 6-11" stroke={LUZ} strokeWidth="2.5" fill="none" strokeLinecap="round" />
    </>
  ),
  galao: (c, d) => (
    <>
      <rect x="24" y="5" width="12" height="7" rx="1.5" fill={d} />
      <path d="M23 12h14l9 9v34a4 4 0 0 1-4 4H20a4 4 0 0 1-4-4V21z" fill={c} />
      <path d="M36 19l6 6v8h-6z" fill="#fff" opacity=".85" />
      <rect x="20" y="36" width="22" height="15" rx="2" fill="#fff" />
      <path d="M20 42h22v4H20z" fill={d} />
    </>
  ),
  caixa: (c, d) => (
    <>
      <path d="M18 18l6-10h16l6 10v40H18z" fill={c} />
      <path d="M40 8l6 10v40h-7V18z" fill={SOMBRA} />
      <path d="M18 18h28" stroke={SOMBRA} strokeWidth="2" />
      <path d="M18 44c7-7 14 5 21-2v16H18z" fill={d} />
      <circle cx="28.500" cy="30" r="5" fill={d} />
    </>
  ),
  caixinha: (c, d) => (
    <>
      <path d="M10 22l6-6h38v32l-6 6H10z" fill={c} />
      <path d="M48 22l6-6v32l-6 6zM10 22h38" fill={SOMBRA} />
      <circle cx="29" cy="38" r="9" fill="#fff" />
      <circle cx="29" cy="38" r="4.700" fill={d} />
    </>
  ),
  lata: (c, d) => (
    <>
      <path d="M14 16v32c0 4 8 7 18 7s18-3 18-7V16z" fill={c} />
      <path d="M42 21v32c5-1 8-3 8-5V16z" fill={SOMBRA} />
      <ellipse cx="32" cy="16" rx="18" ry="6" fill="#dfe4ea" />
      <ellipse cx="32" cy="16" rx="13" ry="3.700" fill="#c3cbd5" />
      {rotulo(d, 38, 8.5)}
    </>
  ),
  latinha: (c, d) => (
    <>
      <path d="M22 8h20l3 6v38l-3 5H22l-3-5V14z" fill={c} />
      <path d="M22 8h20l3 6H19z" fill="#dfe4ea" />
      <path d="M39 14h6v38l-3 5h-3z" fill={SOMBRA} />
      <path d="M19 27h26v14H19z" fill="#fff" />
      <path d="M19 32h26v4H19z" fill={d} />
    </>
  ),
  pote: (c, d) => (
    <>
      <path d="M11 24h42l-4 27a4 4 0 0 1-4 3H19a4 4 0 0 1-4-3z" fill={c} />
      <rect x="8" y="16" width="48" height="9" rx="4" fill={d} />
      <path d="M22 38c5-6 15-6 20 0-5 6-15 6-20 0z" fill="#fff" />
    </>
  ),
  vidro: (c, d) => (
    <>
      <rect x="20" y="8" width="24" height="9" rx="2.500" fill={d} />
      <path d="M21 17h22c5 4 6 8 6 13v22a5 5 0 0 1-5 5H20a5 5 0 0 1-5-5V30c0-5 1-9 6-13z" fill={c} />
      <path d="M15 32h34v15H15z" fill="#fff" />
      <path d="M15 37h34v5H15z" fill={d} />
    </>
  ),
  bandeja: (c, d) => (
    <>
      <rect x="6" y="18" width="52" height="34" rx="7" fill="#e9edf2" />
      <rect x="10" y="22" width="44" height="26" rx="5" fill="#d5dce5" />
      <path d="M15 37c0-9 9-13 18-12s17 3 17 11-7 10-16 9-19 1-19-8z" fill={c} />
      <path d="M20 36c4-6 12-8 18-6M27 41c5 1 11 0 15-4" stroke={d} strokeWidth="2.500" fill="none" strokeLinecap="round" />
    </>
  ),
  moida: (c, d) => (
    <>
      <rect x="6" y="20" width="52" height="33" rx="7" fill="#e9edf2" />
      <path d="M12 44c0-9 5-9 6-14 4-6 9-2 13-7 5-3 8 2 11 5 6 1 10 7 10 16z" fill={c} />
      <path d="M18 40c3-4 6 1 9-3M30 32c3-4 6 1 9-3M32 42c3-4 6 1 10-3M22 32c2-3 4-1 6-3" stroke={d} strokeWidth="2.600" fill="none" strokeLinecap="round" />
    </>
  ),
  ave: (c, d) => (
    <>
      <path d="M9 35c0-12 12-20 25-17 10 2 14 9 14 16 0 11-9 18-21 18S9 46 9 35z" fill={c} />
      <path d="M36 44c5 3 11 1 15-3l5 1a3.500 3.500 0 1 0 0-6l-4-5" fill={c} />
      <path d="M30 40c4 6 14 6 20-1" stroke={d} strokeWidth="2.500" fill="none" strokeLinecap="round" />
      <path d="M15 32c2-5 7-8 13-8" stroke={LUZ} strokeWidth="3" fill="none" strokeLinecap="round" />
    </>
  ),
  coxa: (c, d) => (
    <>
      <path d="M41 36l10 10a4 4 0 1 1 0 6 4 4 0 1 1-6 0L35 42z" fill="#f4ead9" />
      <path d="M10 22C12 10 28 6 38 14s9 22 0 28-30 0-28-20z" fill={c} />
      <path d="M17 22c2-6 8-9 14-7" stroke={LUZ} strokeWidth="3.500" fill="none" strokeLinecap="round" />
      <path d="M22 38c6 3 13 1 17-5" stroke={d} strokeWidth="2.500" fill="none" strokeLinecap="round" />
    </>
  ),
  gomos: (c, d) => (
    <>
      <path d="M12 20c0 18 12 30 32 30" stroke={c} strokeWidth="12" fill="none" strokeLinecap="round" />
      <path d="M28 13c1 13 9 21 23 22" stroke={c} strokeWidth="12" fill="none" strokeLinecap="round" />
      <path d="M12 21c1 9 4 16 10 21M28 15c1 7 4 12 9 15" stroke={LUZ} strokeWidth="2.500" fill="none" strokeLinecap="round" />
      <path d="M21 36l-7 5M36 27l-6 5" stroke={d} strokeWidth="2.200" />
    </>
  ),
  fatias: (c, d) => (
    <>
      <ellipse cx="25" cy="37" rx="17" ry="16" fill={d} />
      <ellipse cx="29" cy="34" rx="17" ry="16" fill="#fff" />
      <ellipse cx="30" cy="33" rx="16" ry="15" fill={c} />
      <ellipse cx="38" cy="28" rx="16" ry="15" fill="#fff" opacity=".7" />
      <ellipse cx="39" cy="27" rx="15" ry="14" fill={c} />
      <circle cx="35" cy="24" r="2" fill={d} />
      <circle cx="43" cy="30" r="2.500" fill={d} />
    </>
  ),
  queijo: (c, d) => (
    <>
      <path d="M6 32L42 12c9 3 15 10 16 20z" fill={c} />
      <path d="M6 32h52v20H6z" fill={d} />
      <circle cx="18" cy="42" r="4.500" fill={c} />
      <circle cx="36" cy="46" r="3" fill={c} />
      <circle cx="47" cy="39" r="4" fill={c} />
    </>
  ),
  ovos: (c, d) => (
    <>
      <ellipse cx="18" cy="29" rx="8" ry="11" fill={c} />
      <ellipse cx="32" cy="27" rx="8" ry="11" fill="#fff4e6" />
      <ellipse cx="46" cy="29" rx="8" ry="11" fill={c} />
      <path d="M5 32h54l-5 17a4 4 0 0 1-4 3H14a4 4 0 0 1-4-3z" fill={d} />
      <path d="M12 32a6 6 0 0 0 12 0M26 32a6 6 0 0 0 12 0M40 32a6 6 0 0 0 12 0" fill={SOMBRA} />
    </>
  ),
  pao: (c, d) => (
    <>
      <path d="M8 27c0-9 7-13 15-13h20c8 0 13 5 13 12 0 4-2 6-4 7v16a4 4 0 0 1-4 4H16a4 4 0 0 1-4-4V34c-2-1-4-3-4-7z" fill={d} />
      <path d="M13 27c0-6 5-9 11-9h9c7 0 11 4 11 9 0 3-1 4-3 5v13a4 4 0 0 1-4 4H20a4 4 0 0 1-4-4V32c-2-1-3-2-3-5z" fill={c} />
    </>
  ),
  paozinho: (c, d) => (
    <>
      <circle cx="22" cy="40" r="14" fill={c} />
      <circle cx="43" cy="41" r="13" fill={c} />
      <circle cx="32" cy="25" r="14" fill={d} />
      <path d="M24 20c3-4 7-6 11-5" stroke={LUZ} strokeWidth="3" fill="none" strokeLinecap="round" />
    </>
  ),
  biscoito: (c, d) => (
    <>
      <circle cx="26" cy="36" r="18" fill={d} />
      <circle cx="38" cy="28" r="18" fill={c} />
      <g fill={d}>
        <circle cx="32" cy="22" r="2.500" />
        <circle cx="43" cy="21" r="2.500" />
        <circle cx="38" cy="30" r="2.500" />
        <circle cx="47" cy="32" r="2.500" />
        <circle cx="30" cy="34" r="2.500" />
      </g>
    </>
  ),
  redonda: (c, d) => (
    <>
      <circle cx="32" cy="36" r="20" fill={c} />
      <path d="M20 31c2-5 6-8 11-8" stroke={LUZ} strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d="M32 17c0-5 4-9 11-9 0 6-4 10-11 9z" fill={d} />
      <path d="M32 19v-8" stroke="#7a5230" strokeWidth="2.500" strokeLinecap="round" />
    </>
  ),
  oval: (c, d) => (
    <>
      <ellipse cx="32" cy="35" rx="23" ry="16" transform="rotate(-28 32 35)" fill={c} />
      <path d="M17 38c1-7 7-13 15-16" stroke={LUZ} strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d="M50 21c1-5 5-8 10-8-1 6-5 9-10 8z" fill={d} />
    </>
  ),
  bulbo: (c, d) => (
    <>
      <path d="M32 9c1 9 6 10 12 15 10 9 6 30-12 30S10 33 20 24c6-5 11-6 12-15z" fill={c} />
      <path d="M32 20c-7 10-8 22-4 33M32 20c7 10 8 22 4 33" stroke={d} strokeWidth="2" fill="none" />
      <path d="M27 55h10" stroke={d} strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  banana: (c, d) => (
    <>
      <path d="M46 8c2 24-8 38-34 42 0 0 0 5 5 6 25 2 40-20 35-48z" fill={c} />
      <path d="M46 8h6l1 5-6 1z" fill={d} />
      <path d="M48 20c0 18-11 29-28 32" stroke={d} strokeWidth="2" fill="none" strokeLinecap="round" />
    </>
  ),
  cenoura: (c, d) => (
    <>
      <path d="M40 24C31 15 23 25 9 55c30-14 40-22 31-31z" fill={c} />
      <path d="M40 24c1-7 5-13 11-16 0 5-1 8-3 11 4-2 7-2 10-1-4 6-10 8-18 6z" fill={d} />
      <path d="M27 31l5 5M20 42l4 4" stroke={SOMBRA} strokeWidth="2.500" strokeLinecap="round" />
    </>
  ),
  rolo: (c, d) => (
    <>
      <path d="M12 20v28c0 5 8 8 17 8s17-3 17-8V20z" fill={c} />
      <path d="M46 24h8v28l-8 3z" fill={c} />
      <ellipse cx="29" cy="20" rx="17" ry="8" fill="#fff" stroke={d} strokeWidth="1.500" />
      <ellipse cx="29" cy="20" rx="6" ry="3" fill={d} />
      <path d="M18 34h22M18 42h22" stroke={d} strokeWidth="1.800" strokeDasharray="3 3" />
    </>
  ),
  barra: (c, d) => (
    <>
      <rect x="8" y="26" width="48" height="25" rx="11" fill={c} />
      <rect x="15" y="32" width="34" height="13" rx="6.500" fill={LUZ} />
      <circle cx="20" cy="17" r="5" fill={d} opacity=".5" />
      <circle cx="32" cy="12" r="3.500" fill={d} opacity=".4" />
      <circle cx="42" cy="18" r="4" fill={d} opacity=".5" />
    </>
  ),
  tubo: (c, d) => (
    <>
      <path d="M9 44L43 14l10 12-34 28z" fill={c} />
      <path d="M9 44l10 10-4 3-9-9z" fill={SOMBRA} />
      <path d="M43 14l4-4 11 12-5 4z" fill={d} />
      <path d="M22 41l19-17" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
    </>
  ),
  spray: (c, d) => (
    <>
      <path d="M22 9h17c5 0 8 2 9 5h-8v5H25v-4l-5 2z" fill={d} />
      <path d="M25 19h15c1 8 7 9 7 18v17a4 4 0 0 1-4 4H22a4 4 0 0 1-4-4V37c0-9 6-10 7-18z" fill={c} />
      <path d="M18 38h29v12H18z" fill="#fff" />
      <path d="M18 42h29v4H18z" fill={d} />
    </>
  ),
  aerossol: (c, d) => (
    <>
      <rect x="25" y="6" width="14" height="11" rx="3" fill={d} />
      <path d="M21 22c0-3 3-5 6-5h10c3 0 6 2 6 5v32a4 4 0 0 1-4 4H25a4 4 0 0 1-4-4z" fill={c} />
      <path d="M21 34h22v11H21z" fill="#fff" />
      <path d="M26 24v7" stroke={LUZ} strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  esponja: (c, d) => (
    <>
      <path d="M8 24h44l5 5v20a4 4 0 0 1-4 4H12a4 4 0 0 1-4-4z" fill={c} />
      <path d="M8 24a4 4 0 0 1 4-6h38a7 7 0 0 1 7 7v6H8z" fill={d} />
      <g fill={SOMBRA}>
        <circle cx="19" cy="41" r="3" />
        <circle cx="32" cy="45" r="2.500" />
        <circle cx="43" cy="39" r="3" />
      </g>
    </>
  ),
  pacotao: (c, d) => (
    <>
      <path d="M8 18c16-4 32-4 48 0v32c-16 4-32 4-48 0z" fill={c} />
      <path d="M22 9h20l3 7H19z" fill={d} />
      <circle cx="32" cy="34" r="11" fill="#fff" />
      <path d="M27 34c2 4 8 4 10 0" stroke={d} strokeWidth="2.500" fill="none" strokeLinecap="round" />
      <circle cx="28.500" cy="30" r="1.500" fill={d} />
      <circle cx="35.500" cy="30" r="1.500" fill={d} />
    </>
  ),
};

const D: Record<string, [forma: string, cor: string, detalhe: string]> = {
  arroz: ['saco', '#f3f0e6', '#c9a13b'], 'feijao-preto': ['saco', '#3a3436', '#3a3436'], 'feijao-carioca': ['saco', '#c98f5e', '#8a5429'],
  cafe: ['saco', '#7a2e22', '#4a1a12'], 'cafe-soluvel': ['vidro', '#5b2d1d', '#b8322a'], acucar: ['saco', '#8ec5ea', '#3f8fc4'],
  oleo: ['garrafa', '#f4c63a', '#d9791e'], azeite: ['garrafa', '#6f8a2c', '#3f5218'], leite: ['caixa', '#eef5fb', '#3f8fd6'],
  'leite-sem-lactose': ['caixa', '#eef5fb', '#8d63c4'], 'leite-po': ['lata', '#f6d54a', '#d8433a'], 'leite-condensado': ['lata', '#f7f1e2', '#2c69b8'],
  'creme-leite': ['caixinha', '#dcebf8', '#2c69b8'], 'leite-coco': ['garrafa', '#f5f3ee', '#4c9a57'], macarrao: ['saco', '#f0c04f', '#d8433a'],
  miojo: ['saco', '#e9573f', '#f2b53a'], 'molho-tomate': ['saco', '#d63c30', '#5a9a3c'], 'extrato-tomate': ['lata', '#d63c30', '#a8241b'],
  'farinha-trigo': ['saco', '#f1e3c6', '#c08a3e'], 'farinha-mandioca': ['saco', '#f3e9b8', '#5a9a3c'], fuba: ['saco', '#f6cf43', '#e08a1e'],
  sal: ['saco', '#dfeaf4', '#2c69b8'], 'sal-grosso': ['saco', '#dfeaf4', '#c0392b'], vinagre: ['garrafa', '#b8693a', '#7a2e22'],
  maionese: ['vidro', '#faf3dc', '#2c69b8'], ketchup: ['garrafa', '#d63c30', '#a8241b'], mostarda: ['garrafa', '#f2c12e', '#c98a12'],
  milho: ['lata', '#5a9a3c', '#f2c12e'], ervilha: ['lata', '#8cc152', '#4c8a2c'], sardinha: ['caixinha', '#3f8fc4', '#8fa5b5'], atum: ['lata', '#2c69b8', '#e2a08c'],
  'biscoito-recheado': ['biscoito', '#8a5230', '#5a311a'], 'biscoito-salgado': ['biscoito', '#eac078', '#c08a3e'], achocolatado: ['lata', '#f2b53a', '#6b3a1e'],
  aveia: ['caixa', '#f1e3c6', '#c08a3e'], 'pao-forma': ['pao', '#f8e2b5', '#c98a45'], 'pao-queijo': ['paozinho', '#eec071', '#f6d28d'], 'batata-palha': ['saco', '#f2b53a', '#d8433a'],
  ovos: ['ovos', '#f1c9a0', '#8fa9c4'], manteiga: ['pote', '#f9e08a', '#2c69b8'], margarina: ['pote', '#f9e08a', '#5a9a3c'], requeijao: ['vidro', '#fbf6e8', '#3f8fc4'],
  mussarela: ['queijo', '#fbe7a4', '#f3d06a'], 'queijo-prato': ['queijo', '#f9d066', '#eeb03e'], 'queijo-minas': ['queijo', '#fdfaf0', '#ece4cf'],
  presunto: ['fatias', '#f4a7a3', '#d97a78'], mortadela: ['fatias', '#eba79a', '#fbe9e2'], 'peito-frango': ['bandeja', '#f6c9b8', '#e0a08a'], 'file-peito': ['bandeja', '#f9d9cc', '#ecb9a6'], 'coracao-frango': ['moida', '#a8403a', '#7a2722'],
  'coxa-sobrecoxa': ['coxa', '#eeb088', '#c97f55'], 'frango-inteiro': ['ave', '#eeb977', '#c98a45'], 'asa-frango': ['coxa', '#f0c295', '#cf9260'], 'coxinha-asa': ['coxa', '#f0c295', '#cf9260'], 'frango-passarinho': ['coxa', '#eeb977', '#c98a45'],
  'carne-moida': ['moida', '#d3564c', '#a83a33'], acem: ['bandeja', '#c9453d', '#f3c4bb'], patinho: ['bandeja', '#b93a35', '#e79a92'], alcatra: ['bandeja', '#c9453d', '#f7d9d0'],
  contrafile: ['bandeja', '#cf4f45', '#f9e3da'], picanha: ['bandeja', '#c23f38', '#f6e2c8'], musculo: ['bandeja', '#a93631', '#f0cfc6'], 'coxao-mole': ['bandeja', '#c4473f', '#e79a92'],
  linguica: ['gomos', '#d9695a', '#a83a33'], calabresa: ['gomos', '#b23a2c', '#7a2219'], salsicha: ['gomos', '#e88a6a', '#c05a3e'], bacon: ['bandeja', '#c8574a', '#f8e3d2'],
  bisteca: ['bandeja', '#e58f86', '#fbe9e2'], pernil: ['bandeja', '#e08078', '#fbe9e2'], batata: ['oval', '#d9b071', '#d9b071'], 'batata-doce': ['oval', '#a8486a', '#a8486a'],
  cebola: ['bulbo', '#d98f3e', '#b36b22'], alho: ['bulbo', '#f3ecec', '#c7afc4'], tomate: ['redonda', '#e0402f', '#4c9a3c'], cenoura: ['cenoura', '#f08a2c', '#4c9a3c'],
  banana: ['banana', '#f8d13c', '#a8811f'], maca: ['redonda', '#cf2f35', '#5aa33e'], laranja: ['redonda', '#f49a26', '#5aa33e'], limao: ['redonda', '#8cc13c', '#4c9a3c'],
  mamao: ['oval', '#f2a03c', '#5aa33e'], manga: ['oval', '#f0823c', '#5aa33e'], chuchu: ['oval', '#a9cf6a', '#5aa33e'], abobora: ['redonda', '#ee8a26', '#5aa33e'],
  refrigerante: ['garrafa', '#4a2418', '#d63c30'], cerveja: ['latinha', '#e7a92c', '#b87412'], agua: ['garrafa', '#a9dcf4', '#2c8fd0'], suco: ['caixa', '#f8a13c', '#e0641e'], vinho: ['garrafa', '#5a1730', '#5a1730'],
  detergente: ['garrafa', '#7ecb5a', '#3f8a2c'], 'sabao-po': ['caixinha', '#2f7fd8', '#e0403a'], 'sabao-liquido': ['galao', '#2f7fd8', '#e0403a'], amaciante: ['galao', '#9ec7f3', '#3f6fd0'],
  'agua-sanitaria': ['galao', '#4c9a6a', '#2c69b8'], desinfetante: ['garrafa', '#c77fd8', '#7c3fa0'], multiuso: ['spray', '#5ab8e8', '#e0403a'], esponja: ['esponja', '#f8d13c', '#4c9a3c'],
  'saco-lixo': ['rolo', '#4a5360', '#20262e'], 'papel-higienico': ['rolo', '#eef2f7', '#a9b8cb'], 'papel-toalha': ['rolo', '#eef2f7', '#5ab8e8'], guardanapo: ['caixinha', '#eef2f7', '#5ab8e8'],
  sabonete: ['barra', '#f3a9c4', '#7fc4ec'], 'creme-dental': ['tubo', '#e0403a', '#eef2f7'], shampoo: ['garrafa', '#8d63c4', '#5c3a94'], condicionador: ['garrafa', '#e58fb4', '#b0527f'],
  desodorante: ['aerossol', '#4aa5c9', '#22627f'], absorvente: ['pacotao', '#f3a9c4', '#c0527f'], fralda: ['pacotao', '#8fd0ea', '#2c8fb8'],
};

const DA_CATEGORIA: Record<Categoria, string> = {
  Açougue: 'acem',
  Hortifrúti: 'tomate',
  'Frios e Laticínios': 'queijo-prato',
  Mercearia: 'arroz',
  Bebidas: 'refrigerante',
  Limpeza: 'multiuso',
  Higiene: 'sabonete',
  Congelados: 'pao-queijo',
  Outros: 'saco-lixo',
};

/** Item sem desenho próprio (busca livre) usa o da categoria. */
export function Ilustracao({ nec, categoria, tamanho = 56 }: { nec?: string; categoria?: Categoria; tamanho?: number }) {
  const [forma, cor, detalhe] = D[nec ?? ''] ?? D[DA_CATEGORIA[categoria ?? 'Mercearia']];
  return (
    <svg className="ilustracao" width={tamanho} height={tamanho} viewBox="0 0 64 64" aria-hidden="true">
      {FORMAS[forma](cor, detalhe)}
    </svg>
  );
}

export const IDS_ILUSTRADOS = Object.keys(D);
