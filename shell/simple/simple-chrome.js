import { initDeckHud } from './deck-hud.js';
import {
  initDeckPdfExport,
  preparePdfExport,
  cleanupPdfExport,
  isDeckExportBlocked,
} from './deck-pdf-export.js';

export function mountSimpleChrome({
  slides,
  stage = null,
  getIndex,
  goTo,
  getMode,
  setMode,
  modeLabels,
  getLowPower,
  setLowPower,
  onEdit,
  onLanguage,
  language = undefined,
  exportPdf = false,
  exportTitle = document.title || 'Deck PDF',
  exportEndpoint = '/api/export/pdf',
  getHtml = null,
  beforePrepare = null,
} = {}) {
  const hud = initDeckHud({
    slides,
    stage,
    getIndex,
    goTo,
    getMode,
    setMode,
    modeLabels,
    getLowPower,
    setLowPower,
    onEdit,
    onLanguage,
    language,
  });

  const pdf = exportPdf
    ? initDeckPdfExport({
      slides,
      getIndex,
      beforePrepare,
      title: exportTitle,
      endpoint: exportEndpoint,
      getHtml,
    })
    : null;

  return { hud, pdf };
}

export {
  initDeckHud,
  initDeckPdfExport,
  preparePdfExport,
  cleanupPdfExport,
  isDeckExportBlocked,
};
