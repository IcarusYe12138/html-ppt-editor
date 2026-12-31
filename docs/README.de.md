<div align="center">

# HTML PPT Editor

**Ergänzen Sie _jede_ HTML-Präsentation um eine Material 3 Expressive Vorschau-HUD, einen visuellen Browser-Editor, eine Oberfläche in 15 Sprachen mit arabischem RTL und einen Vektor-PDF-Export.**

![Material 3 Expressive](https://img.shields.io/badge/UI-Material%203%20Expressive-6750A4?style=flat-square)
![15 Locales + RTL](https://img.shields.io/badge/i18n-15%20Locales%20%2B%20Arabic%20RTL-0061A4?style=flat-square)
![Single-HTML Offline](https://img.shields.io/badge/Artifact-Single%20Offline%20HTML-1E6F50?style=flat-square)
![Vector PDF](https://img.shields.io/badge/Export-Vector%20PDF-B45309?style=flat-square)
![Release](https://img.shields.io/badge/Release-v1.0.0-111827?style=flat-square)

[English](../README.md) · [简体中文](README.zh-CN.md) · [繁體中文（中國台灣）](README.zh-TW.md) · [繁體中文（中國香港・澳門）](README.zh-HK.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Español](README.es.md) · [Français](README.fr.md) · **Deutsch** · [Português (Brasil)](README.pt-BR.md) · [Русский](README.ru.md) · [Italiano](README.it.md) · [العربية](README.ar.md)

<br>

<img src="showcase/01-editor-dark.png" alt="HTML PPT Editor — Dunkler Material 3 Expressive Editor" width="100%">

<sub>Visueller Material 3 Expressive Editor auf einer Beispielpräsentation. Miniaturansichten, 16:9-Leinwand, Design-Inspektor und schwebende Symbolleiste bleiben sauber vom Folieninhalt getrennt.</sub>

</div>

---

## Warum `html-ppt-editor`?

- **Universelle Ein-Befehl-Einbindung**: `scripts/attach-shell.mjs` verpackt jede eigenständige HTML-Präsentation in eine einzige offlinefähige `.html`-Datei, ohne die Quelldatei zu verändern.
- **Material 3 Expressive Chrome**: OKLCH Hell-/Dunkel-Designs (automatisch hell `06:00–18:30` + Ein-Klick-Umschalter), pixelgenaue Modus-Schalter und stabile Pill-Schaltflächen ohne Klick-Artefakte.
- **Adaptiver Tier-A-Hintergrund ohne schwarze Balken**: Erweitert Vollfarben, Verläufe, dekorative SVGs und Zweifarben-Layouts nahtlos auf `16:10`, `4:3` und Ultrawide-Bildschirme.
- **Direkte Bearbeitung & sauberes Speichern**: Ziehen, Ausrichten, Einrasten, Textbearbeitung, semantischer Wechsel von Paletten/Schriften/Icons, In-Place-Animationswiedergabe und gzip-Versionsverlauf (max. 12 Stände).
- **15 Sprachen + vollständiges arabisches RTL**: Übersetzt wird ausschließlich die Bedienoberfläche; `.slide`-Inhalte bleiben unverändert und auf `dir="ltr"` isoliert.
- **Zwei Auslieferungsformen & Vektor-PDF**: Interaktive Desktop-Ansicht (≥900 px), statischer CSS-`zoom`-Scroll-Fallback für Mobilgeräte und Vektor-PDF-Export für `Alle / Aktuelle Seite / Benutzerdefiniert`.

## Visuelle Vorschau

<table>
  <tr>
    <td width="50%" align="center"><img src="showcase/02-editor-light.png" alt="Heller Editor mit aktiver Auswahl" width="100%"><br><sub><b>Helles Design &amp; Element-Inspektor</b></sub></td>
    <td width="50%" align="center"><img src="showcase/03-browse-hud-adaptive.png" alt="Lese-HUD und adaptiver Hintergrund" width="100%"><br><sub><b>Lese-HUD &amp; adaptiver Vollbildhintergrund</b></sub></td>
  </tr>
  <tr>
    <td width="50%" align="center"><img src="showcase/04-overview-grid.png" alt="Übersichtsgrid" width="100%"><br><sub><b>Übersichtsgrid (<code>O</code>)</b></sub></td>
    <td width="50%" align="center"><img src="showcase/05-locale-picker.png" alt="Durchsuchbare Sprachauswahl für 15 Sprachen" width="100%"><br><sub><b>Sprachauswahl für 15 Sprachen (<code>🌐</code>)</b></sub></td>
  </tr>
  <tr>
    <td width="50%" align="center"><img src="showcase/06-arabic-rtl.png" alt="Arabische RTL-Spiegelung" width="100%"><br><sub><b>Vollständige arabische RTL-Spiegelung</b></sub></td>
    <td width="50%" align="center"><img src="showcase/07-pdf-and-mobile.png" alt="Vektor-PDF-Export und mobile Ansicht" width="100%"><br><sub><b>Vektor-PDF &amp; statische mobile Ansicht</b></sub></td>
  </tr>
</table>

<sub>*Alle Screenshots stammen direkt aus der mitgelieferten, 100 % originalen Live-Demo: [`examples/html-ppt-editor-demo.html`](../examples/html-ppt-editor-demo.html) (Quelle: [`examples/demo-raw.html`](../examples/demo-raw.html)). Keine Drittanbieter-Logos oder Fotos enthalten.*</sub>

## Schnellstart

```bash
git clone https://github.com/IcarusYe12138/html-ppt-editor.git
cd html-ppt-editor
npm install

node scripts/attach-shell.mjs --in your-deck.html --out your-deck-editable.html
node scripts/attach-shell.mjs --in your-deck.html --out your-deck-readonly.html --readonly
node scripts/export/serve-pdf-export.mjs --html your-deck-editable.html --port 5218 --http
node scripts/export/export-pdf-cli.mjs --html your-deck-editable.html --pages "1-5, 8-" --out deck.pdf
```

Details finden Sie in [contract.md](contract.md) und [../SKILL.md](../SKILL.md). Prüfung: `npm run build:locales && npm test`.

## Lizenz

Siehe [../LICENSE](../LICENSE) und [../NOTICE.md](../NOTICE.md).
