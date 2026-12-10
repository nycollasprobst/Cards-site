# Switchboard

Página inicial com todos os seus dashboards e ferramentas de trabalho. Cada ferramenta é um card. Ao passar o mouse, o card se eleva, ganha a cor da ferramenta e se abre para mostrar a descrição; clicar abre a ferramenta.

```
GitHub Pages (site)  ⇄  Apps Script (ponte)  ⇄  Google Sheets (lista de ferramentas)
```

Ninguém precisa fazer login para ver e abrir as ferramentas. Só você, com a **chave de desenvolvedor**, consegue adicionar, editar, esconder, reordenar ou apagar cards.

---

## 1. Planilha e Apps Script

1. Crie uma planilha nova no Google Sheets (ex.: **Switchboard – data**).
2. **Extensões → Apps Script**. Apague o conteúdo do `Código.gs` e cole todo o `apps-script/Code.gs`.
3. Na primeira linha, troque `DEV_KEY` pela sua chave de desenvolvedor.
4. Salve. No seletor de funções, escolha **setup** e clique em **Executar**. Autorize quando o Google pedir. A aba **Tools** aparece já com as três ferramentas.
5. **Implantar → Nova implantação → App da Web**
   - Executar como: **Eu**
   - Quem pode acessar: **Qualquer pessoa**
6. Copie a URL que termina em `/exec`.

> **Mudou o `Code.gs` depois?** **Implantar → Gerenciar implantações → ✏️ → Versão: Nova versão → Implantar.** A URL não muda.

## 2. Site no GitHub Pages

1. Em `js/config.js`, cole a URL:
   ```js
   window.APP_CONFIG = { API_URL: 'https://script.google.com/macros/s/…/exec', OWNER_NAME: 'Nycollas' };
   ```
2. **Settings → Pages → Deploy from a branch → `main` / `(root)` → Save**.
3. Em um ou dois minutos: `https://nycollasprobst.github.io/Cards-site/`

Com `API_URL` vazia, o site roda em **modo local**: tudo fica só no seu navegador, e qualquer chave libera o modo desenvolvedor. Serve para testar.

## 3. Área de desenvolvedor (só para você)

A senha é a `DEV_KEY`, na primeira linha de código do `apps-script/Code.gs`. Ela fica só no Apps Script: não aparece no GitHub e quem confere é o próprio script.

No canto inferior direito da página há uma pequena engrenagem, quase transparente. Clique nela, digite a senha e a área de desenvolvedor abre. O navegador lembra a senha e passa a mostrar o botão **Manage tools** no topo. Atalhos que também funcionam: `?dev` no fim do endereço ou **Ctrl + Shift + D**.

Na área de desenvolvedor você pode:

- **Add a tool**: nome, logo, "Developed by" (quem fez a ferramenta, aparece no rodapé do card), (PNG, JPG, SVG ou WebP; sem logo, o card mostra as iniciais), link, descrição curta (aparece ao passar o mouse, até 160 caracteres), área, status (Live, Beta, Under maintenance), cor do ícone e se abre em nova aba.
- Arrasta para mudar a ordem (ou usa as setas ↑ ↓ no ícone de arrastar).
- Esconde um card do público com o ícone de olho, sem apagar.
- Edita ou apaga.
- **Lock developer area** faz o navegador esquecer a senha.

Card sem link mostra "Coming soon" e não abre nada. É o caso do Expired RTDD e do CARA até você colocar os links.

## 4. O que o site faz sozinho

- Saudação conforme a hora (Good morning / afternoon / evening) e a data do dia.
- Busca por nome, descrição ou área (atalho **/**). **Enter** abre o primeiro resultado.
- Teclas **1–9** abrem os cards na ordem.
- Filtro por área quando existe mais de uma.
- Contador de aberturas de cada ferramenta (coluna `opens` da planilha).
- Selo "New" nos cards criados nos últimos 14 dias.
- Guarda a última lista no navegador, então a página abre na hora mesmo antes da planilha responder.

## Arquivos

```
index.html            página
css/styles.css        visual
js/config.js          URL do Apps Script
js/defaults.js        ferramentas iniciais (modo local) e cores dos ícones
js/api.js             conversa com o Apps Script
js/app.js             cards, busca, filtros e atalhos
js/dev.js             modo desenvolvedor
apps-script/Code.gs   backend (cole no Apps Script)
assets/logo.svg       logo
favicon.svg           ícone da aba
```
