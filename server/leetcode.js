const fs = require('fs');
const path = require('path');

const GQL = 'https://leetcode.com/graphql';
const QUERY = `query($f:QuestionListFilterInput,$limit:Int){
  problemsetQuestionList:questionList(categorySlug:"",limit:$limit,skip:0,filters:$f){
    questions:data{frontendQuestionId:questionFrontendId title titleSlug difficulty paidOnly:isPaidOnly}
  }}`;
const LOCAL_PATH = path.join(__dirname, 'data', 'problems.json');

let localCache = null;

async function searchLeetCode(q, limit = 10) {
  const res = await fetch(GQL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Referer: 'https://leetcode.com' },
    body: JSON.stringify({ query: QUERY, variables: { f: { searchKeywords: q }, limit } }),
    signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) throw new Error('LeetCode ' + res.status);
  const json = await res.json();
  return json.data.problemsetQuestionList.questions.map(p => ({
    number: Number(p.frontendQuestionId),
    title: p.title,
    slug: p.titleSlug,
    difficulty: p.difficulty,
    isPaid: p.paidOnly === true,
    url: `https://leetcode.com/problems/${p.titleSlug}/`,
  }));
}

function loadLocal() {
  if (localCache) return localCache;
  if (!fs.existsSync(LOCAL_PATH)) return [];
  localCache = JSON.parse(fs.readFileSync(LOCAL_PATH, 'utf8'));
  return localCache;
}

function searchLocal(q, limit = 10) {
  const needle = q.trim().toLocaleLowerCase('en-US');
  const exact = [];
  const rest = [];
  for (const p of loadLocal()) {
    const num = String(p.n);
    if (num === needle) exact.push(p);
    else if (num.startsWith(needle) || p.title.toLocaleLowerCase('en-US').includes(needle)) rest.push(p);
    if (exact.length + rest.length >= limit * 5) break;
  }
  return exact.concat(rest).slice(0, limit).map(p => ({
    number: p.n,
    title: p.title,
    slug: p.slug,
    difficulty: p.diff,
    isPaid: null,
    url: `https://leetcode.com/problems/${p.slug}/`,
  }));
}

async function searchProblems(q, limit = 10) {
  if (!q || q.trim().length < 2) return { source: 'none', results: [] };
  try {
    return { source: 'leetcode', results: await searchLeetCode(q.trim(), limit) };
  } catch (err) {
    console.warn('GraphQL araması başarısız, yerel liste kullanılıyor:', err.message);
    return { source: 'local', results: searchLocal(q, limit) };
  }
}

module.exports = { searchLeetCode, searchLocal, searchProblems };
