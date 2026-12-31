<div align="center">

# HTML PPT Editor

**Agrega una barra HUD de vista previa Material 3 Expressive, un editor visual en el navegador, interfaz en 15 idiomas con soporte RTL en árabe y exportación a PDF vectorial a _cualquier_ presentación HTML.**

![Material 3 Expressive](https://img.shields.io/badge/UI-Material%203%20Expressive-6750A4?style=flat-square)
![15 Locales + RTL](https://img.shields.io/badge/i18n-15%20Locales%20%2B%20Arabic%20RTL-0061A4?style=flat-square)
![Single-HTML Offline](https://img.shields.io/badge/Artifact-Single%20Offline%20HTML-1E6F50?style=flat-square)
![Vector PDF](https://img.shields.io/badge/Export-Vector%20PDF-B45309?style=flat-square)
![Release](https://img.shields.io/badge/Release-v1.0.0-111827?style=flat-square)

[English](../README.md) · [简体中文](README.zh-CN.md) · [繁體中文（中國台灣）](README.zh-TW.md) · [繁體中文（中國香港・澳門）](README.zh-HK.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · **Español** · [Français](README.fr.md) · [Deutsch](README.de.md) · [Português (Brasil)](README.pt-BR.md) · [Русский](README.ru.md) · [Italiano](README.it.md) · [العربية](README.ar.md)

<br>

<img src="showcase/01-editor-dark.png" alt="HTML PPT Editor — Editor oscuro Material 3 Expressive" width="100%">

<sub>Banco de trabajo visual Material 3 Expressive acoplado a una presentación de ejemplo. Miniaturas, lienzo 16:9, inspector de diseño y barra flotante permanecen totalmente desacoplados del contenido.</sub>

</div>

---

## Características principales

- **Un solo comando universal**: `scripts/attach-shell.mjs` envuelve cualquier presentación HTML independiente en un único `.html` sin conexión, sin modificar el archivo original.
- **Material 3 Expressive estable**: temas OKLCH claro/oscuro (`06:00–18:30` claro automático + botón de un clic), interruptores bloqueados en píxeles (volver a pulsar cambia de modo) y botones cápsula sin destellos cuadrados.
- **Fondo adaptable Tier A sin barras negras**: extiende colores, degradados, SVG decorativos y divisiones de tono en pantallas `16:10`, `4:3` y panorámicas.
- **Edición directa e historial limpio**: arrastra, alinea, edita texto, cambia paletas/fuentes/iconos, reproduce animaciones en el lienzo y guarda instantáneas limpias con historial gzip (hasta 12 versiones).
- **15 idiomas + RTL completo en árabe**: solo traduce la interfaz; nunca altera el contenido de `.slide` (aislado en `dir="ltr"`).
- **Entrega dual y PDF vectorial**: escritorio interactivo (≥900 px) y desplazamiento vertical estático sin JS para móvil / contenedores restringidos, más exportación de rangos `Todo / Actual / Personalizado`.

## Galería visual

<table>
  <tr>
    <td width="50%" align="center"><img src="showcase/02-editor-light.png" alt="Editor modo claro" width="100%"><br><sub><b>Tema claro e inspector</b></sub></td>
    <td width="50%" align="center"><img src="showcase/03-browse-hud-adaptive.png" alt="HUD y fondo adaptable" width="100%"><br><sub><b>HUD de lectura y fondo completo</b></sub></td>
  </tr>
  <tr>
    <td width="50%" align="center"><img src="showcase/04-overview-grid.png" alt="Vista general de diapositivas" width="100%"><br><sub><b>Vista general (<code>O</code>)</b></sub></td>
    <td width="50%" align="center"><img src="showcase/05-locale-picker.png" alt="Selector de 15 idiomas" width="100%"><br><sub><b>Selector de 15 idiomas (<code>🌐</code>)</b></sub></td>
  </tr>
  <tr>
    <td width="50%" align="center"><img src="showcase/06-arabic-rtl.png" alt="Interfaz RTL en árabe" width="100%"><br><sub><b>Espejo RTL completo en árabe</b></sub></td>
    <td width="50%" align="center"><img src="showcase/07-pdf-and-mobile.png" alt="PDF vectorial y vista móvil" width="100%"><br><sub><b>PDF vectorial y vista móvil estática</b></sub></td>
  </tr>
</table>

<sub>*Todas las capturas proceden de la demo integrada 100% original: [`examples/html-ppt-editor-demo.html`](../examples/html-ppt-editor-demo.html) (fuente: [`examples/demo-raw.html`](../examples/demo-raw.html)). No incluye logotipos ni imágenes de terceros.*</sub>

## Inicio rápido

```bash
git clone https://github.com/IcarusYe12138/html-ppt-editor.git
cd html-ppt-editor
npm install

node scripts/attach-shell.mjs --in your-deck.html --out your-deck-editable.html
node scripts/attach-shell.mjs --in your-deck.html --out your-deck-readonly.html --readonly
node scripts/export/serve-pdf-export.mjs --html your-deck-editable.html --port 5218 --http
node scripts/export/export-pdf-cli.mjs --html your-deck-editable.html --pages "1-5, 8-" --out deck.pdf
```

Consulta [contract.md](contract.md) y [../SKILL.md](../SKILL.md). Verificación: `npm run build:locales && npm test`.

## Licencia

Ver [../LICENSE](../LICENSE) y [../NOTICE.md](../NOTICE.md).
