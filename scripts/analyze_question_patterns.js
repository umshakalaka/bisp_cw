const fs = require("fs");
const path = require("path");

const oraleDataDir = path.join("quiz_app", "quiz_data_orale");
const rawDataPath = path.join(oraleDataDir, "all_questions_raw.json");
const allData = JSON.parse(fs.readFileSync(rawDataPath, "utf-8"));

function levenshteinDistance(str1, str2) {
  const matrix = [];
  for (let i = 0; i <= str2.length; i++) {
    matrix[i] = [i];
  }
  for (let j = 0; j <= str1.length; j++) {
    matrix[0][j] = j;
  }
  for (let i = 1; i <= str2.length; i++) {
    for (let j = 1; j <= str1.length; j++) {
      if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1,
        );
      }
    }
  }
  return matrix[str2.length][str1.length];
}

function calculateSimilarity(str1, str2) {
  const longer = str1.length > str2.length ? str1 : str2;
  const shorter = str1.length > str2.length ? str2 : str1;
  if (longer.length === 0) return 1.0;
  const editDistance = levenshteinDistance(longer, shorter);
  return (longer.length - editDistance) / longer.length;
}

function normalizeText(text) {
  return text
    .toLowerCase()
    .replace(/[^\w\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function extractTopics(text) {
  const normalized = normalizeText(text);
  const topics = [];

  const themePatterns = {
    logement: /logement|appartement|louer|loyer|maison|habiter/gi,
    travail: /travail|emploi|entreprise|collegues|salaire|professionnel/gi,
    transport: /transport|voiture|bus|metro|velo|taxi|train/gi,
    etudes: /etude|etudiant|universite|cours|ecole|formation|diplome/gi,
    sante: /sante|medecin|hopital|maladie|sport|exercice/gi,
    loisirs: /loisir|cinema|theatre|spectacle|concert|musee|vacances/gi,
    famille: /famille|enfant|parent|frere|soeur|mariage|bebe/gi,
    alimentation: /restaurant|repas|nourriture|manger|cuisine|alimentation/gi,
    technologie: /telephone|internet|ordinateur|technologie|portable/gi,
    environnement: /environnement|recyclage|pollution|nature|ecologie/gi,
    argent: /argent|prix|tarif|budget|cout|economie|acheter/gi,
    voyage: /voyage|tourisme|decouvrir|visiter|pays|etranger/gi,
    culture: /culture|tradition|langue|musique|art|livre/gi,
    societe: /societe|politique|loi|droit|citoyen|democratie/gi,
    ami: /ami|amitie|rencontrer|connaissance|social/gi,
    temps: /temps|horaire|date|heure|journee|semaine/gi,
    conseil: /conseil|aide|suggestion|recommandation|opinion/gi,
    information: /information|renseignement|question|detail|connaitre/gi,
    organisation: /organiser|organisation|planifier|preparer|evenement/gi,
    opinion: /penser|opinion|avis|accord|desaccord|affirmation/gi,
  };

  for (const [theme, pattern] of Object.entries(themePatterns)) {
    if (pattern.test(text)) {
      topics.push(theme);
    }
  }

  return topics;
}

function getMonthIndex(monthName) {
  const months = [
    "janvier",
    "fevrier",
    "mars",
    "avril",
    "mai",
    "juin",
    "juillet",
    "aout",
    "septembre",
    "octobre",
    "novembre",
    "decembre",
  ];
  return months.indexOf(monthName);
}

function getMonthDifference(month1, year1, month2, year2) {
  const idx1 = getMonthIndex(month1);
  const idx2 = getMonthIndex(month2);
  return (year2 - year1) * 12 + (idx2 - idx1);
}

console.log("🔍 Building question database...");
const questionDatabase = [];
let processedMonths = 0;
const totalMonths = allData.months.length;

for (const monthData of allData.months) {
  processedMonths++;
  process.stdout.write(
    `\r   Processing: ${processedMonths}/${totalMonths} months (${((processedMonths / totalMonths) * 100).toFixed(0)}%)`,
  );

  for (const task of ["tache2", "tache3"]) {
    for (const question of monthData.questions[task]) {
      questionDatabase.push({
        id: `${monthData.year}-${monthData.month}-${task}-P${question.partie}-S${question.sujet}`,
        month: monthData.month,
        year: monthData.year,
        task: task,
        partie: question.partie,
        sujet: question.sujet,
        fullText: question.fullText,
        highlightedText: question.highlightedText,
        topics: extractTopics(question.fullText),
        normalizedText: normalizeText(question.fullText),
      });
    }
  }
}

process.stdout.write("\r" + " ".repeat(80) + "\r");
console.log(`✅ Database built with ${questionDatabase.length} questions`);

console.log("\n🔍 Analyzing question repetitions...");
const repetitionPatterns = [];
const processedPairs = new Set();

const totalComparisons =
  (questionDatabase.length * (questionDatabase.length - 1)) / 2;
let completedComparisons = 0;
let lastProgressUpdate = 0;
const startTime = Date.now();

for (let i = 0; i < questionDatabase.length; i++) {
  const q1 = questionDatabase[i];

  for (let j = i + 1; j < questionDatabase.length; j++) {
    const q2 = questionDatabase[j];
    completedComparisons++;

    const progress = (completedComparisons / totalComparisons) * 100;
    if (progress - lastProgressUpdate >= 1) {
      const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
      const estimated = ((elapsed / progress) * 100).toFixed(1);
      const remaining = (estimated - elapsed).toFixed(1);

      process.stdout.write(
        `\r   Progress: ${progress.toFixed(1)}% | Elapsed: ${elapsed}s | ETA: ${remaining}s | Found: ${repetitionPatterns.length} patterns`,
      );
      lastProgressUpdate = progress;
    }

    if (q1.task !== q2.task) continue;

    if (q1.month === q2.month && q1.year === q2.year) continue;

    const similarity = calculateSimilarity(
      q1.normalizedText,
      q2.normalizedText,
    );

    if (similarity >= 0.65) {
      const pairKey = [q1.id, q2.id].sort().join("<->");
      if (!processedPairs.has(pairKey)) {
        processedPairs.add(pairKey);

        const monthDiff = getMonthDifference(
          q1.month,
          q1.year,
          q2.month,
          q2.year,
        );

        repetitionPatterns.push({
          question1: q1,
          question2: q2,
          similarity: similarity,
          monthDifference: Math.abs(monthDiff),
          direction: monthDiff > 0 ? "forward" : "backward",
          sharedTopics: q1.topics.filter((t) => q2.topics.includes(t)),
        });
      }
    }
  }
}

const totalTime = ((Date.now() - startTime) / 1000).toFixed(1);
process.stdout.write("\r" + " ".repeat(100) + "\r");
console.log(
  `✅ Found ${repetitionPatterns.length} repetition patterns in ${totalTime}s`,
);

console.log("\n📊 Analyzing temporal patterns...");
const temporalAnalysis = {};

for (const pattern of repetitionPatterns) {
  const diff = pattern.monthDifference;
  if (!temporalAnalysis[diff]) {
    temporalAnalysis[diff] = {
      count: 0,
      examples: [],
    };
  }
  temporalAnalysis[diff].count++;
  if (temporalAnalysis[diff].examples.length < 5) {
    temporalAnalysis[diff].examples.push({
      from: `${pattern.question1.year}-${pattern.question1.month}`,
      to: `${pattern.question2.year}-${pattern.question2.month}`,
      task: pattern.question1.task,
      similarity: pattern.similarity,
      topics: pattern.sharedTopics,
    });
  }
}

const sortedTemporalPatterns = Object.entries(temporalAnalysis)
  .sort((a, b) => b[1].count - a[1].count)
  .slice(0, 20);

console.log("\n📈 Top temporal patterns (month differences):");
for (const [monthDiff, data] of sortedTemporalPatterns) {
  console.log(`   ${monthDiff} months: ${data.count} occurrences`);
}

console.log("\n📊 Analyzing topic distribution...");
const topicDistribution = {};

for (const question of questionDatabase) {
  const key = `${question.year}-${question.month}`;
  if (!topicDistribution[key]) {
    topicDistribution[key] = {
      tache2: {},
      tache3: {},
    };
  }

  for (const topic of question.topics) {
    if (!topicDistribution[key][question.task][topic]) {
      topicDistribution[key][question.task][topic] = 0;
    }
    topicDistribution[key][question.task][topic]++;
  }
}

console.log("\n🔍 Analyzing February patterns (2023, 2024, 2025)...");
const februaryData = allData.months.filter((m) => m.month === "fevrier");

const februaryAnalysis = {
  years: [],
  commonTopics: {},
  repetitionSources: {},
};

for (const febData of februaryData) {
  const yearData = {
    year: febData.year,
    tache2Questions: febData.tache2Questions,
    tache3Questions: febData.tache3Questions,
    topics: { tache2: {}, tache3: {} },
  };

  for (const task of ["tache2", "tache3"]) {
    for (const q of febData.questions[task]) {
      const topics = extractTopics(q.fullText);
      for (const topic of topics) {
        if (!yearData.topics[task][topic]) {
          yearData.topics[task][topic] = 0;
        }
        yearData.topics[task][topic]++;

        if (!februaryAnalysis.commonTopics[topic]) {
          februaryAnalysis.commonTopics[topic] = 0;
        }
        februaryAnalysis.commonTopics[topic]++;
      }
    }
  }

  februaryAnalysis.years.push(yearData);
}

for (const pattern of repetitionPatterns) {
  const q1IsFeb =
    pattern.question1.month === "fevrier" &&
    [2023, 2024, 2025].includes(parseInt(pattern.question1.year));
  const q2IsFeb =
    pattern.question2.month === "fevrier" &&
    [2023, 2024, 2025].includes(parseInt(pattern.question2.year));

  if (q1IsFeb || q2IsFeb) {
    const febQuestion = q1IsFeb ? pattern.question1 : pattern.question2;
    const sourceQuestion = q1IsFeb ? pattern.question2 : pattern.question1;

    const key = `${febQuestion.year}-fevrier`;
    if (!februaryAnalysis.repetitionSources[key]) {
      februaryAnalysis.repetitionSources[key] = [];
    }

    februaryAnalysis.repetitionSources[key].push({
      sourceMonth: sourceQuestion.month,
      sourceYear: sourceQuestion.year,
      task: febQuestion.task,
      monthDifference: pattern.monthDifference,
      similarity: pattern.similarity,
      topics: pattern.sharedTopics,
    });
  }
}

console.log("\n📊 February historical data:");
for (const yearData of februaryAnalysis.years) {
  console.log(
    `   ${yearData.year}: ${yearData.tache2Questions} Tâche 2, ${yearData.tache3Questions} Tâche 3`,
  );
  console.log(
    `      Top topics:`,
    Object.keys(yearData.topics.tache2).slice(0, 5),
  );
}

console.log("\n🎯 Generating predictions for February 2026...");
const predictionStartTime = Date.now();

const predictions = {
  month: "fevrier",
  year: "2026",
  predictionDate: new Date().toISOString(),
  methodology: {
    description:
      "Predictions based on historical patterns of question repetition, temporal analysis, and topic distribution",
    factors: [
      "Questions that appeared 12 months ago (février 2025)",
      "Questions that appeared 24 months ago (février 2024)",
      "Questions from months with high repetition correlation",
      "Topic frequency analysis across historical February data",
      "Temporal pattern matching (most common month differences)",
    ],
  },
  expectedQuestionCounts: {
    tache2: Math.round(
      februaryAnalysis.years.reduce((sum, y) => sum + y.tache2Questions, 0) /
        februaryAnalysis.years.length,
    ),
    tache3: Math.round(
      februaryAnalysis.years.reduce((sum, y) => sum + y.tache3Questions, 0) /
        februaryAnalysis.years.length,
    ),
  },
  topicPredictions: {},
  likelySourceMonths: [],
  predictedQuestions: {
    tache2: [],
    tache3: [],
  },
};

const sourceMonthFrequency = {};
for (const [key, sources] of Object.entries(
  februaryAnalysis.repetitionSources,
)) {
  for (const source of sources) {
    const monthKey = `${source.sourceMonth}-${source.monthDifference}`;
    if (!sourceMonthFrequency[monthKey]) {
      sourceMonthFrequency[monthKey] = { count: 0, month: source.sourceMonth };
    }
    sourceMonthFrequency[monthKey].count++;
  }
}

const topSourceMonths = Object.entries(sourceMonthFrequency)
  .sort((a, b) => b[1].count - a[1].count)
  .slice(0, 10);

for (const [key, data] of topSourceMonths) {
  predictions.likelySourceMonths.push({
    month: data.month,
    frequency: data.count,
    pattern: key,
  });
}

const sortedTopics = Object.entries(februaryAnalysis.commonTopics).sort(
  (a, b) => b[1] - a[1],
);
for (const [topic, count] of sortedTopics.slice(0, 15)) {
  predictions.topicPredictions[topic] = {
    historicalFrequency: count,
    probability: (count / sortedTopics.length).toFixed(2),
  };
}

console.log("   📋 Strategy 1: Analyzing février 2025 questions...");

const feb2025 = allData.months.find(
  (m) => m.month === "fevrier" && m.year === "2025",
);
if (feb2025) {
  for (const task of ["tache2", "tache3"]) {
    for (const q of feb2025.questions[task]) {
      predictions.predictedQuestions[task].push({
        source: "février 2025 (12 months ago)",
        confidence: "high",
        partie: q.partie,
        fullText: q.fullText,
        highlightedText: q.highlightedText,
        topics: extractTopics(q.fullText),
        reasoning: "Questions often repeat annually",
      });
    }
  }
}

console.log("   📋 Strategy 2: Analyzing historical source months...");

const targetSourceMonths = [
  { month: "janvier", year: "2026", monthDiff: 1 },
  { month: "decembre", year: "2025", monthDiff: 2 },
  { month: "novembre", year: "2025", monthDiff: 3 },
  { month: "fevrier", year: "2024", monthDiff: 24 },
];

let processedSources = 0;
for (const target of targetSourceMonths) {
  processedSources++;
  process.stdout.write(
    `\r      Analyzing source ${processedSources}/${targetSourceMonths.length}: ${target.month} ${target.year}...`,
  );

  const sourceMonth = allData.months.find(
    (m) => m.month === target.month && m.year === target.year,
  );

  if (sourceMonth) {
    for (const task of ["tache2", "tache3"]) {

      const sampleSize = Math.min(10, sourceMonth.questions[task].length);
      const selectedQuestions = sourceMonth.questions[task].slice(
        0,
        sampleSize,
      );

      for (const q of selectedQuestions) {

        const questionMatches = repetitionPatterns.filter(
          (p) =>
            (p.question1.month === target.month &&
              p.question1.year === target.year &&
              p.question1.task === task &&
              p.question1.partie === q.partie) ||
            (p.question2.month === target.month &&
              p.question2.year === target.year &&
              p.question2.task === task &&
              p.question2.partie === q.partie),
        );

        const confidence =
          questionMatches.length > 2
            ? "high"
            : questionMatches.length > 0
              ? "medium"
              : "low";

        if (confidence !== "low") {
          predictions.predictedQuestions[task].push({
            source: `${target.month} ${target.year} (${target.monthDiff} months ago)`,
            confidence: confidence,
            partie: q.partie,
            fullText: q.fullText,
            highlightedText: q.highlightedText,
            topics: extractTopics(q.fullText),
            repetitionCount: questionMatches.length,
            reasoning: `Has appeared ${questionMatches.length} times before`,
          });
        }
      }
    }
  }
}

process.stdout.write("\r" + " ".repeat(100) + "\r");
const predictionTime = ((Date.now() - predictionStartTime) / 1000).toFixed(1);
console.log(`   ✅ Predictions generated in ${predictionTime}s`);

console.log("\n💾 Saving results...");
const patternAnalysisPath = path.join(
  oraleDataDir,
  "pattern_analysis_complete.json",
);
fs.writeFileSync(
  patternAnalysisPath,
  JSON.stringify(
    {
      analysisDate: new Date().toISOString(),
      temporalPatterns: Object.fromEntries(sortedTemporalPatterns),
      februaryAnalysis: februaryAnalysis,
      topTopics: Object.fromEntries(sortedTopics.slice(0, 20)),
      totalRepetitions: repetitionPatterns.length,
    },
    null,
    2,
  ),
);
console.log(`\n💾 Pattern analysis saved to ${patternAnalysisPath}`);

const predictionsPath = path.join(
  oraleDataDir,
  "predictions_fevrier_2026.json",
);
fs.writeFileSync(predictionsPath, JSON.stringify(predictions, null, 2));
console.log(`💾 Predictions saved to ${predictionsPath}`);

const reportLines = [];
reportLines.push("=".repeat(80));
reportLines.push("TCF CANADA - FEBRUARY 2026 PREDICTIONS");
reportLines.push("=".repeat(80));
reportLines.push(`\nGenerated: ${new Date().toLocaleString()}`);
reportLines.push(
  `Analysis based on ${questionDatabase.length} historical questions`,
);

reportLines.push("\n" + "=".repeat(80));
reportLines.push("EXPECTED QUESTION COUNTS");
reportLines.push("=".repeat(80));
reportLines.push(
  `Tâche 2: ~${predictions.expectedQuestionCounts.tache2} questions`,
);
reportLines.push(
  `Tâche 3: ~${predictions.expectedQuestionCounts.tache3} questions`,
);

reportLines.push("\n" + "=".repeat(80));
reportLines.push("TOP TEMPORAL PATTERNS");
reportLines.push("=".repeat(80));
reportLines.push(
  "Questions tend to repeat with these time differences (months):",
);
for (const [monthDiff, data] of sortedTemporalPatterns.slice(0, 10)) {
  reportLines.push(`   ${monthDiff} months: ${data.count} occurrences`);
}

reportLines.push("\n" + "=".repeat(80));
reportLines.push("LIKELY SOURCE MONTHS FOR FEBRUARY 2026");
reportLines.push("=".repeat(80));
for (const source of predictions.likelySourceMonths.slice(0, 5)) {
  reportLines.push(
    `   ${source.month}: ${source.frequency} historical matches`,
  );
}

reportLines.push("\n" + "=".repeat(80));
reportLines.push("PREDICTED TOPICS FOR FEBRUARY 2026");
reportLines.push("=".repeat(80));
const topPredictedTopics = Object.entries(predictions.topicPredictions).slice(
  0,
  10,
);
for (const [topic, data] of topPredictedTopics) {
  reportLines.push(
    `   ${topic}: frequency ${data.historicalFrequency}, probability ${data.probability}`,
  );
}

reportLines.push("\n" + "=".repeat(80));
reportLines.push("HIGH CONFIDENCE PREDICTIONS - TÂCHE 2");
reportLines.push("=".repeat(80));
const highConfTache2 = predictions.predictedQuestions.tache2.filter(
  (q) => q.confidence === "high",
);
reportLines.push(
  `\nFound ${highConfTache2.length} high-confidence predictions\n`,
);
for (let i = 0; i < Math.min(15, highConfTache2.length); i++) {
  const q = highConfTache2[i];
  reportLines.push(`${i + 1}. Source: ${q.source}`);
  reportLines.push(`   Confidence: ${q.confidence}`);
  reportLines.push(`   Topics: ${q.topics.join(", ")}`);
  reportLines.push(
    `   Question: ${q.fullText.substring(0, 150)}${q.fullText.length > 150 ? "..." : ""}`,
  );
  reportLines.push("");
}

reportLines.push("\n" + "=".repeat(80));
reportLines.push("HIGH CONFIDENCE PREDICTIONS - TÂCHE 3");
reportLines.push("=".repeat(80));
const highConfTache3 = predictions.predictedQuestions.tache3.filter(
  (q) => q.confidence === "high",
);
reportLines.push(
  `\nFound ${highConfTache3.length} high-confidence predictions\n`,
);
for (let i = 0; i < Math.min(15, highConfTache3.length); i++) {
  const q = highConfTache3[i];
  reportLines.push(`${i + 1}. Source: ${q.source}`);
  reportLines.push(`   Confidence: ${q.confidence}`);
  reportLines.push(`   Topics: ${q.topics.join(", ")}`);
  reportLines.push(
    `   Question: ${q.fullText.substring(0, 150)}${q.fullText.length > 150 ? "..." : ""}`,
  );
  reportLines.push("");
}

reportLines.push("\n" + "=".repeat(80));
reportLines.push("KEY INSIGHTS");
reportLines.push("=".repeat(80));
reportLines.push(
  "1. Questions show strong patterns of repetition at specific intervals",
);
reportLines.push(
  `2. Most common repetition interval: ${sortedTemporalPatterns[0][0]} months`,
);
reportLines.push("3. February historically draws from recent previous months");
reportLines.push(
  "4. Topic consistency suggests thematic planning by exam creators",
);
reportLines.push(
  "5. High-confidence predictions based on 12-month cycle patterns",
);

const reportPath = path.join(
  oraleDataDir,
  "predictions_fevrier_2026_report.txt",
);
fs.writeFileSync(reportPath, reportLines.join("\n"));
console.log(`💾 Human-readable report saved to ${reportPath}`);

console.log("\n✅ Pattern analysis and predictions complete!");
console.log("\nGenerated files:");
console.log(`   1. ${patternAnalysisPath} - Complete pattern analysis`);
console.log(`   2. ${predictionsPath} - February 2026 predictions (JSON)`);
console.log(`   3. ${reportPath} - Human-readable report`);
console.log(
  `\n🎯 Summary: ${predictions.predictedQuestions.tache2.length + predictions.predictedQuestions.tache3.length} total predictions generated`,
);
console.log(
  `   High confidence: ${highConfTache2.length + highConfTache3.length}`,
);
console.log(
  `   Expected questions: ${predictions.expectedQuestionCounts.tache2} Tâche 2, ${predictions.expectedQuestionCounts.tache3} Tâche 3`,
);
