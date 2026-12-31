<div align="center">

# HTML PPT Editor

**Aggiungi un HUD di anteprima Material 3 Expressive, un editor visuale nel browser, un'interfaccia in 15 lingue con RTL arabo ed esportazione PDF vettoriale a _qualsiasi_ presentazione HTML.**

![Material 3 Expressive](https://img.shields.io/badge/UI-Material%203%20Expressive-6750A4?style=flat-square)
![15 Locales + RTL](https://img.shields.io/badge/i18n-15%20Locales%20%2B%20Arabic%20RTL-0061A4?style=flat-square)
![Single-HTML Offline](https://img.shields.io/badge/Artifact-Single%20Offline%20HTML-1E6F50?style=flat-square)
![Vector PDF](https://img.shields.io/badge/Export-Vector%20PDF-B45309?style=flat-square)
![Release](https://img.shields.io/badge/Release-v1.0.0-111827?style=flat-square)

[English](../README.md) · [简体中文](README.zh-CN.md) · [繁體中文（中國台灣）](README.zh-TW.md) · [繁體中文（中國香港・澳門）](README.zh-HK.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Español](README.es.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Português (Brasil)](README.pt-BR.md) · [Русский](README.ru.md) · **Italiano** · [العربية](README.ar.md)

<br>

<img src="showcase/01-editor-dark.png" alt="HTML PPT Editor — Editor scuro Material 3 Expressive" width="100%">

<sub>Editor visuale Material 3 Expressive applicato a una presentazione di esempio. Miniature, area 16:9, ispettore design e barra flottante restano separati dal contenuto delle slide.</sub>

</div>

---

## Perché `html-ppt-editor`?

- **Integrazione universale in un comando**: `scripts/attach-shell.mjs` racchiude qualsiasi presentazione HTML autonoma in un unico file `.html` offline senza toccare il sorgente.
- **Chrome Material 3 Expressive**: temi OKLCH chiaro/scuro (chiaro automatico `06:00–18:30` + cambio con un clic), selettori bloccati al pixel e pulsanti a pillola stabili al clic.
- **Sfondo adattivo Tier A per schermi non 16:9**: estende colori pieni, gradienti, SVG decorativi e divisioni bicolore su `16:10`, `4:3` e ultrawide senza bande nere.
- **Modifica diretta e salvataggio pulito**: trascina, allinea, aggancia, modifica testi, cambia palette/font/icone semanticamente, riproduci animazioni sul posto e salva con cronologia gzip (fino a 12 revisioni).
- **15 lingue + RTL arabo completo**: viene tradotta solo l'interfaccia di controllo; le slide `.slide` restano intatte e isolate in `dir="ltr"`.
- **Doppia modalità ed esportazione PDF vettoriale**: desktop interattivo (≥900 px), scorrimento verticale statico senza JS su mobile ed esportazione PDF `Tutte / Pagina corrente / Personalizzato`.

## Panoramica visiva

<table>
  <tr>
    <td width="50%" align="center"><img src="showcase/02-editor-light.png" alt="Editor chiaro con selezione attiva" width="100%"><br><sub><b>Tema chiaro e ispettore elementi</b></sub></td>
    <td width="50%" align="center"><img src="showcase/03-browse-hud-adaptive.png" alt="HUD e sfondo adattivo" width="100%"><br><sub><b>HUD di lettura e sfondo adattivo</b></sub></td>
  </tr>
  <tr>
    <td width="50%" align="center"><img src="showcase/04-overview-grid.png" alt="Griglia panoramica" width="100%"><br><sub><b>Griglia panoramica (<code>O</code>)</b></sub></td>
    <td width="50%" align="center"><img src="showcase/05-locale-picker.png" alt="Selettore 15 lingue" width="100%"><br><sub><b>Selettore 15 lingue (<code>🌐</code>)</b></sub></td>
  </tr>
  <tr>
    <td width="50%" align="center"><img src="showcase/06-arabic-rtl.png" alt="Mirroring RTL arabo" width="100%"><br><sub><b>Mirroring RTL arabo completo</b></sub></td>
    <td width="50%" align="center"><img src="showcase/07-pdf-and-mobile.png" alt="PDF vettoriale e vista mobile" width="100%"><br><sub><b>PDF vettoriale e vista mobile statica</b></sub></td>
  </tr>
</table>

<sub>*Tutti gli screenshot provengono direttamente dalla demo integrata 100% originale: [`examples/html-ppt-editor-demo.html`](../examples/html-ppt-editor-demo.html) (sorgente: [`examples/demo-raw.html`](../examples/demo-raw.html)). Nessun logo o immagine di terze parti incluso.*</sub>

## Avvio rapido

```bash
git clone https://github.com/IcarusYe12138/html-ppt-editor.git
cd html-ppt-editor
npm install

node scripts/attach-shell.mjs --in your-deck.html --out your-deck-editable.html
node scripts/attach-shell.mjs --in your-deck.html --out your-deck-readonly.html --readonly
node scripts/export/serve-pdf-export.mjs --html your-deck-editable.html --port 5218 --http
node scripts/export/export-pdf-cli.mjs --html your-deck-editable.html --pages "1-5, 8-" --out deck.pdf
```

Consulta [contract.md](contract.md) e [../SKILL.md](../SKILL.md). Verifica: `npm run build:locales && npm test`.

## Licenza

Vedi [../LICENSE](../LICENSE) e [../NOTICE.md](../NOTICE.md).
