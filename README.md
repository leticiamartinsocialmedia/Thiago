# Organizador pessoal

Organizador com três espaços (Trabalho, Estudos e Igreja), em português e inglês, para desktop e celular.

## Rodar

    npm install
    npm run dev

`npm run build` gera o site em `dist/`. `npm run build:preview` gera um arquivo HTML único para aprovação do visual.

Nome e local de trabalho iniciais são opcionais e ficam em `.env.local` (fora do git): `VITE_PERSON`, `VITE_WORK_PT`, `VITE_WORK_EN`.

## Login e banco de dados

O banco fica no projeto da organização "Organizador" no Supabase (estrutura em `supabase/migrations/`).
O endereço e a chave publicável estão em `.env.production`. A chave secreta nunca entra no repositório.
Contas são criadas em Authentication, com novos cadastros desativados.

`npm run dev` e a prévia não usam o banco: abrem com os dados só no navegador.
Cada conta só acessa os próprios registros e anexos (regras RLS na migração).
O site funciona sem internet e envia as mudanças ao reconectar. Se dois aparelhos editarem o mesmo registro, vale a última versão enviada.

Falta: publicar, ligar o domínio e avisos com o site fechado.

## Decisões

- Prazos padrão: convênio, fomento e TED 30 dias; legislativo 14; estrutura, fluxos e PRODOC 30 cada; conflitos fundiários no mesmo dia, com hora; prestação de contas manual.
- Toda exclusão vai para a lixeira e pode ser desfeita.
- Todo menu e toda demanda têm anotações, lembretes e anexos.
- Calendário litúrgico calculado para o Brasil (`src/liturgy.js`).
- Visual: preto, branco e cinza, cartões em forma de pasta, navegação em cápsula. Cores só nas situações (editáveis em Ajustes) e, em losango, no calendário litúrgico.
- Estilos: `src/style.css` (base), `src/mobile.css` (até 760px) e `src/clean.css` (acabamento, por último).
- Menus têm dois layouts: abas (padrão) ou blocos (`src/blocks.jsx`: texto, checklist, relatório, tabela, links, demandas, anotações, lembretes, anexos, finanças em `src/finance.jsx` e calendário católico em `src/church.jsx`). Modelos próprios ficam nas configurações da conta (`models`).
- Tudo é editável no site: textos (Personalizar), menus e espaços (Gerenciar menus, com modelos), situações, cores e imagens (`src/custom.jsx`, `src/menus.jsx`).
