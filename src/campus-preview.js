const STORAGE_KEY = 'senati-campus-preview-v1';

export function readCampusPreview(publishedData) {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return publishedData;
    const preview = JSON.parse(raw);
    if (!preview || !Array.isArray(preview.elements) || !Array.isArray(preview.infrastructure)) {
      sessionStorage.removeItem(STORAGE_KEY);
      return publishedData;
    }
    return preview;
  } catch (error) {
    console.warn('[SENATI] No se pudo leer la previsualización del croquis:', error);
    return publishedData;
  }
}

export function writeCampusPreview(data) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch (error) {
    console.error('[SENATI] No se pudo guardar la previsualización del croquis:', error);
    return false;
  }
}

export function clearCampusPreview() {
  try { sessionStorage.removeItem(STORAGE_KEY); } catch {}
}
