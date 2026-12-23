/* ギモンスターズ のレベル（はじめて／やさしい／ふつう）と、読むのがゆっくりな子向けの問題。
 * EASY: [疑問詞, 答え, 絵, 質問の全文, 答えの日本語, 質問の日本語（_ に疑問詞が入る）]
 * 「はじめて」と「やさしい」は同じ問題を使う。はじめて＝日本語が大きく出る。やさしい＝英語が先で、日本語は あとから出る。
 * 日本語は漢字を使わない。答えは絵だけでも分かるものにする。質問は5語まで。 */
const EASY = [
  ['what', 'An apple.', '🍎', 'What is this?', 'りんご', 'これは _？'],
  ['what', 'A book.', '📕', 'What is this?', 'ほん', 'これは _？'],
  ['what', 'A pen.', '🖊️', 'What is this?', 'ペン', 'これは _？'],
  ['what', 'A ball.', '⚽', 'What is this?', 'ボール', 'これは _？'],
  ['what', 'An egg.', '🥚', 'What is this?', 'たまご', 'これは _？'],
  ['what', 'A hat.', '👒', 'What is this?', 'ぼうし', 'これは _？'],
  ['what', 'Milk.', '🥛', 'What do you drink?', 'ぎゅうにゅう', '_を のむ？'],
  ['what', 'Pizza.', '🍕', 'What do you eat?', 'ピザ', '_を たべる？'],
  ['what', 'A cake.', '🎂', 'What do you want?', 'ケーキ', '_が ほしい？'],
  ['what', 'A robot.', '🤖', 'What do you want?', 'ロボット', '_が ほしい？'],
  ['what', 'Tennis.', '🎾', 'What do you play?', 'テニス', '_を する？'],
  ['what', 'Bananas.', '🍌', 'What do you like?', 'バナナ', '_が すき？'],

  ['who', 'My mom.', '👩', 'Who is she?', 'おかあさん', 'あの ひとは _？'],
  ['who', 'My dad.', '👨', 'Who is he?', 'おとうさん', 'あの ひとは _？'],
  ['who', 'My teacher.', '👩‍🏫', 'Who is she?', 'せんせい', 'あの ひとは _？'],
  ['who', 'My friend.', '🧑‍🤝‍🧑', 'Who is he?', 'ともだち', 'あの ひとは _？'],
  ['who', 'My grandma.', '👵', 'Who is she?', 'おばあちゃん', 'あの ひとは _？'],
  ['who', 'My grandpa.', '👴', 'Who is he?', 'おじいちゃん', 'あの ひとは _？'],
  ['who', 'My sister.', '👧', 'Who is this?', 'おねえちゃん', 'この ひとは _？'],
  ['who', 'My brother.', '👦', 'Who is this?', 'おにいちゃん', 'この ひとは _？'],
  ['who', 'A baby.', '👶', 'Who is this?', 'あかちゃん', 'この こは _？'],
  ['who', 'Santa.', '🎅', 'Who is this?', 'サンタさん', 'この ひとは _？'],

  ['where', 'In Tokyo.', '🗼', 'Where do you live?', 'とうきょうに', '_に すんでる？'],
  ['where', 'At school.', '🏫', 'Where do you study?', 'がっこうで', '_で べんきょうする？'],
  ['where', 'At home.', '🏠', 'Where are you?', 'いえに', '_に いる？'],
  ['where', 'In the park.', '🏞️', 'Where do you play?', 'こうえんで', '_で あそぶ？'],
  ['where', 'In the box.', '📦', 'Where is my ball?', 'はこの なかに', 'ボールは _に ある？'],
  ['where', 'In the bag.', '🎒', 'Where is my book?', 'かばんの なかに', 'ほんは _に ある？'],
  ['where', 'In the bed.', '🛏️', 'Where is my cat?', 'ベッドの なかに', 'ねこは _に いる？'],
  ['where', 'In the car.', '🚗', 'Where is Dad?', 'くるまの なかに', 'おとうさんは _に いる？'],
  ['where', 'At the zoo.', '🦁', 'Where are you?', 'どうぶつえんに', '_に いる？'],
  ['where', 'At the station.', '🚉', 'Where are you?', 'えきに', '_に いる？'],

  ['when', 'On Monday.', '📅', 'When do you swim?', 'げつようびに', '_ およぐ？'],
  ['when', 'On Sunday.', '🗓️', 'When do you play?', 'にちようびに', '_ あそぶ？'],
  ['when', 'In summer.', '🌻', 'When do you swim?', 'なつに', '_ およぐ？'],
  ['when', 'In winter.', '⛄', 'When do you ski?', 'ふゆに', '_ スキーを する？'],
  ['when', 'In the morning.', '🌅', 'When do you run?', 'あさに', '_ はしる？'],
  ['when', 'At night.', '🌙', 'When do you sleep?', 'よるに', '_ ねる？'],
  ['when', 'At seven.', '🕖', 'When do you get up?', '7じに', '_ おきる？'],
  ['when', 'At three.', '🕒', 'When do you eat cake?', '3じに', '_ ケーキを たべる？'],
  ['when', 'In April.', '🌸', 'When is your birthday?', '4がつに', 'たんじょうびは _？'],
  ['when', 'Tomorrow.', '➡️', 'When is the test?', 'あした', 'テストは _？'],

  ['why', "Because I'm hungry.", '🍔', 'Why do you eat?', 'おなかが すいたから', '_ たべるの？'],
  ['why', "Because I'm sleepy.", '😴', 'Why are you in bed?', 'ねむいから', '_ ベッドに いるの？'],
  ['why', "Because I'm sad.", '😢', 'Why are you crying?', 'かなしいから', '_ ないてるの？'],
  ['why', "Because I'm happy.", '😄', 'Why are you smiling?', 'うれしいから', '_ わらってるの？'],
  ['why', "Because I'm hot.", '🥵', 'Why do you want water?', 'あついから', '_ みずが ほしいの？'],
  ['why', "Because I'm cold.", '🥶', 'Why do you want tea?', 'さむいから', '_ おちゃが ほしいの？'],
  ['why', "Because it's fun.", '🤩', 'Why do you like soccer?', 'たのしいから', '_ サッカーが すきなの？'],
  ['why', "Because it's cute.", '🐰', 'Why do you like rabbits?', 'かわいいから', '_ うさぎが すきなの？'],
  ['why', "Because it's raining.", '☔', 'Why are you at home?', 'あめが ふってるから', '_ いえに いるの？'],
  ['why', "Because I'm sick.", '🤒', 'Why are you in bed?', 'ぐあいが わるいから', '_ ベッドに いるの？'],

  ['how', 'By bus.', '🚌', 'How do you go?', 'バスで', '_ いく？'],
  ['how', 'By bike.', '🚲', 'How do you go?', 'じてんしゃで', '_ いく？'],
  ['how', 'By train.', '🚆', 'How do you go?', 'でんしゃで', '_ いく？'],
  ['how', 'By car.', '🚙', 'How do you go?', 'くるまで', '_ いく？'],
  ['how', 'By plane.', '✈️', 'How do you go?', 'ひこうきで', '_ いく？'],
  ['how', 'By boat.', '⛵', 'How do you go?', 'ふねで', '_ いく？'],
  ['how', 'On foot.', '🚶', 'How do you go?', 'あるいて', '_ いく？'],
  ['how', 'With chopsticks.', '🥢', 'How do you eat it?', 'おはしで', '_ たべる？'],
  ['how', 'With a spoon.', '🥄', 'How do you eat it?', 'スプーンで', '_ たべる？'],
  ['how', 'With a pencil.', '✏️', 'How do you draw it?', 'えんぴつで', '_ かく？'],

  ['how_many', 'One.', '🍎', 'How many apples?', '1こ', 'りんごは _？'],
  ['how_many', 'Two.', '🍌🍌', 'How many bananas?', '2ほん', 'バナナは _？'],
  ['how_many', 'Three.', '🥚🥚🥚', 'How many eggs?', '3こ', 'たまごは _？'],
  ['how_many', 'Two.', '⚽⚽', 'How many balls?', '2こ', 'ボールは _？'],
  ['how_many', 'Three.', '🍓🍓🍓', 'How many strawberries?', '3こ', 'いちごは _？'],
  ['how_many', 'Four.', '⭐⭐⭐⭐', 'How many stars?', '4こ', 'ほしは _？'],
  ['how_many', 'Four.', '🍩🍩🍩🍩', 'How many donuts?', '4こ', 'ドーナツは _？'],
  ['how_many', 'Three.', '🎈🎈🎈', 'How many balloons?', '3こ', 'ふうせんは _？'],

  ['how_much', '100 yen.', '🍬', 'How much is this?', '100えん', 'これは _？'],
  ['how_much', '200 yen.', '🥤', 'How much is this?', '200えん', 'これは _？'],
  ['how_much', '300 yen.', '🍦', 'How much is this?', '300えん', 'これは _？'],
  ['how_much', '500 yen.', '🍰', 'How much is this?', '500えん', 'これは _？'],
  ['how_much', '1,000 yen.', '🧸', 'How much is this?', '1000えん', 'これは _？'],
  ['how_much', '10 yen.', '🪙', 'How much is this?', '10えん', 'これは _？'],
  ['how_much', '50 yen.', '🍭', 'How much is this?', '50えん', 'これは _？'],
  ['how_much', '400 yen.', '🍔', 'How much is this?', '400えん', 'これは _？'],

  ['how_old', "I'm seven.", '🧒', 'How old are you?', '7さい', 'きみは _？'],
  ['how_old', "I'm eight.", '👧', 'How old are you?', '8さい', 'きみは _？'],
  ['how_old', "I'm ten.", '👦', 'How old are you?', '10さい', 'きみは _？'],
  ['how_old', "He's one.", '👶', 'How old is he?', '1さい', 'あの こは _？'],
  ['how_old', "She's five.", '👧', 'How old is she?', '5さい', 'あの こは _？'],
  ['how_old', "He's three.", '🐶', 'How old is your dog?', '3さい', 'いぬは _？'],
  ['how_old', "She's two.", '🐱', 'How old is your cat?', '2さい', 'ねこは _？'],
  ['how_old', "He's six.", '👦', 'How old is he?', '6さい', 'あの こは _？'],
].map(([w, a, e, q, aj, qj], i) => ({ id: 1000 + i, w, a, e, q, aj, qj, ja: `${qj.replace('_', WORDS[w].ja)} － ${aj}`, hard: false }));
/* 答えのどこを見るか（ひらがな） */
const CLUES_EASY = { what: 'もの', who: 'ひと', where: 'ばしょ', when: 'とき', why: 'りゆう', how: 'やりかた', how_many: 'かず', how_much: 'ねだん', how_old: 'とし' };
const EASY_STAGES = [
  { id: 1, name: 'もの と ひと', words: ['what', 'who'] },
  { id: 2, name: 'どこかな の おか', words: ['what', 'who', 'where'] },
  { id: 3, name: 'いつかな の まち', words: ['who', 'where', 'when'] },
  { id: 4, name: 'なぜなぜ の もり', words: ['when', 'why', 'how'] },
  { id: 5, name: 'かず と おかね', words: ['how_many', 'how_much', 'how_old'] },
  { id: 6, name: '6つの とう', words: ['what', 'who', 'where', 'when', 'why', 'how'] },
].map((s, i) => { const { sky, hill, far } = STAGES[[0, 4, 1, 3, 5, 2][i]]; return { sky, hill, far, ...s }; });
/* wait=敵が途中で止まって待つ（時間切れ・ゲームオーバーなし） lanes=横にならぶ数 max=同時に出る数 */
const LEVELS = {
  first:  { icon: '🌱', name: 'はじめて', note: 'えいごが よめなくても OK', bank: EASY, stages: EASY_STAGES, waves: 3, kana: true, wait: true, lanes: 2, max: 2, next: 'easy' },
  easy:   { icon: '🌼', name: 'やさしい', note: 'みじかい えいごで ゆっくり', bank: EASY, stages: EASY_STAGES, waves: 3, kana: true, lanes: 2, max: 3, next: 'normal', prev: 'first' },
  normal: { icon: '🔥', name: 'ふつう', note: '13種類の疑問詞・時間との勝負', bank: QUESTIONS, stages: STAGES, waves: 4, lanes: 3, max: 99, prev: 'easy' },
};
const ALL_Q = new Map([...QUESTIONS, ...EASY].map((q) => [q.id, q]));
if (typeof module !== 'undefined') module.exports = { EASY, EASY_STAGES, LEVELS };
