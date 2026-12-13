// Превращает исходный CSV в src/data/places.json по схеме PRD.
// Запуск: npm run data
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const sourcePath = join(root, 'data', 'source', 'AncientSitesinTurkey.csv');
const outputPath = join(root, 'src', 'data', 'places.json');

// Разбор CSV с кавычками, запятыми и переводами строк внутри полей.
function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];

    if (inQuotes) {
      if (char === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += char;
      }
      continue;
    }

    if (char === '"') {
      inQuotes = true;
    } else if (char === ',') {
      row.push(field);
      field = '';
    } else if (char === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else if (char !== '\r') {
      field += char;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows;
}

const TYPE_MAP = {
  Greek: 'greek',
  Roman: 'roman',
  'Greek/Roman': 'mixed',
};

function regionByLongitude(lon) {
  if (lon < 30) return 'west';
  if (lon < 37) return 'center';
  return 'east';
}

const raw = readFileSync(sourcePath, 'utf8');
const [header, ...dataRows] = parseCsv(raw);
const column = (name) => header.indexOf(name);

const idx = {
  name: column('Name'),
  type: column('Type'),
  link: column('Link'),
  image: column('ImageUrl'),
  description: column('Description'),
  lat: column('LatDec'),
  lon: column('LongDec'),
};

const unknownTypes = new Set();
const skipped = [];
const places = [];

for (const row of dataRows) {
  if (row.length === 1 && row[0].trim() === '') continue;

  const lat = Number.parseFloat(row[idx.lat]);
  const lon = Number.parseFloat(row[idx.lon]);
  const name = (row[idx.name] ?? '').trim();

  if (!Number.isFinite(lat) || !Number.isFinite(lon) || !name) {
    skipped.push(name || '(без имени)');
    continue;
  }

  const type = TYPE_MAP[(row[idx.type] ?? '').trim()];
  if (!type) {
    unknownTypes.add(row[idx.type]);
    continue;
  }

  const description = (row[idx.description] ?? '').replace(/\s+/g, ' ').trim();
  const imageUrl = (row[idx.image] ?? '').trim();
  const sourceUrl = (row[idx.link] ?? '').trim();

  places.push({
    id: places.length + 1,
    name,
    type,
    lat,
    lon,
    region: regionByLongitude(lon),
    description,
    source_url: sourceUrl || null,
    image_url: imageUrl || null,
  });
}

mkdirSync(dirname(outputPath), { recursive: true });
writeFileSync(outputPath, `${JSON.stringify(places, null, 2)}\n`, 'utf8');

const countBy = (field) =>
  places.reduce((acc, place) => {
    acc[place[field]] = (acc[place[field]] ?? 0) + 1;
    return acc;
  }, {});

console.log(`Всего строк в CSV: ${dataRows.length}`);
console.log(`Пропущено (нет координат или имени): ${skipped.length}`);
if (unknownTypes.size > 0) console.warn('Неизвестные типы:', [...unknownTypes]);
console.log(`Записано объектов: ${places.length} -> ${outputPath}`);
console.log('По типам:', countBy('type'));
console.log('По регионам:', countBy('region'));
