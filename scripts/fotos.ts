// Fotos dos produtos padronizadas (Mundial desde 26/11; catálogo de fotos desde 03/12).
// 1. Atualiza data/fotos-catalogo.json com as fotos oficiais que os mercados publicam: ofertas do site do Mundial e a
//    lista de produtos do site do Guanabara (data/brutos/guanabara-site-*). O catálogo só cresce: produto que sai do
//    encarte volta semanas depois, e a foto continua servindo (também para os outros mercados, ver src/core/fotos.ts).
// 2. Baixa cada foto nova, tira o fundo branco (só o que encosta na borda, para não apagar partes brancas do produto),
//    corta a sobra e centraliza num quadrado de 256 px transparente → public/fotos/<arquivo>.webp.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { baixarArquivo } from '../src/coleta/http';
import type { FotoCatalogo } from '../src/core/fotos';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const FOTOS = join(RAIZ, 'public/fotos');
const CATALOGO = join(RAIZ, 'data/fotos-catalogo.json');
const BRUTOS = join(RAIZ, 'data/brutos');
mkdirSync(FOTOS, { recursive: true });

/** Arquivo padronizado de uma foto do Mundial (o código do produto vem no endereço). */
export function nomeFotoMundial(url: string): string | null {
  const m = url.match(/\/products\/(\w+)\//);
  return m ? `mundial-${m[1]}.webp` : null;
}

const catalogo: FotoCatalogo[] = existsSync(CATALOGO) ? JSON.parse(readFileSync(CATALOGO, 'utf8')).fotos : [];
const porUrl = new Map(catalogo.map((f) => [f.url, f]));
const juntar = (f: FotoCatalogo) => {
  if (!porUrl.has(f.url)) {
    porUrl.set(f.url, f);
    catalogo.push(f);
  }
};

const brutos = readdirSync(BRUTOS).sort();
const mundial = brutos.filter((f) => f.startsWith('mundial-site-')).pop();
if (mundial) {
  for (const o of JSON.parse(readFileSync(join(BRUTOS, mundial), 'utf8')).ofertas) {
    const p = o.product ?? {};
    const url: string | undefined = p.images?.[0]?.url;
    const arquivo = url && nomeFotoMundial(url);
    if (!url || !arquivo) continue;
    const texto = [p.customName, p.customBrand, p.customType, p.customWeight].filter(Boolean).join(' ').replace(/\s+/g, ' ');
    juntar({ texto, url, arquivo, origem: 'mundial' });
  }
}
for (const f of brutos.filter((x) => x.startsWith('guanabara-site-'))) {
  for (const x of JSON.parse(readFileSync(join(BRUTOS, f), 'utf8')).itens ?? []) {
    if (!x.imagem) continue;
    const arquivo = `guanabara-${createHash('sha1').update(x.imagem).digest('hex').slice(0, 12)}.webp`;
    juntar({ texto: String(x.nome), url: x.imagem, arquivo, origem: 'guanabara' });
  }
}

let novas = 0;
let falhas = 0;
const pasta = mkdtempSync(join(tmpdir(), 'fotos-'));
try {
  for (const f of catalogo) {
    if (existsSync(join(FOTOS, f.arquivo))) continue;
    try {
      const original = join(pasta, 'original');
      baixarArquivo(f.url, original);
      execFileSync('convert', [
        original, '-alpha', 'set', '-bordercolor', 'white', '-border', '1',
        '-fill', 'none', '-fuzz', '8%', '-draw', 'color 0,0 floodfill', '-shave', '1x1',
        '-trim', '+repage', '-resize', '240x240', '-background', 'none', '-gravity', 'center', '-extent', '256x256',
        '-quality', '80', join(FOTOS, f.arquivo),
      ]);
      novas++;
    } catch (e) {
      falhas++;
      console.log(`  foto não processada (${f.url}): ${(e as Error).message.split('\n')[0]}`);
    }
  }
} finally {
  rmSync(pasta, { recursive: true, force: true });
}
// Apaga só arquivos que não estão no catálogo (sobras de versões antigas).
const doCatalogo = new Set(catalogo.map((f) => f.arquivo));
let apagadas = 0;
for (const f of readdirSync(FOTOS)) {
  if (f.endsWith('.webp') && !doCatalogo.has(f)) {
    rmSync(join(FOTOS, f));
    apagadas++;
  }
}
writeFileSync(CATALOGO, JSON.stringify({ fotos: catalogo }, null, 1) + '\n');
console.log(`Fotos: catálogo com ${catalogo.length}, ${novas} novas, ${apagadas} apagadas, ${falhas} com erro.`);
