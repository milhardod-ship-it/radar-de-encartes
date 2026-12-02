# Encartes recebidos

Imagens de encarte que o robô não consegue baixar sozinho (ex.: Assaí, que só entrega as imagens para acessos do Brasil).
Suba aqui com o **nome original do link** (ex.: `campanha-176547-cluster-538-pagina-1.jpeg`) e rode o workflow
"Ler encartes com IA" no modo `assai`. Depois de lidas, as imagens podem ser apagadas.

## Envio pelo painel (02/12/2026)
O painel (`<app>/#revisao`, aba **Enviar**) grava fotos/PDF de um encarte em `data/recebidos/<mercado>-<data>-<hora>/`
(arquivos `01.jpg`, `02.jpg`… + `info.json` com mercado, loja e endereço) num único commit. Isso dispara sozinho o
workflow "Ler encartes com IA" (modo `recebidos`), que lê tudo e cria `data/curadoria/recebido-<pasta>.json`.
