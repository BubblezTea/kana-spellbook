(function () {
  const gridSize = 64;
  const normSpan = 44;
  const normCenter = 32;
  const infDist = 1e9;
  const templateCache = new Map();

  const dakutenMap = {
    'が': 'か', 'ぎ': 'き', 'ぐ': 'く', 'げ': 'け', 'ご': 'こ',
    'ざ': 'さ', 'じ': 'し', 'ず': 'す', 'ぜ': 'せ', 'ぞ': 'そ',
    'だ': 'た', 'ぢ': 'ち', 'づ': 'つ', 'で': 'て', 'ど': 'と',
    'ば': 'は', 'び': 'ひ', 'ぶ': 'ふ', 'べ': 'へ', 'ぼ': 'ほ',
    'ガ': 'カ', 'ギ': 'キ', 'グ': 'ク', 'ゲ': 'ケ', 'ゴ': 'コ',
    'ザ': 'サ', 'ジ': 'シ', 'ズ': 'ス', 'ゼ': 'セ', 'ゾ': 'ソ',
    'ダ': 'タ', 'デ': 'テ', 'ド': 'ト',
    'バ': 'ハ', 'ビ': 'ヒ', 'ブ': 'フ', 'ベ': 'ヘ', 'ボ': 'ホ'
  };

  const handakutenMap = {
    'ぱ': 'は', 'ぴ': 'ひ', 'ぷ': 'ふ', 'ぺ': 'へ', 'ぽ': 'ほ',
    'パ': 'ハ', 'ピ': 'ヒ', 'プ': 'フ', 'ペ': 'ヘ', 'ポ': 'ホ'
  };

  const baseStrokeSpecs = {
    'あ': [
      { sx: [0.12, 0.55], sy: [0.10, 0.45], dir: 'right', hint: [0.24, 0.28] },
      { sx: [0.30, 0.68], sy: [0.04, 0.35], dir: 'down', hint: [0.48, 0.14] },
      { sx: [0.35, 0.80], sy: [0.25, 0.66], dir: 'curve', minCurve: 1.5, hint: [0.60, 0.40] }
    ],
    'い': [
      { sx: [0.08, 0.52], sy: [0.12, 0.52], dir: 'down', hint: [0.26, 0.26] },
      { sx: [0.48, 0.92], sy: [0.14, 0.58], dir: 'down', afterRightOf: 0, hint: [0.72, 0.30] }
    ],
    'う': [
      { sx: [0.22, 0.72], sy: [0.05, 0.38], dir: 'rightDown', hint: [0.38, 0.16] },
      { sx: [0.15, 0.65], sy: [0.24, 0.62], dir: 'curve', belowStartOf: 0, minCurve: 1.3, hint: [0.28, 0.42] }
    ],
    'え': [
      { sx: [0.24, 0.72], sy: [0.04, 0.36], dir: 'rightDown', hint: [0.40, 0.15] },
      { sx: [0.12, 0.58], sy: [0.24, 0.62], dir: 'curve', belowStartOf: 0, minCurve: 1.6, hint: [0.24, 0.42] }
    ],
    'お': [
      { sx: [0.08, 0.52], sy: [0.14, 0.48], dir: 'right', hint: [0.20, 0.30] },
      { sx: [0.22, 0.62], sy: [0.04, 0.38], dir: 'curve', minCurve: 1.6, hint: [0.40, 0.15] },
      { sx: [0.55, 0.96], sy: [0.12, 0.55], dir: 'downAny', afterRightOf: 0, hint: [0.76, 0.26] }
    ],
    'か': [
      { sx: [0.08, 0.52], sy: [0.20, 0.56], dir: 'curve', minCurve: 1.3, hint: [0.18, 0.38] },
      { sx: [0.24, 0.66], sy: [0.06, 0.42], dir: 'down', hint: [0.44, 0.16] },
      { sx: [0.58, 0.96], sy: [0.18, 0.62], dir: 'downAny', afterRightOf: 1, hint: [0.76, 0.34] }
    ],
    'き': [
      { sx: [0.10, 0.56], sy: [0.10, 0.40], dir: 'right', hint: [0.22, 0.24] },
      { sx: [0.10, 0.58], sy: [0.22, 0.56], dir: 'right', belowStartOf: 0, hint: [0.24, 0.40] },
      { sx: [0.28, 0.70], sy: [0.04, 0.36], dir: 'down', hint: [0.46, 0.12] },
      { sx: [0.12, 0.62], sy: [0.52, 0.88], dir: 'rightAny', belowStartOf: 1, hint: [0.26, 0.70] }
    ],
    'く': [
      { sx: [0.35, 0.88], sy: [0.06, 0.42], dir: 'curve', minCurve: 1.25, hint: [0.64, 0.16] }
    ],
    'け': [
      { sx: [0.06, 0.45], sy: [0.12, 0.50], dir: 'down', hint: [0.22, 0.24] },
      { sx: [0.35, 0.76], sy: [0.18, 0.52], dir: 'right', afterRightOf: 0, hint: [0.46, 0.34] },
      { sx: [0.48, 0.88], sy: [0.06, 0.40], dir: 'down', afterRightOf: 0, hint: [0.68, 0.16] }
    ],
    'こ': [
      { sx: [0.12, 0.60], sy: [0.10, 0.48], dir: 'right', hint: [0.26, 0.26] },
      { sx: [0.10, 0.58], sy: [0.46, 0.88], dir: 'right', belowStartOf: 0, hint: [0.24, 0.68] }
    ],
    'さ': [
      { sx: [0.10, 0.55], sy: [0.12, 0.46], dir: 'right', hint: [0.20, 0.30] },
      { sx: [0.28, 0.70], sy: [0.05, 0.38], dir: 'down', hint: [0.46, 0.14] },
      { sx: [0.12, 0.62], sy: [0.50, 0.88], dir: 'rightAny', belowStartOf: 0, hint: [0.26, 0.70] }
    ],
    'し': [
      { sx: [0.16, 0.64], sy: [0.06, 0.42], dir: 'downCurve', minCurve: 1.15, hint: [0.34, 0.16] }
    ],
    'す': [
      { sx: [0.08, 0.54], sy: [0.12, 0.46], dir: 'right', hint: [0.18, 0.28] },
      { sx: [0.32, 0.76], sy: [0.04, 0.38], dir: 'curve', minCurve: 1.4, hint: [0.54, 0.14] }
    ],
    'せ': [
      { sx: [0.06, 0.50], sy: [0.22, 0.56], dir: 'right', hint: [0.16, 0.38] },
      { sx: [0.48, 0.88], sy: [0.08, 0.44], dir: 'down', hint: [0.68, 0.18] },
      { sx: [0.16, 0.54], sy: [0.08, 0.46], dir: 'downCurve', hint: [0.32, 0.20] }
    ],
    'そ': [
      { sx: [0.14, 0.68], sy: [0.06, 0.42], dir: 'curve', minCurve: 1.6, hint: [0.28, 0.18] }
    ],
    'た': [
      { sx: [0.08, 0.52], sy: [0.14, 0.48], dir: 'right', hint: [0.18, 0.28] },
      { sx: [0.20, 0.60], sy: [0.05, 0.38], dir: 'down', hint: [0.38, 0.14] },
      { sx: [0.42, 0.84], sy: [0.28, 0.64], dir: 'right', hint: [0.54, 0.44] },
      { sx: [0.40, 0.84], sy: [0.52, 0.88], dir: 'right', belowStartOf: 2, hint: [0.54, 0.72] }
    ],
    'ち': [
      { sx: [0.10, 0.56], sy: [0.12, 0.46], dir: 'right', hint: [0.20, 0.28] },
      { sx: [0.24, 0.68], sy: [0.04, 0.38], dir: 'curve', minCurve: 1.35, hint: [0.44, 0.14] }
    ],
    'つ': [
      { sx: [0.06, 0.50], sy: [0.18, 0.60], dir: 'curve', minCurve: 1.25, hint: [0.18, 0.36] }
    ],
    'て': [
      { sx: [0.08, 0.56], sy: [0.10, 0.48], dir: 'curve', minCurve: 1.25, hint: [0.18, 0.24] }
    ],
    'と': [
      { sx: [0.16, 0.58], sy: [0.08, 0.46], dir: 'downAny', hint: [0.32, 0.18] },
      { sx: [0.34, 0.90], sy: [0.20, 0.62], dir: 'curve', minCurve: 1.25, hint: [0.68, 0.34] }
    ],
    'な': [
      { sx: [0.06, 0.48], sy: [0.14, 0.46], dir: 'right', hint: [0.16, 0.28] },
      { sx: [0.18, 0.56], sy: [0.04, 0.38], dir: 'down', hint: [0.34, 0.14] },
      { sx: [0.54, 0.94], sy: [0.10, 0.48], dir: 'downAny', afterRightOf: 0, hint: [0.72, 0.22] },
      { sx: [0.44, 0.86], sy: [0.28, 0.68], dir: 'curve', minCurve: 1.4, hint: [0.64, 0.42] }
    ],
    'に': [
      { sx: [0.06, 0.44], sy: [0.12, 0.50], dir: 'down', hint: [0.20, 0.24] },
      { sx: [0.38, 0.82], sy: [0.16, 0.52], dir: 'right', afterRightOf: 0, hint: [0.50, 0.30] },
      { sx: [0.36, 0.82], sy: [0.50, 0.88], dir: 'right', belowStartOf: 1, hint: [0.50, 0.70] }
    ],
    'ぬ': [
      { sx: [0.10, 0.52], sy: [0.12, 0.48], dir: 'down', hint: [0.26, 0.22] },
      { sx: [0.34, 0.78], sy: [0.08, 0.46], dir: 'curve', minCurve: 1.7, hint: [0.56, 0.18] }
    ],
    'ね': [
      { sx: [0.08, 0.46], sy: [0.08, 0.44], dir: 'down', hint: [0.26, 0.18] },
      { sx: [0.06, 0.56], sy: [0.18, 0.58], dir: 'curve', minCurve: 1.7, hint: [0.18, 0.34] }
    ],
    'の': [
      { sx: [0.28, 0.72], sy: [0.12, 0.52], dir: 'curve', minCurve: 1.6, hint: [0.50, 0.24] }
    ],
    'は': [
      { sx: [0.06, 0.44], sy: [0.12, 0.48], dir: 'down', hint: [0.20, 0.22] },
      { sx: [0.36, 0.78], sy: [0.18, 0.52], dir: 'right', afterRightOf: 0, hint: [0.46, 0.32] },
      { sx: [0.46, 0.86], sy: [0.06, 0.42], dir: 'curve', minCurve: 1.35, hint: [0.66, 0.16] }
    ],
    'ひ': [
      { sx: [0.06, 0.50], sy: [0.12, 0.52], dir: 'curve', minCurve: 1.5, hint: [0.18, 0.26] }
    ],
    'ふ': [
      { sx: [0.28, 0.72], sy: [0.04, 0.36], dir: 'rightDown', hint: [0.46, 0.14] },
      { sx: [0.28, 0.72], sy: [0.26, 0.62], dir: 'curve', belowStartOf: 0, hint: [0.44, 0.38] },
      { sx: [0.04, 0.42], sy: [0.42, 0.84], dir: 'downAny', hint: [0.18, 0.56] },
      { sx: [0.60, 0.96], sy: [0.40, 0.84], dir: 'downAny', afterRightOf: 2, hint: [0.78, 0.54] }
    ],
    'へ': [
      { sx: [0.04, 0.42], sy: [0.30, 0.78], dir: 'rightAny', hint: [0.16, 0.54] }
    ],
    'ほ': [
      { sx: [0.06, 0.42], sy: [0.12, 0.48], dir: 'down', hint: [0.18, 0.22] },
      { sx: [0.36, 0.78], sy: [0.12, 0.42], dir: 'right', afterRightOf: 0, hint: [0.46, 0.24] },
      { sx: [0.36, 0.78], sy: [0.28, 0.58], dir: 'right', belowStartOf: 1, hint: [0.46, 0.42] },
      { sx: [0.46, 0.86], sy: [0.10, 0.48], dir: 'curve', minCurve: 1.35, hint: [0.66, 0.24] }
    ],
    'ま': [
      { sx: [0.10, 0.56], sy: [0.12, 0.42], dir: 'right', hint: [0.20, 0.24] },
      { sx: [0.10, 0.56], sy: [0.30, 0.60], dir: 'right', belowStartOf: 0, hint: [0.20, 0.44] },
      { sx: [0.32, 0.72], sy: [0.04, 0.38], dir: 'curve', minCurve: 1.35, hint: [0.50, 0.12] }
    ],
    'み': [
      { sx: [0.12, 0.58], sy: [0.10, 0.46], dir: 'curve', minCurve: 1.5, hint: [0.24, 0.22] },
      { sx: [0.50, 0.94], sy: [0.28, 0.70], dir: 'down', hint: [0.74, 0.42] }
    ],
    'む': [
      { sx: [0.06, 0.48], sy: [0.14, 0.48], dir: 'right', hint: [0.16, 0.28] },
      { sx: [0.18, 0.58], sy: [0.04, 0.38], dir: 'curve', minCurve: 1.5, hint: [0.34, 0.14] },
      { sx: [0.58, 0.96], sy: [0.16, 0.58], dir: 'downAny', afterRightOf: 0, hint: [0.78, 0.30] }
    ],
    'め': [
      { sx: [0.10, 0.52], sy: [0.12, 0.48], dir: 'down', hint: [0.26, 0.22] },
      { sx: [0.34, 0.78], sy: [0.08, 0.46], dir: 'curve', minCurve: 1.5, hint: [0.56, 0.18] }
    ],
    'も': [
      { sx: [0.22, 0.66], sy: [0.04, 0.38], dir: 'downCurve', hint: [0.42, 0.14] },
      { sx: [0.08, 0.54], sy: [0.18, 0.50], dir: 'right', hint: [0.18, 0.32] },
      { sx: [0.08, 0.54], sy: [0.36, 0.68], dir: 'right', belowStartOf: 1, hint: [0.18, 0.50] }
    ],
    'や': [
      { sx: [0.06, 0.50], sy: [0.20, 0.58], dir: 'curve', minCurve: 1.25, hint: [0.16, 0.40] },
      { sx: [0.38, 0.82], sy: [0.06, 0.38], dir: 'downAny', hint: [0.56, 0.16] },
      { sx: [0.18, 0.58], sy: [0.08, 0.44], dir: 'down', hint: [0.34, 0.20] }
    ],
    'ゆ': [
      { sx: [0.06, 0.46], sy: [0.16, 0.56], dir: 'curve', minCurve: 1.5, hint: [0.18, 0.28] },
      { sx: [0.38, 0.80], sy: [0.04, 0.38], dir: 'down', hint: [0.56, 0.14] }
    ],
    'よ': [
      { sx: [0.42, 0.86], sy: [0.16, 0.50], dir: 'right', hint: [0.54, 0.32] },
      { sx: [0.30, 0.72], sy: [0.04, 0.38], dir: 'curve', minCurve: 1.35, hint: [0.50, 0.14] }
    ],
    'ら': [
      { sx: [0.22, 0.70], sy: [0.04, 0.36], dir: 'rightDown', hint: [0.38, 0.14] },
      { sx: [0.12, 0.58], sy: [0.22, 0.62], dir: 'curve', belowStartOf: 0, minCurve: 1.4, hint: [0.26, 0.38] }
    ],
    'り': [
      { sx: [0.08, 0.50], sy: [0.10, 0.48], dir: 'down', hint: [0.28, 0.20] },
      { sx: [0.46, 0.88], sy: [0.08, 0.46], dir: 'down', afterRightOf: 0, hint: [0.68, 0.18] }
    ],
    'る': [
      { sx: [0.14, 0.64], sy: [0.06, 0.40], dir: 'curve', minCurve: 1.8, hint: [0.26, 0.16] }
    ],
    'れ': [
      { sx: [0.08, 0.46], sy: [0.08, 0.44], dir: 'down', hint: [0.26, 0.18] },
      { sx: [0.06, 0.54], sy: [0.18, 0.58], dir: 'curve', minCurve: 1.5, hint: [0.18, 0.34] }
    ],
    'ろ': [
      { sx: [0.14, 0.64], sy: [0.06, 0.40], dir: 'curve', minCurve: 1.5, hint: [0.26, 0.16] }
    ],
    'わ': [
      { sx: [0.08, 0.46], sy: [0.08, 0.44], dir: 'down', hint: [0.26, 0.18] },
      { sx: [0.06, 0.54], sy: [0.18, 0.58], dir: 'curve', minCurve: 1.5, hint: [0.18, 0.34] }
    ],
    'を': [
      { sx: [0.10, 0.56], sy: [0.10, 0.40], dir: 'right', hint: [0.22, 0.22] },
      { sx: [0.22, 0.66], sy: [0.06, 0.40], dir: 'downCurve', hint: [0.42, 0.14] },
      { sx: [0.34, 0.88], sy: [0.34, 0.72], dir: 'curve', minCurve: 1.2, hint: [0.68, 0.46] }
    ],
    'ん': [
      { sx: [0.24, 0.72], sy: [0.06, 0.42], dir: 'curve', minCurve: 1.3, hint: [0.46, 0.16] }
    ],

    'ア': [
      { sx: [0.08, 0.54], sy: [0.08, 0.42], dir: 'curve', hint: [0.18, 0.22] },
      { sx: [0.32, 0.76], sy: [0.24, 0.62], dir: 'down', hint: [0.52, 0.38] }
    ],
    'イ': [
      { sx: [0.36, 0.84], sy: [0.06, 0.42], dir: 'downLeft', hint: [0.64, 0.16] },
      { sx: [0.34, 0.74], sy: [0.26, 0.62], dir: 'down', hint: [0.54, 0.40] }
    ],
    'ウ': [
      { sx: [0.32, 0.70], sy: [0.02, 0.32], dir: 'down', hint: [0.50, 0.12] },
      { sx: [0.06, 0.40], sy: [0.18, 0.52], dir: 'down', hint: [0.20, 0.30] },
      { sx: [0.10, 0.54], sy: [0.16, 0.50], dir: 'curve', hint: [0.24, 0.28] }
    ],
    'エ': [
      { sx: [0.10, 0.56], sy: [0.10, 0.42], dir: 'right', hint: [0.22, 0.24] },
      { sx: [0.32, 0.70], sy: [0.12, 0.50], dir: 'down', hint: [0.50, 0.26] },
      { sx: [0.06, 0.52], sy: [0.56, 0.92], dir: 'right', belowStartOf: 0, hint: [0.16, 0.76] }
    ],
    'オ': [
      { sx: [0.08, 0.54], sy: [0.16, 0.48], dir: 'right', hint: [0.18, 0.32] },
      { sx: [0.38, 0.78], sy: [0.04, 0.36], dir: 'down', hint: [0.58, 0.14] },
      { sx: [0.32, 0.74], sy: [0.22, 0.58], dir: 'downLeft', hint: [0.54, 0.34] }
    ],
    'カ': [
      { sx: [0.06, 0.52], sy: [0.18, 0.54], dir: 'curve', hint: [0.16, 0.34] },
      { sx: [0.28, 0.70], sy: [0.04, 0.38], dir: 'down', hint: [0.48, 0.14] }
    ],
    'キ': [
      { sx: [0.10, 0.56], sy: [0.14, 0.44], dir: 'right', hint: [0.20, 0.28] },
      { sx: [0.08, 0.56], sy: [0.34, 0.64], dir: 'right', belowStartOf: 0, hint: [0.18, 0.48] },
      { sx: [0.28, 0.70], sy: [0.04, 0.36], dir: 'down', hint: [0.46, 0.12] }
    ],
    'ク': [
      { sx: [0.20, 0.64], sy: [0.06, 0.40], dir: 'downLeft', hint: [0.40, 0.16] },
      { sx: [0.24, 0.68], sy: [0.14, 0.48], dir: 'curve', hint: [0.38, 0.26] }
    ],
    'ケ': [
      { sx: [0.14, 0.56], sy: [0.08, 0.44], dir: 'downLeft', hint: [0.32, 0.18] },
      { sx: [0.20, 0.64], sy: [0.18, 0.50], dir: 'right', hint: [0.30, 0.32] },
      { sx: [0.36, 0.78], sy: [0.20, 0.56], dir: 'down', hint: [0.56, 0.34] }
    ],
    'コ': [
      { sx: [0.10, 0.56], sy: [0.10, 0.44], dir: 'curve', hint: [0.20, 0.24] },
      { sx: [0.10, 0.56], sy: [0.54, 0.90], dir: 'right', belowStartOf: 0, hint: [0.20, 0.74] }
    ],
    'サ': [
      { sx: [0.06, 0.50], sy: [0.20, 0.52], dir: 'right', hint: [0.16, 0.34] },
      { sx: [0.14, 0.50], sy: [0.06, 0.40], dir: 'down', hint: [0.30, 0.16] },
      { sx: [0.48, 0.88], sy: [0.06, 0.40], dir: 'down', afterRightOf: 1, hint: [0.68, 0.16] }
    ],
    'シ': [
      { sx: [0.06, 0.52], sy: [0.06, 0.38], dir: 'rightAny', hint: [0.20, 0.18] },
      { sx: [0.04, 0.50], sy: [0.24, 0.60], dir: 'rightAny', belowStartOf: 0, hint: [0.16, 0.40] },
      { sx: [0.06, 0.54], sy: [0.56, 0.94], dir: 'upRight', hint: [0.22, 0.80] }
    ],
    'ス': [
      { sx: [0.10, 0.56], sy: [0.10, 0.44], dir: 'curve', hint: [0.20, 0.22] },
      { sx: [0.36, 0.78], sy: [0.40, 0.76], dir: 'rightDown', hint: [0.52, 0.54] }
    ],
    'セ': [
      { sx: [0.06, 0.52], sy: [0.22, 0.56], dir: 'curve', hint: [0.16, 0.38] },
      { sx: [0.18, 0.58], sy: [0.06, 0.42], dir: 'downCurve', hint: [0.34, 0.16] }
    ],
    'ソ': [
      { sx: [0.08, 0.52], sy: [0.10, 0.48], dir: 'downAny', hint: [0.24, 0.22] },
      { sx: [0.48, 0.92], sy: [0.08, 0.46], dir: 'downLeft', afterRightOf: 0, hint: [0.74, 0.20] }
    ],
    'タ': [
      { sx: [0.20, 0.64], sy: [0.06, 0.40], dir: 'downLeft', hint: [0.40, 0.14] },
      { sx: [0.24, 0.68], sy: [0.12, 0.46], dir: 'curve', hint: [0.38, 0.24] },
      { sx: [0.22, 0.66], sy: [0.34, 0.68], dir: 'rightDown', hint: [0.36, 0.46] }
    ],
    'チ': [
      { sx: [0.20, 0.84], sy: [0.06, 0.38], dir: 'any', hint: [0.64, 0.16] },
      { sx: [0.06, 0.52], sy: [0.28, 0.60], dir: 'right', hint: [0.16, 0.44] },
      { sx: [0.32, 0.72], sy: [0.16, 0.52], dir: 'down', hint: [0.52, 0.28] }
    ],
    'ツ': [
      { sx: [0.04, 0.44], sy: [0.08, 0.46], dir: 'downAny', hint: [0.18, 0.20] },
      { sx: [0.24, 0.66], sy: [0.06, 0.44], dir: 'downAny', afterRightOf: 0, hint: [0.44, 0.18] },
      { sx: [0.54, 0.96], sy: [0.08, 0.48], dir: 'downLeft', afterRightOf: 1, hint: [0.78, 0.20] }
    ],
    'テ': [
      { sx: [0.14, 0.60], sy: [0.06, 0.38], dir: 'right', hint: [0.24, 0.18] },
      { sx: [0.06, 0.52], sy: [0.26, 0.58], dir: 'right', belowStartOf: 0, hint: [0.16, 0.40] },
      { sx: [0.32, 0.72], sy: [0.28, 0.64], dir: 'down', hint: [0.52, 0.42] }
    ],
    'ト': [
      { sx: [0.16, 0.60], sy: [0.06, 0.40], dir: 'down', hint: [0.36, 0.14] },
      { sx: [0.24, 0.68], sy: [0.28, 0.64], dir: 'rightDown', hint: [0.40, 0.44] }
    ],
    'ナ': [
      { sx: [0.06, 0.52], sy: [0.18, 0.52], dir: 'right', hint: [0.16, 0.34] },
      { sx: [0.32, 0.72], sy: [0.04, 0.38], dir: 'down', hint: [0.52, 0.14] }
    ],
    'ニ': [
      { sx: [0.12, 0.58], sy: [0.14, 0.48], dir: 'right', hint: [0.24, 0.28] },
      { sx: [0.06, 0.54], sy: [0.50, 0.88], dir: 'right', belowStartOf: 0, hint: [0.16, 0.70] }
    ],
    'ヌ': [
      { sx: [0.10, 0.56], sy: [0.10, 0.44], dir: 'curve', hint: [0.20, 0.22] },
      { sx: [0.18, 0.62], sy: [0.28, 0.64], dir: 'rightDown', hint: [0.32, 0.42] }
    ],
    'ネ': [
      { sx: [0.28, 0.70], sy: [0.02, 0.32], dir: 'rightDown', hint: [0.46, 0.12] },
      { sx: [0.10, 0.56], sy: [0.16, 0.48], dir: 'curve', hint: [0.20, 0.28] },
      { sx: [0.32, 0.70], sy: [0.36, 0.72], dir: 'down', hint: [0.50, 0.50] },
      { sx: [0.44, 0.86], sy: [0.36, 0.72], dir: 'rightDown', hint: [0.58, 0.50] }
    ],
    'ノ': [
      { sx: [0.42, 0.90], sy: [0.06, 0.44], dir: 'downLeft', hint: [0.68, 0.18] }
    ],
    'ハ': [
      { sx: [0.10, 0.52], sy: [0.14, 0.52], dir: 'downLeft', hint: [0.34, 0.26] },
      { sx: [0.48, 0.90], sy: [0.14, 0.52], dir: 'rightDown', afterRightOf: 0, hint: [0.64, 0.26] }
    ],
    'ヒ': [
      { sx: [0.14, 0.82], sy: [0.22, 0.58], dir: 'any', hint: [0.26, 0.40] },
      { sx: [0.08, 0.50], sy: [0.06, 0.42], dir: 'downCurve', hint: [0.24, 0.16] }
    ],
    'フ': [
      { sx: [0.08, 0.56], sy: [0.10, 0.46], dir: 'curve', hint: [0.18, 0.24] }
    ],
    'ヘ': [
      { sx: [0.04, 0.44], sy: [0.30, 0.78], dir: 'rightAny', hint: [0.16, 0.54] }
    ],
    'ホ': [
      { sx: [0.08, 0.54], sy: [0.16, 0.48], dir: 'right', hint: [0.18, 0.30] },
      { sx: [0.32, 0.70], sy: [0.04, 0.38], dir: 'down', hint: [0.50, 0.14] },
      { sx: [0.08, 0.46], sy: [0.38, 0.74], dir: 'downLeft', hint: [0.28, 0.48] },
      { sx: [0.52, 0.92], sy: [0.38, 0.74], dir: 'rightDown', afterRightOf: 2, hint: [0.68, 0.48] }
    ],
    'マ': [
      { sx: [0.08, 0.56], sy: [0.10, 0.46], dir: 'curve', hint: [0.16, 0.24] },
      { sx: [0.20, 0.64], sy: [0.38, 0.76], dir: 'rightDown', hint: [0.36, 0.52] }
    ],
    'ミ': [
      { sx: [0.12, 0.60], sy: [0.08, 0.38], dir: 'right', hint: [0.26, 0.20] },
      { sx: [0.12, 0.60], sy: [0.28, 0.58], dir: 'right', belowStartOf: 0, hint: [0.24, 0.44] },
      { sx: [0.08, 0.58], sy: [0.50, 0.88], dir: 'right', belowStartOf: 1, hint: [0.20, 0.68] }
    ],
    'ム': [
      { sx: [0.24, 0.70], sy: [0.08, 0.44], dir: 'curve', hint: [0.46, 0.18] },
      { sx: [0.50, 0.92], sy: [0.38, 0.78], dir: 'rightDown', hint: [0.68, 0.52] }
    ],
    'メ': [
      { sx: [0.40, 0.88], sy: [0.06, 0.44], dir: 'downLeft', hint: [0.68, 0.16] },
      { sx: [0.14, 0.60], sy: [0.20, 0.58], dir: 'rightDown', hint: [0.30, 0.34] }
    ],
    'モ': [
      { sx: [0.10, 0.56], sy: [0.10, 0.42], dir: 'right', hint: [0.20, 0.24] },
      { sx: [0.06, 0.52], sy: [0.30, 0.62], dir: 'right', belowStartOf: 0, hint: [0.16, 0.46] },
      { sx: [0.24, 0.66], sy: [0.10, 0.46], dir: 'downCurve', hint: [0.42, 0.24] }
    ],
    'ヤ': [
      { sx: [0.06, 0.52], sy: [0.20, 0.56], dir: 'curve', hint: [0.16, 0.38] },
      { sx: [0.20, 0.62], sy: [0.06, 0.40], dir: 'down', hint: [0.38, 0.16] }
    ],
    'ユ': [
      { sx: [0.12, 0.58], sy: [0.12, 0.46], dir: 'curve', hint: [0.22, 0.26] },
      { sx: [0.06, 0.52], sy: [0.54, 0.90], dir: 'right', belowStartOf: 0, hint: [0.16, 0.74] }
    ],
    'ヨ': [
      { sx: [0.12, 0.58], sy: [0.08, 0.40], dir: 'curve', hint: [0.22, 0.20] },
      { sx: [0.12, 0.58], sy: [0.30, 0.62], dir: 'right', belowStartOf: 0, hint: [0.22, 0.46] },
      { sx: [0.10, 0.58], sy: [0.54, 0.90], dir: 'right', belowStartOf: 1, hint: [0.20, 0.72] }
    ],
    'ラ': [
      { sx: [0.14, 0.62], sy: [0.06, 0.38], dir: 'right', hint: [0.26, 0.18] },
      { sx: [0.08, 0.56], sy: [0.24, 0.58], dir: 'curve', belowStartOf: 0, hint: [0.18, 0.38] }
    ],
    'リ': [
      { sx: [0.10, 0.52], sy: [0.08, 0.46], dir: 'down', hint: [0.30, 0.18] },
      { sx: [0.46, 0.88], sy: [0.06, 0.44], dir: 'down', afterRightOf: 0, hint: [0.68, 0.16] }
    ],
    'ル': [
      { sx: [0.08, 0.50], sy: [0.10, 0.48], dir: 'down', hint: [0.28, 0.22] },
      { sx: [0.44, 0.86], sy: [0.08, 0.46], dir: 'downCurve', afterRightOf: 0, hint: [0.56, 0.18] }
    ],
    'レ': [
      { sx: [0.10, 0.56], sy: [0.08, 0.46], dir: 'downCurve', hint: [0.26, 0.18] }
    ],
    'ロ': [
      { sx: [0.08, 0.48], sy: [0.12, 0.48], dir: 'down', hint: [0.20, 0.24] },
      { sx: [0.08, 0.52], sy: [0.10, 0.44], dir: 'curve', hint: [0.22, 0.22] },
      { sx: [0.10, 0.54], sy: [0.54, 0.90], dir: 'right', belowStartOf: 1, hint: [0.22, 0.74] }
    ],
    'ワ': [
      { sx: [0.06, 0.46], sy: [0.10, 0.48], dir: 'down', hint: [0.20, 0.22] },
      { sx: [0.08, 0.52], sy: [0.10, 0.44], dir: 'curve', hint: [0.22, 0.20] }
    ],
    'ヲ': [
      { sx: [0.10, 0.56], sy: [0.08, 0.38], dir: 'right', hint: [0.20, 0.20] },
      { sx: [0.12, 0.58], sy: [0.28, 0.58], dir: 'right', belowStartOf: 0, hint: [0.22, 0.42] },
      { sx: [0.52, 0.92], sy: [0.08, 0.44], dir: 'downLeft', hint: [0.76, 0.20] }
    ],
    'ン': [
      { sx: [0.08, 0.54], sy: [0.10, 0.46], dir: 'rightAny', hint: [0.22, 0.22] },
      { sx: [0.08, 0.56], sy: [0.54, 0.94], dir: 'upRight', hint: [0.22, 0.78] }
    ],
    'ー': [
      { sx: [0.04, 0.46], sy: [0.24, 0.76], dir: 'right', hint: [0.18, 0.50] }
    ]
  };

  function getGlyphStrokeSpec(glyph) {
    if (dakutenMap[glyph]) {
      const base = baseStrokeSpecs[dakutenMap[glyph]] || [];
      return {
        totalStrokes: base.length + 2,
        baseCount: base.length,
        diacritic: 'dakuten',
        rules: [
          ...base,
          { isDakuten1: true, hint: [0.76, 0.16] },
          { isDakuten2: true, hint: [0.88, 0.13] }
        ]
      };
    }
    if (handakutenMap[glyph]) {
      const base = baseStrokeSpecs[handakutenMap[glyph]] || [];
      return {
        totalStrokes: base.length + 1,
        baseCount: base.length,
        diacritic: 'enso',
        rules: [
          ...base,
          { isEnso: true, hint: [0.82, 0.16] }
        ]
      };
    }
    const base = baseStrokeSpecs[glyph] || [{ sx: [0, 1], sy: [0, 1], dir: 'any', hint: [0.5, 0.5] }];
    return {
      totalStrokes: base.length,
      baseCount: base.length,
      diacritic: null,
      rules: base
    };
  }

  const handwrittenVariants = {
    'さ': [
      [[0.18, 0.30], [0.82, 0.26]],
      [[0.44, 0.12], [0.56, 0.54]],
      [[0.26, 0.68], [0.38, 0.84], [0.64, 0.86], [0.76, 0.74]]
    ],
    'き': [
      [[0.20, 0.25], [0.78, 0.21]],
      [[0.22, 0.43], [0.80, 0.39]],
      [[0.46, 0.10], [0.58, 0.58]],
      [[0.25, 0.70], [0.40, 0.86], [0.66, 0.87], [0.77, 0.76]]
    ],
    'り': [
      [[0.30, 0.18], [0.28, 0.56], [0.35, 0.48]],
      [[0.68, 0.16], [0.70, 0.64], [0.56, 0.88]]
    ],
    'ふ': [
      [[0.46, 0.14], [0.56, 0.24]],
      [[0.44, 0.38], [0.56, 0.54], [0.52, 0.76], [0.38, 0.82]],
      [[0.18, 0.56], [0.14, 0.74]],
      [[0.78, 0.54], [0.86, 0.72]]
    ]
  };

  const confusablePeers = {
    'あ': ['お', 'め', 'ぬ'],
    'お': ['あ', 'む', 'す'],
    'さ': ['き', 'ち', 'ら'],
    'き': ['さ', 'ぎ', 'ま'],
    'ぬ': ['め', 'ね', 'わ'],
    'め': ['ぬ', 'あ', 'マ'],
    'わ': ['れ', 'ね', 'ぬ'],
    'れ': ['わ', 'ね', 'ん'],
    'ね': ['わ', 'れ', 'ぬ'],
    'る': ['ろ', 'そ', 'う'],
    'ろ': ['る', 'ち', 'ら'],
    'シ': ['ツ', 'ン', 'ソ'],
    'ツ': ['シ', 'ソ', 'ン'],
    'ソ': ['ン', 'ツ', 'リ'],
    'ン': ['ソ', 'シ', 'ノ'],
    'ア': ['マ', 'ヤ', 'フ'],
    'マ': ['ア', 'ム', 'ヌ'],
    'ク': ['ケ', 'タ', 'ワ'],
    'ウ': ['ワ', 'ラ', 'フ']
  };

  function analyzeStrokeMetrics(stroke) {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    let pathLen = 0;

    for (let i = 0; i < stroke.length; i++) {
      const p = stroke[i];
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
      if (i > 0) {
        pathLen += Math.hypot(p.x - stroke[i - 1].x, p.y - stroke[i - 1].y);
      }
    }

    const start = stroke[0];
    const end = stroke[stroke.length - 1];
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const chord = Math.hypot(dx, dy);
    const bboxSpan = Math.max(1, maxX - minX, maxY - minY);

    return {
      start,
      end,
      dx,
      dy,
      chord,
      pathLen,
      minX,
      minY,
      maxX,
      maxY,
      cx: (minX + maxX) * 0.5,
      cy: (minY + maxY) * 0.5,
      bboxSpan,
      curviness: pathLen / Math.max(8, chord)
    };
  }

  function validateStrokeOrder(strokes, targetGlyph, canvasW, canvasH) {
    const spec = getGlyphStrokeSpec(targetGlyph);
    if (strokes.length === 0) {
      return { validSoFar: true, completeCount: false, expected: spec.totalStrokes, drawn: 0 };
    }

    if (strokes.length > spec.totalStrokes) {
      return {
        validSoFar: false,
        completeCount: false,
        expected: spec.totalStrokes,
        drawn: strokes.length,
        reason: `Too many strokes (${strokes.length}/${spec.totalStrokes})`
      };
    }

    const metrics = strokes.map(analyzeStrokeMetrics);

    let refLeft = 0;
    let refTop = 0;
    let refW = canvasW;
    let refH = canvasH;

    if (strokes.length >= spec.baseCount && spec.baseCount >= 1) {
      let bMinX = Infinity;
      let bMinY = Infinity;
      let bMaxX = -Infinity;
      let bMaxY = -Infinity;
      for (let i = 0; i < spec.baseCount; i++) {
        if (metrics[i].minX < bMinX) bMinX = metrics[i].minX;
        if (metrics[i].maxX > bMaxX) bMaxX = metrics[i].maxX;
        if (metrics[i].minY < bMinY) bMinY = metrics[i].minY;
        if (metrics[i].maxY > bMaxY) bMaxY = metrics[i].maxY;
      }
      const bSpan = Math.max(bMaxX - bMinX, bMaxY - bMinY, canvasW * 0.25);
      const bcx = (bMinX + bMaxX) * 0.5;
      const bcy = (bMinY + bMaxY) * 0.5;
      refLeft = bcx - bSpan * 0.58;
      refTop = bcy - bSpan * 0.58;
      refW = bSpan * 1.16;
      refH = bSpan * 1.16;
    }

    for (let i = 0; i < strokes.length; i++) {
      const rule = spec.rules[i];
      const m = metrics[i];

      if (rule.isDakuten1 || rule.isDakuten2) {
        const baseRight = refLeft + refW;
        const baseMidX = refLeft + refW * 0.36;
        const baseMidY = refTop + refH * 0.58;
        if (m.cx < baseMidX || m.cy > baseMidY) {
          return {
            validSoFar: false,
            completeCount: strokes.length === spec.totalStrokes,
            expected: spec.totalStrokes,
            drawn: strokes.length,
            failedStroke: i + 1,
            reason: `Dakuten stroke #${i + 1} belongs in the upper-right`
          };
        }
        if (m.pathLen > refW * 0.72 || m.dy < -12) {
          return {
            validSoFar: false,
            completeCount: strokes.length === spec.totalStrokes,
            expected: spec.totalStrokes,
            drawn: strokes.length,
            failedStroke: i + 1,
            reason: `Dakuten stroke #${i + 1} should be a short downward tick`
          };
        }
        void baseRight;
        continue;
      }

      if (rule.isEnso) {
        const baseMidX = refLeft + refW * 0.35;
        const baseMidY = refTop + refH * 0.58;
        const loopRatio = m.pathLen / Math.max(6, m.bboxSpan);
        const closeRatio = m.chord / Math.max(6, m.bboxSpan);
        if (m.cx < baseMidX || m.cy > baseMidY) {
          return {
            validSoFar: false,
            completeCount: strokes.length === spec.totalStrokes,
            expected: spec.totalStrokes,
            drawn: strokes.length,
            failedStroke: i + 1,
            reason: 'Handakuten (゜) circle belongs in the upper-right'
          };
        }
        if (loopRatio < 1.85 || closeRatio > 0.95) {
          return {
            validSoFar: false,
            completeCount: strokes.length === spec.totalStrokes,
            expected: spec.totalStrokes,
            drawn: strokes.length,
            failedStroke: i + 1,
            reason: 'Handakuten (゜) must be drawn as a closed circle loop'
          };
        }
        continue;
      }

      const normStartX = strokes.length === spec.totalStrokes
        ? (m.start.x - refLeft) / Math.max(1, refW)
        : m.start.x / Math.max(1, canvasW);
      const normStartY = strokes.length === spec.totalStrokes
        ? (m.start.y - refTop) / Math.max(1, refH)
        : m.start.y / Math.max(1, canvasH);

      if (strokes.length === spec.totalStrokes && rule.sx && rule.sy) {
        if (
          normStartX < rule.sx[0] - 0.16 || normStartX > rule.sx[1] + 0.18 ||
          normStartY < rule.sy[0] - 0.16 || normStartY > rule.sy[1] + 0.18
        ) {
          return {
            validSoFar: false,
            completeCount: true,
            expected: spec.totalStrokes,
            drawn: strokes.length,
            failedStroke: i + 1,
            reason: `Stroke #${i + 1} started in the wrong position`
          };
        }
      }

      if (typeof rule.afterRightOf === 'number' && metrics[rule.afterRightOf]) {
        const prev = metrics[rule.afterRightOf];
        if (m.cx < prev.cx - canvasW * 0.04) {
          return {
            validSoFar: false,
            completeCount: strokes.length === spec.totalStrokes,
            expected: spec.totalStrokes,
            drawn: strokes.length,
            failedStroke: i + 1,
            reason: `Stroke #${i + 1} must be to the right of stroke #${rule.afterRightOf + 1}`
          };
        }
      }

      if (typeof rule.belowStartOf === 'number' && metrics[rule.belowStartOf]) {
        const prev = metrics[rule.belowStartOf];
        if (m.start.y < prev.start.y - canvasH * 0.03) {
          return {
            validSoFar: false,
            completeCount: strokes.length === spec.totalStrokes,
            expected: spec.totalStrokes,
            drawn: strokes.length,
            failedStroke: i + 1,
            reason: `Stroke #${i + 1} must be below stroke #${rule.belowStartOf + 1}`
          };
        }
      }

      let dirOk = true;
      if (rule.dir === 'right') {
        dirOk = m.dx > 6 && Math.abs(m.dy) < Math.abs(m.dx) * 1.45;
      } else if (rule.dir === 'rightAny') {
        dirOk = m.dx > 2 || m.maxX - m.start.x > 10;
      } else if (rule.dir === 'rightDown') {
        dirOk = m.dx > -6 && m.dy > -6 && (m.dx + m.dy) > 6;
      } else if (rule.dir === 'down') {
        dirOk = m.dy > 8 && m.dx < Math.abs(m.dy) * 1.1;
      } else if (rule.dir === 'downLeft') {
        dirOk = m.dy > 6 && m.dx < 12;
      } else if (rule.dir === 'downAny') {
        dirOk = m.dy > -4;
      } else if (rule.dir === 'downCurve') {
        dirOk = (m.maxY - m.start.y) > 12;
      } else if (rule.dir === 'upRight') {
        dirOk = m.dx > 8 && m.dy < -4;
      } else if (rule.dir === 'curve') {
        const minReq = rule.minCurve || 1.18;
        dirOk = m.pathLen > 18 && (m.curviness >= minReq || m.bboxSpan > 16);
      }

      if (!dirOk) {
        return {
          validSoFar: false,
          completeCount: strokes.length === spec.totalStrokes,
          expected: spec.totalStrokes,
          drawn: strokes.length,
          failedStroke: i + 1,
          reason: `Stroke #${i + 1} drawn in the wrong direction`
        };
      }
    }

    return {
      validSoFar: true,
      completeCount: strokes.length === spec.totalStrokes,
      expected: spec.totalStrokes,
      drawn: strokes.length
    };
  }

  function edt1d(f, d, v, z, n) {
    let k = 0;
    v[0] = 0;
    z[0] = -infDist;
    z[1] = infDist;
    for (let q = 1; q < n; q++) {
      let s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
      while (s <= z[k]) {
        k--;
        s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
      }
      k++;
      v[k] = q;
      z[k] = s;
      z[k + 1] = infDist;
    }
    k = 0;
    for (let q = 0; q < n; q++) {
      while (z[k + 1] < q) k++;
      const dx = q - v[k];
      d[q] = dx * dx + f[v[k]];
    }
  }

  function computeDistanceTransform(binaryMask) {
    const n = gridSize;
    const distSq = new Float32Array(n * n);
    for (let i = 0; i < n * n; i++) {
      distSq[i] = binaryMask[i] ? 0 : infDist;
    }

    const f = new Float32Array(n);
    const d = new Float32Array(n);
    const v = new Int32Array(n);
    const z = new Float32Array(n + 1);

    for (let x = 0; x < n; x++) {
      for (let y = 0; y < n; y++) f[y] = distSq[y * n + x];
      edt1d(f, d, v, z, n);
      for (let y = 0; y < n; y++) distSq[y * n + x] = d[y];
    }

    for (let y = 0; y < n; y++) {
      const rowOffset = y * n;
      for (let x = 0; x < n; x++) f[x] = distSq[rowOffset + x];
      edt1d(f, d, v, z, n);
      for (let x = 0; x < n; x++) distSq[rowOffset + x] = Math.sqrt(d[x]);
    }

    return distSq;
  }

  function normalizeVector(vec) {
    let sumSq = 0;
    for (let i = 0; i < vec.length; i++) sumSq += vec[i] * vec[i];
    const norm = Math.sqrt(sumSq) || 1;
    for (let i = 0; i < vec.length; i++) vec[i] /= norm;
    return vec;
  }

  function computeMaskOrientationGrid(mask) {
    const vec = new Float32Array(64);
    for (let y = 1; y < gridSize - 1; y++) {
      for (let x = 1; x < gridSize - 1; x++) {
        const gx =
          -mask[(y - 1) * gridSize + (x - 1)] + mask[(y - 1) * gridSize + (x + 1)] -
          2 * mask[y * gridSize + (x - 1)] + 2 * mask[y * gridSize + (x + 1)] -
          mask[(y + 1) * gridSize + (x - 1)] + mask[(y + 1) * gridSize + (x + 1)];
        const gy =
          -mask[(y - 1) * gridSize + (x - 1)] - 2 * mask[(y - 1) * gridSize + x] - mask[(y - 1) * gridSize + (x + 1)] +
          mask[(y + 1) * gridSize + (x - 1)] + 2 * mask[(y + 1) * gridSize + x] + mask[(y + 1) * gridSize + (x + 1)];

        const mag = Math.hypot(gx, gy);
        if (mag < 0.25) continue;

        let tangentAngle = Math.atan2(gx, -gy);
        if (tangentAngle < 0) tangentAngle += Math.PI;
        if (tangentAngle >= Math.PI) tangentAngle -= Math.PI;

        const bin = Math.min(3, Math.floor((tangentAngle / Math.PI) * 4));
        const cellX = Math.min(3, Math.floor((x / gridSize) * 4));
        const cellY = Math.min(3, Math.floor((y / gridSize) * 4));
        vec[(cellY * 4 + cellX) * 4 + bin] += mag;
      }
    }
    return normalizeVector(vec);
  }

  function cosineSimilarity(a, b) {
    let dot = 0;
    for (let i = 0; i < a.length; i++) dot += a[i] * b[i];
    return Math.max(0, Math.min(1, dot));
  }

  function buildTemplateFromCanvas(srcCanvas, minFloorSpan) {
    const w = srcCanvas.width;
    const h = srcCanvas.height;
    const ctx = srcCanvas.getContext('2d', { willReadFrequently: true });
    const img = ctx.getImageData(0, 0, w, h).data;

    let minX = w;
    let minY = h;
    let maxX = 0;
    let maxY = 0;
    let found = false;

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (img[(y * w + x) * 4 + 3] > 90) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
          found = true;
        }
      }
    }

    const normCanvas = document.createElement('canvas');
    normCanvas.width = gridSize;
    normCanvas.height = gridSize;
    const nctx = normCanvas.getContext('2d', { willReadFrequently: true });

    if (found) {
      const bw = maxX - minX + 1;
      const bh = maxY - minY + 1;
      const span = Math.max(bw, bh, minFloorSpan || 28);
      const scale = normSpan / span;
      const cx = (minX + maxX) * 0.5;
      const cy = (minY + maxY) * 0.5;

      nctx.save();
      nctx.translate(normCenter, normCenter);
      nctx.scale(scale, scale);
      nctx.translate(-cx, -cy);
      nctx.drawImage(srcCanvas, 0, 0);
      nctx.restore();
    }

    const normData = nctx.getImageData(0, 0, gridSize, gridSize).data;
    const mask = new Uint8Array(gridSize * gridSize);
    let inkCount = 0;
    for (let i = 0; i < gridSize * gridSize; i++) {
      if (normData[i * 4 + 3] > 80) {
        mask[i] = 1;
        inkCount++;
      }
    }

    return {
      mask,
      inkCount: Math.max(1, inkCount),
      dist: computeDistanceTransform(mask),
      orient: computeMaskOrientationGrid(mask)
    };
  }

  function buildFontTemplate(glyph, fontStack) {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.clearRect(0, 0, 128, 128);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `500 88px ${fontStack}`;
    ctx.fillText(glyph, 64, 66);
    return buildTemplateFromCanvas(c, 36);
  }

  function buildVectorVariantTemplate(strokes) {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.strokeStyle = '#ffffff';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 10;

    strokes.forEach((pts) => {
      ctx.beginPath();
      pts.forEach(([nx, ny], idx) => {
        const px = nx * 96 + 16;
        const py = ny * 96 + 16;
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
    });

    return buildTemplateFromCanvas(c, 36);
  }

  function getGlyphTemplates(glyph) {
    if (templateCache.has(glyph)) return templateCache.get(glyph);

    const list = [
      buildFontTemplate(glyph, '"UD Digi Kyokasho NK-R", "UD Digi Kyokasho N-R", "Yu Kyokasho", "BIZ UDPMincho", "Yu Mincho", serif'),
      buildFontTemplate(glyph, '"Yu Gothic UI", "Meiryo", "MS PGothic", sans-serif')
    ];

    if (handwrittenVariants[glyph]) {
      list.push(buildVectorVariantTemplate(handwrittenVariants[glyph]));
    }

    templateCache.set(glyph, list);
    return list;
  }

  function buildUserFeature(strokes, canvasWidth, canvasHeight) {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    let totalLen = 0;
    let pointCount = 0;

    strokes.forEach((stroke) => {
      for (let i = 0; i < stroke.length; i++) {
        const pt = stroke[i];
        if (pt.x < minX) minX = pt.x;
        if (pt.x > maxX) maxX = pt.x;
        if (pt.y < minY) minY = pt.y;
        if (pt.y > maxY) maxY = pt.y;
        pointCount++;
        if (i > 0) {
          totalLen += Math.hypot(pt.x - stroke[i - 1].x, pt.y - stroke[i - 1].y);
        }
      }
    });

    if (pointCount < 3 || totalLen < Math.min(canvasWidth, canvasHeight) * 0.14) {
      return null;
    }

    const bw = maxX - minX;
    const bh = maxY - minY;
    const minPadSpan = Math.min(canvasWidth, canvasHeight) * 0.25;
    const span = Math.max(bw, bh, minPadSpan);
    const scale = normSpan / span;
    const cx = (minX + maxX) * 0.5;
    const cy = (minY + maxY) * 0.5;

    const c = document.createElement('canvas');
    c.width = gridSize;
    c.height = gridSize;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.strokeStyle = '#ffffff';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 4.6;

    strokes.forEach((stroke) => {
      if (stroke.length === 0) return;
      ctx.beginPath();
      for (let i = 0; i < stroke.length; i++) {
        const nx = (stroke[i].x - cx) * scale + normCenter;
        const ny = (stroke[i].y - cy) * scale + normCenter;
        if (i === 0) ctx.moveTo(nx, ny);
        else ctx.lineTo(nx, ny);
      }
      if (stroke.length === 1) {
        const nx = (stroke[0].x - cx) * scale + normCenter;
        const ny = (stroke[0].y - cy) * scale + normCenter;
        ctx.lineTo(nx + 0.5, ny + 0.5);
      }
      ctx.stroke();
    });

    const data = ctx.getImageData(0, 0, gridSize, gridSize).data;
    const mask = new Uint8Array(gridSize * gridSize);
    let inkCount = 0;
    for (let i = 0; i < gridSize * gridSize; i++) {
      if (data[i * 4 + 3] > 80) {
        mask[i] = 1;
        inkCount++;
      }
    }

    if (inkCount < 10) return null;

    return {
      mask,
      inkCount,
      dist: computeDistanceTransform(mask),
      orient: computeMaskOrientationGrid(mask)
    };
  }

  function scorePair(userFeat, tmpl) {
    let sumUserToTarget = 0;
    for (let i = 0; i < gridSize * gridSize; i++) {
      if (userFeat.mask[i]) {
        sumUserToTarget += tmpl.dist[i];
      }
    }
    const meanU2T = sumUserToTarget / userFeat.inkCount;

    let sumTargetToUser = 0;
    for (let i = 0; i < gridSize * gridSize; i++) {
      if (tmpl.mask[i]) {
        sumTargetToUser += userFeat.dist[i];
      }
    }
    const meanT2U = sumTargetToUser / tmpl.inkCount;

    const precision = Math.exp(-(meanU2T * meanU2T) / 23.0);
    const recall = Math.exp(-(meanT2U * meanT2U) / 21.0);
    const orientSim = cosineSimilarity(userFeat.orient, tmpl.orient);

    let score = 0.40 * precision + 0.42 * recall + 0.18 * orientSim;

    const inkRatio = userFeat.inkCount / tmpl.inkCount;
    if (inkRatio > 2.05) {
      score *= Math.max(0.2, 1 - (inkRatio - 2.05) * 0.65);
    }

    return {
      score,
      precision,
      recall,
      orientSim
    };
  }

  function scoreGlyph(userFeat, glyph) {
    const templates = getGlyphTemplates(glyph);
    let best = { score: 0, precision: 0, recall: 0, orientSim: 0 };
    for (let i = 0; i < templates.length; i++) {
      const res = scorePair(userFeat, templates[i]);
      if (res.score > best.score) best = res;
    }
    return best;
  }

  function evaluateDrawing(strokes, targetGlyph, canvasWidth, canvasHeight, manualSubmit) {
    const strokeCheck = validateStrokeOrder(strokes, targetGlyph, canvasWidth, canvasHeight);
    const userFeat = buildUserFeature(strokes, canvasWidth, canvasHeight);

    if (!userFeat) {
      return {
        passed: false,
        accuracy: 0,
        resonance: Math.round((strokeCheck.drawn / strokeCheck.expected) * 35),
        partial: !strokeCheck.completeCount,
        strokeCheck
      };
    }

    const targetRes = scoreGlyph(userFeat, targetGlyph);
    const strokeProgressRatio = Math.min(1, strokeCheck.drawn / strokeCheck.expected);

    if (!strokeCheck.completeCount) {
      return {
        passed: false,
        accuracy: Math.round(targetRes.score * 75),
        resonance: Math.min(88, Math.round(strokeProgressRatio * 85)),
        partial: strokeCheck.validSoFar,
        orderError: !strokeCheck.validSoFar ? strokeCheck.reason : null,
        strokeCheck
      };
    }

    if (!strokeCheck.validSoFar) {
      return {
        passed: false,
        accuracy: Math.round(targetRes.score * 80),
        resonance: 50,
        partial: false,
        orderError: strokeCheck.reason,
        strokeCheck
      };
    }

    const peers = confusablePeers[targetGlyph] || ['あ', 'か', 'さ', 'マ', 'シ'];
    let topPeerScore = 0;
    for (let i = 0; i < peers.length; i++) {
      if (peers[i] === targetGlyph) continue;
      const peerScore = scoreGlyph(userFeat, peers[i]).score;
      if (peerScore > topPeerScore) topPeerScore = peerScore;
    }

    const rawScore = targetRes.score;
    const marginOk = rawScore >= topPeerScore - 0.025;
    const minThreshold = manualSubmit ? 0.69 : 0.75;
    const minRecall = manualSubmit ? 0.64 : 0.70;
    const minPrecision = manualSubmit ? 0.64 : 0.69;

    const passed =
      rawScore >= minThreshold &&
      targetRes.recall >= minRecall &&
      targetRes.precision >= minPrecision &&
      marginOk;

    const displayAccuracy = Math.min(100, Math.round(Math.pow(Math.min(1, rawScore / 0.91), 0.85) * 100));
    const resonance = passed ? 100 : Math.min(94, Math.round((rawScore / minThreshold) * 95));

    return {
      passed,
      accuracy: displayAccuracy,
      resonance,
      partial: false,
      orderError: passed ? null : 'Shape accuracy too loose — align strokes cleanly',
      rawScore,
      strokeCheck
    };
  }

  function createBrushPad(canvas, callbacks) {
    const ctx = canvas.getContext('2d');
    let strokes = [];
    let activeStroke = null;
    let activeStrokeStartStamp = 0;
    let lastStrokeEndStamp = 0;
    let lastStrokeEndPt = null;
    let autoCheckTimer = null;
    let ghostGlyph = null;
    let locked = false;

    function resizeForDpi() {
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      redraw();
    }

    function getLogicalSize() {
      const rect = canvas.getBoundingClientRect();
      return { width: rect.width || 268, height: rect.height || 268 };
    }

    function drawGuideGrid(w, h) {
      ctx.save();
      ctx.strokeStyle = 'rgba(232, 213, 181, 0.11)';
      ctx.lineWidth = 1;
      ctx.setLineDash([5, 6]);
      ctx.beginPath();
      ctx.moveTo(w * 0.5, 14);
      ctx.lineTo(w * 0.5, h - 14);
      ctx.moveTo(14, h * 0.5);
      ctx.lineTo(w - 14, h * 0.5);
      ctx.stroke();
      ctx.restore();

      if (ghostGlyph) {
        ctx.save();
        ctx.fillStyle = 'rgba(244, 196, 114, 0.18)';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const fontSize = Math.round(Math.min(w, h) * 0.66);
        ctx.font = `500 ${fontSize}px "UD Digi Kyokasho NK-R", "UD Digi Kyokasho N-R", "Yu Kyokasho", "Yu Gothic UI", "Meiryo", sans-serif`;
        ctx.fillText(ghostGlyph, w * 0.5, h * 0.52);

        const spec = getGlyphStrokeSpec(ghostGlyph);
        spec.rules.forEach((r, idx) => {
          if (!r.hint) return;
          const hx = r.hint[0] * (w - 44) + 22;
          const hy = r.hint[1] * (h - 44) + 22;
          const isCurrent = idx === strokes.length;
          ctx.beginPath();
          ctx.arc(hx, hy, isCurrent ? 10 : 8, 0, Math.PI * 2);
          ctx.fillStyle = isCurrent ? 'rgba(56, 217, 169, 0.92)' : 'rgba(244, 196, 114, 0.55)';
          ctx.fill();
          ctx.fillStyle = '#141120';
          ctx.font = '700 10px "Segoe UI", sans-serif';
          ctx.fillText(String(idx + 1), hx, hy + 0.5);
        });
        ctx.restore();
      }
    }

    function drawSumiStroke(stroke) {
      if (stroke.length === 0) return;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (stroke.length === 1) {
        ctx.fillStyle = '#fff5e4';
        ctx.shadowColor = 'rgba(255, 184, 77, 0.55)';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(stroke[0].x, stroke[0].y, 6.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        return;
      }

      ctx.shadowColor = 'rgba(255, 174, 66, 0.45)';
      ctx.shadowBlur = 9;
      ctx.strokeStyle = '#fff7ea';

      for (let i = 1; i < stroke.length; i++) {
        const p0 = stroke[i - 1];
        const p1 = stroke[i];
        const midX = (p0.x + p1.x) * 0.5;
        const midY = (p0.y + p1.y) * 0.5;
        ctx.lineWidth = p1.w || 11;
        ctx.beginPath();
        if (i === 1) {
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(midX, midY);
        } else {
          const prevMidX = (stroke[i - 2].x + p0.x) * 0.5;
          const prevMidY = (stroke[i - 2].y + p0.y) * 0.5;
          ctx.moveTo(prevMidX, prevMidY);
          ctx.quadraticCurveTo(p0.x, p0.y, midX, midY);
        }
        ctx.stroke();
      }
      ctx.restore();
    }

    function redraw() {
      const { width, height } = getLogicalSize();
      ctx.clearRect(0, 0, width, height);
      drawGuideGrid(width, height);
      for (let i = 0; i < strokes.length; i++) {
        drawSumiStroke(strokes[i]);
      }
    }

    function pointerPos(e) {
      const rect = canvas.getBoundingClientRect();
      return {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
        t: performance.now(),
        pressure: e.pressure && e.pressure > 0 ? e.pressure : 0.5
      };
    }

    function scheduleAutoEvaluate() {
      if (autoCheckTimer) clearTimeout(autoCheckTimer);
      if (strokes.length === 0) return;

      const { width, height } = getLogicalSize();
      if (callbacks.onStrokeProgress) {
        callbacks.onStrokeProgress(strokes, width, height);
      }

      autoCheckTimer = setTimeout(() => {
        if (activeStroke || locked || strokes.length === 0) return;
        if (callbacks.onAutoEvaluate) {
          callbacks.onAutoEvaluate(strokes, width, height);
        }
      }, 480);
    }

    canvas.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      if (locked) return;
      clearPad();
      if (callbacks.onCleared) callbacks.onCleared();
    });

    canvas.addEventListener('pointerdown', (e) => {
      if (locked || e.button === 2) return;
      e.preventDefault();
      if (autoCheckTimer) clearTimeout(autoCheckTimer);
      canvas.setPointerCapture(e.pointerId);
      const pt = pointerPos(e);
      const now = performance.now();

      if (
        strokes.length > 0 &&
        lastStrokeEndPt &&
        now - lastStrokeEndStamp < 140 &&
        Math.hypot(pt.x - lastStrokeEndPt.x, pt.y - lastStrokeEndPt.y) < 38
      ) {
        activeStroke = strokes[strokes.length - 1];
        pt.w = lastStrokeEndPt.w || 11;
        activeStroke.push(pt);
        redraw();
        return;
      }

      pt.w = 12;
      activeStrokeStartStamp = now;
      activeStroke = [pt];
      strokes.push(activeStroke);
      if (window.audioEngine) window.audioEngine.playBrushStart();
      redraw();
    });

    canvas.addEventListener('pointermove', (e) => {
      if (!activeStroke || locked) return;
      const pt = pointerPos(e);
      const prev = activeStroke[activeStroke.length - 1];
      const dist = Math.hypot(pt.x - prev.x, pt.y - prev.y);
      if (dist < 2.2) return;

      const dt = Math.max(1, pt.t - prev.t);
      const speed = dist / dt;
      const targetWidth = Math.max(6.0, Math.min(15.0, 13.8 - speed * 3.1 + (pt.pressure - 0.5) * 4));
      pt.w = prev.w * 0.62 + targetWidth * 0.38;

      activeStroke.push(pt);
      redraw();
    });

    function finishStroke() {
      if (!activeStroke) return;
      const now = performance.now();
      const finished = activeStroke;
      activeStroke = null;

      let totalDist = 0;
      for (let i = 1; i < finished.length; i++) {
        totalDist += Math.hypot(finished[i].x - finished[i - 1].x, finished[i].y - finished[i - 1].y);
      }

      if (totalDist < 5.5 && now - activeStrokeStartStamp < 65) {
        if (strokes[strokes.length - 1] === finished) {
          strokes.pop();
        }
        redraw();
        if (strokes.length > 0) scheduleAutoEvaluate();
        return;
      }

      lastStrokeEndStamp = now;
      lastStrokeEndPt = finished[finished.length - 1];
      redraw();
      scheduleAutoEvaluate();
    }

    canvas.addEventListener('pointerup', finishStroke);
    canvas.addEventListener('pointercancel', finishStroke);

    window.addEventListener('resize', resizeForDpi);
    setTimeout(resizeForDpi, 20);

    function clearPad() {
      if (autoCheckTimer) clearTimeout(autoCheckTimer);
      activeStroke = null;
      lastStrokeEndPt = null;
      lastStrokeEndStamp = 0;
      strokes = [];
      redraw();
    }

    function undoStroke() {
      if (autoCheckTimer) clearTimeout(autoCheckTimer);
      if (strokes.length > 0) {
        strokes.pop();
        redraw();
        if (strokes.length > 0) {
          scheduleAutoEvaluate();
        } else if (callbacks.onCleared) {
          callbacks.onCleared();
        }
      }
    }

    function setGhostGlyph(glyph) {
      ghostGlyph = glyph;
      redraw();
    }

    function setLocked(val) {
      locked = Boolean(val);
    }

    return {
      clearPad,
      undoStroke,
      setGhostGlyph,
      setLocked,
      resizeForDpi,
      getStrokes: () => strokes,
      getLogicalSize
    };
  }

  window.kanaRecognizer = {
    evaluateDrawing,
    validateStrokeOrder,
    getGlyphStrokeSpec,
    createBrushPad,
    warmGlyph: getGlyphTemplates
  };
})();
