

import { readFileSync, writeFileSync, readdirSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const projectRoot = join(__dirname, "..");

function normalize(text) {
  return text
    .toLowerCase()
    .replace(/[.,;:!?'"'()\-]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function getFingerprint(question) {
  const answerTexts = question.answers.map((a) => normalize(a.text));
  const allEmpty = answerTexts.every((t) => t === "");

  if (!allEmpty) {
    return answerTexts.join("|");
  }

  if (question.transcript && question.transcript.trim()) {
    return normalize(question.transcript);
  }
  return `AUDIO_ONLY_Q${question.questionNumber}`;
}

function jaccardSimilarity(fp1, fp2) {

  if (fp1.startsWith("AUDIO_ONLY_") || fp2.startsWith("AUDIO_ONLY_")) {
    return fp1 === fp2 ? 1 : 0;
  }
  const words1 = new Set(fp1.split(/[\s|]+/).filter(Boolean));
  const words2 = new Set(fp2.split(/[\s|]+/).filter(Boolean));
  let intersection = 0;
  words1.forEach((w) => { if (words2.has(w)) intersection++; });
  const union = words1.size + words2.size - intersection;
  return union === 0 ? 1 : intersection / union;
}

const SIMILARITY_THRESHOLD = 0.85;

class UnionFind {
  constructor() { this.parent = new Map(); }
  find(x) {
    if (!this.parent.has(x)) this.parent.set(x, x);
    if (this.parent.get(x) !== x) this.parent.set(x, this.find(this.parent.get(x)));
    return this.parent.get(x);
  }
  union(x, y) { this.parent.set(this.find(x), this.find(y)); }
}

function buildMergedOccurrences(fingerprintMap) {
  const fps = [...fingerprintMap.keys()];
  const uf = new UnionFind();

  for (let i = 0; i < fps.length; i++) {
    for (let j = i + 1; j < fps.length; j++) {
      if (jaccardSimilarity(fps[i], fps[j]) >= SIMILARITY_THRESHOLD) {
        uf.union(fps[i], fps[j]);
      }
    }
  }

  const mergedGroups = new Map();
  for (const [fp, occurrences] of fingerprintMap) {
    const root = uf.find(fp);
    if (!mergedGroups.has(root)) mergedGroups.set(root, []);
    mergedGroups.get(root).push(...occurrences);
  }

  const mergedOccurrences = new Map();
  for (const fp of fps) {
    mergedOccurrences.set(fp, mergedGroups.get(uf.find(fp)));
  }
  return mergedOccurrences;
}

function annotateFolder(folderPath) {
  const files = readdirSync(folderPath)
    .filter((f) => f.endsWith(".json"))
    .sort();

  const tests = files.map((file) => ({
    file,
    path: join(folderPath, file),
    data: JSON.parse(readFileSync(join(folderPath, file), "utf-8")),
  }));

  const fingerprintMap = new Map();
  tests.forEach((test, fileIndex) => {
    test.data.questions.forEach((question, questionIndex) => {
      const fp = getFingerprint(question);
      if (!fingerprintMap.has(fp)) fingerprintMap.set(fp, []);
      fingerprintMap.get(fp).push({ fileIndex, questionIndex });
    });
  });

  const mergedOccurrences = buildMergedOccurrences(fingerprintMap);

  let totalUpdated = 0;

  const byTest = {};

  tests.forEach((test) => {
    let fileModified = false;
    let uniqueCount = 0;

    test.data.questions.forEach((question) => {
      const fp = getFingerprint(question);
      const occurrences = mergedOccurrences.get(fp) ?? [];

      const repeatedCount = Math.max(0, occurrences.length - 1);
      if (repeatedCount === 0) uniqueCount++;

      if (question.repeatedCount !== repeatedCount) {
        question.repeatedCount = repeatedCount;
        fileModified = true;
      }
    });

    if (fileModified) {
      writeFileSync(test.path, JSON.stringify(test.data, null, 2), "utf-8");
      console.log(`  ✓ ${test.file}`);
      totalUpdated++;
    }

    byTest[test.data.testNumber] = {
      total: test.data.questions.length,
      unique: uniqueCount,
    };
  });

  const totalQuestions = tests.reduce((sum, t) => sum + t.data.questions.length, 0);
  const uniqueQuestions = Object.values(byTest).reduce((sum, s) => sum + s.unique, 0);

  return { total: tests.length, updated: totalUpdated, byTest, totalQuestions, uniqueQuestions };
}

console.log("Annotating oral tests…");
const oral = annotateFolder(join(projectRoot, "public", "quiz_data"));
console.log(`  ${oral.updated}/${oral.total} files updated\n`);

console.log("Annotating écrite tests…");
const ecrite = annotateFolder(join(projectRoot, "public", "quiz_data_ecrite"));
console.log(`  ${ecrite.updated}/${ecrite.total} files updated\n`);

const stats = {
  oral: {
    totalQuestions: oral.totalQuestions,
    uniqueQuestions: oral.uniqueQuestions,
    byTest: oral.byTest,
  },
  ecrite: {
    totalQuestions: ecrite.totalQuestions,
    uniqueQuestions: ecrite.uniqueQuestions,
    byTest: ecrite.byTest,
  },
};
writeFileSync(
  join(projectRoot, "public", "quiz-stats.json"),
  JSON.stringify(stats, null, 2),
  "utf-8",
);
console.log("Written public/quiz-stats.json");
console.log("Done. All questions annotated with `repeatedCount`.");
