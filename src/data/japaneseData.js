(function () {
  const sigilCatalog = {
    doubleStrike: {
      id: 'doubleStrike',
      name: 'Bifurcated Brush',
      icon: '二連',
      short: 'Hits Twice',
      color: '#ff6b6b',
      desc: 'Strikes the Yokai twice with twin brush slashes.'
    },
    undying: {
      id: 'undying',
      name: 'Undying Scroll',
      icon: '不死',
      short: 'Returns to Hand',
      color: '#da77f2',
      desc: 'Returns to your hand once per turn after being cast.'
    },
    venomInk: {
      id: 'venomInk',
      name: 'Venom Ink',
      icon: '猛毒',
      short: '+3 Burn',
      color: '#ffa94d',
      desc: 'Applies +3 searing Burn damage over time.'
    },
    wispFinder: {
      id: 'wispFinder',
      name: 'Wisp Bearer',
      icon: '霊魂',
      short: 'Drops Wisp',
      color: '#74c0fc',
      desc: 'Spawns a Ghost Guide Wisp pickup on the battlefield.'
    },
    echoDraw: {
      id: 'echoDraw',
      name: 'Magpie Scroll',
      icon: '共鳴',
      short: 'Draw +1 Card',
      color: '#ffd43b',
      desc: 'Draws +1 extra Kana card immediately when cast.'
    },
    inkSurge: {
      id: 'inkSurge',
      name: 'Ink Fountain',
      icon: '湧墨',
      short: '+1 Spirit Ink',
      color: '#4dabf7',
      desc: 'Refunds +1 Spirit Ink when drawn from memory without Ghost Guide.'
    },
    thornWard: {
      id: 'thornWard',
      name: 'Iron Bristle',
      icon: '鉄壁',
      short: '+4 Thorns',
      color: '#69db7c',
      desc: 'Grants +4 Thorns this turn, reflecting damage back at attackers.'
    },
    wordCatalyst: {
      id: 'wordCatalyst',
      name: 'Word Catalyst',
      icon: '言霊',
      short: '+0.5x Combo',
      color: '#38d9a9',
      desc: 'Adds +0.5x bonus multiplier when part of a 2+ Kana Word Combo.'
    },
    vitalityBloom: {
      id: 'vitalityBloom',
      name: 'Life Petal',
      icon: '治癒',
      short: 'Heal +4 HP',
      color: '#63e6be',
      desc: 'Restores +4 HP to your spirit when inscribed.'
    },
    xMultPrism: {
      id: 'xMultPrism',
      name: 'Polychrome Kotodama',
      icon: '極彩',
      short: 'x1.5 Total Mult',
      color: '#ff922b',
      desc: 'MULTIPLIES your entire spell or Word Combo multiplier by x1.5 (stacks multiplicatively!).'
    },
    mirrorBlueprint: {
      id: 'mirrorBlueprint',
      name: 'Shikigami Blueprint',
      icon: '写身',
      short: 'Copies Next Card',
      color: '#66d9e8',
      desc: 'Copies the base Attack and Sigil of the card to its right in a Word Combo!'
    },
    ouroborosInk: {
      id: 'ouroborosInk',
      name: 'Ouroboros Scroll',
      icon: '輪廻',
      short: 'Perm +2 ATK',
      color: '#f783ac',
      desc: 'Permanently gains +2 Base Attack for the entire run every time you cast it!'
    }
  };

  const hiraganaBase = [
    ['あ', 'a', 'vowel'], ['い', 'i', 'vowel'], ['う', 'u', 'vowel'], ['え', 'e', 'vowel'], ['お', 'o', 'vowel'],
    ['か', 'ka', 'k'], ['き', 'ki', 'k'], ['く', 'ku', 'k'], ['け', 'ke', 'k'], ['こ', 'ko', 'k'],
    ['さ', 'sa', 's'], ['し', 'shi', 's'], ['す', 'su', 's'], ['せ', 'se', 's'], ['そ', 'so', 's'],
    ['た', 'ta', 't'], ['ち', 'chi', 't'], ['つ', 'tsu', 't'], ['て', 'te', 't'], ['と', 'to', 't'],
    ['な', 'na', 'n'], ['に', 'ni', 'n'], ['ぬ', 'nu', 'n'], ['ね', 'ne', 'n'], ['の', 'no', 'n'],
    ['は', 'ha', 'h'], ['ひ', 'hi', 'h'], ['ふ', 'fu', 'h'], ['へ', 'he', 'h'], ['ほ', 'ho', 'h'],
    ['ま', 'ma', 'm'], ['み', 'mi', 'm'], ['む', 'mu', 'm'], ['め', 'me', 'm'], ['も', 'mo', 'm'],
    ['や', 'ya', 'y'], ['ゆ', 'yu', 'y'], ['よ', 'yo', 'y'],
    ['ら', 'ra', 'r'], ['り', 'ri', 'r'], ['る', 'ru', 'r'], ['れ', 're', 'r'], ['ろ', 'ro', 'r'],
    ['わ', 'wa', 'w'], ['を', 'wo', 'w'], ['ん', 'n', 'w']
  ];

  const hiraganaDakuten = [
    ['が', 'ga'], ['ぎ', 'gi'], ['ぐ', 'gu'], ['げ', 'ge'], ['ご', 'go'],
    ['ざ', 'za'], ['じ', 'ji'], ['ず', 'zu'], ['ぜ', 'ze'], ['ぞ', 'zo'],
    ['だ', 'da'], ['ぢ', 'di'], ['づ', 'du'], ['で', 'de'], ['ど', 'do'],
    ['ば', 'ba'], ['び', 'bi'], ['ぶ', 'bu'], ['べ', 'be'], ['ぼ', 'bo'],
    ['ぱ', 'pa'], ['ぴ', 'pi'], ['ぷ', 'pu'], ['ぺ', 'pe'], ['ぽ', 'po']
  ];

  const katakanaBase = [
    ['ア', 'a', 'vowel'], ['イ', 'i', 'vowel'], ['ウ', 'u', 'vowel'], ['エ', 'e', 'vowel'], ['オ', 'o', 'vowel'],
    ['カ', 'ka', 'k'], ['キ', 'ki', 'k'], ['ク', 'ku', 'k'], ['ケ', 'ke', 'k'], ['コ', 'ko', 'k'],
    ['サ', 'sa', 's'], ['シ', 'shi', 's'], ['ス', 'su', 's'], ['セ', 'se', 's'], ['ソ', 'so', 's'],
    ['タ', 'ta', 't'], ['チ', 'chi', 't'], ['ツ', 'tsu', 't'], ['テ', 'te', 't'], ['ト', 'to', 't'],
    ['ナ', 'na', 'n'], ['ニ', 'ni', 'n'], ['ヌ', 'nu', 'n'], ['ネ', 'ne', 'n'], ['ノ', 'no', 'n'],
    ['ハ', 'ha', 'h'], ['ヒ', 'hi', 'h'], ['フ', 'fu', 'h'], ['ヘ', 'he', 'h'], ['ホ', 'ho', 'h'],
    ['マ', 'ma', 'm'], ['ミ', 'mi', 'm'], ['ム', 'mu', 'm'], ['メ', 'me', 'm'], ['モ', 'mo', 'm'],
    ['ヤ', 'ya', 'y'], ['ユ', 'yu', 'y'], ['ヨ', 'yo', 'y'],
    ['ラ', 'ra', 'r'], ['リ', 'ri', 'r'], ['ル', 'ru', 'r'], ['レ', 're', 'r'], ['ロ', 'ro', 'r'],
    ['ワ', 'wa', 'w'], ['ヲ', 'wo', 'w'], ['ン', 'n', 'w']
  ];

  const katakanaDakuten = [
    ['ガ', 'ga'], ['ギ', 'gi'], ['グ', 'gu'], ['ゲ', 'ge'], ['ゴ', 'go'],
    ['ザ', 'za'], ['ジ', 'ji'], ['ズ', 'zu'], ['ゼ', 'ze'], ['ゾ', 'zo'],
    ['ダ', 'da'], ['デ', 'de'], ['ド', 'do'],
    ['バ', 'ba'], ['ビ', 'bi'], ['ブ', 'bu'], ['ベ', 'be'], ['ボ', 'bo'],
    ['パ', 'pa'], ['ピ', 'pi'], ['プ', 'pu'], ['ペ', 'pe'], ['ポ', 'po'],
    ['ー', 'long']
  ];

  const smallKanaMap = {
    'ゃ': { base: 'や', romaji: 'small ya' },
    'ゅ': { base: 'ゆ', romaji: 'small yu' },
    'ょ': { base: 'よ', romaji: 'small yo' },
    'っ': { base: 'つ', romaji: 'small tsu' },
    'ぁ': { base: 'あ', romaji: 'small a' },
    'ぃ': { base: 'い', romaji: 'small i' },
    'ぅ': { base: 'う', romaji: 'small u' },
    'ぇ': { base: 'え', romaji: 'small e' },
    'ぉ': { base: 'お', romaji: 'small o' },
    'ャ': { base: 'ヤ', romaji: 'small ya' },
    'ュ': { base: 'ユ', romaji: 'small yu' },
    'ョ': { base: 'ヨ', romaji: 'small yo' },
    'ッ': { base: 'ツ', romaji: 'small tsu' },
    'ァ': { base: 'ア', romaji: 'small a' },
    'ィ': { base: 'イ', romaji: 'small i' },
    'ゥ': { base: 'ウ', romaji: 'small u' },
    'ェ': { base: 'エ', romaji: 'small e' },
    'ォ': { base: 'オ', romaji: 'small o' },
    'ー': { base: 'ー', romaji: 'long' }
  };

  const romajiLookup = {};
  [...hiraganaBase, ...hiraganaDakuten, ...katakanaBase, ...katakanaDakuten].forEach(([ch, rom]) => {
    romajiLookup[ch] = rom;
  });
  Object.keys(smallKanaMap).forEach((ch) => {
    romajiLookup[ch] = smallKanaMap[ch].romaji;
  });

  const impactStyles = {
    slash: { id: 'slash', label: 'Katana Razor', color: '#ff6b6b' },
    crush: { id: 'crush', label: 'Kanabō Quake', color: '#ffa94d' },
    ensoNova: { id: 'ensoNova', label: 'Ensō Starburst', color: '#da77f2' },
    galeFlurry: { id: 'galeFlurry', label: 'Tempest Crescent', color: '#38d9a9' },
    arcanePillar: { id: 'arcanePillar', label: 'Kotodama Pillar', color: '#f4c472' }
  };

  const ensoChars = new Set(['ぱ', 'ぴ', 'ぷ', 'ぺ', 'ぽ', 'パ', 'ピ', 'プ', 'ペ', 'ポ']);
  const dakutenChars = new Set([
    'が', 'ぎ', 'ぐ', 'げ', 'ご', 'ざ', 'じ', 'ず', 'ぜ', 'ぞ', 'だ', 'ぢ', 'づ', 'で', 'ど', 'ば', 'び', 'ぶ', 'べ', 'ぼ',
    'ガ', 'ギ', 'グ', 'ゲ', 'ゴ', 'ザ', 'ジ', 'ズ', 'ゼ', 'ゾ', 'ダ', 'デ', 'ド', 'バ', 'ビ', 'ブ', 'ベ', 'ボ'
  ]);

  function getKanaImpactStyle(kana, romaji) {
    if (ensoChars.has(kana)) return 'ensoNova';
    if (dakutenChars.has(kana)) return 'crush';
    if (/^(k|t|ch|ts)/.test(romaji)) return 'slash';
    if (/^(s|sh|h|f|r)/.test(romaji)) return 'galeFlurry';
    return 'arcanePillar';
  }

  const defaultSigilAssignments = {
    'あ': 'wordCatalyst', 'い': 'echoDraw', 'う': 'vitalityBloom', 'お': 'thornWard',
    'か': 'doubleStrike', 'き': 'inkSurge', 'く': 'venomInk', 'こ': 'mirrorBlueprint',
    'さ': 'doubleStrike', 'し': 'venomInk', 'す': 'echoDraw', 'そ': 'wispFinder',
    'た': 'doubleStrike', 'ち': 'ouroborosInk', 'つ': 'undying', 'て': 'echoDraw', 'と': 'wordCatalyst',
    'な': 'vitalityBloom', 'に': 'echoDraw', 'ね': 'wispFinder', 'の': 'undying',
    'は': 'xMultPrism', 'ひ': 'venomInk', 'ふ': 'wispFinder', 'ほ': 'vitalityBloom',
    'ま': 'thornWard', 'み': 'vitalityBloom', 'め': 'echoDraw', 'も': 'undying',
    'や': 'doubleStrike', 'ゆ': 'vitalityBloom', 'よ': 'wispFinder',
    'ら': 'xMultPrism', 'り': 'inkSurge', 'る': 'undying', 'れ': 'echoDraw',
    'わ': 'xMultPrism', 'ん': 'inkSurge',
    'が': 'doubleStrike', 'ぎ': 'thornWard', 'ぐ': 'ouroborosInk', 'げ': 'vitalityBloom', 'ご': 'wordCatalyst',
    'ざ': 'venomInk', 'じ': 'wispFinder', 'ず': 'xMultPrism', 'ぜ': 'echoDraw',
    'だ': 'doubleStrike', 'で': 'inkSurge', 'ど': 'thornWard',
    'ば': 'doubleStrike', 'び': 'venomInk', 'ぶ': 'thornWard',
    'ぱ': 'xMultPrism', 'ぴ': 'echoDraw', 'ぷ': 'wispFinder', 'ぽ': 'vitalityBloom',
    'ア': 'doubleStrike', 'イ': 'echoDraw', 'ウ': 'thornWard', 'オ': 'wordCatalyst',
    'カ': 'doubleStrike', 'キ': 'inkSurge', 'ク': 'venomInk', 'コ': 'mirrorBlueprint',
    'サ': 'doubleStrike', 'シ': 'thornWard', 'ス': 'xMultPrism', 'ソ': 'venomInk',
    'タ': 'doubleStrike', 'チ': 'ouroborosInk', 'ツ': 'doubleStrike', 'ト': 'wordCatalyst',
    'ナ': 'echoDraw', 'ニ': 'vitalityBloom', 'ノ': 'echoDraw',
    'ハ': 'xMultPrism', 'ヒ': 'vitalityBloom', 'フ': 'venomInk',
    'マ': 'wispFinder', 'ミ': 'vitalityBloom', 'ム': 'thornWard',
    'ラ': 'xMultPrism', 'リ': 'inkSurge', 'ル': 'undying', 'レ': 'echoDraw',
    'ワ': 'xMultPrism', 'ン': 'inkSurge', 'ー': 'xMultPrism',
    'ガ': 'doubleStrike', 'ギ': 'inkSurge', 'グ': 'venomInk', 'ダ': 'doubleStrike',
    'ド': 'thornWard', 'バ': 'thornWard', 'パ': 'doubleStrike', 'ピ': 'echoDraw'
  };

  const allCharacterEntries = [
    ...hiraganaBase.map(([k, r]) => ({ kana: k, romaji: r, script: 'Hiragana' })),
    ...hiraganaDakuten.map(([k, r]) => ({ kana: k, romaji: r, script: 'Hiragana' })),
    ...katakanaBase.map(([k, r]) => ({ kana: k, romaji: r, script: 'Katakana' })),
    ...katakanaDakuten.map(([k, r]) => ({ kana: k, romaji: r, script: 'Katakana' }))
  ];

  const characterTileCatalog = {};
  allCharacterEntries.forEach((entry, idx) => {
    const mode = idx % 4;
    let attack = 5;
    let block = 0;
    let element = 'flame';
    if (mode === 1) {
      attack = 3;
      block = 4;
      element = 'tide';
    } else if (mode === 2) {
      attack = 6;
      block = 0;
      element = 'storm';
    } else if (mode === 3) {
      attack = 2;
      block = 5;
      element = 'wind';
    }
    const sigil = defaultSigilAssignments[entry.kana] || null;
    const impactType = getKanaImpactStyle(entry.kana, entry.romaji);
    characterTileCatalog[entry.kana] = {
      kana: entry.kana,
      romaji: entry.romaji,
      script: entry.script,
      cost: 1,
      attack,
      block,
      element,
      sigil,
      impactType,
      impactLabel: impactStyles[impactType].label
    };
  });

  const curatedLexiconNotes = {
    'こんにちは': {
      pos: 'Phrase / Daytime Greeting',
      note: 'Literally means "As for today..." (今日は), which is why the final "wa" sound is traditionally written with the topic particle は (ha)!',
      examples: [
        { jp: 'こんにちは、お元気ですか。', rom: 'Konnichiwa, ogenki desu ka.', en: 'Hello, how are you doing?' },
        { jp: '先生に「こんにちは」と言いました。', rom: 'Sensei ni "konnichiwa" to iimashita.', en: 'I said "hello" to the teacher.' }
      ]
    },
    'ありがとう': {
      pos: 'Phrase / Gratitude',
      note: 'Comes from 有難い (arigatai), literally meaning "rare / hard to exist"—expressing how precious someone\'s kindness is.',
      examples: [
        { jp: '手伝ってくれてありがとう！', rom: 'Tetsudatte kurete arigatou!', en: 'Thank you for helping me!' },
        { jp: 'いつもありがとうございます。', rom: 'Itsumo arigatou gozaimasu.', en: 'Thank you very much as always. (Polite)' }
      ]
    },
    'みず': {
      pos: 'Noun (JLPT N5)',
      note: 'Refers specifically to cool/cold or room-temperature water. For hot water, Japanese uses a completely different word: お湯 (oyu).',
      examples: [
        { jp: '冷たい水を飲みます。', rom: 'Tsumetai mizu wo nomimasu.', en: 'I drink cold water.' },
        { jp: 'お水をください。', rom: 'Omizu wo kudasai.', en: 'Water, please.' }
      ]
    },
    'かぜ': {
      pos: 'Noun (JLPT N5)',
      note: 'Written 風 for wind/breeze; homophone 風邪 (kaze) also means catching a common cold!',
      examples: [
        { jp: '今日は風が強いです。', rom: 'Kyou wa kaze ga tsuyoi desu.', en: 'The wind is strong today.' },
        { jp: '春の風が気持ちいいです。', rom: 'Haru no kaze ga kimochi ii desu.', en: 'The spring breeze feels pleasant.' }
      ]
    },
    'さくら': {
      pos: 'Noun • Cultural Icon',
      note: 'Cherry blossoms symbolize renewal and the fleeting beauty of life (mono no aware) during spring hanami viewing.',
      examples: [
        { jp: '公園で桜が咲いています。', rom: 'Kouen de sakura ga saite imasu.', en: 'Cherry blossoms are blooming in the park.' },
        { jp: '桜の花びらが風に舞う。', rom: 'Sakura no hanabira ga kaze ni mau.', en: 'Cherry blossom petals dance in the wind.' }
      ]
    },
    'こころ': {
      pos: 'Noun (JLPT N4)',
      note: 'Encompasses heart, mind, spirit, and inner emotion all in one concept rather than just the physical organ.',
      examples: [
        { jp: '心から感謝します。', rom: 'Kokoro kara kansha shimasu.', en: 'I thank you from the bottom of my heart.' },
        { jp: '心を静かにする。', rom: 'Kokoro wo shizuka ni suru.', en: 'To calm one\'s mind and spirit.' }
      ]
    },
    'ひかり': {
      pos: 'Noun (JLPT N4)',
      note: 'Noun form derived from the verb 光る (hikaru, to shine/glitter). Used for sunlight, starlight, and hope.',
      examples: [
        { jp: '朝の光が部屋に入る。', rom: 'Asa no hikari ga heya ni hairu.', en: 'Morning light enters the room.' },
        { jp: '遠くに小さな光が見えます。', rom: 'Tooku ni chiisana hikari ga miemasu.', en: 'I can see a small light in the distance.' }
      ]
    },
    'かみなり': {
      pos: 'Noun (JLPT N4)',
      note: 'Etymologically comes from 神鳴り (kami-nari) — literally "the roaring of the gods"!',
      examples: [
        { jp: '急に雷が鳴りました。', rom: 'Kyuu ni kaminari ga narimashita.', en: 'Thunder suddenly roared.' },
        { jp: '雷の音が聞こえます。', rom: 'Kaminari no oto ga kikoemasu.', en: 'I can hear the sound of thunder.' }
      ]
    },
    'たべる': {
      pos: 'Ichidan Verb (JLPT N5)',
      note: 'Drop the final る (ru) and add ます (masu) for polite speech: 食べます (tabemasu), or 食べて (tabete) for requests.',
      examples: [
        { jp: '朝ごはんをもう食べましたか。', rom: 'Asagohan wo mou tabemashita ka.', en: 'Did you eat breakfast already?' },
        { jp: '一緒に晩ごはんを食べましょう。', rom: 'Issho ni bangohan wo tabemashou.', en: 'Let\'s eat dinner together.' }
      ]
    },
    'まもる': {
      pos: 'Godan Verb (JLPT N4)',
      note: 'Used both for physically defending/protecting someone AND for keeping promises or rules (約束を守る).',
      examples: [
        { jp: '友達を危険から守る。', rom: 'Tomodachi wo kiken kara mamoru.', en: 'Protect a friend from danger.' },
        { jp: '約束を必ず守ります。', rom: 'Yakusoku wo kanarazu mamorimasu.', en: 'I will definitely keep my promise.' }
      ]
    }
  };

  function buildAutoLexiconDetails(word, kanji, meaning) {
    if (curatedLexiconNotes[word]) return curatedLexiconNotes[word];

    const rom = Array.from(word).map((c) => romajiLookup[c] || c).join('');
    const isKata = /[\u30A0-\u30FF]/.test(word);
    const isVerb = meaning.startsWith('To ');
    const isAdj = !isVerb && /い$/.test(word) && word.length >= 3 && ['はやい', 'つよい', 'たかい', 'あつい', 'さむい', 'しろい', 'くろい', 'あかい', 'あおい', 'おおきい', 'ちいさい', 'あたらしい'].includes(word);

    if (isKata) {
      return {
        pos: 'Katakana Loanword (Gairaigo)',
        note: `Written in Katakana (${word}) to adapt foreign/fantasy terminology into Japanese mora rhythm. Notice how long vowels extend with ー.`,
        examples: [
          { jp: `${word}の力を使う！`, rom: `${rom} no chikara wo tsukau!`, en: `Unleash the power of ${meaning.toLowerCase()}!` },
          { jp: `このカードは「${word}」と読みます。`, rom: `Kono kaado wa "${rom}" to yomimasu.`, en: `This card is read as "${rom}" (${meaning}).` }
        ]
      };
    }

    if (isVerb) {
      const cleanVerb = meaning.replace(/^To\s+/i, '').toLowerCase();
      return {
        pos: 'Verb (Dictionary Form)',
        note: `Plain dictionary form (${kanji} / ${word}). Used in casual speech or before nouns; conjugate to polite -masu form in formal conversation.`,
        examples: [
          { jp: `今から${kanji}ことができます。`, rom: `Ima kara ${rom} koto ga dekimasu.`, en: `You can ${cleanVerb} starting from now.` },
          { jp: `毎日すこしずつ${word}練習をする。`, rom: `Mainichi sukoshi zutsu ${rom} renshuu wo suru.`, en: `Practice how to ${cleanVerb} little by little every day.` }
        ]
      };
    }

    if (isAdj) {
      const adjEn = meaning.toLowerCase();
      return {
        pos: 'I-Adjective (JLPT N5)',
        note: `Ends in い (-i), so it can directly modify a noun (${kanji}力) or finish a polite sentence simply by adding です (${word}です).`,
        examples: [
          { jp: `とても${kanji}ですね！`, rom: `Totemo ${rom} desu ne!`, en: `It is really ${adjEn}, isn't it!` },
          { jp: `前よりも${word}なりました。`, rom: `Mae yori mo ${rom.slice(0, -1)}ku narimashita.`, en: `It became more ${adjEn} than before.` }
        ]
      };
    }

    return {
      pos: 'Japanese Noun / Concept',
      note: `Core vocabulary written in Kanji as ${kanji} and read "${rom}". Connects with particles like が (subject), を (object), or の (of).`,
      examples: [
        { jp: `${kanji}の美しさを感じる。`, rom: `${rom} no utsukushisa wo kanjiru.`, en: `Feel the beauty of ${meaning.toLowerCase()}.` },
        { jp: `日本語でこれは「${word}」と言います。`, rom: `Nihongo de kore wa "${rom}" to iimasu.`, en: `In Japanese, this is called "${rom}" (${meaning}).` }
      ]
    };
  }

  const wordRawList = [
    ['ひ', '火', 'Fire / Sun'],
    ['き', '木', 'Tree / Spirit'],
    ['て', '手', 'Hand'],
    ['め', '目', 'Eye'],
    ['は', '葉', 'Leaf / Blade'],
    ['ち', '地', 'Earth / Blood'],
    ['や', '矢', 'Arrow'],
    ['ゆ', '湯', 'Hot Spring'],
    ['よ', '夜', 'Evening'],
    ['わ', '輪', 'Harmony Ring'],

    ['みず', '水', 'Water'],
    ['かぜ', '風', 'Wind'],
    ['やま', '山', 'Mountain'],
    ['かわ', '川', 'River'],
    ['そら', '空', 'Sky'],
    ['うみ', '海', 'Ocean'],
    ['はな', '花', 'Flower'],
    ['ねこ', '猫', 'Cat'],
    ['いぬ', '犬', 'Dog'],
    ['かみ', '神', 'Spirit / Kami'],
    ['つき', '月', 'Moon'],
    ['ほし', '星', 'Star'],
    ['ゆき', '雪', 'Snow'],
    ['あめ', '雨', 'Rain'],
    ['くも', '雲', 'Cloud'],
    ['もり', '森', 'Forest'],
    ['いし', '石', 'Stone'],
    ['つち', '土', 'Earth'],
    ['かね', '金', 'Gold'],
    ['ぎん', '銀', 'Silver'],
    ['てつ', '鉄', 'Iron'],
    ['とり', '鳥', 'Bird'],
    ['くま', '熊', 'Bear'],
    ['とら', '虎', 'Tiger'],
    ['りす', '栗鼠', 'Squirrel'],
    ['むし', '虫', 'Insect'],
    ['あか', '赤', 'Red'],
    ['あお', '青', 'Blue'],
    ['しろ', '白', 'White'],
    ['くろ', '黒', 'Black'],
    ['あさ', '朝', 'Morning'],
    ['ひる', '昼', 'Daytime'],
    ['よる', '夜', 'Night'],
    ['はる', '春', 'Spring'],
    ['なつ', '夏', 'Summer'],
    ['あき', '秋', 'Autumn'],
    ['ふゆ', '冬', 'Winter'],
    ['いま', '今', 'Now'],
    ['みち', '道', 'Path / Way'],
    ['まち', '町', 'Town'],
    ['いえ', '家', 'House'],
    ['へや', '部屋', 'Room'],
    ['まど', '窓', 'Window'],
    ['かぎ', '鍵', 'Key'],
    ['けん', '剣', 'Sword'],
    ['たて', '盾', 'Shield'],
    ['ゆみ', '弓', 'Bow'],
    ['こえ', '声', 'Voice'],
    ['おと', '音', 'Sound'],
    ['うた', '歌', 'Song'],
    ['ゆめ', '夢', 'Dream'],
    ['かげ', '影', 'Shadow'],
    ['こい', '恋', 'Love / Koi'],
    ['あい', '愛', 'Love'],
    ['とも', '友', 'Companion'],
    ['ひと', '人', 'Person'],
    ['くに', '国', 'Country'],
    ['ふね', '船', 'Ship'],
    ['はし', '橋', 'Bridge'],
    ['もも', '桃', 'Peach'],
    ['なし', '梨', 'Pear'],
    ['こめ', '米', 'Rice'],
    ['しお', '塩', 'Salt'],
    ['のむ', '飲む', 'To Drink'],
    ['みる', '見る', 'To See'],
    ['きく', '聞く', 'To Listen'],
    ['いく', '行く', 'To Go'],
    ['くる', '来る', 'To Come'],
    ['よむ', '読む', 'To Read'],
    ['かく', '書く', 'To Write'],
    ['とぶ', '飛ぶ', 'To Fly'],
    ['ねる', '寝る', 'To Sleep'],
    ['まつ', '待つ', 'To Wait'],
    ['かつ', '勝つ', 'To Win'],
    ['うつ', '撃つ', 'To Strike'],
    ['きる', '斬る', 'To Slash'],
    ['さく', '咲く', 'To Bloom'],
    ['すき', '好き', 'Fond / Like'],
    ['なに', '何', 'What'],
    ['どこ', '何処', 'Where'],
    ['だれ', '誰', 'Who'],
    ['いつ', '何時', 'When'],
    ['ここ', '此処', 'Here'],
    ['そこ', '其処', 'There'],
    ['これ', '此れ', 'This'],
    ['それ', '其れ', 'That'],

    ['こころ', '心', 'Heart / Mind'],
    ['ひかり', '光', 'Light'],
    ['ちから', '力', 'Power / Strength'],
    ['さくら', '桜', 'Cherry Blossom'],
    ['かたな', '刀', 'Katana Blade'],
    ['まほう', '魔法', 'Magic'],
    ['せかい', '世界', 'World'],
    ['みらい', '未来', 'Future'],
    ['じかん', '時間', 'Time'],
    ['てんき', '天気', 'Weather'],
    ['げんき', '元気', 'Vigor / Health'],
    ['あした', '明日', 'Tomorrow'],
    ['きのう', '昨日', 'Yesterday'],
    ['たべる', '食べる', 'To Eat'],
    ['はなす', '話す', 'To Speak'],
    ['まもる', '守る', 'To Protect'],
    ['なおす', '直す', 'To Heal'],
    ['いのる', '祈る', 'To Pray'],
    ['えらぶ', '選ぶ', 'To Choose'],
    ['かわる', '変わる', 'To Change'],
    ['おわる', '終わる', 'To End'],
    ['おどる', '踊る', 'To Dance'],
    ['はしる', '走る', 'To Run'],
    ['およぐ', '泳ぐ', 'To Swim'],
    ['つくる', '作る', 'To Craft'],
    ['わかる', '分かる', 'To Understand'],
    ['はやい', '速い', 'Fast'],
    ['つよい', '強い', 'Strong'],
    ['たかい', '高い', 'High / Tall'],
    ['あつい', '熱い', 'Hot'],
    ['さむい', '寒い', 'Cold'],
    ['しろい', '白い', 'White'],
    ['くろい', '黒い', 'Black'],
    ['あかい', '赤い', 'Red'],
    ['あおい', '青い', 'Blue'],
    ['くすり', '薬', 'Medicine'],
    ['きけん', '危険', 'Danger'],
    ['じゆう', '自由', 'Freedom'],
    ['いのち', '命', 'Life'],
    ['きつね', '狐', 'Fox'],
    ['てんぐ', '天狗', 'Tengu'],
    ['おかし', 'お菓子', 'Sweets'],
    ['おちゃ', 'お茶', 'Green Tea'],
    ['くるま', '車', 'Chariot / Car'],
    ['でんき', '電気', 'Electricity'],
    ['ひみつ', '秘密', 'Secret'],
    ['こおり', '氷', 'Ice'],
    ['ほのお', '炎', 'Blaze / Flame'],
    ['あらし', '嵐', 'Tempest'],
    ['だいち', '大地', 'Great Earth'],
    ['たいこ', '太鼓', 'Taiko Drum'],

    ['こんにちは', '今日は', 'Hello / Good Day'],
    ['こんにちわ', '今日は', 'Hello / Good Day'],
    ['ありがとう', '有難う', 'Thank You'],
    ['さようなら', '左様なら', 'Farewell'],
    ['おはよう', 'お早う', 'Good Morning'],
    ['こんばんは', '今晩は', 'Good Evening'],
    ['こんばんわ', '今晩は', 'Good Evening'],
    ['おやすみ', 'お休み', 'Good Night'],
    ['すみません', '済みません', 'Excuse Me'],
    ['ともだち', '友達', 'Friend'],
    ['せんせい', '先生', 'Teacher / Master'],
    ['まいにち', '毎日', 'Every Day'],
    ['たたかう', '戦う', 'To Fight'],
    ['しんじる', '信じる', 'To Believe'],
    ['はじめる', '始める', 'To Begin'],
    ['つづける', '続ける', 'To Continue'],
    ['しらべる', '調べる', 'To Investigate'],
    ['かみなり', '雷', 'Thunder / Lightning'],
    ['おおきい', '大きい', 'Big / Colossal'],
    ['ちいさい', '小さい', 'Small'],
    ['あたらしい', '新しい', 'New'],
    ['あんぜん', '安全', 'Safety'],
    ['やくそく', '約束', 'Promise'],
    ['けいけん', '経験', 'Experience'],
    ['たいよう', '太陽', 'The Sun'],
    ['つきかげ', '月影', 'Moonlight'],
    ['やまかぜ', '山風', 'Mountain Wind'],
    ['はなびら', '花びら', 'Flower Petal'],

    ['アイ', '愛', 'Eye / Love'],
    ['キ', '気', 'Ki Energy'],
    ['ヒ', '火', 'Fire Spark'],
    ['アイス', '氷', 'Ice'],
    ['ソード', '剣', 'Sword'],
    ['ヒール', '癒', 'Heal'],
    ['バリア', '盾', 'Barrier'],
    ['パワー', '力', 'Power'],
    ['ファイア', '炎', 'Fire Spell'],
    ['シールド', '盾', 'Shield'],
    ['サンダー', '雷', 'Thunder'],
    ['ストーム', '嵐', 'Storm'],
    ['ドラゴン', '竜', 'Dragon'],
    ['マジック', '魔', 'Magic'],
    ['クリスタル', '晶', 'Crystal'],
    ['エナジー', '気', 'Energy'],
    ['カタナ', '刀', 'Katana'],
    ['サクラ', '桜', 'Sakura']
  ];

  const wordDictionary = {};
  const wordList = wordRawList.map(([word, kanji, meaning]) => {
    const chars = Array.from(word);
    const len = chars.length;
    let multiplier = 1.0;
    if (len === 1) multiplier = 1.15;
    else if (len === 2) multiplier = 1.75;
    else if (len === 3) multiplier = 2.4;
    else if (len === 4) multiplier = 3.2;
    else multiplier = 4.2;

    const romajiParts = chars.map((ch) => (romajiLookup[ch] || ch).toUpperCase());
    const details = buildAutoLexiconDetails(word, kanji, meaning);

    const entry = {
      word,
      chars,
      romajiChain: romajiParts.join(' · '),
      romajiPlain: chars.map((ch) => romajiLookup[ch] || ch).join(''),
      length: len,
      kanji,
      meaning,
      multiplier,
      pos: details.pos,
      note: details.note,
      examples: details.examples
    };
    wordDictionary[word] = entry;
    return entry;
  });

  const multiCharWords = wordList.filter((w) => w.length >= 2);

  const deckPresets = [
    {
      id: 'greetingNature',
      name: 'Konnichiwa & Elements',
      jpName: '言霊・自然',
      badge: 'Balanced Combo',
      desc: 'Packed with high-synergy Hiragana tiles to form KONNICHIWA, MIZU, KAZE, HIKARI, KOKORO, SAKURA, and KAMINARI!',
      cards: [
        'こ', 'ん', 'に', 'ち', 'は', 'わ',
        'み', 'ず', 'か', 'ぜ', 'ひ', 'り',
        'ろ', 'こ', 'さ', 'く', 'ら', 'な',
        'ま', 'も', 'る', 'た', 'べ', 'う',
        'あ', 'が', 'と'
      ]
    },
    {
      id: 'samuraiStorm',
      name: 'Samurai Warlord',
      jpName: '武士・雷鳴',
      badge: 'Heavy Impact',
      desc: 'Slash & Quake dakuten runes forming KATANA, CHIKARA, TATAKAU, KAMINARI, HONOO, and TSUYOI.',
      cards: [
        'か', 'た', 'な', 'ち', 'ら', 'た',
        'う', 'み', 'り', 'ほ', 'の', 'お',
        'つ', 'よ', 'い', 'け', 'ん', 'き',
        'る', 'が', 'だ', 'ば', 'ぱ', 'ひ', 'め'
      ]
    },
    {
      id: 'katakanaArcane',
      name: 'Katakana Spellweaver',
      jpName: '異界・魔導',
      badge: 'Katakana Combos',
      desc: 'Spellcraft Katakana loanwords like AISU (Ice), SOODO (Sword), HIIRU (Heal), BARIA, PAWAA, SAKURA, and KATANA.',
      cards: [
        'ア', 'イ', 'ス', 'ソ', 'ー', 'ド',
        'ヒ', 'ー', 'ル', 'バ', 'リ', 'ア',
        'パ', 'ワ', 'サ', 'ク', 'ラ', 'カ',
        'タ', 'ナ', 'キ', 'マ', 'ジ', 'ン'
      ]
    }
  ];

  const playerClasses = [
    {
      id: 'wordweaver',
      name: 'Kotodama Wordweaver',
      jpTitle: '言霊師',
      accent: '#f4c472',
      maxHp: 78,
      baseMana: 3,
      extraHandSize: 1,
      starterRelicId: 'anagramWeaver',
      presetId: 'greetingNature',
      passiveTitle: 'Escalating Prose',
      passiveDesc: '+1 Hand Size. Every 2+ Kana Word Combo permanently adds +0.18x to ALL future Word Combos for the entire run!'
    },
    {
      id: 'bladeSaint',
      name: 'Kengō Blade Saint',
      jpTitle: '剣豪',
      accent: '#ff6b6b',
      maxHp: 82,
      baseMana: 3,
      extraHandSize: 0,
      starterRelicId: 'katanaResonance',
      presetId: 'samuraiStorm',
      passiveTitle: 'Thousand Cuts Fury',
      passiveDesc: 'Each hit in a turn escalates damage by +15% Chain Fury (stacks across multi-hit words!), and 90%+ calligraphy permanently grants +1 ATK.'
    },
    {
      id: 'shadowOnmyoji',
      name: 'Shadow Onmyōji',
      jpTitle: '陰陽師',
      accent: '#da77f2',
      maxHp: 72,
      baseMana: 3,
      extraHandSize: 0,
      starterRelicId: 'kaguraBell',
      presetId: 'greetingNature',
      passiveTitle: 'Twin Shikigami Infusion',
      passiveDesc: 'Sigil cards deal +3 Base Attack. Infusing at Sigil Stones ALSO duplicates the newly infused card and buffs it by +4 ATK!'
    },
    {
      id: 'oniBerserker',
      name: 'Oni Flame Juggernaut',
      jpTitle: '鬼神',
      accent: '#ffa94d',
      maxHp: 98,
      baseMana: 3,
      extraHandSize: 0,
      starterRelicId: 'infernoSutra',
      presetId: 'samuraiStorm',
      passiveTitle: 'Hellfire Armor',
      passiveDesc: '98 Max HP. Dakuten & Ensō runes deal +50% damage, and whenever Burn damages an enemy you gain 50% of that Burn as Shield!'
    },
    {
      id: 'gairaigoAlchemist',
      name: 'Gairaigo Alchemist',
      jpTitle: '錬金術師',
      accent: '#4dabf7',
      maxHp: 76,
      baseMana: 4,
      extraHandSize: 0,
      starterRelicId: 'bilingualPrism',
      presetId: 'katakanaArcane',
      passiveTitle: 'Vowel Prism Core',
      passiveDesc: 'Starts with 4 Max Spirit Ink! Vowels (A, I, U, E, O) and Long Dash (LONG) multiply Word Combos by an extra x1.25 each!'
    }
  ];

  const yokaiRoster = [
    {
      id: 'chochin',
      act: 1,
      name: 'Chōchin-Obake',
      jpName: '提灯妖怪',
      reading: 'chouchin obake',
      title: 'Act I • Haunted Paper Lantern',
      maxHp: 48,
      accent: '#ff7b54',
      svgType: 'lantern',
      moves: [
        { type: 'attack', label: 'Flicker Lash', damage: 7, block: 0 },
        { type: 'defendAttack', label: 'Paper Ward', damage: 5, block: 6 },
        { type: 'attack', label: 'Ghostly Ember', damage: 10, block: 0 }
      ]
    },
    {
      id: 'karakasa',
      act: 1,
      name: 'Karakasa-Kozō',
      jpName: '唐傘小僧',
      reading: 'karakasa kozou',
      title: 'Act I • Hopping Umbrella Spirit',
      maxHp: 64,
      accent: '#ffa94d',
      svgType: 'lantern',
      moves: [
        { type: 'attack', label: 'Ribbed Spin', damage: 9, block: 0 },
        { type: 'buff', label: 'Oiled Canopy', damage: 0, block: 9, buffAttack: 2 },
        { type: 'attack', label: 'Skewer Hop', damage: 12, block: 0 }
      ]
    },
    {
      id: 'kappa',
      act: 1,
      name: 'Kappa Trickster',
      jpName: '河童',
      reading: 'kappa',
      title: 'Act I • River Basin Guardian',
      maxHp: 82,
      accent: '#38d9a9',
      svgType: 'kappa',
      moves: [
        { type: 'defendAttack', label: 'Shell Guard', damage: 7, block: 10 },
        { type: 'attack', label: 'Whirlpool Slam', damage: 12, block: 0 },
        { type: 'buff', label: 'River Dish Surge', damage: 0, block: 8, buffAttack: 3 }
      ]
    },
    {
      id: 'rokurokubi',
      act: 1,
      name: 'Rokurokubi',
      jpName: 'ろくろ首',
      reading: 'rokurokubi',
      title: 'Act I • Coiling Shadow Stalker',
      maxHp: 98,
      accent: '#da77f2',
      svgType: 'kitsune',
      moves: [
        { type: 'attack', label: 'Serpent Snap', damage: 13, block: 0 },
        { type: 'defendAttack', label: 'Mist Coil', damage: 9, block: 10 },
        { type: 'attack', label: 'Strangle Whip', damage: 15, block: 0 }
      ]
    },
    {
      id: 'kitsune',
      act: 1,
      isBoss: true,
      name: 'Kitsunebi Nine-Tails',
      jpName: '九尾狐火',
      reading: 'kyuubi kitsunebi',
      title: 'ACT I BOSS • Nine-Tail Illusionist',
      maxHp: 135,
      accent: '#ffd43b',
      svgType: 'kitsune',
      moves: [
        { type: 'attack', label: 'Foxfire Volley', damage: 14, block: 0 },
        { type: 'defendAttack', label: 'Mirage Veil', damage: 10, block: 14 },
        { type: 'buff', label: 'Nine-Tail Awakening', damage: 0, block: 12, buffAttack: 4 },
        { type: 'attack', label: 'Celestial Foxfire', damage: 19, block: 0 }
      ]
    },
    {
      id: 'yukionna',
      act: 2,
      name: 'Yuki-Onna',
      jpName: '雪女',
      reading: 'yuki onna',
      title: 'Act II • Blizzard Empress',
      maxHp: 155,
      accent: '#74c0fc',
      svgType: 'kitsune',
      moves: [
        { type: 'defendAttack', label: 'Frost Veil', damage: 13, block: 15 },
        { type: 'attack', label: 'Icicle Lance', damage: 18, block: 0 },
        { type: 'attack', label: 'Whiteout Breath', damage: 21, block: 0 }
      ]
    },
    {
      id: 'kamaitachi',
      act: 2,
      name: 'Kamaitachi',
      jpName: '鎌鼬',
      reading: 'kamaitachi',
      title: 'Act II • Razor Whirlwind Weasel',
      maxHp: 178,
      accent: '#63e6be',
      svgType: 'tengu',
      moves: [
        { type: 'attack', label: 'Triple Sickle', damage: 19, block: 0 },
        { type: 'buff', label: 'Vacuum Vortex', damage: 0, block: 12, buffAttack: 5 },
        { type: 'attack', label: 'Gale Sever', damage: 24, block: 0 }
      ]
    },
    {
      id: 'nekomata',
      act: 2,
      name: 'Nekomata',
      jpName: '猫又',
      reading: 'nekomata',
      title: 'Act II • Twin-Tail Necro Cat',
      maxHp: 205,
      accent: '#e599f7',
      svgType: 'kitsune',
      moves: [
        { type: 'attack', label: 'Ghost Pounce', damage: 18, block: 0 },
        { type: 'defendAttack', label: 'Corpse Dance', damage: 15, block: 18 },
        { type: 'attack', label: 'Soul Scratch', damage: 24, block: 0 }
      ]
    },
    {
      id: 'tengu',
      act: 2,
      name: 'Daitengu Warlord',
      jpName: '大天狗',
      reading: 'daitengu',
      title: 'Act II • Mountain Gale Sovereign',
      maxHp: 240,
      accent: '#4dabf7',
      svgType: 'tengu',
      moves: [
        { type: 'attack', label: 'Tempest Fan', damage: 21, block: 0 },
        { type: 'buff', label: 'Hermit Stance', damage: 0, block: 20, buffAttack: 6 },
        { type: 'attack', label: 'Skyrend Dive', damage: 28, block: 0 }
      ]
    },
    {
      id: 'shutendoji',
      act: 2,
      isBoss: true,
      name: 'Shuten-Dōji',
      jpName: '酒呑童子',
      reading: 'shuten douji',
      title: 'ACT II BOSS • Demon King of Mt. Ōe',
      maxHp: 320,
      accent: '#ff4d6d',
      svgType: 'oni',
      moves: [
        { type: 'attack', label: 'Kanabō Quake', damage: 24, block: 0 },
        { type: 'defendAttack', label: 'Poison Sake Brew', damage: 18, block: 24 },
        { type: 'buff', label: 'Oni Blood Roar', damage: 0, block: 18, buffAttack: 7 },
        { type: 'attack', label: 'Mountain Shatter', damage: 34, block: 0 }
      ]
    },
    {
      id: 'jorogumo',
      act: 3,
      name: 'Jorōgumo',
      jpName: '絡新婦',
      reading: 'jorougumo',
      title: 'Act III • Silk-Weaving Spider Queen',
      maxHp: 370,
      accent: '#f783ac',
      svgType: 'lantern',
      moves: [
        { type: 'defendAttack', label: 'Iron Silk Cocoon', damage: 22, block: 28 },
        { type: 'attack', label: 'Venom Fang', damage: 30, block: 0 },
        { type: 'attack', label: 'brood Swarm', damage: 34, block: 0 }
      ]
    },
    {
      id: 'gashadokuro',
      act: 3,
      name: 'Gashadokuro',
      jpName: 'がしゃどくろ',
      reading: 'gashadokuro',
      title: 'Act III • Starving Giant Skeleton',
      maxHp: 450,
      accent: '#ced4da',
      svgType: 'oni',
      moves: [
        { type: 'defendAttack', label: 'Bone Ribcage', damage: 24, block: 35 },
        { type: 'attack', label: 'Colossal Jaw', damage: 36, block: 0 },
        { type: 'buff', label: 'Rattling Dread', damage: 0, block: 25, buffAttack: 9 }
      ]
    },
    {
      id: 'nue',
      act: 3,
      name: 'Nue Thundercloud',
      jpName: '鵺',
      reading: 'nue',
      title: 'Act III • Black-Cloud Chimera',
      maxHp: 520,
      accent: '#fcc419',
      svgType: 'tengu',
      moves: [
        { type: 'attack', label: 'Chimera Bolt', damage: 34, block: 0 },
        { type: 'buff', label: 'Miasma Cloud', damage: 0, block: 28, buffAttack: 10 },
        { type: 'attack', label: 'Imperial Nightmare', damage: 42, block: 0 }
      ]
    },
    {
      id: 'tamamo',
      act: 3,
      name: 'Tamamo-no-Mae',
      jpName: '玉藻前',
      reading: 'tamamo no mae',
      title: 'Act III • Golden-Fur Calamity',
      maxHp: 620,
      accent: '#ffd43b',
      svgType: 'kitsune',
      moves: [
        { type: 'defendAttack', label: 'Killing Stone Aura', damage: 32, block: 38 },
        { type: 'buff', label: 'Thousand-Year Hex', damage: 0, block: 30, buffAttack: 12 },
        { type: 'attack', label: 'Solar Eclipse Flare', damage: 48, block: 0 }
      ]
    },
    {
      id: 'orochi',
      act: 3,
      isBoss: true,
      name: 'Yamata-no-Orochi',
      jpName: '八岐大蛇',
      reading: 'yamata no orochi',
      title: 'FINAL BOSS • Eight-Headed Serpent God',
      maxHp: 850,
      accent: '#ff5c5c',
      svgType: 'oni',
      moves: [
        { type: 'attack', label: 'Eight-Jaw Barrage', damage: 38, block: 0 },
        { type: 'defendAttack', label: 'Kusanagi Scales', damage: 28, block: 48 },
        { type: 'buff', label: ' Calamity Tempest', damage: 0, block: 36, buffAttack: 14 },
        { type: 'attack', label: 'World-Ending Deluge', damage: 56, block: 0 }
      ]
    }
  ];

  const shrineBlessings = [
    {
      id: 'anagramWeaver',
      name: 'Kotodama Loom',
      jpName: '言霊・織機',
      tag: 'Word Sculptor',
      desc: 'Your FIRST single-card cast each turn costs 0 Spirit Ink and draws +1 replacement card to sculpt huge Word Combos!',
      icon: '織'
    },
    {
      id: 'kaguraBell',
      name: 'Sacred Kagura Bell',
      jpName: '神楽・鈴',
      tag: 'Sigil Doubler',
      desc: 'On your FIRST spell or Word Combo each turn, every Inscryption Sigil on those cards triggers TWICE!',
      icon: '鈴'
    },
    {
      id: 'calligraphyCrit',
      name: 'Vermilion Master Hanko',
      jpName: '極意・朱印',
      tag: 'Permanent Scaling',
      desc: 'Drawing any rune with 90%+ accuracy permanently upgrades that card with +2 Base Attack for the rest of the run!',
      icon: '印'
    },
    {
      id: 'dakutenFury',
      name: 'Oni Stolen Kanabō',
      jpName: '鬼神・金棒',
      tag: 'Dakuten Crusher',
      desc: 'Every Dakuten (゛) or Ensō (゜) rune shatters ALL Enemy Shield and deals +8 bonus Quake damage!',
      icon: '鬼'
    },
    {
      id: 'echoingVowel',
      name: 'Yamabiko Mountain Bell',
      jpName: '山彦・反響',
      tag: 'Echo Combo',
      desc: 'Word Combos with any repeated Kana (like KOKORO or TATAKAU) strike an extra time with every card in the word!',
      icon: '響'
    },
    {
      id: 'ironFortress',
      name: 'Aegis of Fudō',
      jpName: '不動・鉄鎧',
      tag: 'Bastion',
      desc: 'Your Shield no longer vanishes between turns — up to 22 unused Shield carries over into your next turn!',
      icon: '鎧'
    },
    {
      id: 'bloodInkPact',
      name: 'Crimson Blood-Ink Suzuri',
      jpName: '血墨・契約',
      tag: 'Cursed Pact',
      desc: 'At 0 Spirit Ink, you can still cast 1 extra spell or Word Combo per turn by paying 4 HP instead of Ink!',
      icon: '血'
    },
    {
      id: 'infernoSutra',
      name: 'Kagutsuchi Flame Sutra',
      jpName: '火神・経典',
      tag: 'Pyromancy',
      desc: 'Enemy Burn never decays, and casting any H-row or F-row rune immediately detonates 100% of their Burn!',
      icon: '炎'
    },
    {
      id: 'manekiBell',
      name: 'Golden Maneki-Neko',
      jpName: '招福・金猫',
      tag: 'Jackpot Tile',
      desc: 'Each turn, 1 random card in your hand becomes Lucky-Gilded (2x Attack & Shield, +1 Ink when cast)!',
      icon: '猫'
    },
    {
      id: 'lexiconBloom',
      name: 'First-Edition Grimoire',
      jpName: '初版・魔導',
      tag: 'Scholar Burst',
      desc: 'The first time you cast each distinct Word Combo in a battle, deal +15 True Damage (ignores Enemy Shield)!',
      icon: '書'
    },
    {
      id: 'zenshinInk',
      name: 'One-Stroke Zen Brush',
      jpName: '一筆・禅心',
      tag: 'Minimalist',
      desc: '1-stroke and 2-stroke Kana runes gain +4 Base Attack and grant +3 Shield when inscribed!',
      icon: '禅'
    },
    {
      id: 'grandOrator',
      name: 'Scroll of Epic Prose',
      jpName: '長編・巻物',
      tag: 'Big Words',
      desc: 'Forming any 3+ Kana Word Combo immediately refunds +1 Spirit Ink and heals +6 HP!',
      icon: '詩'
    },
    {
      id: 'ghostAlchemist',
      name: 'Blue-Flame Spirit Lantern',
      jpName: '青火・提灯',
      tag: 'Wisp Alchemy',
      desc: 'Ghost Guides cast at 0.85x power instead of 0.5x, and every stockpiled Ghost Guide grants +1 Thorns each turn!',
      icon: '灯'
    },
    {
      id: 'katanaResonance',
      name: 'Muramasa Razor Tsuba',
      jpName: '村正・鍔',
      tag: 'Blade Dancer',
      desc: 'Every Katana Razor (K-row & T-row) rune gains +3 Base Attack and inflicts +2 Burn on hit!',
      icon: '刀'
    },
    {
      id: 'tempestDancer',
      name: 'Fūjin Hurricane Fan',
      jpName: '風神・鉄扇',
      tag: 'Gale Flow',
      desc: 'Tempest Crescent (S, H, R row) runes grant +4 Shield, and your first Gale rune each turn draws +1 card!',
      icon: '扇'
    },
    {
      id: 'shikigamiDoll',
      name: 'Cursed Shikigami Effigy',
      jpName: '式神・形代',
      tag: 'Counterattack',
      desc: 'Whenever a Yokai attacks you, summon a counter-seal dealing 9 damage + 3 Burn back to them!',
      icon: '式'
    },
    {
      id: 'quicksilverTip',
      name: 'Swallowtail Swift Brush',
      jpName: '燕尾・神速',
      tag: 'Momentum',
      desc: 'Inscribing 3 Kana runes in a single turn surges your brush with +1 Spirit Ink (once per turn)!',
      icon: '燕'
    },
    {
      id: 'bilingualPrism',
      name: 'Twin-Script Jade Prism',
      jpName: '双字・勾玉',
      tag: 'Dual Script',
      desc: 'Starting a turn with BOTH Hiragana and Katakana in your hand grants +1 Spirit Ink and +7 Shield!',
      icon: '玉'
    },
    {
      id: 'suzuriInkstone',
      name: 'Ancient Obsidian Suzuri',
      jpName: '黒曜・大硯',
      tag: 'Pure Mana',
      desc: '+1 Max Spirit Ink every turn unconditionally.',
      icon: '墨'
    },
    {
      id: 'jadeBrush',
      name: 'Imperial Jade Brush',
      jpName: '翡翠・神筆',
      tag: 'Memory Mastery',
      desc: 'Pure memory casts (no Ghost Guide) surge from +15% to +40% bonus spell power!',
      icon: '筆'
    },
    {
      id: 'kitsuneMask',
      name: 'Nine-Tail Illusion Mask',
      jpName: '九尾・狐面',
      tag: 'Rune Ward',
      desc: 'Gain +4 Shield every single time you inscribe an individual Kana rune.',
      icon: '面'
    },
    {
      id: 'sakuraCharm',
      name: 'Eternal Sakura Omamori',
      jpName: '千本・桜守',
      tag: 'Vitality',
      desc: '+20 Max HP immediately, heal 22 HP now, and heal +4 HP at the start of every battle.',
      icon: '桜'
    },
    {
      id: 'thunderDrum',
      name: 'Raijin Storm Taiko',
      jpName: '雷神・大太鼓',
      tag: 'Chain Lightning',
      desc: 'Every 3rd consecutive rune streak calls down a 13-damage thunderbolt on the Yokai!',
      icon: '雷'
    },
    {
      id: 'scholarScroll',
      name: 'Infinite Kotodama Pouch',
      jpName: '無限・言霊袋',
      tag: 'Hand Size +2',
      desc: 'Draw up to 9 Kana Cards every turn instead of 7 for massive Scrabble word combinations!',
      icon: '袋'
    }
  ];

  function splitRunes(reading) {
    return Array.from(reading).map((ch) => ({
      kana: ch,
      romaji: romajiLookup[ch] || ch,
      isSmall: Boolean(smallKanaMap[ch] && ch !== 'ー'),
      compareGlyph: smallKanaMap[ch] ? smallKanaMap[ch].base : ch
    }));
  }

  function findFormableWordsInHand(handKanaArray) {
    const counts = {};
    handKanaArray.forEach((k) => {
      counts[k] = (counts[k] || 0) + 1;
    });

    const matches = [];
    for (let i = 0; i < multiCharWords.length; i++) {
      const w = multiCharWords[i];
      if (w.length > handKanaArray.length) continue;
      const needed = {};
      let ok = true;
      for (let j = 0; j < w.chars.length; j++) {
        const ch = w.chars[j];
        needed[ch] = (needed[ch] || 0) + 1;
        if ((counts[ch] || 0) < needed[ch]) {
          ok = false;
          break;
        }
      }
      if (ok) matches.push(w);
    }

    matches.sort((a, b) => b.length - a.length || b.multiplier - a.multiplier);
    return matches;
  }

  function computeHandWordHints(handCards, selectedIndices) {
    const allKana = handCards.map((c) => c.kana);
    const possibleWords = findFormableWordsInHand(allKana);

    const anyWordIndices = new Set();
    if (possibleWords.length > 0) {
      const neededUnion = new Set();
      possibleWords.forEach((w) => w.chars.forEach((ch) => neededUnion.add(ch)));
      handCards.forEach((c, idx) => {
        if (neededUnion.has(c.kana)) anyWordIndices.add(idx);
      });
    }

    const partnerIndices = new Set();
    const immediateNextIndices = new Set();
    let matchingPrefixWords = [];

    if (selectedIndices.length > 0) {
      const prefixChars = selectedIndices.map((idx) => handCards[idx].kana);
      const prefixStr = prefixChars.join('');

      const remainingCounts = {};
      handCards.forEach((c, idx) => {
        if (!selectedIndices.includes(idx)) {
          remainingCounts[c.kana] = (remainingCounts[c.kana] || 0) + 1;
        }
      });

      matchingPrefixWords = multiCharWords.filter((w) => {
        if (w.length <= prefixChars.length) return w.word === prefixStr;
        if (!w.word.startsWith(prefixStr)) return false;
        const neededAfter = {};
        for (let j = prefixChars.length; j < w.chars.length; j++) {
          const ch = w.chars[j];
          neededAfter[ch] = (neededAfter[ch] || 0) + 1;
          if ((remainingCounts[ch] || 0) < neededAfter[ch]) return false;
        }
        return true;
      });

      const partnerChars = new Set();
      const nextStepChars = new Set();
      matchingPrefixWords.forEach((w) => {
        if (w.length > prefixChars.length) {
          nextStepChars.add(w.chars[prefixChars.length]);
          for (let j = prefixChars.length; j < w.chars.length; j++) {
            partnerChars.add(w.chars[j]);
          }
        }
      });

      handCards.forEach((c, idx) => {
        if (selectedIndices.includes(idx)) return;
        if (partnerChars.has(c.kana)) partnerIndices.add(idx);
        if (nextStepChars.has(c.kana)) immediateNextIndices.add(idx);
      });
    }

    const exactWord = selectedIndices.length > 0
      ? wordDictionary[selectedIndices.map((idx) => handCards[idx].kana).join('')] || null
      : null;

    return {
      possibleWords,
      anyWordIndices,
      partnerIndices,
      immediateNextIndices,
      matchingPrefixWords,
      exactWord
    };
  }

  window.japaneseData = {
    sigilCatalog,
    playerClasses,
    impactStyles,
    getKanaImpactStyle,
    hiraganaBase,
    hiraganaDakuten,
    katakanaBase,
    katakanaDakuten,
    smallKanaMap,
    romajiLookup,
    characterTileCatalog,
    allCharacterEntries,
    wordDictionary,
    wordList,
    multiCharWords,
    deckPresets,
    yokaiRoster,
    shrineBlessings,
    splitRunes,
    findFormableWordsInHand,
    computeHandWordHints
  };
})();
