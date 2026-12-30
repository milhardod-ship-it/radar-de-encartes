# CLAUDE.md — Radar de Encartes

## O projeto
App (PWA, mobile-first) que reúne os encartes dos supermercados do **Rio de Janeiro** e mostra
**onde a lista de compras sai mais barata**. Nome provisório: **Radar de Encartes**. Objetivo: virar negócio.
Carro-chefe: **lista de compras** (total por mercado, melhor mercado, quando vale dividir entre 2).

## Como trabalhar com o dono
- Tudo em **português do Brasil** (interface, commits, explicações).
- Ele gosta de entender o **porquê** e de ver cada etapa funcionando; trabalhe em etapas e pare para ele testar.
- Testa pelo **celular** (layout em 390px). Aprovações de rede/ambiente só funcionam pelo **computador**.
- Publicado na **Vercel** a cada push no `main`: https://radar-de-encartes-vhve.vercel.app
- Antes de push: `npm run build` (precisa passar — é o que a Vercel roda) e `npm test`.

## Decisões tomadas
- Mercados: Guanabara, Mundial, Prezunic, Supermarket, Assaí, Atacadão (RJ).
- Preço padrão = o que **qualquer pessoa** paga; preços de app/cartão/clube só valem para quem marcou no Perfil
  e aparecem sempre identificados ("com app"). Nunca misturar.
- **Não** coletar nada que exija login (ex.: Guana Clube) nem copiar dados de dentro de apps com conta.
  Clube fechado → futuro: parceria com o mercado.
- Honestidade: oferta vencida some; "não compensa a viagem" quando dividir economiza pouco; sem truques.
- Etiquetas "nesta embalagem X sai por R$ Y" nos encartes são só referência para o cliente: NÃO viram oferta.
- Só entra no app o que está **no encarte**. "Oferta Especial" sem preço no encarte não entra, mesmo que outra
  fonte (site, app) mostre um valor.
- Sem logos/cores das redes na interface (marcas registradas). Dados `revisado: false` até o painel de revisão.

## Fontes de dados (situação em 23/11/2026)
- **Guanabara**: a lista `/produtos/<id>` do site NÃO é o encarte (em 25/11 só ~40% batia com o PDF; preços
  e itens diferentes). Decisão do dono: **só entra o que está no encarte**. O robô ainda coleta a lista, mas o
  importador não usa (`USAR_LISTA_DO_SITE_GUANABARA = false`). Fonte: PDF do encarte em `/encarte/baixe`
  (12 páginas, SÓ IMAGEM) → leitura manual em `data/curadoria/` até existir o leitor por IA (chave da API).
  Encarte novo às 2as e no meio da semana. Itens "Oferta Especial" sem preço NÃO entram.
- **Mundial**: robô lê o JSON `__NEXT_DATA__` de `/departamentos/categoria/ofertas?page=N` + `/encarte`.
  No site, `price` = preço no app Mundial Total e `oldPrice` = preço sem app.
  Conferido em 25/11 (encarte 19/11–02/12 lido por IA): 328 de 333 ofertas do encarte estão na lista com o mesmo
  preço; a lista tem +216 ofertas "Mundial Total" e +6 "Imperdível" (validade própria em `unpublishedIn`). Decisão do
  dono: a lista basta (preço confiável + data de fim); não ler o encarte do Mundial com IA.
  Promoção por quantidade no site (`quantity` > 1, só no app): `price` NÃO é o preço de 1 unidade ("leve 4 pague 3" =
  média levando 4; "30% na 2ª" = preço só da 2ª — confirmado pelo dono: Omo 14,66 + 2ª a 10,26). O importador usa
  `oldPrice` como preço e a promoção vira aviso com os valores. Categoria "Imperdível" (relâmpago de 1–2 dias, só
  preço atual, sem "de") vale também na loja (dono, 26/11): entra normal, num encarte próprio "Imperdível".
- **Atacadão**: robô usa a API pública de folhetos do site ("Folhetos" → `apigw.cloud.carrefour.com.br/
  api-middleware-flyer-services`: `/api/v2/Store/city/uf?uf=RJ`, `/api/v2/Store/city?uf=&city=`, PDF em
  `/api/v2/Flyer/?id=`). Os PDFs trazem dados embutidos (metadado "TABLOIDI-DADOS", lido com `pdfinfo`):
  P = todos, PSEG = app, PTER = app + cartão, D = "de". Em 23/11: 29 lojas no RJ, Ofertão (semana) + Boa do Dia.
- **Assaí**: lojas e folhetos em `/sites/default/files/static/ofertas_assai.json`, mas o site tem escudo
  anti-robô (Incapsula) que bloqueia robô honesto. Decidido: NÃO disfarçar o robô de navegador.
  No RJ é 1 encarte para as 41 lojas, só imagem (precisa do leitor por IA). Pendente: dono mandar o encarte
  e/ou chave da API do Claude; futuro: pedir autorização/parceria ao Assaí.
  25/11: dono abriu o `ofertas_assai.json` no celular e mandou. RJ = regional `eid` 18, 42 lojas na lista (Tijuca, id 54,
  fora de todos os encartes → provavelmente fechada). Lojas em `data/fontes/assai-lojas-rj.json` (sem endereço no
  arquivo; coordenada aproximada pelo nome; 6 sem local conhecido ficam de fora). Encartes = imagens JPEG em
  `d2q57q7k4hzryv.cloudfront.net/RPA/v3/<campanha>/campanha-<campanha>-cluster-<n>-pagina-<p>.jpeg`; o do RJ é o
  cluster 538 (todas as lojas). Campanhas atuais do RJ em `data/fontes/assai-encartes-rj.json` (o dono manda o JSON;
  eu filtro o cluster 538); o robô baixa as imagens, reduz (ImageMagick) e lê com IA → `data/curadoria/assai-ia-<campanha>.json`.
  Programa `meu-assai` (app Meu Assaí). Workflow "Ler encartes com IA" modo `assai`.
  25/11: o CloudFront respondeu 403 ao robô (proteção de acesso ou link só para o site). Decisão mantida: não
  disfarçar o robô. Depois o dono decidiu: para as IMAGENS do Assaí, o robô se apresenta como navegador (User-Agent
  de celular + Referer da página de ofertas), poucas imagens por execução, só no modo manual `assai`.
  Mesmo assim 403: bloqueio por país/rede (no celular do dono abre). Solução: dono sobe as imagens em `data/recebidos/`
  (nome original do link); o leitor usa o arquivo local se existir. 09/12: painel, aba Enviar → Assaí, lista os links das
  páginas do encarte atual; o dono salva e escolhe as imagens (casadas por nome, senão pela ordem); commit único em
  `data/recebidos/campanha-*` dispara a leitura (`--recebidos --assai-tambem`). Encarte com página faltando não é lido.
- **Prezunic**: robô lê a lista de encartes no JSON da página `/encartes` (título, estado RJ/GO, `validityText`,
  `pdfUrl` em prezunic.vtexassets.com). Validade: vale o TEXTO ("Válidas de 13 a 26/11/2026", igual ao PDF);
  `startAt/endAt` é só a janela em que o site exibe. Lojas vêm do título ("…lojas: Recreio, Barra…"; vazio = todas).
  PDFs (Smarket) têm texto sem dados estruturados: leitura pela posição das palavras (`pdftotext -bbox-layout`):
  nome em maiúsculas acima, 2 preços grandes (esq. = SEM CLUBE, dir. = COM CLUBE — corrigido em 01/12; antes tratados
  como "de/por"), "Limite por cliente" abaixo; programa `clube-prezunic`; altura
  de referência = altura mais comum dos números da página. Em 23/11: 7 encartes RJ, 429 ofertas, 100% lidas.
- **Dom Atacadista** (`domatacadista.net`, Next.js, sem escudo): `/hub-encartes` → lojas (`pageProps.stores`, com
  endereço); `/encartes/lojas/<slug>` → `pageProps.store.encartes[{id, description, pages[{pageNumber,url}]}]`, imagens no
  DigitalOcean (`meu-varejo.sfo3.cdn.digitaloceanspaces.com`). Em 26/11: 26 lojas, TODAS com os mesmos 6 encartes.
  Sem validade no site: a IA lê do encarte (se não achar → 7 dias + "a confirmar"). Não é semanal (dono).
  `src/coleta/dom.ts` + modo `dom` no leitor (roda no robô de coleta). Lojas: `data/fontes/dom-lojas-rj.json`
  (posição aproximada). Programa `meu-dom`.
- **Redeconomia** (`redeconomia.com.br`, WordPress, sem escudo; 150+ lojas): a página `/encartes/` está vazia
  (`ENCARTE_PAGES` não definido). As ofertas ficam na PÁGINA INICIAL: banners `/wp-content/uploads/AAAA/MM/Site-<n>-<edição>.jpg`
  (1 oferta por banner, em geral válida só no dia). Robô lê com IA (centavos por banner) → `redeconomia-ia-<AAAA-MM-edição>`.
  **26/11: dono decidiu deixar a Redeconomia de fora por enquanto** (poucas ofertas, sem lojas): fora do robô e do
  app; o código (modo manual `redeconomia`) ficou para quando voltar. Pendente: lojas (AJAX do WordPress).
- Coordenadas do Dom: `npm run geocodificar` (workflow "Geocodificar lojas") pelo endereço do site via
  OpenStreetMap/Nominatim, aceitando só resultado na cidade certa e a até 3 km do bairro. Bangu, Belford Roxo e
  Duque de Caxias ficaram "a conferir"; Búzios, Santa Cruz da Serra, Maricá e Teresópolis aproximadas.
- **Supermarket (02/12)**: entra por FOTO/PDF enviado pelo dono no painel (aba "Enviar"): cada loja associada tem o
  próprio encarte OU encarte da rede (opção padrão no envio: a IA lê as lojas participantes impressas; sem lista = toda a rede). Commit único em `data/recebidos/<pasta>/` + `info.json` →
  workflow "Ler encartes com IA" dispara sozinho (push em `data/recebidos/**/info.json`, modo `recebidos`) →
  `data/curadoria/recebido-<pasta>.json` (validade lida do encarte; sem validade: 7 dias + "a confirmar"). Sem
  coordenadas ainda: o encarte aparece para todas as regiões, com o nome da loja. Preço "só clube" sem programa cadastrado não entra.
- **Supermarket (situação anterior)**: site `www.redesupermarket.com.br` (da SAERJ, associação de supermercados independentes; cada
  loja associada pode ter encarte próprio). Em 23/11: escudo anti-robô do Cloudflare ("Just a moment…", bloqueia
  até o robots.txt). Mesma decisão do Assaí: NÃO contornar. Caminho: dono manda o encarte + leitor por IA,
  ou parceria.

## Leitura por IA (encartes só imagem)
- PDF do Prezunic/Atacadão SÓ COM IMAGEM (o leitor deles acha 0 ofertas): a IA lê (`pdfsSemOfertas`, no robô; modo
  manual `pdfs-vazios`) → `data/curadoria/<id do encarte>-ia.json` (sem encarteInfo: entra no encarte do robô, com
  validade e lojas dele). Aconteceu em 27/11 (Black Friday) e 01/12 (Prezunic "3ª e 4ª da feirinha", Ofertão).
- `src/coleta/leitorIA.ts` + `scripts/lerEncartes.ts`, rodando no GitHub com o segredo `ANTHROPIC_API_KEY`
  (créditos pré-pagos do dono, sem recarga automática). Trava: US$ 1 por execução.
- Modelo padrão **Sonnet 5.5** (teste 25/11, pág. 1 Guanabara: Sonnet US$ 0,037/pág, acertou tudo; Opus US$ 0,073,
  acertou tudo; Haiku US$ 0,002, inventou preço do Omo "Oferta Especial" e errou marcas → descartado).
- Páginas idênticas a uma já lida são reaproveitadas de `data/leituras/<hash>.json` (custo zero).
- Encarte já lido (ou cadastrado à mão) não é relido. Workflow manual "Ler encartes com IA" (teste/ler/mundial);
  a leitura automática roda dentro do robô de coleta.

## Painel de revisão (etapa 7)
- `<app>/#revisao` (escondido dos clientes). Login = token fine-grained do GitHub do dono (só este repositório,
  Contents: read/write), guardado só no aparelho (`radar:revisao:token`).
- Lista `data/revisao.json` (gerado pelo importador; carregado só no painel, chunk separado): itens de
  `data/curadoria/*.json` de encartes válidos, com arquivo + índice + imagem da página.
- Ações: ✅ está certo (`revisado: true`, tira `duvida`), ✏️ corrigir, 🗑 tirar (`removido: true`, o item fica no
  arquivo para não mudar os índices). Ações ficam pendentes no aparelho; "Enviar" grava 1 commit por arquivo via
  API do GitHub → Vercel republica.
- Imagens das páginas: `public/paginas/<encarte>/p<n>.jpg` (salvas pelo leitor; apagadas quando o encarte vence).
- Fora do painel por enquanto: ofertas de robô (Mundial "Imperdível", Prezunic, Atacadão).

## Junção de produtos (`src/core/canonico.ts`)
- Id = até 5 palavras do nome (sem marca/embalagem; plural→singular; sinônimos: chopp→cerveja, sabão→lava-roupa)
  + marca + tamanho; sem tamanho, os números do nome entram ("Pneu Aro 14" × "15"). "s/ X"/"sem X" vira "sem-X".
- `unificarProdutos`: mesma marca + tamanho; nunca junta dois nomes do MESMO encarte (encartes diferentes do mesmo
  mercado podem juntar: velho × novo); nomes contidos um no outro; palavra de VARIAÇÃO só de um lado bloqueia;
  nome de 1 palavra só junta com até 1 palavra a mais. Cortes/partes (coração, miolo, filé, peito, coxa…) são VARIAÇÃO
  (dono, 26/11: "Alcatra" ≠ "Coração da Alcatra"). Tipos de café também (01/12: moído ≠ em grãos ≠ solúvel/cápsula). Cerveja "Original" ≠ a mesma marca sem "Original" (01/12). 26/11: 1588 produtos, 101 em 2+ mercados, 71 unificados.
- Decisões do dono: aba "Juntar produtos" do painel → `data/juncoes.json` (`juntar`/`diferentes`, pares de
  `assinatura` = nome|marca|tamanho normalizados; sobrevive a mudanças de regra). `aplicarJuncoes` roda depois da
  junção automática. O importador gera `data/juncoes-sugestoes.json` (mesma marca+tamanho, ainda separados; e os já
  juntos com nomes diferentes), carregado só no painel.

## Preços na tela: fonte única e auditoria (02/12)
- `src/core/resumo.ts` é a ÚNICA conta dos preços de um produto: `precosPorMercado` (tela do produto: 1 preço por
  mercado + `outras` ofertas do mesmo mercado com preço diferente) e `resumoLinha` (linha: menor preço com app, preço
  sem app, faixa de comparação em R$, desconto "de" sobre o preço sem app). A UI não calcula preço por conta própria.
- Linha do produto (decisão do dono): mostra o MENOR preço possível; se for com app, número em âmbar + "COM APP" e
  linha discreta "Sem app: R$ X no mercado". Percentual nunca aparece (só ordena). Lista continua pelo Perfil.
- `src/core/auditoria.ts`, rodando no importador: oferta com erro (preço ≤0, app mais caro que sem app, "de" ≤ "por")
  sai do app; `separarConflitos` separa produto com 2 preços no MESMO encarte (variações que o nome não separou) e
  preço 2,2× fora da mediana (kit/pack junto com avulso); alertas (diferença >1,6×) em `data/auditoria.json`.
  Juntar no painel (`juncoes.json`) libera a comparação. Pack "473ml c/12 Unids." vira 12×473 ml.
- `tests/consistencia.test.ts` roda com os dados reais em todos os dias com encarte: linha = tela do produto, todo
  preço das vitrines aparece na tela do produto, sem erros de auditoria. Se falhar, o build não vai ao ar.

## Compra em um minuto (30/12)
- Por quê: só 3% dos produtos tinham a mesma marca+tamanho em 2 mercados (08/12). Comparando a NECESSIDADE ("arroz 5 kg"),
  18 de 21 itens comuns de uma compra davam. O item da lista pode ser produto exato (como antes) ou `busca` genérica.
- `src/core/necessidades.ts`: dicionário (~100 itens) com como as pessoas escrevem, o que inclui/exclui, tamanhos aceitos e
  itens por quilo (bandeja vira preço por quilo; porção < 400 g não entra). Fora do dicionário = busca pelas palavras.
- Marca preferida: `busca.marcas` (vazio = qualquer; pode marcar várias). Fica lembrada por item em `radar:marcas:v1`.
  Sem oferta da marca, o app diz isso e oferece aceitar outra; nunca troca sozinho.
- `src/core/textoLista.ts` lê a lista digitada/colada ("2 leites, café pilão e 1,5kg de frango"), sem IA e sem servidor.
- `src/core/compartilhar.ts`: texto para WhatsApp + link `#lista=` (a lista fica depois do #, não vai a servidor). Quem
  recebe escolhe juntar, trocar ou ignorar. O link é conferido como dado externo.
- Economia mínima para ir a 2 mercados é da pessoa (`radar:viagem:v1`, padrão R$ 10; `SO_UM_MERCADO` nunca divide).
- Redes sem oferta válida no dia aparecem no Início (Mercados), na comparação e na compra como fora da comparação.
- Testar com dia cheio: `?data=2026-12-03` no endereço (Assaí, Dom e Guanabara valendo). A prévia da Vercel
  (`VERCEL_ENV=preview`) ou `VERSAO_DE_TESTE=1 npm run build` já abre nesse dia, com faixa amarela e botão "Ver hoje".

## Redesenho "nível iFood" (30/12, pedido do dono)
- Regra: a COMPARAÇÃO aparece antes de qualquer toque. `LinhaComparativa` mostra o item ("Arroz 5 kg", qualquer marca) e o
  menor preço de até 3 mercados lado a lado, o mais barato em verde. Tocar abre `telas/Comparar.tsx`: tamanho, marca e os
  mercados do mais barato ao mais caro, com a diferença em R$ e todas as ofertas de cada um.
- `src/core/comparar.ts` (catálogo do dia e comparação) e `src/core/planos.ts` (formas de fazer a compra) são puros e usam a
  mesma conta da lista (`tests/compra.test.ts` confere que batem).
- 4 abas: Início, Buscar, Compra, Perfil. Encartes fica no Perfil. A compra vive numa barra fixa (sacola) com total e mercado.
- Compra: cartões com cada forma de comprar (recomendada primeiro), uma frase com o porquê e os itens separados por mercado.
- `src/ui/Ilustracao.tsx`: desenhos próprios, sem marca, para item genérico ou oferta sem foto. Foto de uma marca ao lado do
  preço de outra enganaria. Oferta específica usa a foto real.
- Telas por cima da aba formam uma pilha (`tela`); voltar mantém filtros e rolagem.
- Visual: fundo branco, azul-marinho para ação, verde só para "mais barato", amarelo para desconto e aviso.

## Busca (10/12, dono)
- Sem texto, a Busca mostra TODOS os produtos: primeiro os que têm preço de app/clube, depois por corredor (ordem de
  `CATEGORIAS`), e dentro de cada grupo por marca (sem marca no fim) e nome, com título por grupo. Filtros "Só hoje" e
  "Dá para comparar" (este ordenado pela maior economia em R$). 60 por vez + "Mostrar mais".
- Oferta com várias marcas ("Pepsi ou Guaraná Antarctica…"): cada marca vira oferta com o nome só dela (`nomeSoDaMarca`).

## Leitura feita em conversa, sem a chave da IA (30/12/2026)
- O crédito da IA do robô acabou em 10/12 e a chave deixou de valer em 25/12. Enquanto não há chave nova, o Claude lê o
  encarte na própria conversa e grava em `data/curadoria/` com o MESMO nome que o robô usaria (`guanabara-ia-<início>`,
  `dom-ia-<id>`), para o robô não ler de novo quando a chave voltar. A `fonte` diz que foi lido em conversa.
- Regra da transcrição: oferta repetida (capa × página interna, ou dois encartes com o mesmo preço, dias e lojas) entra uma
  vez. Se dois encartes do mesmo mercado mostram preços diferentes, entram os dois com `duvida`.
- Pack: escrever o tamanho como "473ml c/12 unidades" (só "c/12" faz o preço do pack parecer o de uma lata).
- Comparação: versão especial não disputa com o produto comum (leite condensado zero, queijo minas padrão, requeijão de
  búfala, vinagre de maçã, shampoo infantil, sal marinho, peito de frango de frios).
- Assaí (Incapsula) e Supermarket (Cloudflare) seguem sem encarte atual: dependem das fotos enviadas pelo dono.

## Opções enquanto a pessoa escreve (dono, 30/12/2026)
- "Só consigo trocar o frango depois que eu escolher? O certo seria aparecer todas as opções quando eu pesquisar."
  Ao escrever, a tela lista na hora o que os encartes têm: primeiro os itens comparáveis (com melhor preço e nº de
  mercados), depois todos os outros produtos com a palavra (`src/core/opcoes.ts`).
- Palavra que é grupo ("frango", "carne", "porco", "queijo", "biscoito", "farinha": `GRUPOS` em `necessidades.ts`) nunca
  vira um corte sozinha: fica em "Falta escolher". Item definido ("arroz") continua entrando em 1 toque.
- Filé de peito e peito com osso são itens separados, assim como coxinha da asa e asa: o preço por quilo é bem diferente.
- "Acrescentar itens" é tela própria; o texto fica guardado (`rascunho`) se a pessoa abrir uma opção para comparar e voltar.

## Fotos dos produtos
- 03/12: CATÁLOGO de fotos oficiais (`data/fotos-catalogo.json`, só cresce): ofertas do Mundial + lista de produtos do
  site do Guanabara (429 fotos). `src/core/fotos.ts` (`fotoDaOferta`): oferta sem foto pega a do MESMO produto (mesma
  marca, mesmo tamanho — "kg" = "1 kg" —, todas as palavras do nome; a foto só pode ter a mais palavras NEUTRAS (embalagem/abreviação: bov, peça, vácuo, uht…), nada de linha de produto como "Maturatta" (dono, 03/12); oferta "X ou Y" fica sem foto; oferta sem marca só com
  nome idêntico; empate entre fotos diferentes = sem foto). Serve para todos os mercados. Arquivos `guanabara-<sha1>.webp`.
- Antes (26/11): só o Mundial publica foto. `npm run fotos` (no robô de coleta, antes de importar) baixa cada foto nova, tira o fundo
  branco que encosta na borda (ImageMagick floodfill, fuzz 8%), corta a sobra e centraliza em 256×256 transparente →
  `public/fotos/mundial-<código>.webp`; apaga as que saíram. O importador usa a local quando existe.
- No app, `.foto-produto` tem `mix-blend-mode: multiply` (fotos originais com fundo branco somem no fundo do cartão).
- Robô salva com `scripts/salvar.sh` (se o main mudou durante a execução: rebase dando prioridade ao robô + reimporta).

## Lojas e localização
- `data/lojas.json` (112 lojas): Guanabara (página /lojas, coordenada do link do Google Maps), Mundial (JSON de
  /nossas-lojas), Prezunic (11 exatas via `/api/checkout/pub/pickup-points`; demais pelo centro do bairro, marcadas
  `aproximada`), Atacadão (API de folhetos). Assaí: lista de 41 lojas existe no site, mas atrás do escudo.
- Encarte com `lojasIds` vale só nessas lojas; sem lista = todas da rede; rede sem lojas conhecidas = não filtra.
- Região do usuário (GPS ou bairro da tabela `BAIRROS` em `src/core/locais.ts`) + raio fica só no aparelho
  (`radar:regiao:v1`).

## Etapas
| # | Etapa | Status |
|---|-------|--------|
| 1 | Prova de conceito dos dados (leitura de encartes, comparação) | ✅ |
| 2 | Protótipo visual + identidade | ✅ |
| 3 | App base: Início, Busca, Produto, Lista, Encartes, Perfil | ✅ |
| 4 | Robô de coleta Guanabara + Mundial, agendado no GitHub Actions | ✅ |
| 5 | Atacadão ✅ e Prezunic ✅ automáticos; Assaí e Supermarket bloqueados por anti-robô (ver acima) | ⏳ |
| 6 | Localização (GPS ou bairro → só encartes de lojas no raio; loja mais perto e distância) | ✅ |
| 7 | Painel de revisão das ofertas (✅ curadoria/IA) e da junção de produtos (⏳) | ⏳ |
| 8 | Alertas de preço, histórico, favoritos | ⏳ |

## Comandos
```
npm install
npm run dev        # http://localhost:5173  (data de teste: ?data=2026-11-23)
npm run coletar    # robô: Guanabara, Mundial, Atacadão e Prezunic → data/brutos/ (precisa de poppler-utils)
npm run importar   # data/brutos + curadoria → data/ofertas.json e data/encartes.json
npm run lojas      # refaz data/lojas.json (lojas com coordenadas; rodar de vez em quando)
npm test
npm run build
```
Organização do código: ver README.md.
