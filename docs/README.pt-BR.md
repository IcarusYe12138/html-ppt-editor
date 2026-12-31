<div align="center">

# HTML PPT Editor

**Adicione um HUD de pré-visualização Material 3 Expressive, editor visual no navegador, interface em 15 idiomas com suporte RTL árabe e exportação PDF vetorial a _qualquer_ apresentação HTML.**

![Material 3 Expressive](https://img.shields.io/badge/UI-Material%203%20Expressive-6750A4?style=flat-square)
![15 Locales + RTL](https://img.shields.io/badge/i18n-15%20Locales%20%2B%20Arabic%20RTL-0061A4?style=flat-square)
![Single-HTML Offline](https://img.shields.io/badge/Artifact-Single%20Offline%20HTML-1E6F50?style=flat-square)
![Vector PDF](https://img.shields.io/badge/Export-Vector%20PDF-B45309?style=flat-square)
![Release](https://img.shields.io/badge/Release-v1.0.0-111827?style=flat-square)

[English](../README.md) · [简体中文](README.zh-CN.md) · [繁體中文（中國台灣）](README.zh-TW.md) · [繁體中文（中國香港・澳門）](README.zh-HK.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Español](README.es.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · **Português (Brasil)** · [Русский](README.ru.md) · [Italiano](README.it.md) · [العربية](README.ar.md)

<br>

<img src="showcase/01-editor-dark.png" alt="HTML PPT Editor — Editor escuro Material 3 Expressive" width="100%">

<sub>Editor visual Material 3 Expressive acoplado a uma apresentação de exemplo. Miniaturas, tela 16:9, inspetor de design e barra flutuante permanecem desacoplados do conteúdo dos slides.</sub>

</div>

---

## Por que `html-ppt-editor`?

- **Acoplamento universal em um comando**: `scripts/attach-shell.mjs` envolve qualquer apresentação HTML independente em um único arquivo `.html` offline, sem alterar o original.
- **Chrome Material 3 Expressive**: temas OKLCH claro/escuro (claro automático das `06:00–18:30` + alternância em um clique), botões em pílula estáveis e seletores travados no pixel.
- **Fundo adaptativo Tier A para telas não 16:9**: estende cores sólidas, gradientes, SVGs decorativos e divisões em dois tons em telas `16:10`, `4:3` e ultrawide sem faixas pretas.
- **Edição direta e salvamento limpo**: arraste, alinhe, encaixe, edite textos, troque paletas/fontes/ícones semanticamente, reproduza animações no local e salve com histórico gzip (até 12 revisões).
- **15 idiomas + RTL árabe completo**: apenas a interface é traduzida; o conteúdo dos slides `.slide` permanece intacto e isolado em `dir="ltr"`.
- **Entrega dupla e PDF vetorial**: desktop interativo (≥900 px), rolagem vertical estática sem JS no celular e exportação PDF vetorial `Todas / Atual / Personalizado`.

## Vitrine visual

<table>
  <tr>
    <td width="50%" align="center"><img src="showcase/02-editor-light.png" alt="Editor claro com seleção ativa" width="100%"><br><sub><b>Modo claro &amp; inspetor de elementos</b></sub></td>
    <td width="50%" align="center"><img src="showcase/03-browse-hud-adaptive.png" alt="HUD de leitura e fundo adaptativo" width="100%"><br><sub><b>HUD de leitura &amp; fundo adaptativo</b></sub></td>
  </tr>
  <tr>
    <td width="50%" align="center"><img src="showcase/04-overview-grid.png" alt="Grade de visão geral" width="100%"><br><sub><b>Grade de visão geral (<code>O</code>)</b></sub></td>
    <td width="50%" align="center"><img src="showcase/05-locale-picker.png" alt="Seletor pesquisável de 15 idiomas" width="100%"><br><sub><b>Seletor de 15 idiomas (<code>🌐</code>)</b></sub></td>
  </tr>
  <tr>
    <td width="50%" align="center"><img src="showcase/06-arabic-rtl.png" alt="Espelhamento RTL árabe" width="100%"><br><sub><b>Espelhamento RTL árabe completo</b></sub></td>
    <td width="50%" align="center"><img src="showcase/07-pdf-and-mobile.png" alt="PDF vetorial e versão móvel estática" width="100%"><br><sub><b>PDF vetorial &amp; visualização móvel estática</b></sub></td>
  </tr>
</table>

<sub>*Todas as capturas foram feitas diretamente na demo integrada 100% original: [`examples/html-ppt-editor-demo.html`](../examples/html-ppt-editor-demo.html) (fonte: [`examples/demo-raw.html`](../examples/demo-raw.html)). Sem logotipos ou imagens de terceiros.*</sub>

## Início rápido

```bash
git clone https://github.com/IcarusYe12138/html-ppt-editor.git
cd html-ppt-editor
npm install

node scripts/attach-shell.mjs --in your-deck.html --out your-deck-editable.html
node scripts/attach-shell.mjs --in your-deck.html --out your-deck-readonly.html --readonly
node scripts/export/serve-pdf-export.mjs --html your-deck-editable.html --port 5218 --http
node scripts/export/export-pdf-cli.mjs --html your-deck-editable.html --pages "1-5, 8-" --out deck.pdf
```

Consulte [contract.md](contract.md) e [../SKILL.md](../SKILL.md). Verificação: `npm run build:locales && npm test`.

## Licença

Consulte [../LICENSE](../LICENSE) e [../NOTICE.md](../NOTICE.md).
