<div dir="rtl">

<div align="center">

# HTML PPT Editor

**أضف شريط تحكم HUD بنمط Material 3 Expressive، ومحررًا مرئيًا داخل المتصفح، وواجهة بـ 15 لغة مع دعم كامل لاتجاه RTL العربي، ومصدّر PDF متجهي إلى _أي_ عرض HTML.**

![Material 3 Expressive](https://img.shields.io/badge/UI-Material%203%20Expressive-6750A4?style=flat-square)
![15 Locales + RTL](https://img.shields.io/badge/i18n-15%20Locales%20%2B%20Arabic%20RTL-0061A4?style=flat-square)
![Single-HTML Offline](https://img.shields.io/badge/Artifact-Single%20Offline%20HTML-1E6F50?style=flat-square)
![Vector PDF](https://img.shields.io/badge/Export-Vector%20PDF-B45309?style=flat-square)
![Release](https://img.shields.io/badge/Release-v1.0.0-111827?style=flat-square)

[English](../README.md) · [简体中文](README.zh-CN.md) · [繁體中文（中國台灣）](README.zh-TW.md) · [繁體中文（中國香港・澳門）](README.zh-HK.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Español](README.es.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Português (Brasil)](README.pt-BR.md) · [Русский](README.ru.md) · [Italiano](README.it.md) · **العربية**

<br>

<img src="showcase/01-editor-dark.png" alt="HTML PPT Editor — المحرر الداكن بنمط Material 3 Expressive" width="100%">

<sub>محرر مرئي بنمط Material 3 Expressive مثبت على عرض تقديمي تجريبي. تبقى المصغرات ولوحة العرض 16:9 ومفتش التصميم وشريط الأدوات العائم منفصلة تمامًا عن محتوى الشرائح.</sub>

</div>

---

## لماذا `html-ppt-editor`؟

- **ربط شامل بأمر واحد**: يقوم `scripts/attach-shell.mjs` بتغليف أي عرض HTML مستقل في ملف `.html` واحد يعمل دون اتصال دون المساس بالملف الأصلي.
- **واجهة Material 3 Expressive مستقرة**: سمات OKLCH فاتحة/داكنة (فاتحة تلقائيًا من `06:00–18:30` + تبديل بنقرة واحدة)، ومفاتيح وضع ثابتة بالبكسل، وأزرار دائرية لا تتحول إلى مربعات عند النقر.
- **خلفية متكيفة Tier A دون أشرطة سوداء**: تمدد الألوان الصلبة والتدرجات ورسومات SVG الزخرفية والتقسيمات ثنائية اللون على شاشات `16:10` و`4:3` والشاشات العريضة.
- **تحرير مباشر وحفظ نظيف**: سحب ومحاذاة وتعديل النصوص وتبديل لوحات الألوان والخطوط والأيقونات دلاليًا، وتشغيل الحركات في موضعها، وحفظ سجل إصدارات gzip (حتى 12 نسخة).
- **15 لغة + عكس RTL عربي كامل**: تُترجم واجهة التشغيل فقط بينما يبقى محتوى الشرائح `.slide` دون أي تعديل ومعزولًا باتجاه `dir="ltr"`.
- **تسليم مزدوج وPDF متجهي**: تجربة تفاعلية على سطح المكتب (≥900 بكسل)، وعرض تمرير عمودي ثابت دون JS على الجوال، وتصدير PDF متجهي بنطاق `الكل / الصفحة الحالية / مخصص`.

## معرض الواجهة

<table>
  <tr>
    <td width="50%" align="center"><img src="showcase/02-editor-light.png" alt="الوضع الفاتح ومفتش العناصر" width="100%"><br><sub><b>الوضع الفاتح ومفتش العناصر</b></sub></td>
    <td width="50%" align="center"><img src="showcase/03-browse-hud-adaptive.png" alt="شريط القراءة والخلفية المتكيفة" width="100%"><br><sub><b>شريط القراءة والخلفية المتكيفة</b></sub></td>
  </tr>
  <tr>
    <td width="50%" align="center"><img src="showcase/04-overview-grid.png" alt="شبكة النظرة العامة" width="100%"><br><sub><b>شبكة النظرة العامة (<code>O</code>)</b></sub></td>
    <td width="50%" align="center"><img src="showcase/05-locale-picker.png" alt="منتقي 15 لغة قابل للبحث" width="100%"><br><sub><b>منتقي 15 لغة (<code>🌐</code>)</b></sub></td>
  </tr>
  <tr>
    <td width="50%" align="center"><img src="showcase/06-arabic-rtl.png" alt="عكس الواجهة العربية RTL" width="100%"><br><sub><b>عكس RTL العربي الكامل</b></sub></td>
    <td width="50%" align="center"><img src="showcase/07-pdf-and-mobile.png" alt="تصدير PDF والنسخة الثابتة للجوال" width="100%"><br><sub><b>PDF متجهي وعرض الجوال الثابت</b></sub></td>
  </tr>
</table>

<sub>*جميع اللقطات ملتقطة مباشرةً من العرض التجريبي الأصلي 100% المرفق في المستودع: [`examples/html-ppt-editor-demo.html`](../examples/html-ppt-editor-demo.html) (المصدر: [`examples/demo-raw.html`](../examples/demo-raw.html)). دون أي شعارات أو صور خارجية.*</sub>

## البدء السريع

<div dir="ltr">

```bash
git clone https://github.com/IcarusYe12138/html-ppt-editor.git
cd html-ppt-editor
npm install

node scripts/attach-shell.mjs --in your-deck.html --out your-deck-editable.html
node scripts/attach-shell.mjs --in your-deck.html --out your-deck-readonly.html --readonly
node scripts/export/serve-pdf-export.mjs --html your-deck-editable.html --port 5218 --http
node scripts/export/export-pdf-cli.mjs --html your-deck-editable.html --pages "1-5, 8-" --out deck.pdf
```

</div>

راجع [contract.md](contract.md) و[../SKILL.md](../SKILL.md). للتحقق: <span dir="ltr">`npm run build:locales && npm test`</span>.

## الترخيص

راجع [../LICENSE](../LICENSE) و[../NOTICE.md](../NOTICE.md).

</div>
