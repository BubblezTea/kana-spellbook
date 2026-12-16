(function () {
  const storageKey = 'kanaSpellbookProgressV2';

  function buildPresetCardObjects(presetId) {
    const jData = window.japaneseData;
    const preset = (jData && jData.deckPresets.find((p) => p.id === presetId)) || (jData && jData.deckPresets[0]);
    const chars = preset ? preset.cards : ['こ', 'ん', 'に', 'ち', 'は', 'み', 'ず', 'か', 'ぜ', 'ひ', 'り', 'さ', 'く', 'ら'];
    return chars.map((ch, idx) => {
      const base = (jData && jData.characterTileCatalog[ch]) || {
        kana: ch,
        romaji: ch,
        script: 'Hiragana',
        cost: 1,
        attack: 5,
        block: 0,
        element: 'flame',
        sigil: null
      };
      return {
        uid: `deck_${idx}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        kana: base.kana,
        sigil: base.sigil
      };
    });
  }

  const defaultState = {
    selectedClassId: 'wordweaver',
    activePresetId: 'greetingNature',
    customDeck: null,
    soundEnabled: true,
    voiceEnabled: true,
    totalRunesCast: 0,
    totalSpellsCast: 0,
    totalWordCombos: 0,
    bestStreak: 0,
    blitzHighScore: 0,
    expeditionsCleared: 0,
    discoveredWords: {},
    runeStats: {}
  };

  let state = loadState();

  function loadState() {
    try {
      const raw = localStorage.getItem(storageKey);
      const base = structuredClone(defaultState);
      if (!raw) {
        base.customDeck = buildPresetCardObjects('greetingNature');
        return base;
      }
      const parsed = JSON.parse(raw);
      const merged = {
        ...base,
        ...parsed,
        discoveredWords: parsed.discoveredWords || {},
        runeStats: parsed.runeStats || {}
      };
      if (!Array.isArray(merged.customDeck) || merged.customDeck.length < 10) {
        merged.customDeck = buildPresetCardObjects(merged.activePresetId || 'greetingNature');
      }
      return merged;
    } catch (err) {
      void err;
      const fallback = structuredClone(defaultState);
      fallback.customDeck = buildPresetCardObjects('greetingNature');
      return fallback;
    }
  }

  function saveState() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(state));
    } catch (err) {
      void err;
    }
  }

  function hydrateDeckCards(deckEntries) {
    const jData = window.japaneseData;
    const entries = deckEntries || state.customDeck;
    return entries.map((item, idx) => {
      const base = jData.characterTileCatalog[item.kana] || jData.characterTileCatalog['あ'];
      return {
        uid: item.uid || `card_${idx}_${item.kana}`,
        kana: base.kana,
        romaji: base.romaji,
        script: base.script,
        cost: base.cost,
        attack: base.attack,
        block: base.block,
        element: base.element,
        sigil: item.sigil !== undefined ? item.sigil : base.sigil
      };
    });
  }

  function setCustomDeck(deckEntries, presetId) {
    state.customDeck = deckEntries.map((item, idx) => ({
      uid: item.uid || `custom_${idx}_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      kana: item.kana,
      sigil: item.sigil || null
    }));
    if (presetId) {
      state.activePresetId = presetId;
    }
    saveState();
  }

  function loadPresetDeck(presetId) {
    const cards = buildPresetCardObjects(presetId);
    state.activePresetId = presetId;
    state.customDeck = cards;
    saveState();
    return hydrateDeckCards(cards);
  }

  function recordWordCombo(wordStr) {
    state.totalWordCombos += 1;
    state.discoveredWords[wordStr] = (state.discoveredWords[wordStr] || 0) + 1;
    saveState();
  }

  function recordRuneResult(kana, accuracy, assisted, passed) {
    if (!state.runeStats[kana]) {
      state.runeStats[kana] = {
        seen: 0,
        passed: 0,
        purePasses: 0,
        bestAccuracy: 0,
        level: 0,
        lastSeen: 0
      };
    }
    const entry = state.runeStats[kana];
    entry.seen += 1;
    entry.lastSeen = Date.now();
    if (passed) {
      entry.passed += 1;
      state.totalRunesCast += 1;
      if (!assisted) entry.purePasses += 1;
      if (accuracy > entry.bestAccuracy) entry.bestAccuracy = Math.round(accuracy);
      const gain = assisted ? 0.4 : 1;
      entry.level = Math.min(5, Number((entry.level + gain).toFixed(1)));
    } else {
      entry.level = Math.max(0, Number((entry.level - 0.5).toFixed(1)));
    }
    saveState();
  }

  function incrementSpellsCast() {
    state.totalSpellsCast += 1;
    saveState();
  }

  function updateStreak(currentStreak) {
    if (currentStreak > state.bestStreak) {
      state.bestStreak = currentStreak;
      saveState();
    }
  }

  function updateBlitzScore(score) {
    if (score > state.blitzHighScore) {
      state.blitzHighScore = score;
      saveState();
      return true;
    }
    return false;
  }

  function incrementExpeditionClear() {
    state.expeditionsCleared += 1;
    saveState();
  }

  function getRuneMastery(kana) {
    const entry = state.runeStats[kana];
    if (!entry || entry.seen === 0) {
      return { tier: 'unseen', label: 'Unseen', level: 0, bestAccuracy: 0, seen: 0 };
    }
    if (entry.level >= 4) {
      return { tier: 'mastered', label: 'Mastered', level: entry.level, bestAccuracy: entry.bestAccuracy, seen: entry.seen };
    }
    if (entry.level >= 2) {
      return { tier: 'adept', label: 'Adept', level: entry.level, bestAccuracy: entry.bestAccuracy, seen: entry.seen };
    }
    return { tier: 'apprentice', label: 'Apprentice', level: entry.level, bestAccuracy: entry.bestAccuracy, seen: entry.seen };
  }

  function updateSettings(partial) {
    state = { ...state, ...partial };
    saveState();
  }

  window.srsStore = {
    getState: () => state,
    hydrateDeckCards,
    setCustomDeck,
    loadPresetDeck,
    recordWordCombo,
    recordRuneResult,
    incrementSpellsCast,
    updateStreak,
    updateBlitzScore,
    incrementExpeditionClear,
    getRuneMastery,
    updateSettings
  };
})();
