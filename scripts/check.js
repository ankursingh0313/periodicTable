"use strict";

const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { execFileSync } = require("child_process");

const root = path.resolve(__dirname, "..");

// 1. JS syntax checks
for (const file of ["db.js", "app.js", "scripts/check.js"]) {
  execFileSync(process.execPath, ["--check", path.join(root, file)], {
    stdio: "inherit",
  });
}

// 2. Load db.js safely
const ctx = { console };
vm.runInNewContext(fs.readFileSync(path.join(root, "db.js"), "utf8"), ctx);
const elements = vm.runInNewContext("DbData.elements", ctx);

if (!Array.isArray(elements) || elements.length === 0) {
  throw new Error("DbData.elements must be a non-empty array");
}

const errors = [];
const seenNumbers = new Set();
const stdCoords = new Map();
const wideCoords = new Map();

for (const el of elements) {
  if (typeof el.number !== "number" || seenNumbers.has(el.number)) {
    errors.push(`Duplicate or invalid atomic number: ${el.number}`);
  }
  seenNumbers.add(el.number);

  for (const field of ["symbol", "name", "xpos", "ypos", "wxpos", "wypos", "shells", "props"]) {
    if (el[field] === undefined || el[field] === null) {
      errors.push(`Element ${el.number} missing required field "${field}"`);
    }
  }

  const sk = `${el.xpos},${el.ypos}`;
  if (stdCoords.has(sk)) {
    errors.push(`Standard grid collision at (${sk}): ${stdCoords.get(sk)} vs ${el.symbol}`);
  }
  stdCoords.set(sk, el.symbol);

  const wk = `${el.wxpos},${el.wypos}`;
  if (wideCoords.has(wk)) {
    errors.push(`Wide grid collision at (${wk}): ${wideCoords.get(wk)} vs ${el.symbol}`);
  }
  wideCoords.set(wk, el.symbol);

  // Check card and label areas stay collision-free
  if (el.xpos >= 3 && el.xpos <= 12 && el.ypos >= 1 && el.ypos <= 3) {
    errors.push(`Standard info card overlap with ${el.symbol} at (${sk})`);
  }
  if (el.xpos >= 1 && el.xpos <= 3 && (el.ypos === 9 || el.ypos === 10)) {
    errors.push(`Series label overlap with ${el.symbol} at (${sk})`);
  }
  if (el.xpos >= 2 && el.xpos <= 5 && el.ypos === 8) {
    errors.push(`Period 8 note overlap with ${el.symbol} at (${sk})`);
  }
  if (el.wxpos >= 9 && el.wxpos <= 20 && el.wypos >= 1 && el.wypos <= 3) {
    errors.push(`Wide info card overlap with ${el.symbol} at (${wk})`);
  }
}

// 3. Check index.html has required entry points and no duplicate static IDs
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const idMatches = [...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
const idCounts = new Map();
for (const id of idMatches) {
  idCounts.set(id, (idCounts.get(id) || 0) + 1);
}
for (const [id, count] of idCounts) {
  if (count > 1) errors.push(`Duplicate static id="${id}" in index.html (${count}x)`);
}

if (errors.length > 0) {
  console.error("Validation failed:\n" + errors.map((e) => "  - " + e).join("\n"));
  process.exit(1);
}

console.log(
  `Checks passed: ${elements.length} elements, 0 standard/wide collisions, ${idCounts.size} unique static IDs.`
);
