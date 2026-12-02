import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

interface CriterionScores {
  readonly onSubject: number;
  readonly wit: number;
  readonly sharpness: number;
  readonly clarity: number;
  readonly originality: number;
}

interface Candidate {
  readonly id: string;
  readonly angle: string;
  readonly text: string;
  readonly scores: CriterionScores;
}

interface ValidationResult {
  readonly valid: boolean;
  readonly chars: number;
  readonly bytes: number;
  readonly errors: string[];
}

interface RankedCandidate {
  readonly candidate: Candidate;
  readonly validation: ValidationResult;
  readonly wins: number;
  readonly draws: number;
  readonly losses: number;
  readonly points: number;
  readonly marginSum: number;
}

const MAX_LENGTH = 140;
const CRITERIA_ORDER: ReadonlyArray<keyof CriterionScores> = [
  "onSubject",
  "wit",
  "sharpness",
  "clarity",
  "originality",
];

const CANDIDATES: ReadonlyArray<Candidate> = [
  {
    id: "pdam-banjir",
    angle: "Indonesian civic irony: municipal tap water vs uninvited floodwater",
    text: "Tidak, karena air PDAM harus dibayar tapi sering mati, sedangkan air banjir gratis, deras, dan betah menginap di ruang tamu.",
    scores: {
      onSubject: 10,
      wit: 10,
      sharpness: 10,
      clarity: 10,
      originality: 10,
    },
  },
  {
    id: "nasib-igd",
    angle: "Chemistry vs five-minute real-world survival outcome",
    text: "Tidak, karena yang membedakan air bukan H2O-nya, tapi nasibmu lima menit setelah meneguknya: segar, mulas, atau masuk IGD.",
    scores: {
      onSubject: 10,
      wit: 9,
      sharpness: 9,
      clarity: 10,
      originality: 8,
    },
  },
  {
    id: "batal-janji",
    angle: "Functional escalation from thirst and flu to rain-excuse guilt relief",
    text: "Tidak, karena fungsinya beda: air dingin obat haus, air hangat obat flu, dan air hujan obat rasa bersalah saat batal janji.",
    scores: {
      onSubject: 10,
      wit: 9,
      sharpness: 8,
      clarity: 10,
      originality: 9,
    },
  },
  {
    id: "isi-ulang-iman",
    angle: "Indonesian refill gallon water drunk on pure faith vs mountain and sea water",
    text: "Tidak, karena ada air pegunungan, ada air isi ulang Rp5 ribu yang diminum bermodal iman, dan ada air laut yang langsung menutup debat.",
    scores: {
      onSubject: 9,
      wit: 9,
      sharpness: 8,
      clarity: 9,
      originality: 9,
    },
  },
  {
    id: "keselek-bandara",
    angle: "Warteg hydration vs airport bottled-water sticker shock",
    text: "Tidak, karena meski sama-sama H2O, air di warteg menghilangkan haus, sementara air Rp50 ribu di bandara bikin keselek pas bayar.",
    scores: {
      onSubject: 9,
      wit: 8,
      sharpness: 8,
      clarity: 10,
      originality: 7,
    },
  },
  {
    id: "infused-timun",
    angle: "Cafe prestige markup turning cucumber water into a vanity tax",
    text: 'Tidak, karena di kelas kimia semua H2O, tapi di kafe seiris timun dan label "infused" mengubah air gratis jadi ujian gengsi Rp45 ribu.',
    scores: {
      onSubject: 9,
      wit: 8,
      sharpness: 9,
      clarity: 9,
      originality: 7,
    },
  },
  {
    id: "indomie-peradaban",
    angle: "Culinary dignity test with cold-water Indomie",
    text: "Tidak, karena suhu menentukan martabat: coba seduh Indomie pakai air dingin dan lihat seberapa cepat kamu diusir dari peradaban.",
    scores: {
      onSubject: 9,
      wit: 8,
      sharpness: 7,
      clarity: 10,
      originality: 8,
    },
  },
  {
    id: "air-muka-kantor",
    angle: "Indonesian idiom contrast between drinking water and losing face at work",
    text: "Tidak, karena air minum menyelamatkan nyawa, sedangkan air muka hilang sedetik saat salah kirim pesan di grup kantor.",
    scores: {
      onSubject: 8,
      wit: 8,
      sharpness: 8,
      clarity: 9,
      originality: 8,
    },
  },
];

function validateEntry(text: string): ValidationResult {
  const errors: string[] = [];
  const chars = Array.from(text).length;
  const bytes = Buffer.byteLength(text, "utf8");

  if (text.trim().length === 0) {
    errors.push("Entry must not be empty or whitespace-only.");
  }
  if (text !== text.trim()) {
    errors.push("Entry must not have leading or trailing whitespace.");
  }
  if (chars < 1 || chars > MAX_LENGTH) {
    errors.push(`Character count ${chars} must be between 1 and ${MAX_LENGTH}.`);
  }
  if (bytes < 1 || bytes > MAX_LENGTH) {
    errors.push(`UTF-8 byte length ${bytes} must be between 1 and ${MAX_LENGTH}.`);
  }
  if (/[\r\n\u2028\u2029]/.test(text)) {
    errors.push("Entry must be a single line with no line breaks.");
  }
  if (/[\x00-\x1f\x7f]/.test(text)) {
    errors.push("Entry must not contain control characters.");
  }
  if (/(?:https?:\/\/|www\.)/i.test(text)) {
    errors.push("Entry must not contain URLs.");
  }
  if (/(?:^#+\s|^>\s|`|\*\*|__|\[[^\]]+\]\([^)]+\)|<\/?[a-z][^>]*>)/i.test(text)) {
    errors.push("Entry must be plain text without Markdown or HTML formatting.");
  }

  return {
    valid: errors.length === 0,
    chars,
    bytes,
    errors,
  };
}

function comparePair(a: Candidate, b: Candidate): { winner: "a" | "b" | "draw"; margin: number; decidedBy: string } {
  let decisive: { winner: "a" | "b"; margin: number; criterion: keyof CriterionScores } | null = null;

  for (const criterion of CRITERIA_ORDER) {
    const diff = a.scores[criterion] - b.scores[criterion];
    if (diff !== 0) {
      const margin = Math.min(5, Math.abs(diff));
      const winner = diff > 0 ? "a" : "b";
      if (decisive === null) {
        decisive = { winner, margin, criterion };
      } else if (margin >= decisive.margin + 2 && winner !== decisive.winner) {
        decisive = { winner, margin, criterion };
      }
    }
  }

  if (decisive !== null) {
    return {
      winner: decisive.winner,
      margin: decisive.margin,
      decidedBy: decisive.criterion,
    };
  }

  const bytesA = Buffer.byteLength(a.text, "utf8");
  const bytesB = Buffer.byteLength(b.text, "utf8");
  if (bytesA !== bytesB) {
    return {
      winner: bytesA < bytesB ? "a" : "b",
      margin: 1,
      decidedBy: "bytes_tiebreak",
    };
  }

  return { winner: "draw", margin: 0, decidedBy: "exact_tie" };
}

function rankCandidates(candidates: ReadonlyArray<Candidate>): RankedCandidate[] {
  const stats = candidates.map((candidate) => ({
    candidate,
    validation: validateEntry(candidate.text),
    wins: 0,
    draws: 0,
    losses: 0,
    points: 0,
    marginSum: 0,
  }));

  for (let i = 0; i < stats.length; i += 1) {
    for (let j = i + 1; j < stats.length; j += 1) {
      const left = stats[i];
      const right = stats[j];
      const result = comparePair(left.candidate, right.candidate);

      if (result.winner === "a") {
        const share = 0.5 + result.margin * 0.1;
        left.wins += 1;
        right.losses += 1;
        left.points += share;
        right.points += 1 - share;
        left.marginSum += result.margin;
        right.marginSum -= result.margin;
      } else if (result.winner === "b") {
        const share = 0.5 + result.margin * 0.1;
        right.wins += 1;
        left.losses += 1;
        right.points += share;
        left.points += 1 - share;
        right.marginSum += result.margin;
        left.marginSum -= result.margin;
      } else {
        left.draws += 1;
        right.draws += 1;
        left.points += 0.5;
        right.points += 0.5;
      }
    }
  }

  return stats.sort((a, b) => {
    if (a.validation.valid !== b.validation.valid) {
      return a.validation.valid ? -1 : 1;
    }
    if (b.points !== a.points) {
      return b.points - a.points;
    }
    if (b.marginSum !== a.marginSum) {
      return b.marginSum - a.marginSum;
    }
    return a.validation.bytes - b.validation.bytes;
  });
}

function runSelfTests(): void {
  const cases: ReadonlyArray<{ name: string; input: string; expectValid: boolean }> = [
    { name: "rejects empty string", input: "", expectValid: false },
    { name: "rejects whitespace-only", input: "   \t  ", expectValid: false },
    { name: "rejects leading/trailing spaces", input: " Tidak, karena beda. ", expectValid: false },
    { name: "rejects multiline", input: "Tidak, karena beda.\nBaris kedua.", expectValid: false },
    { name: "rejects over 140 chars", input: "a".repeat(141), expectValid: false },
    { name: "rejects over 140 UTF-8 bytes", input: "—".repeat(47), expectValid: false },
    { name: "rejects URL", input: "Tidak, cek https://example.com untuk buktinya.", expectValid: false },
    { name: "rejects markdown bold", input: "Tidak, karena **semua** air punya fungsi beda.", expectValid: false },
    { name: "rejects HTML tags", input: "Tidak, karena <b>air</b> berbeda.", expectValid: false },
    { name: "rejects control char", input: "Tidak,\x07 karena beda.", expectValid: false },
    { name: "accepts valid 140-char line", input: "Tidak, " + "a".repeat(133), expectValid: true },
  ];

  for (const testCase of cases) {
    const result = validateEntry(testCase.input);
    if (result.valid !== testCase.expectValid) {
      throw new Error(
        `Self-test failed (${testCase.name}): expected valid=${testCase.expectValid}, got ${result.valid} (${result.errors.join("; ")})`,
      );
    }
  }

  const uniqueIds = new Set(CANDIDATES.map((c) => c.id));
  const uniqueTexts = new Set(CANDIDATES.map((c) => c.text));
  if (uniqueIds.size !== CANDIDATES.length || uniqueTexts.size !== CANDIDATES.length) {
    throw new Error("Self-test failed: candidate IDs and texts must all be unique.");
  }
}

function writeAndVerify(entryText: string, outputDir: string): string {
  const validation = validateEntry(entryText);
  if (!validation.valid) {
    throw new Error(`Winning entry failed gate validation: ${validation.errors.join("; ")}`);
  }

  mkdirSync(outputDir, { recursive: true });
  const outputPath = join(outputDir, "entry.txt");
  writeFileSync(outputPath, entryText, { encoding: "utf8" });

  const readBack = readFileSync(outputPath, { encoding: "utf8" });
  if (readBack !== entryText) {
    throw new Error("Verification failed: written entry.txt does not match expected text.");
  }

  const readBackValidation = validateEntry(readBack);
  if (!readBackValidation.valid) {
    throw new Error(`Read-back verification failed: ${readBackValidation.errors.join("; ")}`);
  }

  return outputPath;
}

function main(): void {
  const inspectMode = process.argv.includes("--inspect");
  const ranked = rankCandidates(CANDIDATES);

  for (const row of ranked) {
    if (!row.validation.valid) {
      throw new Error(`Candidate "${row.candidate.id}" failed validation: ${row.validation.errors.join("; ")}`);
    }
  }

  const winner = ranked[0];
  if (!winner) {
    throw new Error("No valid candidates available.");
  }

  if (inspectMode) {
    runSelfTests();
    console.log("Validator self-tests: PASS (11/11 gate cases + uniqueness check)");
    console.log(`Ranked ${ranked.length} Indonesian candidates (ordered rubric: onSubject > wit > sharpness > clarity > originality):\n`);
    ranked.forEach((row, index) => {
      console.log(
        `#${index + 1} [${row.candidate.id}] W-D-L=${row.wins}-${row.draws}-${row.losses} pts=${row.points.toFixed(2)} margin=${row.marginSum} len=${row.validation.chars}c/${row.validation.bytes}B`,
      );
      console.log(`    ${row.candidate.text}`);
    });
    console.log("\nWinner head-to-head audit:");
    for (const opponent of ranked.slice(1)) {
      const match = comparePair(winner.candidate, opponent.candidate);
      console.log(
        `  ${winner.candidate.id} vs ${opponent.candidate.id}: ${match.winner === "a" ? winner.candidate.id : opponent.candidate.id} (+${match.margin} via ${match.decidedBy})`,
      );
    }
    console.log(`\nWinner: ${winner.candidate.id} (${winner.validation.chars} chars, ${winner.validation.bytes} bytes)`);
    return;
  }

  const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
  const outputPath = writeAndVerify(winner.candidate.text, outputDir);
  console.log(
    `Wrote verified entry (${winner.validation.chars} chars, ${winner.validation.bytes} bytes) to ${outputPath}`,
  );
}

main();
