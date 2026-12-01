export const BOOKMARKS_STORAGE_KEY = "app_bookmarks";
export const BOOKMARK_META_STORAGE_KEY = "app_bookmark_meta_v1";
export const STUDY_TRAIL_STORAGE_KEY = "bom_study_trail_v1";
export const MAX_STUDY_TRAIL = 20;

export function parseBookmarkIds(storage = typeof localStorage !== "undefined" ? localStorage : null) {
  if (!storage) return [];
  try {
    const arr = JSON.parse(storage.getItem(BOOKMARKS_STORAGE_KEY) || "[]");
    return Array.isArray(arr) ? arr.filter(id => Number.isInteger(id) && id >= 1 && id <= 6604) : [];
  } catch {
    return [];
  }
}

export function readBookmarkMetaMap(storage = typeof localStorage !== "undefined" ? localStorage : null) {
  if (!storage) return {};
  try {
    const parsed = JSON.parse(storage.getItem(BOOKMARK_META_STORAGE_KEY) || "{}");
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

export function extractVerseMeta(verseId, map) {
  const entry = map?.[String(verseId)];
  return {
    folder: entry?.folder || "general",
    note: typeof entry?.note === "string" ? entry.note : ""
  };
}

export function updateVerseMeta(verseId, patch, storage = typeof localStorage !== "undefined" ? localStorage : null) {
  const map = readBookmarkMetaMap(storage);
  map[String(verseId)] = { ...extractVerseMeta(verseId, map), ...patch };
  if (storage) {
    try {
      storage.setItem(BOOKMARK_META_STORAGE_KEY, JSON.stringify(map));
    } catch {}
  }
  return map;
}

export function pushTrailStep(state, verseId, maxLen = MAX_STUDY_TRAIL) {
  if (state.trailIndex >= 0 && state.studyTrail[state.trailIndex]?.verseId === verseId) {
    return state;
  }
  const sliced = state.studyTrail.slice(0, state.trailIndex + 1);
  sliced.push({ verseId });
  if (sliced.length > maxLen) sliced.shift();
  return {
    studyTrail: sliced,
    trailIndex: sliced.length - 1,
    activeGuidedTrail: null
  };
}

export function getActiveGuidedStep(activeGuidedTrail, studyTrail, trailIndex) {
  if (!activeGuidedTrail || studyTrail.length < 2) return null;
  const curVerseId = studyTrail[trailIndex]?.verseId;
  const stepIdx = activeGuidedTrail.steps.findIndex(s => s.verseId === curVerseId);
  if (stepIdx === -1) return null;
  return { stepIdx, step: activeGuidedTrail.steps[stepIdx] };
}

export function resolveEnRefVerseId(enRef, books) {
  if (!enRef || !Array.isArray(books)) return null;
  const trimmed = enRef.trim();
  const idx = trimmed.lastIndexOf(" ");
  if (idx === -1) return null;
  const bookKey = trimmed.slice(0, idx).toLowerCase();
  const numPart = trimmed.slice(idx + 1);
  if (!/^\d+:\d+$/.test(numPart)) return null;
  const [ch, vs] = numPart.split(":").map(Number);
  const book = books.find(b => b.name.toLowerCase() === bookKey || b.shortName.toLowerCase().replace(".", "") === bookKey);
  const chObj = book?.chaptersList?.find(c => c.chapter === ch);
  if (!chObj || vs < 1 || vs > chObj.versesCount) return null;
  return chObj.startVerseId + vs - 1;
}

export function searchEnRefIds(query, books, limit = 10) {
  const q = (query || "").trim().toLowerCase().replace(/\./g, "");
  if (!q || !Array.isArray(books)) return [];
  const exactId = resolveEnRefVerseId(q, books);
  if (exactId) return [{ id: exactId, score: 95 }];

  const m = q.match(/^([1-4]?\s*[a-z\s]+?)(?:\s+(\d+)(?::(\d*))?)?$/);
  if (!m) return [];
  const bookQ = m[1].trim();
  const chNum = m[2] ? parseInt(m[2], 10) : null;
  const book = books.find(b => b.name.toLowerCase().startsWith(bookQ) || b.shortName.toLowerCase().replace(/\./g, "").startsWith(bookQ));
  if (!book) return [];

  if (chNum) {
    const chObj = book.chaptersList?.find(c => c.chapter === chNum);
    if (!chObj) return [];
    const vsStr = m[3] || "";
    const out = [];
    for (let v = 1; v <= chObj.versesCount && out.length < limit; v++) {
      if (!vsStr || String(v).startsWith(vsStr)) {
        out.push({ id: chObj.startVerseId + v - 1, score: 75 });
      }
    }
    return out;
  }

  const out = [];
  for (let id = book.startVerseId; id <= book.endVerseId && out.length < limit; id++) {
    out.push({ id, score: 70 });
  }
  return out;
}
