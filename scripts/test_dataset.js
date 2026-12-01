import fs from "fs";
import path from "path";
import assert from "assert";
import {
  BOOKMARKS_STORAGE_KEY,
  BOOKMARK_META_STORAGE_KEY,
  parseBookmarkIds,
  readBookmarkMetaMap,
  extractVerseMeta,
  updateVerseMeta,
  pushTrailStep,
  getActiveGuidedStep,
  resolveEnRefVerseId,
  searchEnRefIds
} from "../src/studyHelpers.js";

const DATA_DIR = path.resolve("public/data");

console.log("🔍 Running Book of Mormon Cross-References Data Integrity Test...");

// 1. Check Books
const booksPath = path.join(DATA_DIR, "books.json");
assert.ok(fs.existsSync(booksPath), "books.json must exist in public/data");
const books = JSON.parse(fs.readFileSync(booksPath, "utf-8"));
assert.strictEqual(books.length, 15, "There must be exactly 15 books");

let totalBookVerses = 0;
let prevEndVerse = 0;
books.forEach((b, idx) => {
  assert.ok(b.id, `Book #${idx} must have an id`);
  assert.ok(b.name, `Book #${idx} must have a name`);
  assert.ok(b.chaptersCount > 0, `Book ${b.name} must have chapters > 0`);
  assert.ok(b.versesCount > 0, `Book ${b.name} must have verses > 0`);
  assert.strictEqual(b.startVerseId, prevEndVerse + 1, `Book ${b.name} startVerseId must follow previous book end`);
  assert.strictEqual(b.endVerseId, b.startVerseId + b.versesCount - 1, `Book ${b.name} endVerseId must match verse count`);
  totalBookVerses += b.versesCount;
  prevEndVerse = b.endVerseId;
});
assert.strictEqual(totalBookVerses, 6604, "Total verses in books.json must equal 6,604");
console.log(`✓ books.json: 15 books, ${totalBookVerses} total verses validated`);

// 2. Check Verses
const versesPath = path.join(DATA_DIR, "verses_en.json");
assert.ok(fs.existsSync(versesPath), "verses_en.json must exist");
const verses = JSON.parse(fs.readFileSync(versesPath, "utf-8"));
assert.strictEqual(verses.length, 6604, "verses_en.json must contain exactly 6,604 verses");

verses.forEach((v, idx) => {
  const expectedId = idx + 1;
  assert.strictEqual(v.id, expectedId, `Verse at index ${idx} must have id ${expectedId}`);
  assert.ok(v.ref, `Verse #${expectedId} must have a ref`);
  assert.ok(v.book, `Verse #${expectedId} must have a book`);
  assert.ok(typeof v.ch === "number" && v.ch >= 1, `Verse #${expectedId} must have ch >= 1`);
  assert.ok(typeof v.v === "number" && v.v >= 1, `Verse #${expectedId} must have v >= 1`);
  assert.ok(v.text && v.text.length > 0, `Verse #${expectedId} must have non-empty text`);
});
console.log(`✓ verses_en.json: 6,604 verses sequentially validated`);

// 2b. Check Portuguese Verses
const versesPtPath = path.join(DATA_DIR, "verses_pt.json");
assert.ok(fs.existsSync(versesPtPath), "verses_pt.json must exist");
const versesPt = JSON.parse(fs.readFileSync(versesPtPath, "utf-8"));
assert.strictEqual(versesPt.length, 6604, "verses_pt.json must contain exactly 6,604 verses");

versesPt.forEach((v, idx) => {
  const expectedId = idx + 1;
  assert.strictEqual(v.id, expectedId, `Verse PT at index ${idx} must have id ${expectedId}`);
  assert.ok(v.ref, `Verse PT #${expectedId} must have a ref`);
  assert.ok(v.book, `Verse PT #${expectedId} must have a book`);
  assert.ok(typeof v.ch === "number" && v.ch >= 1, `Verse PT #${expectedId} must have ch >= 1`);
  assert.ok(typeof v.v === "number" && v.v >= 1, `Verse PT #${expectedId} must have v >= 1`);
  assert.ok(v.text && v.text.length > 0, `Verse PT #${expectedId} must have non-empty text`);
});
console.log(`✓ verses_pt.json: 6,604 verses sequentially validated`);

// 3. Check Internal Cross-References
const crossPath = path.join(DATA_DIR, "cross_references.json");
assert.ok(fs.existsSync(crossPath), "cross_references.json must exist");
const crossRefs = JSON.parse(fs.readFileSync(crossPath, "utf-8"));
assert.ok(crossRefs.length > 0, "cross_references.json must contain links");

crossRefs.forEach((l, idx) => {
  assert.ok(l.source >= 1 && l.source <= 6604, `Internal link #${idx} source ${l.source} out of bounds`);
  assert.ok(l.target >= 1 && l.target <= 6604, `Internal link #${idx} target ${l.target} out of bounds`);
  if (l.note) {
    assert.ok(l.notePt && l.notePt.length > 0, `Internal link #${idx} must have non-empty notePt`);
  }
});
console.log(`✓ cross_references.json: ${crossRefs.length} internal links validated (all within 1..6604, all notes localized)`);

// 4. Check External Biblical References
const extPath = path.join(DATA_DIR, "external_references.json");
assert.ok(fs.existsSync(extPath), "external_references.json must exist");
const extRefs = JSON.parse(fs.readFileSync(extPath, "utf-8"));
assert.ok(extRefs.length > 0, "external_references.json must contain links");

extRefs.forEach((l, idx) => {
  assert.ok(l.source >= 1 && l.source <= 6604, `External link #${idx} source ${l.source} out of bounds`);
  assert.ok(l.externalRef && l.externalRef.length > 0, `External link #${idx} must have externalRef`);
  if (l.note) {
    assert.ok(l.notePt && l.notePt.length > 0, `External link #${idx} must have non-empty notePt`);
  }
});
console.log(`✓ external_references.json: ${extRefs.length} external links validated (all notes localized)`);

// 4b. Check External Verses Corpus
const extVersesPath = path.join(DATA_DIR, "external_verses.json");
assert.ok(fs.existsSync(extVersesPath), "external_verses.json must exist");
const extVerses = JSON.parse(fs.readFileSync(extVersesPath, "utf-8"));
assert.ok(Object.keys(extVerses).length >= 700, "external_verses.json must contain at least 700 verses");
assert.ok(extVerses["Luke 22:42"].textPt.includes("cálice"), "Luke 22:42 in PT must contain 'cálice'");
assert.ok(extVerses["Luke 22:42"].textEn.includes("cup"), "Luke 22:42 in EN must contain 'cup'");
console.log(`✓ external_verses.json: ${Object.keys(extVerses).length} biblical/external verses validated (EN+PT)`);

// 5. Check Literary Structures
const structPath = path.join(DATA_DIR, "literary_structures.json");
assert.ok(fs.existsSync(structPath), "literary_structures.json must exist");
const structures = JSON.parse(fs.readFileSync(structPath, "utf-8"));
assert.ok(structures.length > 0, "literary_structures.json must contain structures");

structures.forEach((s, idx) => {
  assert.ok(s.id, `Structure #${idx} must have id`);
  assert.ok(s.type, `Structure #${idx} must have type`);
  assert.ok(Array.isArray(s.verseIds) && s.verseIds.length > 0, `Structure ${s.id} must have verseIds`);
  s.verseIds.forEach(vid => {
    assert.ok(vid >= 1 && vid <= 6604, `Structure ${s.id} verseId ${vid} out of bounds`);
  });
});
console.log(`✓ literary_structures.json: ${structures.length} structures validated`);

// 6. Check Curated Study Resources
const studyResPath = path.join(DATA_DIR, "study_resources.json");
assert.ok(fs.existsSync(studyResPath), "study_resources.json must exist");
const studyResources = JSON.parse(fs.readFileSync(studyResPath, "utf-8"));
assert.ok(studyResources.length > 0, "study_resources.json must contain entries");
const bookNames = new Set(books.map(b => b.name));
studyResources.forEach((r, idx) => {
  assert.ok(r.id && bookNames.has(r.book), `Study resource #${idx} must have valid id and book`);
  assert.ok(r.chapter >= 1 && r.verseStart >= 1 && r.verseEnd >= r.verseStart, `Study resource ${r.id} invalid chapter/verse bounds`);
  assert.ok(r.titleEn && r.titlePt && r.summaryEn && r.summaryPt, `Study resource ${r.id} missing bilingual fields`);
  assert.ok(Array.isArray(r.links) && r.links.length > 0, `Study resource ${r.id} must have links`);
  r.links.forEach(l => {
    assert.ok(l.labelEn && l.labelPt && l.urlBase && l.urlBase.startsWith("https://www.churchofjesuschrist.org/"), `Study resource ${r.id} invalid link`);
  });
});
console.log(`✓ study_resources.json: ${studyResources.length} curated study resources validated`);

// 7. Check Guided Study Trails
const trailsPath = path.join(DATA_DIR, "guided_trails.json");
assert.ok(fs.existsSync(trailsPath), "guided_trails.json must exist");
const guidedTrails = JSON.parse(fs.readFileSync(trailsPath, "utf-8"));
assert.ok(guidedTrails.length >= 4, "guided_trails.json must contain guided trails");
guidedTrails.forEach((tr, idx) => {
  assert.ok(tr.id && tr.titleEn && tr.titlePt && tr.tagEn && tr.tagPt, `Trail #${idx} missing metadata`);
  assert.ok(Array.isArray(tr.steps) && tr.steps.length >= 3, `Trail ${tr.id} must have >= 3 steps`);
  tr.steps.forEach(st => {
    assert.ok(Number.isInteger(st.verseId) && st.verseId >= 1 && st.verseId <= 6604, `Trail ${tr.id} invalid verseId ${st.verseId}`);
    assert.ok(st.noteEn && st.notePt, `Trail ${tr.id} step ${st.verseId} missing bilingual notes`);
  });
});
console.log(`✓ guided_trails.json: ${guidedTrails.length} guided study trails validated`);

// 8. Check Study Notebook Storage & Guided Trail State Transitions
const store = new Map();
let metaReads = 0;
const fakeStorage = {
  getItem: (k) => { if (k === BOOKMARK_META_STORAGE_KEY) metaReads++; return store.get(k) ?? null; },
  setItem: (k, v) => store.set(k, v)
};

store.set(BOOKMARKS_STORAGE_KEY, "[1, \"bad\", 0, 6605, 1768]");
assert.deepStrictEqual(parseBookmarkIds(fakeStorage), [1, 1768], "Must filter invalid bookmark verseIds");
store.set(BOOKMARK_META_STORAGE_KEY, "{corrupt json");
assert.deepStrictEqual(readBookmarkMetaMap(fakeStorage), {}, "Must recover cleanly from corrupt meta JSON");

metaReads = 0;
const updatedMap = updateVerseMeta(1768, { folder: "talk", note: "Put off natural man" }, fakeStorage);
assert.strictEqual(metaReads, 1, "updateVerseMeta must read storage only once per edit");
assert.deepStrictEqual(extractVerseMeta(1768, updatedMap), { folder: "talk", note: "Put off natural man" });

const sampleTrail = guidedTrails[0];
const startedSteps = sampleTrail.steps.map(s => ({ verseId: s.verseId }));
assert.ok(getActiveGuidedStep(sampleTrail, startedSteps, 0)?.stepIdx === 0, "Should resolve step 0 on active guided trail");
assert.strictEqual(getActiveGuidedStep(sampleTrail, [{ verseId: sampleTrail.steps[0].verseId }], 0), null, "Must hide banner after trail is cleared to 1 item");

const leftTrail = pushTrailStep({ studyTrail: startedSteps, trailIndex: 0, activeGuidedTrail: sampleTrail }, sampleTrail.steps[3].verseId);
assert.strictEqual(leftTrail.activeGuidedTrail, null, "Jumping via search/link must clear activeGuidedTrail");
assert.strictEqual(getActiveGuidedStep(leftTrail.activeGuidedTrail, leftTrail.studyTrail, leftTrail.trailIndex), null, "Jumping onto another step's verse must not show a dead Next Step banner");

// 9. Check English reference parser (works without verses_en.json loaded)
for (const sampleRef of ["Helaman 14:2", "1 Nephi 8:19", "Words of Mormon 1:5", "Mosiah 27:24", "3 Nephi 11:8", "Moroni 10:3"]) {
  const expected = verses.find(v => v.ref === sampleRef)?.id;
  assert.strictEqual(resolveEnRefVerseId(sampleRef, books), expected, `resolveEnRefVerseId failed for ${sampleRef}`);
}
assert.strictEqual(resolveEnRefVerseId("1 Nephi 99:99", books), null, "Out-of-range verse must return null");
assert.strictEqual(searchEnRefIds("1 Nephi 3:7", books)[0]?.id, 51, "searchEnRefIds must resolve exact EN ref");
assert.ok(searchEnRefIds("Mosiah 3", books).length === 10, "searchEnRefIds must resolve chapter prefixes");
console.log("✓ studyHelpers.js: Notebook, trail, and EN ref parser transitions validated");

console.log("\n✅ All data integrity checks PASSED successfully!");
