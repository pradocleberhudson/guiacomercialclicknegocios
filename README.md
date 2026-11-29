# Guiacomercialclicknegocios

crie este site institucional completo para o guia comercial click negocios

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://guiacomercialclicknegocios.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/240768d3-3d2a-4921-9c5f-533c25e7e7fe).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## Hospedagem na Vercel

Este aplicativo precisa de execução no servidor; não publique apenas a pasta de arquivos estáticos.
O Nitro detecta a Vercel automaticamente. Use `npm run build` e mantenha a saída automática
da Vercel (Build Output API), sem substituir por `dist`.

O arquivo `.env` versionado contém somente a URL e a chave **publicável** do Lovable Cloud.
Esses valores `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY` são incorporados na
compilação e usados como alternativa quando a hospedagem não fornece as variáveis do servidor.
Nenhuma chave administrativa é necessária para ler o guia ou autenticar usuários.

Para configurar explicitamente a hospedagem, em **Vercel → Project → Settings → Environment Variables**,
copie do `.env` os valores correspondentes para `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`,
`VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY`, em Production e Preview. Não coloque
chaves privadas em variáveis `VITE_*` nem no repositório. Depois faça **Redeploy**.

Para links de confirmação e recuperação de conta no domínio externo, adicione o endereço
`https://guiacomercialclicknegocios.vercel.app/**` em **Lovable → More → Users → Auth settings → Advanced → Redirect URLs**.
As páginas continuam usando o endereço publicado no Lovable como endereço oficial de indexação;
a troca desse endereço é uma configuração separada.
