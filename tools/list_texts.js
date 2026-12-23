// 読み上げが必要な英文の一覧（質問・答え・疑問詞）を JSON で出す
const data = require('../monster/data.js');
Object.assign(global, data); // ブラウザと同じように、easy.js から data.js の中身が見えるようにする
const { EASY } = require('../monster/easy.js');
console.log(JSON.stringify([...new Set([...[...data.QUESTIONS, ...EASY].flatMap((q) => [q.q, q.a]), ...Object.values(data.WORDS).map((w) => w.en + '?')])]));
