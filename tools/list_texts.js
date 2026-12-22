// 読み上げが必要な英文の一覧（質問・答え・疑問詞）を JSON で出す
const { WORDS, QUESTIONS } = require('../monster/data.js');
console.log(JSON.stringify([...new Set([...QUESTIONS.flatMap((q) => [q.q, q.a]), ...Object.values(WORDS).map((w) => w.en + '?')])]));
