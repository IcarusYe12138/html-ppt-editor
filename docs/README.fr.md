<div align="center">

# HTML PPT Editor

**Ajoutez une barre HUD de prévisualisation Material 3 Expressive, un éditeur visuel dans le navigateur, une interface en 15 langues avec RTL arabe et un export PDF vectoriel à _n'importe quelle_ présentation HTML.**

![Material 3 Expressive](https://img.shields.io/badge/UI-Material%203%20Expressive-6750A4?style=flat-square)
![15 Locales + RTL](https://img.shields.io/badge/i18n-15%20Locales%20%2B%20Arabic%20RTL-0061A4?style=flat-square)
![Single-HTML Offline](https://img.shields.io/badge/Artifact-Single%20Offline%20HTML-1E6F50?style=flat-square)
![Vector PDF](https://img.shields.io/badge/Export-Vector%20PDF-B45309?style=flat-square)
![Release](https://img.shields.io/badge/Release-v1.0.0-111827?style=flat-square)

[English](../README.md) · [简体中文](README.zh-CN.md) · [繁體中文（中國台灣）](README.zh-TW.md) · [繁體中文（中國香港・澳門）](README.zh-HK.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Español](README.es.md) · **Français** · [Deutsch](README.de.md) · [Português (Brasil)](README.pt-BR.md) · [Русский](README.ru.md) · [Italiano](README.it.md) · [العربية](README.ar.md)

<br>

<img src="showcase/01-editor-dark.png" alt="HTML PPT Editor — Éditeur sombre Material 3 Expressive" width="100%">

<sub>Atelier visuel Material 3 Expressive monté sur une présentation de démonstration. Vignettes, canevas 16:9, inspecteur de design et barre flottante restent entièrement découplés du contenu.</sub>

</div>

---

## Points forts

- **Montage universel en une commande**&#160;: `scripts/attach-shell.mjs` encapsule toute présentation HTML autonome dans un unique fichier `.html` hors ligne, sans jamais modifier la source.
- **Interface Material 3 Expressive stable**&#160;: thèmes OKLCH clair/sombre (`06:00–18:30` clair automatique + bouton en un clic), sélecteurs verrouillés au pixel et pilules arrondies stables au clic.
- **Arrière-plan adaptatif Tier A sans bandes noires**&#160;: prolonge couleurs, dégradés, SVG décoratifs et séparations bicolores sur écrans `16:10`, `4:3` et ultra-larges.
- **Édition directe et sauvegarde propre**&#160;: glisser-déposer, magnétisme, édition de texte, palettes/polices/icônes, lecture d'animation sur place et historique gzip (12 révisions max.).
- **15 langues + RTL arabe complet**&#160;: seule l'interface est traduite&#160;; les diapositives `.slide` restent intactes et isolées en `dir="ltr"`.
- **Double forme et PDF vectoriel**&#160;: version interactive sur bureau (≥900&#160;px), repli vertical statique sans JS sur mobile, et export PDF `Toutes / Page courante / Personnalisé`.

## Aperçu visuel

<table>
  <tr>
    <td width="50%" align="center"><img src="showcase/02-editor-light.png" alt="Éditeur thème clair" width="100%"><br><sub><b>Thème clair &amp; inspecteur</b></sub></td>
    <td width="50%" align="center"><img src="showcase/03-browse-hud-adaptive.png" alt="HUD et fond adaptatif" width="100%"><br><sub><b>HUD de lecture &amp; plein écran adaptatif</b></sub></td>
  </tr>
  <tr>
    <td width="50%" align="center"><img src="showcase/04-overview-grid.png" alt="Grille d'aperçu" width="100%"><br><sub><b>Grille d'aperçu (<code>O</code>)</b></sub></td>
    <td width="50%" align="center"><img src="showcase/05-locale-picker.png" alt="Sélecteur 15 langues" width="100%"><br><sub><b>Sélecteur 15 langues (<code>🌐</code>)</b></sub></td>
  </tr>
  <tr>
    <td width="50%" align="center"><img src="showcase/06-arabic-rtl.png" alt="Miroir RTL arabe" width="100%"><br><sub><b>Miroir RTL arabe complet</b></sub></td>
    <td width="50%" align="center"><img src="showcase/07-pdf-and-mobile.png" alt="PDF vectoriel et vue mobile" width="100%"><br><sub><b>PDF vectoriel &amp; vue mobile statique</b></sub></td>
  </tr>
</table>

<sub>*Toutes les captures proviennent de la démo intégrée 100&#160;% originale&#160;: [`examples/html-ppt-editor-demo.html`](../examples/html-ppt-editor-demo.html) (source&#160;: [`examples/demo-raw.html`](../examples/demo-raw.html)). Aucun logo ni image externe inclus.*</sub>

## Démarrage rapide

```bash
git clone https://github.com/IcarusYe12138/html-ppt-editor.git
cd html-ppt-editor
npm install

node scripts/attach-shell.mjs --in your-deck.html --out your-deck-editable.html
node scripts/attach-shell.mjs --in your-deck.html --out your-deck-readonly.html --readonly
node scripts/export/serve-pdf-export.mjs --html your-deck-editable.html --port 5218 --http
node scripts/export/export-pdf-cli.mjs --html your-deck-editable.html --pages "1-5, 8-" --out deck.pdf
```

Voir [contract.md](contract.md) et [../SKILL.md](../SKILL.md). Vérification&#160;: `npm run build:locales && npm test`.

## Licence

Voir [../LICENSE](../LICENSE) et [../NOTICE.md](../NOTICE.md).
