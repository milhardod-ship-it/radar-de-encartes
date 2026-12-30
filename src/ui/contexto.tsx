import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { lojaMaisPerto, ofertasPerto, type LojaPerto, type Ponto } from '../core/locais';
import { ECONOMIA_MINIMA_PARA_DIVIDIR } from '../core/lista';
import { rotuloDaBusca } from '../core/necessidades';
import { estaValida } from '../core/precos';
import { agruparProdutos, type Produto } from '../core/produtos';
import { chaveDaBusca, type ItemLido } from '../core/textoLista';
import type { Busca, Categoria, ItemLista, MercadoId, Oferta, Perfil, ProgramaId } from '../core/tipos';
import { LOJAS, MAPA_ENCARTES, MERCADOS, TODAS_OFERTAS } from '../dados';

export type Aba = 'inicio' | 'buscar' | 'lista' | 'encartes' | 'perfil';

/** Item salvo na lista: guarda o nome para mostrar mesmo quando a oferta vencer. */
/** Onde o usuário faz compras. Fica só no aparelho. */
export interface Regiao {
  ponto: Ponto;
  /** "Minha localização" ou o nome do bairro escolhido. */
  rotulo: string;
  raioKm: number;
}

export interface ItemSalvo extends ItemLista {
  rotulo: string;
}

interface Contexto {
  hoje: string;
  regiao: Regiao | null;
  definirRegiao: (r: Regiao | null) => void;
  /** Loja mais perto (onde o encarte vale), se a região estiver definida. */
  lojaPerto: (encarteId: string) => LojaPerto | null;
  /** Quantas ofertas válidas ficaram de fora por serem de lojas longe. */
  ofertasForaDaRegiao: number;
  perfil: Perfil;
  alternarPrograma: (p: ProgramaId) => void;
  ofertas: Oferta[];
  produtos: Map<string, Produto>;
  lista: ItemSalvo[];
  adicionar: (produto: Produto) => void;
  /** Junta itens genéricos (lidos do texto, de uma compra pronta ou de um link) à lista. */
  adicionarItens: (itens: ItemLido[]) => void;
  substituirLista: (itens: ItemSalvo[]) => void;
  /** Muda marca ou tamanho de um item genérico; a marca escolhida fica lembrada para as próximas listas. */
  mudarBusca: (chave: string, mudanca: Partial<Busca>) => void;
  /** Economia mínima (R$) para valer ir a um segundo mercado. */
  economiaMinima: number;
  definirEconomiaMinima: (v: number) => void;
  /** Redes que o Radar acompanha e que estão sem nenhuma oferta válida hoje. */
  redesSemEncarte: MercadoId[];
  mudarQuantidade: (produto: string, delta: number) => void;
  remover: (produto: string) => void;
  limparLista: () => void;
  aba: Aba;
  irPara: (aba: Aba, opcoes?: { categoria?: Categoria | null; focarBusca?: boolean; texto?: string; comparar?: boolean; soHoje?: boolean }) => void;
  /** Busca aberta já filtrando só ofertas que valem só hoje. */
  soHojeBusca: boolean;
  /** Busca aberta já filtrando só produtos que estão em 2+ mercados. */
  compararBusca: boolean;
  categoriaBusca: Categoria | null;
  /** Texto já preenchido na busca (atalhos do Início). */
  textoBusca: { texto: string; vez: number } | null;
  focarBusca: boolean;
  produtoAberto: string | null;
  /** Aba em que o produto abre: 'app' quando a pessoa tocou no preço com app da linha. */
  modoProduto: 'todos' | 'app' | null;
  abrirProduto: (id: string, modo?: 'todos' | 'app') => void;
  fecharProduto: () => void;
  avisar: (texto: string) => void;
  aviso: string | null;
}

const Ctx = createContext<Contexto | null>(null);

export function useApp(): Contexto {
  const c = useContext(Ctx);
  if (!c) throw new Error('useApp fora do provedor');
  return c;
}

function lerLocal<T>(chave: string, inicial: T): T {
  try {
    const v = localStorage.getItem(chave);
    return v ? (JSON.parse(v) as T) : inicial;
  } catch {
    return inicial;
  }
}
function salvarLocal(chave: string, valor: unknown) {
  try {
    localStorage.setItem(chave, JSON.stringify(valor));
  } catch {
    /* modo privado: segue sem salvar */
  }
}

/** Modo de teste: fixa a data para ver os encartes desta versão mesmo depois que vencerem. */
export const CHAVE_DATA_TESTE = 'radar:data-teste:v1';
export const DATA_DE_TESTE = '2026-11-23';

export function definirDataDeTeste(ligar: boolean) {
  if (ligar) salvarLocal(CHAVE_DATA_TESTE, DATA_DE_TESTE);
  else
    try {
      localStorage.removeItem(CHAVE_DATA_TESTE);
    } catch {
      /* ignora */
    }
  location.reload();
}

/** Data de hoje no aparelho (AAAA-MM-DD). Para testes: ?data=2026-11-23 na URL. */
function dataDeHoje(): string {
  const p = new URLSearchParams(location.search).get('data') ?? lerLocal<string | null>(CHAVE_DATA_TESTE, null);
  if (p && /^\d{4}-\d{2}-\d{2}$/.test(p)) return p;
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function ProvedorApp({ children }: { children: ReactNode }) {
  const [hoje] = useState(dataDeHoje);
  // Só valem programas de mercados que estão no app (ex.: o da Redeconomia saiu em 26/11).
  const [perfil, setPerfil] = useState<Perfil>(() => {
    const p = lerLocal<Perfil>('radar:perfil:v1', { programas: [] });
    const ativos = new Set(Object.values(MERCADOS).filter((m) => m.id !== 'redeconomia').flatMap((m) => m.programas.map((x) => x.id)));
    return { ...p, programas: p.programas.filter((x) => ativos.has(x)) };
  });
  const [regiao, setRegiao] = useState<Regiao | null>(() => lerLocal<Regiao | null>('radar:regiao:v1', null));
  const [lista, setLista] = useState<ItemSalvo[]>(() => lerLocal('radar:lista:v1', []));
  const [aba, setAba] = useState<Aba>('inicio');
  const [categoriaBusca, setCategoriaBusca] = useState<Categoria | null>(null);
  const [focarBusca, setFocarBusca] = useState(false);
  const [compararBusca, setCompararBusca] = useState(false);
  const [soHojeBusca, setSoHojeBusca] = useState(false);
  const [textoBusca, setTextoBusca] = useState<{ texto: string; vez: number } | null>(null);
  const [produtoAberto, setProdutoAberto] = useState<string | null>(null);
  const [modoProduto, setModoProduto] = useState<'todos' | 'app' | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const historicoOk = useRef(false);

  useEffect(() => salvarLocal('radar:perfil:v1', perfil), [perfil]);
  useEffect(() => salvarLocal('radar:lista:v1', lista), [lista]);
  useEffect(() => salvarLocal('radar:regiao:v1', regiao), [regiao]);
  const [economiaMinima, setEconomiaMinima] = useState<number>(() => {
    const v = lerLocal<unknown>('radar:viagem:v1', ECONOMIA_MINIMA_PARA_DIVIDIR);
    return typeof v === 'number' && v >= 0 ? v : ECONOMIA_MINIMA_PARA_DIVIDIR;
  });
  const [marcasPreferidas, setMarcasPreferidas] = useState<Record<string, string[]>>(() => lerLocal('radar:marcas:v1', {}));
  useEffect(() => salvarLocal('radar:viagem:v1', economiaMinima), [economiaMinima]);
  useEffect(() => salvarLocal('radar:marcas:v1', marcasPreferidas), [marcasPreferidas]);

  const validas = useMemo(() => TODAS_OFERTAS.filter((o) => estaValida(o, MAPA_ENCARTES, hoje)), [hoje]);
  const ofertas = useMemo(
    () => (regiao ? ofertasPerto(validas, MAPA_ENCARTES, LOJAS, regiao.ponto, regiao.raioKm) : validas),
    [validas, regiao],
  );
  const redesSemEncarte = useMemo(() => {
    const comOferta = new Set(validas.map((o) => o.mercado));
    return (Object.keys(MERCADOS) as MercadoId[]).filter((m) => m !== 'redeconomia' && !comOferta.has(m));
  }, [validas]);
  const lojasPerto = useMemo(() => {
    const m = new Map<string, LojaPerto | null>();
    if (regiao) for (const e of MAPA_ENCARTES.values()) m.set(e.id, lojaMaisPerto(e, LOJAS, regiao.ponto));
    return m;
  }, [regiao]);
  const produtos = useMemo(() => agruparProdutos(ofertas), [ofertas]);

  // Botão "voltar" do celular fecha a tela de produto.
  useEffect(() => {
    const aoVoltar = () => setProdutoAberto(null);
    addEventListener('popstate', aoVoltar);
    return () => removeEventListener('popstate', aoVoltar);
  }, []);

  const avisar = useCallback((texto: string) => {
    setAviso(texto);
    setTimeout(() => setAviso((a) => (a === texto ? null : a)), 2200);
  }, []);

  const valor: Contexto = {
    hoje,
    regiao,
    definirRegiao: setRegiao,
    lojaPerto: (id) => lojasPerto.get(id) ?? null,
    ofertasForaDaRegiao: validas.length - ofertas.length,
    perfil,
    alternarPrograma: (p) =>
      setPerfil((atual) => ({
        programas: atual.programas.includes(p) ? atual.programas.filter((x) => x !== p) : [...atual.programas, p],
      })),
    ofertas,
    produtos,
    lista,
    adicionar: (produto) => {
      setLista((l) =>
        l.some((i) => i.produto === produto.id)
          ? l.map((i) => (i.produto === produto.id ? { ...i, quantidade: i.quantidade + 1 } : i))
          : [...l, { produto: produto.id, quantidade: 1, rotulo: rotuloProduto(produto) }],
      );
      avisar('Adicionado à lista');
    },
    adicionarItens: (itens) => {
      const lembradas = { ...marcasPreferidas };
      const novos = itens.map((i) => {
        const nec = i.busca.nec;
        if (nec && i.busca.marcas?.length) lembradas[nec] = i.busca.marcas;
        else if (nec && lembradas[nec]?.length) return { ...i, busca: { ...i.busca, marcas: lembradas[nec] } };
        return i;
      });
      setMarcasPreferidas(lembradas);
      setLista((l) => {
        const r = [...l];
        for (const n of novos) {
          const k = r.findIndex((i) => i.produto === n.produto);
          if (k >= 0) r[k] = { ...n, quantidade: Math.min(99, r[k].quantidade + n.quantidade) };
          else r.push(n);
        }
        return r;
      });
    },
    substituirLista: setLista,
    mudarBusca: (chave, mudanca) => {
      const atual = lista.find((i) => i.produto === chave);
      if (!atual?.busca) return;
      const busca: Busca = { ...atual.busca, ...mudanca };
      if (mudanca.marcas && busca.nec) setMarcasPreferidas((m) => ({ ...m, [busca.nec!]: mudanca.marcas! }));
      const nova = chaveDaBusca(busca);
      // Mudou para um tamanho que já está na lista: junta os dois.
      setLista((l) => {
        const repetido = nova !== chave ? l.find((i) => i.produto === nova) : undefined;
        return l
          .filter((i) => i !== repetido)
          .map((i) =>
            i.produto === chave
              ? { ...i, produto: nova, busca, rotulo: rotuloDaBusca(busca), quantidade: Math.min(99, i.quantidade + (repetido?.quantidade ?? 0)) }
              : i,
          );
      });
    },
    economiaMinima,
    definirEconomiaMinima: setEconomiaMinima,
    redesSemEncarte,
    mudarQuantidade: (produto, delta) =>
      setLista((l) =>
        l
          .map((i) => (i.produto === produto ? { ...i, quantidade: i.quantidade + delta } : i))
          .filter((i) => i.quantidade > 0),
      ),
    remover: (produto) => setLista((l) => l.filter((i) => i.produto !== produto)),
    limparLista: () => setLista([]),
    aba,
    irPara: (novaAba, opcoes) => {
      setAba(novaAba);
      setCategoriaBusca(opcoes?.categoria ?? null);
      setFocarBusca(!!opcoes?.focarBusca);
      setCompararBusca(!!opcoes?.comparar);
      setSoHojeBusca(!!opcoes?.soHoje);
      setTextoBusca(opcoes?.texto ? { texto: opcoes.texto, vez: Date.now() } : null);
      setProdutoAberto(null);
      scrollTo(0, 0);
    },
    categoriaBusca,
    compararBusca,
    soHojeBusca,
    textoBusca,
    focarBusca,
    produtoAberto,
    modoProduto,
    abrirProduto: (id, modo) => {
      setModoProduto(modo ?? null);
      try {
        history.pushState({ produto: id }, '');
        historicoOk.current = true;
      } catch {
        historicoOk.current = false; // visualizador sem histórico: o botão Voltar fecha direto
      }
      setProdutoAberto(id);
      scrollTo(0, 0);
    },
    fecharProduto: () => {
      if (historicoOk.current) history.back();
      else setProdutoAberto(null);
    },
    avisar,
    aviso,
  };

  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}

export function rotuloProduto(p: Pick<Produto, 'nome' | 'marca'>): string {
  return [p.nome, p.marca].filter(Boolean).join(' ');
}
