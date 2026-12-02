/**
 * Ceviri dosyalari arasindaki anahtar farklarini raporlar.
 * Kaynak dil Turkce'dir; diger diller ona gore karsilastirilir.
 *
 * Kullanim: npm run i18n:check
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const localesDir = join(root, 'src', 'locales');
const SOURCE = 'tr';

/** Ic ice nesneyi "a.b.c" duz anahtar listesine cevirir. */
function flatten(value, prefix = '', out = new Set()) {
  for (const [key, child] of Object.entries(value)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (child && typeof child === 'object' && !Array.isArray(child)) flatten(child, path, out);
    else out.add(path);
  }
  return out;
}

/** i18next cogul son ekleri (key_one, key_other) tek anahtara indirgenir. */
function normalize(keys) {
  return new Set([...keys].map((key) => key.replace(/_(zero|one|two|few|many|other)$/, '')));
}

const languages = readdirSync(localesDir).filter((name) => name !== SOURCE);
const namespaces = readdirSync(join(localesDir, SOURCE)).filter((name) => name.endsWith('.json'));

let problems = 0;

for (const namespace of namespaces) {
  const source = normalize(flatten(JSON.parse(readFileSync(join(localesDir, SOURCE, namespace), 'utf8'))));

  for (const language of languages) {
    let target;
    try {
      target = normalize(flatten(JSON.parse(readFileSync(join(localesDir, language, namespace), 'utf8'))));
    } catch {
      console.error(`[EKSIK DOSYA] ${language}/${namespace}`);
      problems += 1;
      continue;
    }

    const missing = [...source].filter((key) => !target.has(key));
    const extra = [...target].filter((key) => !source.has(key));

    for (const key of missing) console.error(`[EKSIK] ${language}/${namespace}: ${key}`);
    for (const key of extra) console.error(`[FAZLA] ${language}/${namespace}: ${key}`);
    problems += missing.length + extra.length;
  }
}

if (problems > 0) {
  console.error(`\n${problems} ceviri sorunu bulundu.`);
  process.exit(1);
}

console.log(`Tum ceviri dosyalari tutarli (${namespaces.length} namespace x ${languages.length + 1} dil).`);
