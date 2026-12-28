import fs from "node:fs";
import path from "node:path";

function fail(message) {
  console.error(`❌ Puzzle validation failed: ${message}`);
  process.exitCode = 1;
}

function checkOrbitRegions(matrix, label) {
  if (!Array.isArray(matrix) || matrix.length !== 8) {
    return fail(`${label}: Orbit matrix must have 8 rows.`);
  }

  const seenRegions = new Set();

  for (let rowIndex = 0; rowIndex < 8; rowIndex += 1) {
    const row = matrix[rowIndex];
    if (!Array.isArray(row) || row.length !== 8) {
      return fail(`${label}: row ${rowIndex} must have 8 columns.`);
    }
    for (let columnIndex = 0; columnIndex < 8; columnIndex += 1) {
      const regionId = row[columnIndex];
      if (!Number.isInteger(regionId) || regionId < 1 || regionId > 8) {
        return fail(`${label}: invalid region id "${regionId}" at (${rowIndex},${columnIndex}).`);
      }
      seenRegions.add(regionId);
    }
  }

  for (let regionId = 1; regionId <= 8; regionId += 1) {
    const cells = [];
    for (let rowIndex = 0; rowIndex < 8; rowIndex += 1) {
      for (let columnIndex = 0; columnIndex < 8; columnIndex += 1) {
        if (matrix[rowIndex][columnIndex] === regionId) cells.push([rowIndex, columnIndex]);
      }
    }
    if (cells.length < 2) {
      return fail(`${label}: region ${regionId} has fewer than 2 cells (cannot hold 2 stars).`);
    }

    const queue = [cells[0]];
    const visited = new Set([`${cells[0][0]},${cells[0][1]}`]);
    while (queue.length > 0) {
      const [rowIndex, columnIndex] = queue.shift();
      for (const [rowOffset, columnOffset] of [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
      ]) {
        const nextRow = rowIndex + rowOffset;
        const nextColumn = columnIndex + columnOffset;
        const key = `${nextRow},${nextColumn}`;
        if (
          nextRow >= 0 &&
          nextRow < 8 &&
          nextColumn >= 0 &&
          nextColumn < 8 &&
          matrix[nextRow][nextColumn] === regionId &&
          !visited.has(key)
        ) {
          visited.add(key);
          queue.push([nextRow, nextColumn]);
        }
      }
    }

    if (visited.size !== cells.length) {
      return fail(`${label}: region ${regionId} is disconnected.`);
    }
  }

  if (seenRegions.size !== 8) {
    return fail(`${label}: expected exactly 8 distinct regions.`);
  }
}

function checkAlibiCase(mystery, label) {
  if (!mystery || typeof mystery !== "object") {
    return fail(`${label}: Alibi mystery must be an object.`);
  }
  if (!Array.isArray(mystery.suspects) || mystery.suspects.length !== 4) {
    return fail(`${label}: Alibi must have exactly 4 suspects.`);
  }
  if (
    !Array.isArray(mystery.scene_facts) ||
    mystery.scene_facts.length < 4 ||
    mystery.scene_facts.length > 6
  ) {
    return fail(`${label}: Alibi must have 4 to 6 scene_facts.`);
  }
  if (!Array.isArray(mystery.witness_clues) || mystery.witness_clues.length === 0) {
    return fail(`${label}: Alibi must have at least 1 witness clue.`);
  }
  const suspectIds = new Set(mystery.suspects.map((suspect) => suspect?.id));
  if (!mystery.culprit_id || !suspectIds.has(mystery.culprit_id)) {
    return fail(`${label}: culprit_id "${mystery.culprit_id}" does not match any suspect.`);
  }
}

function checkLeapPuzzle(puzzle, label) {
  if (!puzzle || !Array.isArray(puzzle.rounds) || puzzle.rounds.length !== 7) {
    return fail(`${label}: Leap must have exactly 7 daily rounds.`);
  }
  puzzle.rounds.forEach((round, index) => {
    if (typeof round?.prompt !== "string" || !round.prompt.trim()) {
      fail(`${label}: Leap round ${index} is missing a prompt.`);
    }
  });
}

const seedPath = path.resolve(process.cwd(), "src/data/puzzles-seed.json");
if (!fs.existsSync(seedPath)) {
  console.log("ℹ️ No src/data/puzzles-seed.json found; skipping seed fixture checks.");
  process.exit(0);
}

const seed = JSON.parse(fs.readFileSync(seedPath, "utf8"));

for (const item of seed.orbit ?? []) {
  checkOrbitRegions(item.layout_matrix, `orbit:${item.puzzle_date ?? "unknown"}`);
}
for (const item of seed.alibi ?? []) {
  checkAlibiCase(item, `alibi:${item.puzzle_date ?? "unknown"}`);
}
for (const item of seed.leap ?? []) {
  checkLeapPuzzle(item, `leap:${item.puzzle_date ?? "unknown"}`);
}

if (!process.exitCode) {
  console.log("✅ All PlayBrainscape puzzle fixtures passed validation.");
}
