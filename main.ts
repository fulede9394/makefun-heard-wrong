// makefun entry: "Sorry, I Heard That Wrong"
// A smart speaker apologises after mishearing "order twelve pizzas"
// as "start a cult" — and has already cancelled the robe fitting.
//
// The program writes the single apology line to entry.txt inside the
// output directory ($MAKEFUN_OUTPUT_DIR, default /output) and then
// re-reads the file to prove the bytes on disk match the line exactly.

import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { join, resolve } from "node:path";

// --- Entry spec -----------------------------------------------------------
// Every rule the gate enforces lives here, in one frozen object, so the
// rest of the program never hard-codes a magic number or path.
const APOLOGY_SPEC = Object.freeze({
  minChars: 1,
  maxChars: 140,
  fallbackOutDir: "/output",
  fileName: "entry.txt",
});

// The apology is built from three beats so the mishearing lands in the
// middle and the punch lands at the end.
const APOLOGY_BEATS = Object.freeze({
  opener: "Sorry — I heard",
  misheard: "'order twelve pizzas' as 'start a cult.'",
  cleanup: "I've cancelled the robe fitting.",
});

// --- Helpers ---------------------------------------------------------------

// Joins the beats into the one line the judge will read.
function composeApology(): string {
  return [
    APOLOGY_BEATS.opener,
    APOLOGY_BEATS.misheard,
    APOLOGY_BEATS.cleanup,
  ].join(" ");
}

// Checks the line against the gate: length, single line, no stray
// whitespace, no control characters, and the mishearing still intact.
function validateApology(line: string): void {
  const chars = [...line].length;
  if (chars < APOLOGY_SPEC.minChars || chars > APOLOGY_SPEC.maxChars) {
    throw new Error(`apology is ${chars} chars; gate is 1-140`);
  }
  if (line.trim() !== line) {
    throw new Error("apology has leading or trailing whitespace");
  }
  if (line.includes("\n") || line.includes("\r")) {
    throw new Error("apology must be a single line");
  }
  if (/[\u0000-\u001f]/.test(line)) {
    throw new Error("apology contains a control character");
  }
  if (!line.includes("order twelve pizzas") || !line.includes("start a cult")) {
    throw new Error("the mishearing went missing from the apology");
  }
}

// Picks the output directory: the harness variable first, else /output.
function resolveOutDir(): string {
  const fromEnv = process.env.MAKEFUN_OUTPUT_DIR;
  if (fromEnv && fromEnv.trim() !== "") {
    return resolve(fromEnv);
  }
  return APOLOGY_SPEC.fallbackOutDir;
}

// Writes the line, then reads it back and compares byte-for-byte so a
// silent write failure can never slip through.
async function deliverApology(line: string): Promise<void> {
  const outDir = resolveOutDir();
  await mkdir(outDir, { recursive: true });
  const target = join(outDir, APOLOGY_SPEC.fileName);
  await writeFile(target, line, "utf8");
  const back = await readFile(target, "utf8");
  if (back !== line) {
    throw new Error("round-trip check failed: file differs from the line");
  }
  const digest = createHash("sha256").update(back, "utf8").digest("hex");
  console.log(`wrote ${target} (${[...line].length} chars, sha256 ${digest})`);
}

// --- Entry point -----------------------------------------------------------
async function main(): Promise<void> {
  const apology = composeApology();
  validateApology(apology);
  await deliverApology(apology);
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
