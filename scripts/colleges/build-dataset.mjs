// Builds src/data/colleges.json from the U.S. Dept. of Education's College
// Scorecard bulk data. Run once a year, when new admissions data comes out:
//   1. Download "All Data Files" from https://collegescorecard.ed.gov/data/
//   2. npm run colleges:build -- /path/to/College_Scorecard_Raw_Data_XXXX.zip
import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const zip = process.argv[2];
if (!zip) {
  console.error("Usage: npm run colleges:build -- <path to College_Scorecard_Raw_Data zip>");
  process.exit(1);
}

const HISTORY_YEARS = [2018, 2019, 2020, 2021, 2022, 2023, 2024];
const PROGRAMS = {
  cs: "PCIP11", eng: "PCIP14", bio: "PCIP26", bus: "PCIP52", health: "PCIP51", psych: "PCIP42",
  soc: "PCIP45", arts: "PCIP50", engl: "PCIP23", hist: "PCIP54", math: "PCIP27", phys: "PCIP40",
  edu: "PCIP13", comm: "PCIP09", phil: "PCIP38", env: "PCIP03",
};

// Scorecard uses registrar-style names. These are the ones students know, and
// they match src/data/school-deadlines.json so confirmed deadlines line up.
const RENAME = {
  "Arizona State University Campus Immersion": "Arizona State University",
  "California Institute of Technology": "Caltech",
  "Columbia University in the City of New York": "Columbia University",
  "Franklin and Marshall College": "Franklin & Marshall College",
  "Georgia Institute of Technology-Main Campus": "Georgia Institute of Technology",
  "Hobart William Smith Colleges": "Hobart and William Smith Colleges",
  "Miami University-Oxford": "Miami University Ohio",
  "North Carolina State University at Raleigh": "North Carolina State University",
  "Ohio State University-Main Campus": "Ohio State University",
  "Pennsylvania State University-Main Campus": "Penn State University",
  "Purdue University-Main Campus": "Purdue University",
  "Rutgers University-New Brunswick": "Rutgers University",
  "St. John's University-New York": "St. John's University",
  "Texas A&M University-College Station": "Texas A&M University",
  "The College of Wooster": "College of Wooster",
  "The University of Alabama": "University of Alabama",
  "The University of Tennessee-Knoxville": "University of Tennessee Knoxville",
  "The University of Texas at Austin": "University of Texas at Austin",
  "Tulane University of Louisiana": "Tulane University",
  "University of Maryland-College Park": "University of Maryland",
  "University of Michigan-Ann Arbor": "University of Michigan",
  "University of Pittsburgh-Pittsburgh Campus": "University of Pittsburgh",
  "University of South Carolina-Columbia": "University of South Carolina",
  "University of Virginia-Main Campus": "University of Virginia",
  "University of Washington-Seattle Campus": "University of Washington",
  "Virginia Polytechnic Institute and State University": "Virginia Tech",
  "William & Mary": "College of William & Mary",
};
function friendlyName(name) {
  if (RENAME[name]) return RENAME[name];
  return name.replace(/-Main Campus$/, "").replace(/ A & M /g, " A&M ").replace(/^University of California-/, "University of California, ");
}

function parseLine(line) {
  const out = [];
  let cell = "", quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") { out.push(cell); cell = ""; }
    else cell += ch;
  }
  out.push(cell);
  return out;
}

// Streams one CSV straight out of the zip, so nothing is unpacked to disk.
async function readCsv(file, onRow) {
  const child = spawn("unzip", ["-p", zip, file]);
  let index = null;
  for await (const line of createInterface({ input: child.stdout, crlfDelay: Infinity })) {
    const cells = parseLine(line);
    if (!index) {
      index = new Map(cells.map((name, i) => [name.replace(/^\uFEFF/, ""), i]));
      continue;
    }
    onRow((name) => cells[index.get(name)] ?? "");
  }
}

const num = (raw, digits = 0) => {
  const n = Number.parseFloat(raw);
  return Number.isFinite(n) ? Number(n.toFixed(digits)) : null;
};
const sum = (a, b) => (a !== null && b !== null ? a + b : null);

const colleges = new Map();
await readCsv("Most-Recent-Cohorts-Institution.csv", (get) => {
  const rate = num(get("ADM_RATE"), 4);
  const size = num(get("UGDS"));
  const control = get("CONTROL");
  // Keep operating, mostly-bachelor's, public or nonprofit colleges of a
  // useful size that report how many applicants they admit.
  if (get("CURROPER") !== "1" || get("PREDDEG") !== "3" || control === "3") return;
  if (!rate || !size || size < 400) return;
  const programs = {};
  for (const [key, column] of Object.entries(PROGRAMS)) {
    const share = num(get(column), 3);
    if (share && share >= 0.005) programs[key] = share;
  }
  colleges.set(get("UNITID"), {
    name: friendlyName(get("INSTNM")), city: get("CITY"), state: get("STABBR"), locale: num(get("LOCALE")),
    public: control === "1", size, rate, history: [],
    sat25: sum(num(get("SATVR25")), num(get("SATMT25"))), sat75: sum(num(get("SATVR75")), num(get("SATMT75"))),
    act25: num(get("ACTCM25")), act75: num(get("ACTCM75")),
    netPrice: num(get("NPT4_PUB")) ?? num(get("NPT4_PRIV")), gradRate: num(get("C150_4"), 3),
    cost: num(get("COSTT4_A")), debt: num(get("GRAD_DEBT_MDN")), earnings: num(get("MD_EARN_WNE_P10")), url: get("INSTURL") || null,
    ...(get("WOMENONLY") === "1" ? { womenOnly: true } : {}), ...(get("MENONLY") === "1" ? { menOnly: true } : {}),
    programs,
  });
});

for (const year of HISTORY_YEARS) {
  const rates = new Map();
  await readCsv(`MERGED${year}_${String(year + 1).slice(2)}_PP.csv`, (get) => rates.set(get("UNITID"), num(get("ADM_RATE"), 4)));
  for (const [id, college] of colleges) college.history.push(rates.get(id) ?? null);
}

// Some names belong to two colleges, like Wheaton College. Add the state, so a
// saved match always points at the right one.
const nameCounts = new Map();
for (const { name } of colleges.values()) nameCounts.set(name, (nameCounts.get(name) ?? 0) + 1);
for (const college of colleges.values()) if (nameCounts.get(college.name) > 1) college.name += ` (${college.state})`;

const list = [...colleges.values()].sort((a, b) => a.name.localeCompare(b.name) || a.state.localeCompare(b.state));
const meta = {
  source: "U.S. Department of Education, College Scorecard", url: "https://collegescorecard.ed.gov/data/",
  built: new Date().toISOString().slice(0, 10), historyYears: HISTORY_YEARS, count: list.length,
};
const path = fileURLToPath(new URL("../../src/data/colleges.json", import.meta.url));
writeFileSync(path, `{"_meta":${JSON.stringify(meta)},\n"colleges":[\n${list.map((c) => JSON.stringify(c)).join(",\n")}\n]}\n`);

// A small copy with just what the live counter needs, light enough for the
// browser. Programs are a bitmask, in the order listed in "programs".
const keys = Object.keys(PROGRAMS);
const rows = list.map((c) => [c.state, c.size, c.locale, keys.reduce((mask, k, i) => (c.programs[k] ? mask | (1 << i) : mask), 0)]);
writeFileSync(path.replace("colleges.json", "college-facts.json"), `{"programs":${JSON.stringify(keys)},"rows":${JSON.stringify(rows)}}\n`);
console.log(`Wrote ${list.length} colleges to ${path}`);
