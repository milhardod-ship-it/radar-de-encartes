// Aba "Enviar encarte" do painel (02/12/2026): o dono fotografa (ou baixa o PDF) do encarte de uma rede que o robô não
// consegue ler sozinho (Supermarket: site com escudo anti-robô) e envia daqui. As fotos vão num ÚNICO commit para
// data/recebidos/<pasta>/ junto com info.json; o GitHub dispara sozinho a leitura por IA ("Ler encartes com IA") e
// as ofertas entram no app em uns 5 minutos, marcadas como não revisadas.
import { useMemo, useState } from 'react';
import fonteAssai from '../../../data/fontes/assai-encartes-rj.json';

const REPO = 'milhardod-ship-it/radar-de-encartes';
const MERCADOS = [
  { id: 'supermarket', nome: 'Supermarket' },
  { id: 'assai', nome: 'Assaí' },
] as const;

async function api(token: string, caminho: string, init?: RequestInit) {
  const r = await fetch(`https://api.github.com/repos/${REPO}${caminho}`, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', ...(init?.headers ?? {}) },
  });
  if (!r.ok) throw new Error(`GitHub respondeu ${r.status}${r.status === 401 ? ' (token inválido ou vencido)' : ''}`);
  return r.json();
}

function base64DeBytes(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

/** Foto do celular → JPEG de no máximo 2000 px (fica leve no repositório e a IA lê igual). PDF vai como está. */
async function prepararArquivo(f: File): Promise<{ nome: string; base64: string }> {
  if (f.type === 'application/pdf' || /\.pdf$/i.test(f.name)) {
    return { nome: 'pdf', base64: base64DeBytes(new Uint8Array(await f.arrayBuffer())) };
  }
  const bitmap = await createImageBitmap(f);
  const escala = Math.min(1, 2000 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * escala);
  canvas.height = Math.round(bitmap.height * escala);
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob>((ok, erro) => canvas.toBlob((b) => (b ? ok(b) : erro(new Error('não consegui ler a foto'))), 'image/jpeg', 0.85));
  return { nome: 'jpg', base64: base64DeBytes(new Uint8Array(await blob.arrayBuffer())) };
}

export function RevisaoEnviar({ token }: { token: string }) {
  const [mercado, setMercado] = useState<string>('supermarket');
  const [loja, setLoja] = useState('');
  const [todaRede, setTodaRede] = useState(true);
  const [endereco, setEndereco] = useState('');
  const [arquivos, setArquivos] = useState<File[]>([]);
  const [estado, setEstado] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const precisaLoja = mercado === 'supermarket' && !todaRede;
  const pronto = arquivos.length > 0 && (!precisaLoja || loja.trim().length > 1);

  async function enviar() {
    setEnviando(true);
    try {
      const agora = new Date();
      const p = (n: number) => String(n).padStart(2, '0');
      const pasta = `${mercado}-${agora.getFullYear()}-${p(agora.getMonth() + 1)}-${p(agora.getDate())}-${p(agora.getHours())}${p(agora.getMinutes())}`;
      const arvore: { path: string; mode: '100644'; type: 'blob'; sha: string }[] = [];
      for (const [i, f] of arquivos.entries()) {
        setEstado(`Preparando ${i + 1} de ${arquivos.length}…`);
        const { nome, base64 } = await prepararArquivo(f);
        setEstado(`Enviando ${i + 1} de ${arquivos.length}…`);
        const blob = await api(token, '/git/blobs', { method: 'POST', body: JSON.stringify({ content: base64, encoding: 'base64' }) });
        arvore.push({ path: `data/recebidos/${pasta}/${String(i + 1).padStart(2, '0')}.${nome}`, mode: '100644', type: 'blob', sha: blob.sha });
      }
      const info = { mercado, todaRede: todaRede || undefined, loja: todaRede ? undefined : loja.trim() || undefined, endereco: endereco.trim() || undefined, enviadoEm: agora.toISOString() };
      const blobInfo = await api(token, '/git/blobs', {
        method: 'POST',
        body: JSON.stringify({ content: base64DeBytes(new TextEncoder().encode(JSON.stringify(info, null, 1) + '\n')), encoding: 'base64' }),
      });
      arvore.push({ path: `data/recebidos/${pasta}/info.json`, mode: '100644', type: 'blob', sha: blobInfo.sha });
      // Um commit só com tudo (assim a leitura dispara uma vez, com todas as páginas).
      setEstado('Gravando…');
      const ref = await api(token, '/git/ref/heads/main');
      const pai = await api(token, `/git/commits/${ref.object.sha}`);
      const tree = await api(token, '/git/trees', { method: 'POST', body: JSON.stringify({ base_tree: pai.tree.sha, tree: arvore }) });
      const nomeMercado = MERCADOS.find((m) => m.id === mercado)?.nome ?? mercado;
      const commit = await api(token, '/git/commits', {
        method: 'POST',
        body: JSON.stringify({ message: `Encarte recebido: ${nomeMercado}${loja ? ` (${loja.trim()})` : ''}, ${arquivos.length} arquivo(s)`, tree: tree.sha, parents: [ref.object.sha] }),
      });
      await api(token, '/git/refs/heads/main', { method: 'PATCH', body: JSON.stringify({ sha: commit.sha }) });
      setEstado('Enviado! A IA lê o encarte e as ofertas aparecem no app em uns 5 minutos (na aba Ofertas daqui, para conferir).');
      setArquivos([]);
    } catch (e) {
      setEstado(`Não foi enviado: ${(e as Error).message}. Tente de novo.`);
    }
    setEnviando(false);
  }

  return (
    <section className="secao">
      <p className="apoio">
        Para redes que o robô não consegue ler sozinho. Tire fotos de cada página do encarte (de frente, com boa luz) ou
        escolha o PDF. A IA lê, inclusive a validade impressa, e as ofertas entram no app marcadas como “não revisadas”.
      </p>

      <label className="campo-form">
        <span>Mercado</span>
        <select value={mercado} onChange={(e) => setMercado(e.target.value)}>
          {MERCADOS.map((m) => (
            <option key={m.id} value={m.id}>{m.nome}</option>
          ))}
        </select>
      </label>

      {mercado === 'assai' ? (
        <EnviarAssai token={token} />
      ) : (
      <>
      <label className="opcao cartao">
        <input type="checkbox" checked={todaRede} onChange={(e) => setTodaRede(e.target.checked)} />
        <span style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <span style={{ fontWeight: 600 }}>Encarte da rede (vale em várias lojas)</span>
          <span className="apoio">Se o encarte listar as lojas participantes, a IA lê a lista. Desmarque se for de uma loja só.</span>
        </span>
      </label>

      {!todaRede && (
        <>
          <label className="campo-form">
            <span>Loja</span>
            <input value={loja} onChange={(e) => setLoja(e.target.value)} placeholder="Ex.: Supermarket Tijuca" />
          </label>
          <label className="campo-form">
            <span>Endereço da loja (opcional, ajuda a mostrar para quem mora perto)</span>
            <input value={endereco} onChange={(e) => setEndereco(e.target.value)} placeholder="Ex.: Rua Conde de Bonfim, 500" />
          </label>
        </>
      )}

      <label className="campo-form">
        <span>Páginas do encarte</span>
        <input
          type="file"
          accept="image/*,application/pdf"
          multiple
          onChange={(e) => setArquivos([...arquivos, ...Array.from(e.target.files ?? [])])}
        />
      </label>
      {arquivos.length > 0 && (
        <div className="cartao" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {arquivos.map((f, i) => (
            <div key={i} className="linha">
              <span className="cresce apoio">{i + 1}. {f.name}</span>
              <button className="botao pequeno" onClick={() => setArquivos(arquivos.filter((_, j) => j !== i))}>Tirar</button>
            </div>
          ))}
          <p className="apoio">A ordem acima é a ordem das páginas.</p>
        </div>
      )}

      {estado && <p className="apoio" aria-live="polite">{estado}</p>}
      <button className="botao primario bloco" disabled={!pronto || enviando} onClick={enviar}>
        {enviando ? 'Enviando…' : `Enviar ${arquivos.length || ''} ${arquivos.length === 1 ? 'arquivo' : 'arquivos'}`}
      </button>
      </>
      )}
    </section>
  );
}

/**
 * Assaí (09/12): o servidor das imagens só entrega para acessos do Brasil, então o robô não baixa. O painel mostra os
 * links das páginas do encarte atual (data/fontes/assai-encartes-rj.json): o dono abre cada um no celular, salva e
 * escolhe as imagens aqui. Elas vão para data/recebidos/<nome original> num commit só, e o GitHub lê sozinho.
 * Se o celular renomear o arquivo, a ordem escolhida vale (na ordem da lista abaixo).
 */
function EnviarAssai({ token }: { token: string }) {
  const paginas = useMemo(
    () =>
      (fonteAssai.encartes as { titulo?: string; inicio: string; fim: string; paginas: string[] }[]).flatMap((e) =>
        e.paginas.map((url, i) => ({ url, nome: url.split('/').pop()!, rotulo: `${e.titulo ?? 'Encarte Assaí'} · página ${i + 1}`, fim: e.fim })),
      ),
    [],
  );
  const [arquivos, setArquivos] = useState<File[]>([]);
  const [estado, setEstado] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  // Cada página recebe o arquivo de mesmo nome; o resto vai na ordem para as páginas que sobraram.
  const ligacao = useMemo(() => {
    const livres = [...arquivos];
    const mapa = new Map<string, File>();
    for (const p of paginas) {
      const i = livres.findIndex((f) => f.name === p.nome);
      if (i >= 0) mapa.set(p.nome, livres.splice(i, 1)[0]);
    }
    for (const p of paginas) if (!mapa.has(p.nome) && livres.length) mapa.set(p.nome, livres.shift()!);
    return mapa;
  }, [arquivos, paginas]);

  async function enviar() {
    setEnviando(true);
    try {
      const arvore: { path: string; mode: '100644'; type: 'blob'; sha: string }[] = [];
      let i = 0;
      for (const [nome, f] of ligacao) {
        setEstado(`Enviando ${++i} de ${ligacao.size}…`);
        const { base64 } = await prepararArquivo(f);
        const blob = await api(token, '/git/blobs', { method: 'POST', body: JSON.stringify({ content: base64, encoding: 'base64' }) });
        arvore.push({ path: `data/recebidos/${nome}`, mode: '100644', type: 'blob', sha: blob.sha });
      }
      setEstado('Gravando…');
      const ref = await api(token, '/git/ref/heads/main');
      const pai = await api(token, `/git/commits/${ref.object.sha}`);
      const tree = await api(token, '/git/trees', { method: 'POST', body: JSON.stringify({ base_tree: pai.tree.sha, tree: arvore }) });
      const commit = await api(token, '/git/commits', {
        method: 'POST',
        body: JSON.stringify({ message: `Encarte do Assaí: ${ligacao.size} página(s) enviadas pelo painel`, tree: tree.sha, parents: [ref.object.sha] }),
      });
      await api(token, '/git/refs/heads/main', { method: 'PATCH', body: JSON.stringify({ sha: commit.sha }) });
      setEstado('Enviado! A IA lê as páginas e o Assaí volta ao app em uns 5 minutos.');
      setArquivos([]);
    } catch (e) {
      setEstado(`Não foi enviado: ${(e as Error).message}. Tente de novo.`);
    }
    setEnviando(false);
  }

  return (
    <>
      <p className="apoio">
        <strong>1.</strong> Toque em cada link abaixo, abra a imagem e salve no celular. <strong>2.</strong> Escolha as imagens salvas.
        <strong> 3.</strong> Confira se cada página ficou com a imagem certa e envie.
      </p>
      <div className="cartao" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {paginas.map((p) => (
          <div key={p.nome} className="linha" style={{ alignItems: 'flex-start' }}>
            <span className="cresce" style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <a href={p.url} target="_blank" rel="noreferrer" style={{ fontWeight: 600 }}>{p.rotulo}</a>
              <span className="apoio" style={{ fontSize: 12 }}>
                {ligacao.get(p.nome) ? `✓ ${ligacao.get(p.nome)!.name}` : 'sem imagem escolhida'}
              </span>
            </span>
          </div>
        ))}
        <p className="apoio" style={{ fontSize: 12 }}>Encarte válido até {paginas[0]?.fim.split('-').reverse().join('/')}. Os links mudam a cada encarte novo (me mande o ofertas_assai.json).</p>
      </div>
      <label className="campo-form">
        <span>Imagens salvas</span>
        <input type="file" accept="image/*" multiple onChange={(e) => setArquivos([...arquivos, ...Array.from(e.target.files ?? [])])} />
      </label>
      {arquivos.length > 0 && <button className="botao pequeno" onClick={() => setArquivos([])}>Limpar escolha</button>}
      {estado && <p className="apoio" aria-live="polite">{estado}</p>}
      <button className="botao primario bloco" disabled={!ligacao.size || enviando} onClick={enviar}>
        {enviando ? 'Enviando…' : `Enviar ${ligacao.size} de ${paginas.length} páginas`}
      </button>
    </>
  );
}
