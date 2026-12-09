const fs = require('fs');
const path = require('path');

const SOURCE = 'https://raw.githubusercontent.com/neenza/leetcode-problems/master/merged_problems.json';
const TARGET = path.join(__dirname, 'data', 'problems.json');

async function main() {
  const res = await fetch(SOURCE, { signal: AbortSignal.timeout(60000) });
  if (!res.ok) throw new Error('İndirme başarısız: ' + res.status);
  const json = await res.json();
  const list = (json.questions || [])
    .map(q => ({ n: Number(q.frontend_id), title: q.title, slug: q.problem_slug, diff: q.difficulty }))
    .filter(q => Number.isFinite(q.n) && q.title && q.slug)
    .sort((a, b) => a.n - b.n);
  fs.mkdirSync(path.dirname(TARGET), { recursive: true });
  fs.writeFileSync(TARGET, JSON.stringify(list));
  const kb = Math.round(fs.statSync(TARGET).size / 1024);
  console.log(`${list.length} problem kaydedildi (${kb} KB): ${TARGET}`);
}

main().catch(err => {
  console.error('update-problems hatası:', err.message);
  process.exit(1);
});
