# Organizador pessoal

Organizador com três espaços (Trabalho, Estudos e Igreja), em português e inglês, para desktop e celular.

## Rodar

    npm install
    npm run dev

`npm run build` gera o site em `dist/`. `npm run build:preview` gera um arquivo HTML único para aprovação do visual.

Nome e local de trabalho iniciais são opcionais e ficam em `.env.local` (fora do git): `VITE_PERSON`, `VITE_WORK_PT`, `VITE_WORK_EN`.

## Estado atual

Primeira versão navegável. Os dados ficam só no navegador (localStorage e IndexedDB).
Falta: login, banco de dados online, sincronização entre aparelhos, avisos com o site fechado e domínio próprio.

## Decisões

- Prazos padrão: convênio, fomento e TED 30 dias; legislativo 14; estrutura, fluxos e PRODOC 30 cada; conflitos fundiários no mesmo dia, com hora; prestação de contas manual.
- Toda exclusão vai para a lixeira e pode ser desfeita.
- Todo menu e toda demanda têm anotações, lembretes e anexos.
- Calendário litúrgico calculado para o Brasil (`src/liturgy.js`).
- Visual: preto, branco e cinza, cartões em forma de pasta, navegação em cápsula. O vermelho indica atraso e avisos.
