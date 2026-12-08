# lucasbachega.github.io

Portfólio de Lucas Bachega, Desenvolvedor Full Stack Sênior. Site estático em HTML, CSS e JavaScript puros, sem dependências e sem etapa de build. Publicado pelo GitHub Pages.

## Estrutura

```
index.html            Todo o conteúdo (SEO, acessível e legível sem JavaScript)
css/styles.css        Estilos mobile-first: tokens → base → componentes → seções → animações
js/main.js            Melhorias progressivas: tema, menu, abas, diálogos, gráfico da stack
favicon.svg
robots.txt · sitemap.xml
assets/
  fonts/              Inter (variável, subconjunto latino, woff2)
  img/                Capturas e foto em WebP, em várias larguras (srcset)
  og-image.jpg        Prévia de link para LinkedIn, WhatsApp etc. (1200×630)
  apple-touch-icon.png
  Lucas_Bachega_CV.pdf
```

## Como editar

- **Textos e projetos:** direto no `index.html`. Cada projeto é um `<article class="project">`, e os desafios ficam no `<dialog>` correspondente, no fim do arquivo.
- **Gráfico da stack:** os dados (tecnologias, nível 1–5, onde usei e conexões) ficam no `<script id="stack-data">` dentro da seção `#stack`.
- **Cores e espaçamentos:** variáveis no topo de `css/styles.css` (`[data-theme="dark"]` e `[data-theme="light"]`).
- **Ícones:** sprite SVG inline no início do `<body>`, usado com `<svg><use href="#i-nome"/></svg>` (Phosphor) e `#si-nome` (Simple Icons).
- **Novas imagens:** exporte em WebP nas larguras 640, 960 e 1600 (capturas web) e referencie com `srcset`, `width` e `height`.
- **Cache:** ao mudar CSS ou JS, atualize o `?v=` no `<head>` do `index.html`.

## Testar localmente

```bash
python3 -m http.server 8000
# abra http://localhost:8000
```
