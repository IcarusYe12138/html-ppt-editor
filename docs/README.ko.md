<div align="center">

# HTML PPT Editor

**모든 HTML 프레젠테이션에 Material 3 Expressive 미리보기 HUD, 시각적 편집기, 15개 언어 / 아랍어 RTL UI, 벡터 PDF 내보내기를 명령어 한 줄로 추가해요.**

![Material 3 Expressive](https://img.shields.io/badge/UI-Material%203%20Expressive-6750A4?style=flat-square)
![15 Locales + RTL](https://img.shields.io/badge/i18n-15%20Locales%20%2B%20Arabic%20RTL-0061A4?style=flat-square)
![Single-HTML Offline](https://img.shields.io/badge/Artifact-Single%20Offline%20HTML-1E6F50?style=flat-square)
![Vector PDF](https://img.shields.io/badge/Export-Vector%20PDF-B45309?style=flat-square)
![Release](https://img.shields.io/badge/Release-v1.0.0-111827?style=flat-square)

[English](../README.md) · [简体中文](README.zh-CN.md) · [繁體中文（中國台灣）](README.zh-TW.md) · [繁體中文（中國香港・澳門）](README.zh-HK.md) · [日本語](README.ja.md) · **한국어** · [Español](README.es.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Português (Brasil)](README.pt-BR.md) · [Русский](README.ru.md) · [Italiano](README.it.md) · [العربية](README.ar.md)

<br>

<img src="showcase/01-editor-dark.png" alt="HTML PPT Editor — 다크 Material 3 Expressive 편집기" width="100%">

<sub>예시 슬라이드에 연결된 브라우저 내 Material 3 Expressive 편집 워크벤치예요. 썸네일 레일, 16:9 캔버스, 디자인 인스펙터, 하단 줌/모션 바가 슬라이드 콘텐츠와 깔끔하게 분리돼요.</sub>

</div>

---

## 주요 기능

- **명령어 한 줄 범용 연결**: `scripts/attach-shell.mjs`가 원본을 건드리지 않고 모든 단일 HTML 슬라이드를 오프라인 단일 `.html` 파일로 감싸 줘요.
- **Material 3 Expressive UI**: OKLCH 라이트/다크 자동 전환(`06:00–18:30` 라이트 + 원클릭 전환), 활성 탭을 다시 누르면 바로 전환되는 모드 스위치, 안정적인 필 버튼.
- **Tier A 비 16:9 풀블리드 배경**: `16:10`, `4:3`, 울트라와이드 화면에서도 검은 여백 없이 배경을 자연스럽게 확장해요.
- **직접 편집 & 깔끔한 저장**: 드래그, 스냅 정렬, 텍스트 편집, 팔레트/글꼴/아이콘 교체, 제자리 모션 재생을 지원하며 저장 시 chrome DOM을 제거하고 gzip 버전 이력(최대 12개)을 내장해요.
- **15개 언어 UI + 아랍어 RTL**: 조작 UI만 번역하고 슬라이드 본문은 수정하지 않으며 `dir="ltr"`로 격리해요.
- **이중 형태 배포 & 벡터 PDF**: 데스크톱(≥900 px)은 풀 인터랙티브 모드, 모바일·제한 컨테이너는 JS 없는 CSS `zoom` 세로 스크롤 뷰로 동작해요.

## 화면 미리보기

<table>
  <tr>
    <td width="50%" align="center"><img src="showcase/02-editor-light.png" alt="라이트 모드 편집기" width="100%"><br><sub><b>라이트 테마 &amp; 요소 인스펙터</b></sub></td>
    <td width="50%" align="center"><img src="showcase/03-browse-hud-adaptive.png" alt="탐색 HUD 및 풀블리드" width="100%"><br><sub><b>탐색 HUD &amp; 풀블리드 배경</b></sub></td>
  </tr>
  <tr>
    <td width="50%" align="center"><img src="showcase/04-overview-grid.png" alt="개요 그리드" width="100%"><br><sub><b>개요 그리드(<code>O</code>)</b></sub></td>
    <td width="50%" align="center"><img src="showcase/05-locale-picker.png" alt="15개 언어 선택기" width="100%"><br><sub><b>15개 언어 검색 팝오버(<code>🌐</code>)</b></sub></td>
  </tr>
  <tr>
    <td width="50%" align="center"><img src="showcase/06-arabic-rtl.png" alt="아랍어 RTL 미러링" width="100%"><br><sub><b>아랍어 RTL 완전 미러링</b></sub></td>
    <td width="50%" align="center"><img src="showcase/07-pdf-and-mobile.png" alt="벡터 PDF 및 모바일 뷰" width="100%"><br><sub><b>벡터 PDF &amp; 모바일 정적 뷰</b></sub></td>
  </tr>
</table>

<sub>*모든 스크린샷은 저장소에 포함된 100% 오리지널 자체 데모 [`examples/html-ppt-editor-demo.html`](../examples/html-ppt-editor-demo.html) (원본: [`examples/demo-raw.html`](../examples/demo-raw.html))에서 직접 캡처했어요. 외부 로고나 사진은 포함되어 있지 않아요.*</sub>

## 빠른 시작

```bash
git clone https://github.com/IcarusYe12138/html-ppt-editor.git
cd html-ppt-editor
npm install

node scripts/attach-shell.mjs --in your-deck.html --out your-deck-editable.html
node scripts/attach-shell.mjs --in your-deck.html --out your-deck-readonly.html --readonly
node scripts/export/serve-pdf-export.mjs --html your-deck-editable.html --port 5218 --http
node scripts/export/export-pdf-cli.mjs --html your-deck-editable.html --pages "1-5, 8-" --out deck.pdf
```

자세한 연동 계약은 [contract.md](contract.md) 및 [../SKILL.md](../SKILL.md)를 참고해 주세요. 검증: `npm run build:locales && npm test`.

## 라이선스

[../LICENSE](../LICENSE)(Source-Available License with Entity Exclusion) 및 [../NOTICE.md](../NOTICE.md)를 참고해 주세요.
