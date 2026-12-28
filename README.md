# Organizador pessoal

Organizador com três espaços (Trabalho, Estudos e Igreja), em português e inglês, para desktop e celular.

## Rodar

    npm install
    npm run dev

`npm run build` gera o site em `dist/`. `npm run build:preview` gera um arquivo HTML único para aprovação do visual.

Nome e local de trabalho iniciais são opcionais e ficam em `.env.local` (fora do git): `VITE_PERSON`, `VITE_WORK_PT`, `VITE_WORK_EN`.

## Login e banco de dados

1. Crie um projeto no Supabase e rode `supabase/migrations/0001_inicial.sql`.
2. Em Authentication, desative novos cadastros e crie a conta de quem vai usar.
3. Defina `VITE_SUPABASE_URL` e `VITE_SUPABASE_KEY` (chave publicável, nunca a secreta) no `.env.local` e na hospedagem.

Sem essas variáveis o site abre em modo prévia, com os dados só no navegador.
Cada conta só acessa os próprios registros e anexos (regras RLS na migração).
O site funciona sem internet e envia as mudanças ao reconectar. Se dois aparelhos editarem o mesmo registro, vale a última versão enviada.

Falta: criar o projeto no Supabase, publicar, ligar o domínio e avisos com o site fechado.

## Decisões

- Prazos padrão: convênio, fomento e TED 30 dias; legislativo 14; estrutura, fluxos e PRODOC 30 cada; conflitos fundiários no mesmo dia, com hora; prestação de contas manual.
- Toda exclusão vai para a lixeira e pode ser desfeita.
- Todo menu e toda demanda têm anotações, lembretes e anexos.
- Calendário litúrgico calculado para o Brasil (`src/liturgy.js`).
- Visual: preto, branco e cinza, cartões em forma de pasta, navegação em cápsula. O vermelho indica atraso e avisos.
