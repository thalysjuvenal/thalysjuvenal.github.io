# thalysjuvenal.github.io

Currículo e site pessoal de **Thalys Augusto Alves Juvenal**, Engenheiro de Software Sênior | IA na TOTVS.

| Idioma    | Site                                         | PDF Protheus                                                                | PDF Web e IA                                                              |
| --------- | -------------------------------------------- | --------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Português | [Abrir](https://thalysjuvenal.github.io/)    | [Baixar](https://thalysjuvenal.github.io/cv/thalys-augusto-protheus-pt.pdf) | [Baixar](https://thalysjuvenal.github.io/cv/thalys-augusto-web-ia-pt.pdf) |
| Inglês    | [Abrir](https://thalysjuvenal.github.io/en/) | [Baixar](https://thalysjuvenal.github.io/cv/thalys-augusto-protheus-en.pdf) | [Baixar](https://thalysjuvenal.github.io/cv/thalys-augusto-web-ia-en.pdf) |
| Espanhol  | [Abrir](https://thalysjuvenal.github.io/es/) | [Baixar](https://thalysjuvenal.github.io/cv/thalys-augusto-protheus-es.pdf) | [Baixar](https://thalysjuvenal.github.io/cv/thalys-augusto-web-ia-es.pdf) |

`thalys-augusto-cv.pdf` é o endereço antigo do PDF e sempre recebe uma cópia do PDF Protheus em português.

## Como atualizar

O site e os PDFs são gerados. Não edite `index.html`, `en/`, `es/`, `cv/`, `thalys-augusto-cv.pdf` nem `assets/og-*.png` à mão.

1. Edite os arquivos de `content/`:
   - `shared.json`: datas, números, links e a ordem dos itens em cada versão.
   - `pt.json`, `en.json` e `es.json`: os textos. Um número escrito como `{{stars}}` vem de `shared.json` e muda em todos os idiomas de uma vez.
2. Gere os arquivos: `npm run build`
3. Confira: `npm test` e `npm run check`
4. Faça o commit do conteúdo junto com os arquivos gerados. O GitHub Pages publica a raiz da branch `main`.

### Na primeira vez

Você precisa do Node.js 22 ou mais recente e do Poppler, usado para conferir os PDFs (no macOS, `brew install poppler`).

```bash
npm ci
npx playwright install chromium
```

A geração precisa de internet para carregar as fontes do Google. Sem elas, o comando para com um erro e não altera nenhum arquivo.

## Contato

- LinkedIn: https://www.linkedin.com/in/thalysjuvenal/
- GitHub: https://github.com/thalysjuvenal
- Portfólio: https://www.self.so/thalys-augusto
