import fs from 'node:fs';

const PATH = 'data/openings.json';
const keys = [
  'name',
  'eco',
  'moves',
  'side',
  'description',
  'white_ideas',
  'black_ideas',
];

const before = fs.statSync(PATH).size;
const src = JSON.parse(fs.readFileSync(PATH, 'utf8'));
if (!Array.isArray(src)) {
  console.error('Expected data/openings.json to be an array.');
  process.exit(1);
}

const trimmed = src.map((o) =>
  Object.fromEntries(keys.filter((k) => k in o).map((k) => [k, o[k]])),
);

fs.writeFileSync(PATH, JSON.stringify(trimmed));

const after = fs.statSync(PATH).size;
console.log(
  `Trimmed ${src.length} openings: ${(before / 1024).toFixed(0)} KB -> ${(after / 1024).toFixed(0)} KB (${(
    (1 - after / before) * 100
  ).toFixed(0)}% smaller)`,
);