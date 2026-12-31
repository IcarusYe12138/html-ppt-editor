<div align="center">

# HTML PPT Editor

**Добавьте HUD-панель просмотра Material 3 Expressive, визуальный редактор в браузере, интерфейс на 15 языках с поддержкой арабского RTL и векторный экспорт PDF к _любой_ HTML-презентации.**

![Material 3 Expressive](https://img.shields.io/badge/UI-Material%203%20Expressive-6750A4?style=flat-square)
![15 Locales + RTL](https://img.shields.io/badge/i18n-15%20Locales%20%2B%20Arabic%20RTL-0061A4?style=flat-square)
![Single-HTML Offline](https://img.shields.io/badge/Artifact-Single%20Offline%20HTML-1E6F50?style=flat-square)
![Vector PDF](https://img.shields.io/badge/Export-Vector%20PDF-B45309?style=flat-square)
![Release](https://img.shields.io/badge/Release-v1.0.0-111827?style=flat-square)

[English](../README.md) · [简体中文](README.zh-CN.md) · [繁體中文（中國台灣）](README.zh-TW.md) · [繁體中文（中國香港・澳門）](README.zh-HK.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Español](README.es.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Português (Brasil)](README.pt-BR.md) · **Русский** · [Italiano](README.it.md) · [العربية](README.ar.md)

<br>

<img src="showcase/01-editor-dark.png" alt="HTML PPT Editor — Тёмный редактор Material 3 Expressive" width="100%">

<sub>Визуальный редактор Material 3 Expressive, подключённый к демонстрационной презентации. Миниатюры, холст 16:9, инспектор дизайна и плавающая панель инструментов отделены от содержимого слайдов.</sub>

</div>

---

## Зачем нужен `html-ppt-editor`?

- **Универсальное подключение одной командой**: `scripts/attach-shell.mjs` оборачивает любую автономную HTML-презентацию в один офлайн-файл `.html`, не изменяя исходник.
- **Стабильный интерфейс Material 3 Expressive**: светлая и тёмная темы OKLCH (автоматически светлая `06:00–18:30` + переключение одним кликом), точная фиксация переключателей и скруглённых кнопок при нажатии.
- **Адаптивный фон Tier A без чёрных полос**: бесшовно расширяет сплошные цвета, градиенты, декоративные SVG и двухцветные макеты на экранах `16:10`, `4:3` и ultrawide.
- **Прямое редактирование и чистое сохранение**: перетаскивание, выравнивание, привязка, правка текста, семантическая смена палитр/шрифтов/иконок, проигрывание анимаций на месте и история версий gzip (до 12 ревизий).
- **15 языков + полный арабский RTL**: переводится только интерфейс управления; содержимое `.slide` не изменяется и остаётся в `dir="ltr"`.
- **Двойная форма доставки и векторный PDF**: интерактивный режим для ПК (≥900 px), статичная вертикальная прокрутка без JS для смартфонов и экспорт векторного PDF (`Все / Текущая / Диапазон`).

## Скриншоты

<table>
  <tr>
    <td width="50%" align="center"><img src="showcase/02-editor-light.png" alt="Светлая тема редактора" width="100%"><br><sub><b>Светлая тема и инспектор элементов</b></sub></td>
    <td width="50%" align="center"><img src="showcase/03-browse-hud-adaptive.png" alt="HUD просмотра и адаптивный фон" width="100%"><br><sub><b>HUD просмотра и адаптивный фон</b></sub></td>
  </tr>
  <tr>
    <td width="50%" align="center"><img src="showcase/04-overview-grid.png" alt="Сетка обзора слайдов" width="100%"><br><sub><b>Сетка обзора (<code>O</code>)</b></sub></td>
    <td width="50%" align="center"><img src="showcase/05-locale-picker.png" alt="Выбор из 15 языков" width="100%"><br><sub><b>Выбор из 15 языков (<code>🌐</code>)</b></sub></td>
  </tr>
  <tr>
    <td width="50%" align="center"><img src="showcase/06-arabic-rtl.png" alt="Зеркалирование арабского RTL" width="100%"><br><sub><b>Полное зеркалирование арабского RTL</b></sub></td>
    <td width="50%" align="center"><img src="showcase/07-pdf-and-mobile.png" alt="Векторный PDF и мобильный режим" width="100%"><br><sub><b>Векторный PDF и статичный мобильный режим</b></sub></td>
  </tr>
</table>

<sub>*Все скриншоты сняты напрямую со встроенной полностью оригинальной демо-презентации: [`examples/html-ppt-editor-demo.html`](../examples/html-ppt-editor-demo.html) (исходник: [`examples/demo-raw.html`](../examples/demo-raw.html)). Сторонние логотипы и изображения отсутствуют.*</sub>

## Быстрый старт

```bash
git clone https://github.com/IcarusYe12138/html-ppt-editor.git
cd html-ppt-editor
npm install

node scripts/attach-shell.mjs --in your-deck.html --out your-deck-editable.html
node scripts/attach-shell.mjs --in your-deck.html --out your-deck-readonly.html --readonly
node scripts/export/serve-pdf-export.mjs --html your-deck-editable.html --port 5218 --http
node scripts/export/export-pdf-cli.mjs --html your-deck-editable.html --pages "1-5, 8-" --out deck.pdf
```

См. [contract.md](contract.md) и [../SKILL.md](../SKILL.md). Проверка: `npm run build:locales && npm test`.

## Лицензия

См. [../LICENSE](../LICENSE) и [../NOTICE.md](../NOTICE.md).
