(function () {
  const data = window.japaneseData;
  const store = window.srsStore;
  const audio = window.audioEngine;
  const recognizer = window.kanaRecognizer;
  const vfx = window.vfxEngine;

  const startingGhostCharges = 3;
  const minDeckSize = 12;
  const maxDeckSize = 40;

  let currentScreen = 'hubScreen';
  let battlePad = null;
  let blitzPad = null;
  let dojoPad = null;

  let runState = null;
  let brushStreak = 0;
  let deckFilter = 'all';
  let bounceGuardEnabled = true;

  let activeLexiconEntry = null;
  let activeLexiconRevealKana = false;

  let shrineSession = {
    pickedBlessing: null,
    pickedWordPackIdx: null,
    purgedThisShrine: false,
    infusedThisShrine: false,
    donorIdx: null,
    hostIdx: null,
    preMergeSnapshot: null
  };

  let blitzState = {
    running: false,
    timeLeft: 60,
    score: 0,
    combo: 1,
    streakCount: 0,
    currentTile: null,
    timerId: null
  };

  let dojoState = {
    tab: 'hiragana',
    selectedItem: null,
    runeIdx: 0,
    ghostOn: true
  };

  function byId(id) {
    return document.getElementById(id);
  }

  function shuffleArray(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function getSelectedClass() {
    const cid = store.getState().selectedClassId || 'wordweaver';
    return data.playerClasses.find((c) => c.id === cid) || data.playerClasses[0];
  }

  function hydrateWithImpact(rawCards) {
    return rawCards.map((c) => {
      const cat = data.characterTileCatalog[c.kana] || {};
      const impactType = cat.impactType || data.getKanaImpactStyle(c.kana, c.romaji);
      return {
        ...c,
        bonusAtk: c.bonusAtk || 0,
        gildedTurn: false,
        impactType,
        impactLabel: (data.impactStyles[impactType] && data.impactStyles[impactType].label) || 'Kotodama Pillar'
      };
    });
  }

  function getEffectiveCardAttack(card) {
    if (!card) return 0;
    let atk = card.attack + (card.bonusAtk || 0);
    if (runState) {
      if (runState.playerClass.id === 'shadowOnmyoji' && card.sigil) atk += 3;
      if (hasRelic('katanaResonance') && card.impactType === 'slash') atk += 3;
      if (hasRelic('zenshinInk')) {
        const sc = recognizer.getGlyphStrokeSpec(data.splitRunes(card.kana)[0].compareGlyph).totalStrokes;
        if (sc <= 2) atk += 4;
      }
      if (card.gildedTurn) atk *= 2;
    }
    return atk;
  }

  function getEffectiveCardBlock(card) {
    if (!card) return 0;
    let blk = card.block;
    if (runState && card.gildedTurn) blk = Math.max(4, blk * 2);
    return blk;
  }

  function showInspector(anchorEl, title, sub, bodyText) {
    const box = byId('arcaneInspector');
    if (!box || !anchorEl) return;
    box.innerHTML = `
      <div class="inspectTitle">${title}</div>
      <div class="inspectSub">${sub}</div>
      <div class="inspectBody">${bodyText}</div>
    `;
    box.classList.remove('hidden');
    const rect = anchorEl.getBoundingClientRect();
    let left = rect.left + rect.width * 0.5 - 127;
    let top = rect.top - box.offsetHeight - 12;
    if (top < 60) top = rect.bottom + 10;
    left = Math.max(12, Math.min(window.innerWidth - 268, left));
    box.style.left = `${Math.round(left)}px`;
    box.style.top = `${Math.round(top)}px`;
  }

  function hideInspector() {
    const box = byId('arcaneInspector');
    if (box) box.classList.add('hidden');
  }

  function bindCardTiltAndInspect(cardEl, cardData) {
    cardEl.addEventListener('pointerenter', () => {
      audio.playCardHover();
      const sig = cardData.sigil ? data.sigilCatalog[cardData.sigil] : null;
      const imp = data.impactStyles[cardData.impactType] || data.impactStyles.arcanePillar;
      const effAtk = getEffectiveCardAttack(cardData);
      const effBlk = getEffectiveCardBlock(cardData);
      const gildedTag = cardData.gildedTurn ? ' • 🌟 LUCKY GILDED (2x Stats, +1 Ink!)' : '';
      const sigDesc = sig ? `<strong style="color:${sig.color}">${sig.icon} ${sig.name}:</strong> ${sig.desc}` : 'Pure elemental tile — combine into Japanese words for huge multipliers.';
      showInspector(
        cardEl,
        `${cardData.romaji.toUpperCase()} • ${cardData.script}${gildedTag}`,
        `Impact: ${imp.label} • ⚔️${effAtk}${effBlk > 0 ? ` 🛡️${effBlk}` : ''}`,
        sigDesc
      );
    });

    cardEl.addEventListener('pointermove', (e) => {
      const r = cardEl.getBoundingClientRect();
      const nx = (e.clientX - r.left) / Math.max(1, r.width);
      const ny = (e.clientY - r.top) / Math.max(1, r.height);
      const tiltY = ((nx - 0.5) * 20).toFixed(1);
      const tiltX = ((0.5 - ny) * 18).toFixed(1);
      cardEl.style.setProperty('--tiltX', `${tiltX}deg`);
      cardEl.style.setProperty('--tiltY', `${tiltY}deg`);
      cardEl.style.setProperty('--glareX', `${Math.round(nx * 100)}%`);
      cardEl.style.setProperty('--glareY', `${Math.round(ny * 100)}%`);
    });

    cardEl.addEventListener('pointerleave', () => {
      cardEl.style.setProperty('--tiltX', '0deg');
      cardEl.style.setProperty('--tiltY', '0deg');
      hideInspector();
    });
  }

  function renderSigilInline(sigilId) {
    if (!sigilId || !data.sigilCatalog[sigilId]) {
      return `
        <div class="sigilInlineBox" style="opacity:0.48">
          <span class="sigilInlineTitle">Pure Rune</span>
          <span class="sigilInlineDesc">Word combo tile</span>
        </div>`;
    }
    const s = data.sigilCatalog[sigilId];
    return `
      <div class="sigilInlineBox" style="border-color:${s.color}66">
        <span class="sigilInlineTitle" style="color:${s.color}">${s.icon} ${s.short}</span>
        <span class="sigilInlineDesc">${s.name}</span>
      </div>`;
  }

  function openWordLexicon(wordEntry, revealKanaScript) {
    if (!wordEntry) return;
    activeLexiconEntry = wordEntry;
    activeLexiconRevealKana = Boolean(revealKanaScript);

    byId('lexPosBadge').textContent = `${wordEntry.pos} • ${wordEntry.multiplier}x Word Combo`;
    byId('lexHugeMeaning').textContent = wordEntry.meaning;

    if (activeLexiconRevealKana) {
      byId('lexScriptLine').textContent = `${wordEntry.word}  (${wordEntry.kanji})  •  ${wordEntry.romajiChain}`;
      byId('lexNoteText').textContent = wordEntry.note;
    } else {
      byId('lexScriptLine').textContent = `${wordEntry.romajiChain}  •  (Draw in battle to reveal Kana script!)`;
      const maskedNote = wordEntry.note.replace(/[\u3040-\u309F\u30A0-\u30FFー]+/g, '[Kana]');
      byId('lexNoteText').textContent = maskedNote;
    }

    const exList = byId('lexExamplesList');
    exList.innerHTML = '';
    (wordEntry.examples || []).forEach((ex) => {
      const row = document.createElement('div');
      row.className = 'lexExampleCard';
      const jpLine = activeLexiconRevealKana
        ? `<div class="lexExJp">${ex.jp}</div>`
        : `<div class="lexExJp" style="color:#f4c472;font-size:14.5px">${ex.rom}</div>`;
      const romLine = activeLexiconRevealKana ? `<div class="lexExRom">${ex.rom}</div>` : '';
      row.innerHTML = `
        <div>
          ${jpLine}
          ${romLine}
          <div class="lexExEn">${ex.en}</div>
        </div>
        <button class="audioMiniBtn">🔊 Hear</button>
      `;
      row.querySelector('button').addEventListener('click', () => {
        audio.speakJapanese(ex.jp);
      });
      exList.appendChild(row);
    });

    byId('wordLexiconWindow').classList.remove('hidden');
  }

  function dismissLiveWordWindow() {
    if (!runState) {
      byId('liveWordWindow').classList.add('hidden');
      return;
    }
    runState.lastCastWordEntry = null;
    runState.activeClueWord = null;
    if (runState.trayIndices.length > 0) {
      runState.dismissedTraySignature = runState.trayIndices.join(',');
    }
    byId('liveWordWindow').classList.add('hidden');
    byId('wordClueBar').classList.add('hidden');
  }

  function initDraggableLexicon() {
    const winEl = byId('wordLexiconWindow');
    const barEl = byId('lexiconDragBar');
    let dragging = false;
    let startX = 0;
    let startY = 0;
    let origLeft = 0;
    let origTop = 0;

    barEl.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button')) return;
      dragging = true;
      barEl.setPointerCapture(e.pointerId);
      const r = winEl.getBoundingClientRect();
      startX = e.clientX;
      startY = e.clientY;
      origLeft = r.left;
      origTop = r.top;
    });

    barEl.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const nx = Math.max(8, Math.min(window.innerWidth - 200, origLeft + (e.clientX - startX)));
      const ny = Math.max(56, Math.min(window.innerHeight - 100, origTop + (e.clientY - startY)));
      winEl.style.left = `${nx}px`;
      winEl.style.top = `${ny}px`;
    });

    barEl.addEventListener('pointerup', () => { dragging = false; });
    byId('closeLexiconBtn').addEventListener('click', () => winEl.classList.add('hidden'));
    byId('dismissLiveWordBtn').addEventListener('click', dismissLiveWordWindow);
    byId('lexSpeakWordBtn').addEventListener('click', () => {
      if (activeLexiconEntry) audio.speakJapanese(activeLexiconEntry.word);
    });
  }

  function getYokaiSvg(svgType, accent) {
    if (svgType === 'lantern') {
      return `
        <svg viewBox="0 0 120 120" class="fighterSvg">
          <ellipse cx="60" cy="62" rx="34" ry="40" fill="#2c1924" stroke="${accent}" stroke-width="3"/>
          <line x1="30" y1="46" x2="90" y2="46" stroke="${accent}" stroke-width="2" opacity="0.5"/>
          <line x1="27" y1="62" x2="93" y2="62" stroke="${accent}" stroke-width="2" opacity="0.5"/>
          <rect x="44" y="16" width="32" height="8" rx="3" fill="#f4c472"/>
          <rect x="46" y="99" width="28" height="7" rx="3" fill="#f4c472"/>
          <polygon points="40,48 52,54 42,58" fill="#ffd43b"/>
          <polygon points="80,48 68,54 78,58" fill="#ffd43b"/>
          <path d="M40 72 Q60 92 80 72" fill="#140b10" stroke="${accent}" stroke-width="2.5"/>
          <path d="M54 78 Q60 104 68 92" fill="#ff4d6d"/>
        </svg>`;
    }
    if (svgType === 'kappa') {
      return `
        <svg viewBox="0 0 120 120" class="fighterSvg">
          <circle cx="60" cy="64" r="36" fill="#183a37" stroke="${accent}" stroke-width="3"/>
          <ellipse cx="60" cy="31" rx="20" ry="7" fill="#74c0fc" stroke="#fff" stroke-width="2"/>
          <circle cx="47" cy="58" r="5" fill="#ffd43b"/>
          <circle cx="73" cy="58" r="5" fill="#ffd43b"/>
          <polygon points="60,64 48,76 72,76" fill="#fcc419"/>
        </svg>`;
    }
    if (svgType === 'kitsune') {
      return `
        <svg viewBox="0 0 120 120" class="fighterSvg">
          <polygon points="26,22 46,50 24,58" fill="#fff5e4" stroke="${accent}" stroke-width="2.5"/>
          <polygon points="94,22 74,50 96,58" fill="#fff5e4" stroke="${accent}" stroke-width="2.5"/>
          <polygon points="60,96 24,54 60,34 96,54" fill="#fff5e4" stroke="${accent}" stroke-width="3"/>
          <path d="M40 58 Q48 52 54 60" stroke="#e03131" stroke-width="3" fill="none"/>
          <path d="M80 58 Q72 52 66 60" stroke="#e03131" stroke-width="3" fill="none"/>
          <circle cx="20" cy="84" r="6" fill="${accent}"/>
          <circle cx="100" cy="84" r="6" fill="${accent}"/>
        </svg>`;
    }
    if (svgType === 'tengu') {
      return `
        <svg viewBox="0 0 120 120" class="fighterSvg">
          <circle cx="60" cy="62" r="37" fill="#1c2541" stroke="${accent}" stroke-width="3"/>
          <rect x="48" y="18" width="24" height="12" rx="3" fill="#111" stroke="#f4c472" stroke-width="2"/>
          <polygon points="38,54 53,60 40,63" fill="#ffd43b"/>
          <polygon points="82,54 67,60 80,63" fill="#ffd43b"/>
          <polygon points="60,62 46,84 74,84" fill="#0b132b" stroke="${accent}" stroke-width="2.5"/>
        </svg>`;
    }
    return `
      <svg viewBox="0 0 120 120" class="fighterSvg">
        <polygon points="32,36 22,12 45,28" fill="#f4c472"/>
        <polygon points="88,36 98,12 75,28" fill="#f4c472"/>
        <circle cx="60" cy="64" r="38" fill="#4a1220" stroke="${accent}" stroke-width="3.5"/>
        <polygon points="38,54 54,61 40,64" fill="#ffd43b"/>
        <polygon points="82,54 66,61 80,64" fill="#ffd43b"/>
        <path d="M38 82 L82 82" stroke="#fff" stroke-width="4" stroke-linecap="round"/>
        <polygon points="43,82 47,73 51,82" fill="#fff"/>
        <polygon points="69,82 73,73 77,82" fill="#fff"/>
      </svg>`;
  }

  function showToast(elId, text, color) {
    const el = byId(elId);
    if (!el) return;
    el.textContent = text;
    el.style.color = color || '#f4c472';
    el.classList.add('show');
    clearTimeout(el.hideTimer);
    el.hideTimer = setTimeout(() => el.classList.remove('show'), 1400);
  }

  function spawnFloatingText(targetEl, text, color) {
    if (!targetEl) return;
    const tag = document.createElement('div');
    tag.className = 'floatingNumber';
    tag.textContent = text;
    tag.style.color = color;
    tag.style.left = `${40 + (Math.random() * 24 - 12)}%`;
    tag.style.top = '18%';
    targetEl.appendChild(tag);
    setTimeout(() => tag.remove(), 950);
  }

  function flashFighter(elId) {
    const el = byId(elId);
    if (!el) return;
    el.classList.add('hitFlash');
    setTimeout(() => el.classList.remove('hitFlash'), 140);
  }

  function switchScreen(screenId) {
    hideInspector();
    currentScreen = screenId;
    document.querySelectorAll('.screenView').forEach((sec) => {
      sec.classList.toggle('active', sec.id === screenId);
    });
    document.querySelectorAll('.navBtn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.screen === screenId);
    });

    if (screenId === 'hubScreen') {
      renderHub();
    } else if (screenId === 'deckbuilderScreen') {
      renderDeckbuilder();
    } else if (screenId === 'battleScreen') {
      if (!runState) startNewExpedition();
      setTimeout(() => {
        if (battlePad) battlePad.resizeForDpi();
        if (vfx) vfx.initArenaCanvas(byId('arenaVfxCanvas'));
      }, 50);
    } else if (screenId === 'blitzScreen') {
      renderBlitzIdle();
      setTimeout(() => blitzPad && blitzPad.resizeForDpi(), 50);
    } else if (screenId === 'dojoScreen') {
      renderDojoGrid();
      setTimeout(() => dojoPad && dojoPad.resizeForDpi(), 50);
    }
  }

  function renderHub() {
    const st = store.getState();
    const discoveredCount = Object.keys(st.discoveredWords || {}).length;
    const activeClass = getSelectedClass();

    byId('hubStatsStrip').innerHTML = `
      <div class="hubStatPill"><strong>${st.totalRunesCast}</strong><span>Runes Drawn</span></div>
      <div class="hubStatPill"><strong>${st.totalWordCombos}</strong><span>Word Combos</span></div>
      <div class="hubStatPill"><strong>${discoveredCount}</strong><span>Words Found</span></div>
      <div class="hubStatPill"><strong>${st.bestStreak}</strong><span>Best Streak</span></div>
    `;

    const classGrid = byId('classSelectorGrid');
    classGrid.innerHTML = '';
    data.playerClasses.forEach((cls) => {
      const isSelected = cls.id === activeClass.id;
      const starterRelic = data.shrineBlessings.find((b) => b.id === cls.starterRelicId);
      const card = document.createElement('button');
      card.className = `classCard ${isSelected ? 'selectedClass' : ''}`;
      card.innerHTML = `
        <div class="classTopRow">
          <span class="classJpBadge" style="color:${cls.accent}">${cls.jpTitle}</span>
          <span class="classStatsPill">❤️${cls.maxHp} • 💧${cls.baseMana}</span>
        </div>
        <div class="classNameTitle">${cls.name}</div>
        <div style="font-size:10.5px;font-weight:800;color:#38d9a9">Starts w/ ${starterRelic ? starterRelic.name : ''}</div>
        <div class="classPassiveDesc">${cls.passiveDesc}</div>
      `;
      card.addEventListener('click', () => {
        store.updateSettings({ selectedClassId: cls.id });
        audio.playCardSelect();
        renderHub();
      });
      classGrid.appendChild(card);
    });

    byId('launchRunTitle').textContent = `Begin Expedition as ${activeClass.name}`;

    const presetGrid = byId('presetGrid');
    presetGrid.innerHTML = '';
    data.deckPresets.forEach((preset) => {
      const isSelected = st.activePresetId === preset.id;
      const btn = document.createElement('button');
      btn.className = `deckCard ${isSelected ? 'selected' : ''}`;
      btn.innerHTML = `
        <div class="deckTopRow">
          <span class="deckJp">${preset.jpName}</span>
          <span class="deckBadge">${preset.badge}</span>
        </div>
        <div class="deckTitle">${preset.name} (${preset.cards.length} Kana Tiles)</div>
        <div class="deckSub">${preset.desc}</div>
      `;
      btn.addEventListener('click', () => {
        store.loadPresetDeck(preset.id);
        audio.playCardSelect();
        renderHub();
      });
      presetGrid.appendChild(btn);
    });

    const cards = hydrateWithImpact(store.hydrateDeckCards());
    const formable = data.findFormableWordsInHand(cards.map((c) => c.kana));
    const summaryEl = byId('hubDeckSummary');
    summaryEl.innerHTML = `
      <div style="font-size:12.5px;color:#38d9a9;font-weight:800">${cards.length} Cards • ${formable.length} Japanese Words Formable in Deck</div>
      <div class="miniTileRow">
        ${cards.map((c) => `<span class="miniTileChip">${c.romaji.toUpperCase()} <small style="opacity:0.6;font-size:9px">${c.script[0]}</small></span>`).join('')}
      </div>
      <div style="font-size:11.5px;color:#a59ec0">Sample combos: ${formable.slice(0, 7).map((w) => `<strong style="color:#f4c472">${w.romajiChain}</strong> (${w.meaning})`).join(', ') || 'Add matching syllables in Deckbuilder!'}</div>
    `;
  }

  function renderDeckbuilder() {
    const legend = byId('sigilLegendStrip');
    legend.innerHTML = Object.values(data.sigilCatalog)
      .map((s) => `<span class="sigilLegendChip"><strong style="color:${s.color}">${s.icon} ${s.name}:</strong> ${s.desc}</span>`)
      .join('');

    const deckEntries = store.getState().customDeck.slice();
    const countsByKana = {};
    deckEntries.forEach((d) => {
      countsByKana[d.kana] = (countsByKana[d.kana] || 0) + 1;
    });

    const grid = byId('catalogCardGrid');
    grid.innerHTML = '';
    const diacriticSet = new Set([...data.hiraganaDakuten.map((x) => x[0]), ...data.katakanaDakuten.map((x) => x[0])]);

    data.allCharacterEntries.forEach((entry) => {
      const tile = data.characterTileCatalog[entry.kana];
      if (deckFilter === 'hiragana' && tile.script !== 'Hiragana') return;
      if (deckFilter === 'katakana' && tile.script !== 'Katakana') return;
      if (deckFilter === 'diacritic' && !diacriticSet.has(tile.kana)) return;
      if (deckFilter === 'sigil' && !tile.sigil) return;

      const countInDeck = countsByKana[tile.kana] || 0;
      const spec = recognizer.getGlyphStrokeSpec(tile.kana);
      const scriptClass = tile.script === 'Katakana' ? 'scriptKata' : 'scriptHira';
      const imp = data.impactStyles[tile.impactType];
      const btn = document.createElement('button');
      btn.className = 'builderTile';
      btn.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center">
          <span class="cardScriptPill ${scriptClass}">${tile.script.slice(0, 4)}</span>
          <span style="font-size:9.5px;color:#a79fc2">${spec.totalStrokes}str</span>
        </div>
        <div class="builderGlyph">${tile.romaji.toUpperCase()}</div>
        <div style="font-size:9.5px;font-weight:800;color:${imp.color}">${imp.label}</div>
        <div class="builderStats">⚔️${tile.attack} ${tile.block > 0 ? `🛡️${tile.block}` : ''}</div>
        ${renderSigilInline(tile.sigil)}
        <div style="font-size:10px;color:#f4c472;font-weight:700">In Deck: ${countInDeck}/3</div>
      `;
      bindCardTiltAndInspect(btn, tile);
      btn.addEventListener('click', () => {
        const cur = store.getState().customDeck.slice();
        if (cur.length >= maxDeckSize) return;
        const copies = cur.filter((x) => x.kana === tile.kana).length;
        if (copies >= 3) return;
        cur.push({ kana: tile.kana, sigil: tile.sigil });
        store.setCustomDeck(cur, 'custom');
        audio.playCardSelect();
        renderDeckbuilder();
      });
      grid.appendChild(btn);
    });

    byId('deckCountTitle').textContent = `Your Grimoire (${deckEntries.length} / ${maxDeckSize})`;
    const listEl = byId('activeDeckList');
    listEl.innerHTML = '';
    deckEntries.forEach((item, idx) => {
      const baseTile = data.characterTileCatalog[item.kana];
      const romLabel = baseTile ? baseTile.romaji.toUpperCase() : item.kana;
      const scriptTag = baseTile ? baseTile.script[0] : 'H';
      const s = item.sigil && data.sigilCatalog[item.sigil] ? data.sigilCatalog[item.sigil].icon : '';
      const chip = document.createElement('button');
      chip.className = 'deckEntryChip';
      chip.innerHTML = `<span>${romLabel} <small style="opacity:0.65">${scriptTag}</small> <small style="color:#f4c472">${s}</small></span><span style="font-size:11px;opacity:0.6">&times;</span>`;
      chip.addEventListener('click', () => {
        const cur = store.getState().customDeck.slice();
        if (cur.length <= minDeckSize) return;
        cur.splice(idx, 1);
        store.setCustomDeck(cur, 'custom');
        renderDeckbuilder();
      });
      listEl.appendChild(chip);
    });

    const words = data.findFormableWordsInHand(deckEntries.map((d) => d.kana));
    byId('formableWordCountLabel').textContent = `Formable Japanese Words (${words.length})`;
    const previewContainer = byId('deckWordsPreview');
    previewContainer.innerHTML = '';
    words.forEach((w) => {
      const tagBtn = document.createElement('button');
      tagBtn.className = 'wordPreviewTag';
      tagBtn.innerHTML = `<strong>${w.romajiChain}</strong> — ${w.meaning} (${w.multiplier}x)`;
      tagBtn.addEventListener('click', () => openWordLexicon(w, false));
      previewContainer.appendChild(tagBtn);
    });
  }

  function hasRelic(relicId) {
    return Boolean(runState && runState.relics.some((r) => r.id === relicId));
  }

  function startNewExpedition() {
    byId('shrineModal').classList.add('hidden');
    byId('runEndModal').classList.add('hidden');
    byId('wordLexiconWindow').classList.add('hidden');
    brushStreak = 0;

    const cls = getSelectedClass();
    const starterRelic = data.shrineBlessings.find((b) => b.id === cls.starterRelicId);

    runState = {
      playerClass: cls,
      stageIndex: 0,
      endlessActive: false,
      wordweaverEscalation: 0,
      playerHp: cls.maxHp,
      playerMaxHp: cls.maxHp,
      playerBlock: 0,
      playerThorns: 0,
      mana: cls.baseMana,
      baseMaxMana: cls.baseMana,
      ghostCharges: startingGhostCharges,
      fieldWisps: 0,
      relics: starterRelic ? [structuredClone(starterRelic)] : [],
      masterDeck: hydrateWithImpact(store.hydrateDeckCards()),
      drawPile: [],
      hand: [],
      discardPile: [],
      trayIndices: [],
      activeRuneIndex: 0,
      spellGhostUsed: false,
      currentGhostOn: false,
      hintCycleIdx: 0,
      activeClueWord: null,
      lastCastWordEntry: null,
      dismissedTraySignature: null,
      wordsUsedThisBattle: new Set(),
      castsThisTurn: 0,
      soloCastsThisTurn: 0,
      runesInscribedThisTurn: 0,
      galeDrawnThisTurn: false,
      bloodPactUsedThisTurn: false,
      hitsLandedThisTurn: 0,
      enemy: null,
      inTurnTransition: false
    };

    setupStageEnemy(0);
    switchScreen('battleScreen');
  }

  function buildEnemyForStage(stageIdx) {
    if (stageIdx < data.yokaiRoster.length) {
      const tmpl = data.yokaiRoster[stageIdx];
      return {
        ...structuredClone(tmpl),
        hp: tmpl.maxHp,
        block: 0,
        burn: 0,
        bonusAttack: 0,
        moveIndex: 0
      };
    }
    const loopIdx = stageIdx % data.yokaiRoster.length;
    const base = data.yokaiRoster[loopIdx];
    const ascTier = stageIdx - data.yokaiRoster.length + 1;
    const hpMult = Math.pow(1.26, ascTier) * 1.8;
    const atkAdd = ascTier * 6 + 14;
    const scaledHp = Math.round(base.maxHp * hpMult);
    return {
      ...structuredClone(base),
      name: `Abyssal ${base.name} +${ascTier}`,
      title: `ENDLESS STAGE ${stageIdx + 1} • Ascended Mythic`,
      maxHp: scaledHp,
      hp: scaledHp,
      block: ascTier * 8,
      burn: 0,
      bonusAttack: atkAdd,
      moveIndex: 0
    };
  }

  function setupStageEnemy(stageIdx) {
    runState.stageIndex = stageIdx;
    runState.enemy = buildEnemyForStage(stageIdx);
    runState.wordsUsedThisBattle = new Set();
    if (hasRelic('sakuraCharm')) {
      runState.playerHp = Math.min(runState.playerMaxHp, runState.playerHp + 4);
    }
    runState.drawPile = shuffleArray(runState.masterDeck.map((c) => ({ ...structuredClone(c), returnedOnce: false, gildedTurn: false })));
    runState.discardPile = [];
    runState.hand = [];
    runState.lastCastWordEntry = null;
    runState.playerBlock = 0;
    clearWordTray();
    startPlayerTurn();
  }

  function getMaxMana() {
    return runState.baseMaxMana + (hasRelic('suzuriInkstone') ? 1 : 0);
  }

  function getHandTargetSize() {
    return 7 + (runState.playerClass.extraHandSize || 0) + (hasRelic('scholarScroll') ? 2 : 0);
  }

  function drawCards(count) {
    const cap = Math.min(10, getHandTargetSize());
    for (let i = 0; i < count; i++) {
      if (runState.hand.length >= cap) break;
      if (runState.drawPile.length === 0) {
        if (runState.discardPile.length === 0) break;
        runState.drawPile = shuffleArray(runState.discardPile);
        runState.discardPile = [];
      }
      const nextCard = runState.drawPile.pop();
      if (nextCard) {
        nextCard.gildedTurn = false;
        recognizer.warmGlyph(data.splitRunes(nextCard.kana)[0].compareGlyph);
        runState.hand.push(nextCard);
      }
    }
  }

  function startPlayerTurn() {
    runState.inTurnTransition = false;
    if (hasRelic('ironFortress')) {
      runState.playerBlock = Math.min(22, runState.playerBlock);
    } else {
      runState.playerBlock = 0;
    }
    runState.playerThorns = hasRelic('ghostAlchemist') ? runState.ghostCharges : 0;
    runState.mana = getMaxMana();
    runState.castsThisTurn = 0;
    runState.soloCastsThisTurn = 0;
    runState.runesInscribedThisTurn = 0;
    runState.galeDrawnThisTurn = false;
    runState.bloodPactUsedThisTurn = false;
    runState.hitsLandedThisTurn = 0;
    runState.activeClueWord = null;

    runState.hand.forEach((c) => {
      c.returnedOnce = false;
      c.gildedTurn = false;
    });
    drawCards(getHandTargetSize() - runState.hand.length);

    if (hasRelic('manekiBell') && runState.hand.length > 0) {
      const pick = runState.hand[Math.floor(Math.random() * runState.hand.length)];
      pick.gildedTurn = true;
    }

    if (hasRelic('bilingualPrism')) {
      const hasHira = runState.hand.some((c) => c.script === 'Hiragana');
      const hasKata = runState.hand.some((c) => c.script === 'Katakana');
      if (hasHira && hasKata) {
        runState.mana += 1;
        runState.playerBlock += 7;
        spawnFloatingText(byId('playerFighter'), '+1 💧 +7 🛡️ Prism!', '#66d9e8');
      }
    }

    renderBattle();
  }

  function spawnWispPickup(count) {
    if (!runState) return;
    runState.fieldWisps += (count || 1);
    renderWispPickups();
  }

  function renderWispPickups() {
    const layer = byId('wispPickupLayer');
    if (!layer || !runState) return;
    layer.innerHTML = '';
    for (let i = 0; i < runState.fieldWisps; i++) {
      const btn = document.createElement('button');
      btn.className = 'wispPickupOrb';
      btn.textContent = '🕯️ Pick Up Ghost Guide (+1)';
      btn.addEventListener('click', () => {
        runState.fieldWisps = Math.max(0, runState.fieldWisps - 1);
        runState.ghostCharges += 1;
        audio.playRuneLock(2);
        spawnFloatingText(byId('playerFighter'), '+1 🕯️ Ghost Guide', '#74c0fc');
        renderBattle();
        renderAltarAndTray();
      });
      layer.appendChild(btn);
    }
  }

  function getCurrentCastInkCost(trayLen) {
    if (!runState) return 1;
    if (trayLen === 1 && hasRelic('anagramWeaver') && runState.soloCastsThisTurn === 0) {
      return 0;
    }
    return 1;
  }

  function canAffordCurrentTray(trayLen) {
    const cost = getCurrentCastInkCost(trayLen);
    if (runState.mana >= cost) return true;
    if (hasRelic('bloodInkPact') && !runState.bloodPactUsedThisTurn && runState.playerHp > 4) return true;
    return false;
  }

  function isCurrentTrayCastable() {
    if (!runState || runState.trayIndices.length === 0) return false;
    if (!canAffordCurrentTray(runState.trayIndices.length)) return false;
    if (runState.trayIndices.length === 1) return true;
    const wordStr = runState.trayIndices.map((idx) => runState.hand[idx].kana).join('');
    return Boolean(data.wordDictionary[wordStr]);
  }

  function toggleCardInTray(handIdx) {
    if (!runState || runState.inTurnTransition) return;
    if (runState.activeRuneIndex > 0) {
      showToast('padFeedbackToast', 'Finish or Clear Tray to swap cards', '#ffa94d');
      return;
    }

    hideInspector();
    const posInTray = runState.trayIndices.indexOf(handIdx);
    if (posInTray >= 0) {
      runState.trayIndices = runState.trayIndices.slice(0, posInTray);
    } else {
      const nextLen = runState.trayIndices.length + 1;
      if (!canAffordCurrentTray(nextLen)) {
        audio.playMiss();
        showSpellBanner('Out of Spirit Ink — End Turn!');
        return;
      }
      if (runState.trayIndices.length >= 6) return;
      runState.trayIndices.push(handIdx);
    }

    runState.dismissedTraySignature = null;
    runState.activeRuneIndex = 0;
    runState.spellGhostUsed = false;
    runState.currentGhostOn = false;
    if (battlePad) {
      battlePad.clearPad();
      battlePad.setGhostGlyph(null);
    }
    setResonanceProgress(0);
    audio.playCardSelect();
    renderBattle();
    renderAltarAndTray();
  }

  function clearWordTray() {
    if (!runState) return;
    runState.trayIndices = [];
    runState.dismissedTraySignature = null;
    runState.activeRuneIndex = 0;
    runState.spellGhostUsed = false;
    runState.currentGhostOn = false;
    if (battlePad) {
      battlePad.clearPad();
      battlePad.setGhostGlyph(null);
    }
    setResonanceProgress(0);
    renderBattle();
    renderAltarAndTray();
  }

  function resolveEffectiveCardsForCast(trayCards) {
    return trayCards.map((c, idx) => {
      if (c.sigil === 'mirrorBlueprint' && idx < trayCards.length - 1) {
        const rightNeighbor = trayCards[idx + 1];
        return {
          ...c,
          copiedAttack: getEffectiveCardAttack(rightNeighbor),
          effectiveSigil: rightNeighbor.sigil === 'mirrorBlueprint' ? null : rightNeighbor.sigil
        };
      }
      return {
        ...c,
        copiedAttack: null,
        effectiveSigil: c.sigil
      };
    });
  }

  function computeSpellMultiplier(exactWord, trayCards) {
    const isWord = Boolean(exactWord && trayCards.length >= 2);
    let mult = exactWord ? exactWord.multiplier : 1.0;

    if (isWord && runState.playerClass.id === 'wordweaver') {
      mult += runState.wordweaverEscalation;
    }

    const sigilRepeats = (hasRelic('kaguraBell') && runState.castsThisTurn === 0) ? 2 : 1;
    const resolved = resolveEffectiveCardsForCast(trayCards);

    resolved.forEach((c) => {
      for (let r = 0; r < sigilRepeats; r++) {
        if (isWord && c.effectiveSigil === 'wordCatalyst') {
          mult += 0.5;
        }
        if (c.effectiveSigil === 'xMultPrism') {
          mult *= 1.5;
        }
      }
      if (isWord && runState.playerClass.id === 'gairaigoAlchemist') {
        if (['a', 'i', 'u', 'e', 'o', 'long'].includes(c.romaji)) {
          mult *= 1.25;
        }
      }
    });

    if (!runState.spellGhostUsed) {
      mult *= hasRelic('jadeBrush') ? 1.4 : 1.15;
    } else {
      mult *= hasRelic('ghostAlchemist') ? 0.85 : 0.5;
    }

    return Number(mult.toFixed(2));
  }

  function updateLiveWordWindow(activeExactWord) {
    const winEl = byId('liveWordWindow');
    if (!winEl || !runState) return;

    const currentSig = runState.trayIndices.join(',');
    let targetWord = null;
    let isAlreadyCast = false;

    if (activeExactWord && runState.dismissedTraySignature !== currentSig) {
      targetWord = activeExactWord;
      isAlreadyCast = false;
    } else if (runState.activeClueWord) {
      targetWord = runState.activeClueWord;
      isAlreadyCast = false;
    } else if (runState.lastCastWordEntry) {
      targetWord = runState.lastCastWordEntry;
      isAlreadyCast = true;
    }

    if (!targetWord) {
      winEl.classList.add('hidden');
      return;
    }

    winEl.classList.remove('hidden');
    byId('liveWordTag').textContent = isAlreadyCast
      ? `LAST CAST • ${targetWord.word} (${targetWord.kanji})`
      : (runState.activeClueWord === targetWord && !activeExactWord ? '💡 WORD HINT' : '✨ WORD COMBO');
    byId('liveWordMult').textContent = `${targetWord.multiplier}x`;
    byId('liveWordRomaji').textContent = isAlreadyCast ? `${targetWord.word} • ${targetWord.romajiChain}` : targetWord.romajiChain;
    byId('liveWordMeaning').textContent = targetWord.meaning;
    byId('liveWordPos').textContent = targetWord.pos;

    const btn = byId('openWordLexiconBtn');
    btn.onclick = () => openWordLexicon(targetWord, isAlreadyCast);
  }

  function renderAltarAndTray() {
    if (!runState) return;
    const traySlots = byId('wordTraySlots');
    const banner = byId('wordComboBanner');
    const sigilBox = byId('traySigilBreakdown');
    traySlots.innerHTML = '';

    const trayCards = runState.trayIndices.map((idx) => runState.hand[idx]).filter(Boolean);
    trayCards.forEach((c, slotIdx) => {
      const tile = document.createElement('button');
      const isDone = slotIdx < runState.activeRuneIndex;
      const isActive = slotIdx === runState.activeRuneIndex && isCurrentTrayCastable();
      tile.className = `trayTile ${isDone ? 'doneTrayRune' : ''} ${isActive ? 'activeTrayRune' : ''}`;
      const topText = isDone ? `${c.kana} ✓` : c.romaji.toUpperCase();
      const subText = isDone ? c.romaji : c.script.slice(0, 4);
      tile.innerHTML = `<span style="font-size:14px;font-weight:900">${topText}</span><span style="font-size:8.5px;opacity:0.8">${subText}</span>`;
      tile.addEventListener('click', () => {
        if (runState.activeRuneIndex === 0) toggleCardInTray(runState.trayIndices[slotIdx]);
      });
      traySlots.appendChild(tile);
    });

    const wordStr = trayCards.map((c) => c.kana).join('');
    const romajiChain = trayCards.map((c) => c.romaji.toUpperCase()).join(' · ');
    const exactWord = data.wordDictionary[wordStr] || null;
    const hintInfo = data.computeHandWordHints(runState.hand, runState.trayIndices);

    updateLiveWordWindow(exactWord);

    if (trayCards.length > 0) {
      const sigilLines = [];
      trayCards.forEach((c) => {
        const imp = data.impactStyles[c.impactType] || data.impactStyles.arcanePillar;
        if (c.sigil && data.sigilCatalog[c.sigil]) {
          const s = data.sigilCatalog[c.sigil];
          sigilLines.push(`<div class="traySigilLine"><strong style="color:${s.color}">${c.romaji.toUpperCase()} [${s.icon}]:</strong><span>${s.desc}</span></div>`);
        } else {
          sigilLines.push(`<div class="traySigilLine"><strong style="color:${imp.color}">${c.romaji.toUpperCase()}:</strong><span>${imp.label} strike</span></div>`);
        }
      });
      sigilBox.innerHTML = sigilLines.join('');
      sigilBox.classList.remove('hidden');
    } else {
      sigilBox.classList.add('hidden');
    }

    banner.className = 'wordComboBanner';
    if (trayCards.length === 0) {
      banner.textContent = 'Select a Romaji card to draw from memory, or chain glowing cards into a Word Combo!';
    } else if (exactWord && trayCards.length >= 2) {
      banner.classList.add('comboValid');
      const totalMult = computeSpellMultiplier(exactWord, trayCards);
      banner.textContent = `✨ ${romajiChain} — "${exactWord.meaning}" (${totalMult}x Total Mult!)`;
    } else if (trayCards.length === 1) {
      const partnerCount = hintInfo.partnerIndices.size;
      const freeTag = getCurrentCastInkCost(1) === 0 ? ' [0 INK FREE CYCLE!]' : '';
      banner.textContent = partnerCount > 0
        ? `Solo "${trayCards[0].romaji.toUpperCase()}"${freeTag} — or add a Cyan card for a Word Combo!`
        : `Solo "${trayCards[0].romaji.toUpperCase()}"${freeTag} — draw from memory below.`;
    } else {
      banner.classList.add('comboInvalid');
      banner.textContent = hintInfo.matchingPrefixWords.length > 0
        ? `${romajiChain} ... — keep adding glowing Cyan cards to complete the word!`
        : `${romajiChain} is not a valid word — click a tile to remove or Clear Tray.`;
    }

    const castable = isCurrentTrayCastable();
    byId('altarEmptyState').classList.toggle('hidden', castable);
    byId('altarActiveState').classList.toggle('hidden', !castable);

    if (castable && trayCards.length > 0) {
      const clampedIdx = Math.min(trayCards.length - 1, runState.activeRuneIndex);
      const curCard = trayCards[clampedIdx];
      const runeInfo = data.splitRunes(curCard.kana)[0];
      const spec = recognizer.getGlyphStrokeSpec(runeInfo.compareGlyph);
      const drawnCount = battlePad ? battlePad.getStrokes().length : 0;

      byId('activeRuneInstruction').textContent = `Draw ${curCard.script} "${curCard.romaji.toUpperCase()}" (${clampedIdx + 1}/${trayCards.length})`;
      byId('strokeCounterBadge').textContent = `Strokes: ${drawnCount} / ${spec.totalStrokes}`;

      const mult = computeSpellMultiplier(exactWord, trayCards);
      const costNow = getCurrentCastInkCost(trayCards.length);
      const bloodCostNote = (runState.mana < costNow && hasRelic('bloodInkPact')) ? ' • Pays 4 HP!' : (costNow === 0 ? ' • 0 Ink!' : '');
      const ghostFactor = hasRelic('ghostAlchemist') ? '0.85x' : '0.5x';
      const halfNote = runState.spellGhostUsed ? ` (Ghost ${ghostFactor})` : '';
      byId('spellPowerPreview').textContent = `Mult: ${mult}x${halfNote}${bloodCostNote}`;
      byId('spellPowerPreview').style.color = runState.spellGhostUsed ? '#ffa94d' : '#38d9a9';

      const ghostBtn = byId('ghostHintBtn');
      ghostBtn.textContent = `🕯️ Ghost (${runState.ghostCharges})`;
      ghostBtn.classList.toggle('active', runState.currentGhostOn);
      ghostBtn.disabled = !runState.currentGhostOn && runState.ghostCharges <= 0;

      setTimeout(() => {
        if (battlePad) {
          battlePad.resizeForDpi();
          battlePad.setGhostGlyph(runState.currentGhostOn ? runeInfo.compareGlyph : null);
        }
      }, 10);
    }
  }

  function renderBattle() {
    if (!runState) return;
    const enemy = runState.enemy;
    const cls = runState.playerClass;

    const totalBaseStages = data.yokaiRoster.length;
    const stageText = runState.stageIndex < totalBaseStages
      ? `Stage ${runState.stageIndex + 1} / ${totalBaseStages} — ${enemy.title}`
      : `${enemy.title}`;
    byId('stageProgressLabel').textContent = stageText;

    const gMult = hasRelic('ghostAlchemist') ? '0.85x' : '0.5x';
    byId('ghostChargeTopPill').textContent = `🕯️ Ghost: ${runState.ghostCharges} (${gMult})`;
    byId('streakBadge').textContent = `Streak: ${brushStreak}`;

    byId('playerClassNameLabel').textContent = cls.name;
    byId('playerClassJpLabel').textContent = cls.jpTitle;

    const relicBar = byId('activeRelicsBar');
    relicBar.innerHTML = '';
    const classChip = document.createElement('span');
    classChip.className = 'relicChip';
    classChip.style.borderColor = cls.accent;
    classChip.style.color = cls.accent;
    const wwBonus = cls.id === 'wordweaver' && runState.wordweaverEscalation > 0 ? ` (+${runState.wordweaverEscalation.toFixed(2)}x)` : '';
    classChip.textContent = `★ ${cls.passiveTitle}${wwBonus}`;
    classChip.addEventListener('pointerenter', () => showInspector(classChip, `${cls.name} (${cls.jpTitle})`, cls.passiveTitle, cls.passiveDesc));
    classChip.addEventListener('pointerleave', hideInspector);
    relicBar.appendChild(classChip);

    runState.relics.forEach((r) => {
      const chip = document.createElement('span');
      chip.className = 'relicChip';
      chip.textContent = `${r.icon} ${r.name}`;
      chip.addEventListener('pointerenter', () => showInspector(chip, `${r.icon} ${r.name}`, r.tag || r.jpName, r.desc));
      chip.addEventListener('pointerleave', hideInspector);
      relicBar.appendChild(chip);
    });

    const pPct = Math.max(0, Math.min(100, (runState.playerHp / runState.playerMaxHp) * 100));
    byId('playerHpFill').style.width = `${pPct}%`;
    byId('playerHpText').textContent = `${runState.playerHp} / ${runState.playerMaxHp}`;

    const pShield = byId('playerShieldOrb');
    pShield.textContent = runState.playerBlock;
    pShield.classList.toggle('hidden', runState.playerBlock <= 0);

    const pStatuses = [];
    if (runState.playerThorns > 0) {
      pStatuses.push(`<span class="statusTag" style="color:#69db7c;border-color:#69db7c66">🌵 Thorns ${runState.playerThorns}</span>`);
    }
    if (hasRelic('anagramWeaver') && runState.soloCastsThisTurn === 0) {
      pStatuses.push('<span class="statusTag" style="color:#66d9e8;border-color:#66d9e866">織 Free Cycle Ready</span>');
    }
    if (hasRelic('kaguraBell') && runState.castsThisTurn === 0) {
      pStatuses.push('<span class="statusTag" style="color:#f4c472;border-color:#f4c47266">鈴 2x Sigils Ready</span>');
    }
    byId('playerStatusTags').innerHTML = pStatuses.join('');

    byId('yokaiArtBox').innerHTML = getYokaiSvg(enemy.svgType, enemy.accent);
    byId('enemyNameLabel').textContent = enemy.name;
    byId('enemyJpLabel').textContent = enemy.isBoss ? 'BOSS YOKAI' : `Stage ${runState.stageIndex + 1}`;

    const ePct = Math.max(0, Math.min(100, (enemy.hp / enemy.maxHp) * 100));
    byId('enemyHpFill').style.width = `${ePct}%`;
    byId('enemyHpText').textContent = `${enemy.hp} / ${enemy.maxHp}`;

    const eShield = byId('enemyShieldOrb');
    eShield.textContent = enemy.block;
    eShield.classList.toggle('hidden', enemy.block <= 0);

    const eTags = [];
    if (enemy.burn > 0) eTags.push(`<span class="statusTag">🔥 Burn ${enemy.burn}</span>`);
    if (enemy.bonusAttack > 0) eTags.push(`<span class="statusTag">⚡ +${enemy.bonusAttack} ATK</span>`);
    byId('enemyStatusTags').innerHTML = eTags.join('');

    const move = enemy.moves[enemy.moveIndex % enemy.moves.length];
    const totalAtk = move.damage > 0 ? move.damage + enemy.bonusAttack : 0;
    if (move.type === 'attack') {
      byId('enemyIntentBubble').textContent = `⚔️ ${move.label}: ${totalAtk} DMG`;
    } else if (move.type === 'defendAttack') {
      byId('enemyIntentBubble').textContent = `⚔️ ${totalAtk} DMG • 🛡️ +${move.block}`;
    } else {
      byId('enemyIntentBubble').textContent = `🛡️ +${move.block} • ⚡ +${move.buffAttack} Power`;
    }

    byId('manaCountLabel').textContent = `${runState.mana} / ${getMaxMana()}`;
    byId('drawPileCount').textContent = `Draw: ${runState.drawPile.length}`;
    byId('discardPileCount').textContent = `Discard: ${runState.discardPile.length}`;

    renderWispPickups();

    const hints = data.computeHandWordHints(runState.hand, runState.trayIndices);
    byId('possibleWordsBadge').textContent = `✨ ${hints.possibleWords.length} ${hints.possibleWords.length === 1 ? 'Word' : 'Words'} in Hand`;

    const clueBar = byId('wordClueBar');
    const clueCharSet = new Set();
    if (runState.activeClueWord) {
      clueBar.classList.remove('hidden');
      const w = runState.activeClueWord;
      const startRom = (data.romajiLookup[w.chars[0]] || w.chars[0]).toUpperCase();
      const scriptHint = /[\u30A0-\u30FFー]/.test(w.chars[0]) ? 'Katakana' : 'Hiragana';
      clueBar.textContent = `💡 Word Clue: "${w.meaning}" — ${w.length} ${scriptHint} cards starting with "${startRom}" (${w.multiplier}x Combo)`;
      w.chars.forEach((ch) => clueCharSet.add(ch));
    } else {
      clueBar.classList.add('hidden');
    }

    updateLiveWordWindow(hints.exactWord);

    const handEl = byId('cardHand');
    handEl.innerHTML = '';
    const mid = (runState.hand.length - 1) * 0.5;

    runState.hand.forEach((card, idx) => {
      const trayPos = runState.trayIndices.indexOf(idx);
      const isSelected = trayPos >= 0;
      const isNextPartner = !isSelected && hints.immediateNextIndices.has(idx);
      const isPartner = !isSelected && hints.partnerIndices.has(idx);
      const isAnyWord = !isSelected && runState.trayIndices.length === 0 && hints.anyWordIndices.has(idx);
      const isClue = !isSelected && clueCharSet.has(card.kana);

      let glowClass = '';
      let sparkHtml = '';
      if (isSelected) {
        glowClass = 'selectedCard';
        sparkHtml = `<span class="cardHintSpark sparkOrder">#${trayPos + 1}</span>`;
      } else if (card.gildedTurn) {
        glowClass = 'wordNextStepCard';
        sparkHtml = '<span class="cardHintSpark sparkGold">🌟 2x!</span>';
      } else if (isNextPartner) {
        glowClass = 'wordNextStepCard';
        sparkHtml = '<span class="cardHintSpark sparkCyan">Next!</span>';
      } else if (isPartner) {
        glowClass = 'wordPartnerCard';
        sparkHtml = '<span class="cardHintSpark sparkCyan">Link</span>';
      } else if (isAnyWord) {
        glowClass = 'wordPossibleCard';
        sparkHtml = '<span class="cardHintSpark sparkGold">✦ Word</span>';
      }

      const offset = idx - mid;
      const fanRot = (offset * 2.7).toFixed(2);
      const fanDrop = (Math.abs(offset) * Math.abs(offset) * 1.5).toFixed(1);

      const spec = recognizer.getGlyphStrokeSpec(data.splitRunes(card.kana)[0].compareGlyph);
      const scriptClass = card.script === 'Katakana' ? 'scriptKata' : 'scriptHira';
      const imp = data.impactStyles[card.impactType] || data.impactStyles.arcanePillar;
      const effAtk = getEffectiveCardAttack(card);
      const effBlk = getEffectiveCardBlock(card);

      const btn = document.createElement('button');
      btn.className = `spellCard ${glowClass} ${isClue ? 'clueSpotlightCard' : ''}`;
      btn.style.setProperty('--fanRot', `${fanRot}deg`);
      btn.style.setProperty('--fanDrop', `${fanDrop}px`);
      btn.innerHTML = `
        ${sparkHtml}
        <div style="display:flex;justify-content:space-between;align-items:center">
          <span class="cardScriptPill ${scriptClass}">${card.script === 'Katakana' ? 'KATA' : 'HIRA'}</span>
          <span style="font-size:9.5px;color:#a79fc2;font-weight:700">${spec.totalStrokes}str</span>
        </div>
        <div>
          <div class="cardGlyph">${card.romaji.toUpperCase()}</div>
          <div class="cardImpactSub" style="color:${imp.color}">${imp.label}</div>
        </div>
        <div class="cardBaseNumbers">⚔️${effAtk} ${effBlk > 0 ? `🛡️${effBlk}` : ''}</div>
        ${renderSigilInline(card.sigil)}
      `;
      bindCardTiltAndInspect(btn, card);
      btn.addEventListener('click', () => toggleCardInTray(idx));
      handEl.appendChild(btn);
    });
  }

  function setResonanceProgress(percent) {
    const ring = byId('battleRingProgress');
    if (!ring) return;
    const totalLen = 1100;
    const clamped = Math.max(0, Math.min(100, percent));
    ring.style.strokeDashoffset = String(totalLen - (totalLen * clamped) / 100);
  }

  function showSpellBanner(text) {
    const banner = byId('spellBanner');
    banner.textContent = text;
    banner.classList.add('visible');
    clearTimeout(banner.hideTimer);
    banner.hideTimer = setTimeout(() => banner.classList.remove('visible'), 1750);
  }

  function evaluateBattlePad(strokes, width, height, manualSubmit) {
    if (!runState || !isCurrentTrayCastable()) return;
    const trayCards = runState.trayIndices.map((idx) => runState.hand[idx]);
    const clampedIdx = Math.min(trayCards.length - 1, runState.activeRuneIndex);
    const curCard = trayCards[clampedIdx];
    if (!curCard) return;
    const runeInfo = data.splitRunes(curCard.kana)[0];

    const res = recognizer.evaluateDrawing(strokes, runeInfo.compareGlyph, width, height, manualSubmit);
    setResonanceProgress(res.resonance);
    byId('strokeCounterBadge').textContent = `Strokes: ${res.strokeCheck.drawn} / ${res.strokeCheck.expected}`;

    if (res.passed) {
      handleBattleRunePassed(trayCards, curCard, res.accuracy);
      return;
    }

    if (res.orderError) {
      if (manualSubmit || res.strokeCheck.drawn >= res.strokeCheck.expected || !res.strokeCheck.validSoFar) {
        audio.playMiss();
        const frame = byId('battlePadFrame');
        frame.classList.remove('padShake');
        void frame.offsetWidth;
        frame.classList.add('padShake');
        showToast('padFeedbackToast', res.orderError, '#ff8787');
      }
      return;
    }

    if (!res.strokeCheck.completeCount) {
      showToast('padFeedbackToast', `Stroke ${res.strokeCheck.drawn}/${res.strokeCheck.expected} ✓ — keep writing!`, '#f4c472');
      return;
    }

    if (manualSubmit) {
      store.recordRuneResult(curCard.kana, res.accuracy, runState.currentGhostOn, false);
      brushStreak = 0;
      renderBattle();
      audio.playMiss();
      showToast('padFeedbackToast', 'Shape off — Clear (Right-Click) and retry', '#ff8787');
    }
  }

  function upgradeCardAttackInRunDeck(uid, bonus) {
    if (!runState || !uid) return;
    const masterMatch = runState.masterDeck.find((c) => c.uid === uid);
    if (masterMatch) masterMatch.bonusAtk = (masterMatch.bonusAtk || 0) + bonus;
    runState.hand.forEach((c) => {
      if (c.uid === uid) c.bonusAtk = (c.bonusAtk || 0) + bonus;
    });
  }

  function handleBattleRunePassed(trayCards, curCard, accuracy) {
    battlePad.setLocked(true);
    store.recordRuneResult(curCard.kana, accuracy, runState.currentGhostOn, true);

    brushStreak += 1;
    runState.runesInscribedThisTurn += 1;
    store.updateStreak(brushStreak);

    if (accuracy >= 90) {
      let permGain = 0;
      if (hasRelic('calligraphyCrit')) permGain += 2;
      if (runState.playerClass.id === 'bladeSaint') permGain += 1;
      if (permGain > 0) {
        upgradeCardAttackInRunDeck(curCard.uid, permGain);
        spawnFloatingText(byId('playerFighter'), `+${permGain} Perm ATK!`, '#ffd43b');
      }
    }

    if (hasRelic('quicksilverTip') && runState.runesInscribedThisTurn === 3) {
      runState.mana += 1;
      spawnFloatingText(byId('playerFighter'), '+1 💧 Swift Brush!', '#4dabf7');
    }

    if (hasRelic('kitsuneMask')) {
      runState.playerBlock += 4;
      spawnFloatingText(byId('playerFighter'), '+4 🛡️', '#74c0fc');
    }

    const spec = recognizer.getGlyphStrokeSpec(data.splitRunes(curCard.kana)[0].compareGlyph);
    if (hasRelic('zenshinInk') && spec.totalStrokes <= 2) {
      runState.playerBlock += 3;
    }

    if (hasRelic('tempestDancer') && curCard.impactType === 'galeFlurry') {
      runState.playerBlock += 4;
      if (!runState.galeDrawnThisTurn) {
        runState.galeDrawnThisTurn = true;
        drawCards(1);
      }
    }

    if (hasRelic('thunderDrum') && brushStreak % 3 === 0 && runState.enemy.hp > 0) {
      applyDamageToEnemy(13, false);
      if (vfx) vfx.triggerKanaAttackVfx('雷', 'slash', 1.25);
      showSpellBanner('⚡ Raijin Storm Taiko: 13 DMG!');
    }

    audio.playRuneLock(runState.activeRuneIndex);
    const frame = byId('battlePadFrame');
    frame.classList.add('padSuccess');
    showToast('padFeedbackToast', `${curCard.kana} (${accuracy}% Stamped!)`, '#38d9a9');

    if (runState.activeRuneIndex < trayCards.length - 1) {
      runState.activeRuneIndex += 1;
      runState.currentGhostOn = false;
      renderAltarAndTray();
      setTimeout(() => {
        frame.classList.remove('padSuccess');
        battlePad.clearPad();
        battlePad.setLocked(false);
        setResonanceProgress(0);
        renderAltarAndTray();
      }, 230);
    } else {
      runState.activeRuneIndex = trayCards.length;
      try {
        renderAltarAndTray();
      } catch (err) {
        void err;
      }
      setTimeout(() => {
        frame.classList.remove('padSuccess');
        battlePad.clearPad();
        battlePad.setLocked(false);
        executeTraySpellCast(trayCards);
      }, 240);
    }
  }

  function applyDamageToEnemy(rawDmg, trueDamage) {
    const enemy = runState.enemy;
    let remaining = rawDmg;
    if (!trueDamage && enemy.block > 0) {
      const absorbed = Math.min(enemy.block, remaining);
      enemy.block -= absorbed;
      remaining -= absorbed;
    }
    if (remaining > 0) {
      enemy.hp = Math.max(0, enemy.hp - remaining);
      flashFighter('enemyFighter');
      spawnFloatingText(byId('enemyFighter'), `-${remaining}`, trueDamage ? '#ffd43b' : '#ff6b6b');
    } else {
      spawnFloatingText(byId('enemyFighter'), 'Blocked', '#74c0fc');
    }
  }

  function triggerBurnDamageOnEnemy(amount) {
    if (amount <= 0) return;
    applyDamageToEnemy(amount, false);
    if (runState.playerClass.id === 'oniBerserker') {
      const gainShield = Math.max(1, Math.round(amount * 0.5));
      runState.playerBlock += gainShield;
      spawnFloatingText(byId('playerFighter'), `+${gainShield} 🛡️ Hellfire`, '#ffa94d');
    }
  }

  function executeTraySpellCast(trayCards) {
    const wordStr = trayCards.map((c) => c.kana).join('');
    const exactWord = data.wordDictionary[wordStr] || null;
    const isWordCombo = Boolean(exactWord && trayCards.length >= 2);
    const mult = computeSpellMultiplier(exactWord, trayCards);

    runState.inTurnTransition = true;
    const cost = getCurrentCastInkCost(trayCards.length);
    let extraDraw = 0;

    if (trayCards.length === 1 && hasRelic('anagramWeaver') && runState.soloCastsThisTurn === 0) {
      extraDraw += 1;
    }

    if (runState.mana >= cost) {
      runState.mana -= cost;
    } else if (hasRelic('bloodInkPact') && !runState.bloodPactUsedThisTurn) {
      runState.bloodPactUsedThisTurn = true;
      runState.playerHp = Math.max(1, runState.playerHp - 4);
      spawnFloatingText(byId('playerFighter'), '-4 ❤️ Blood Ink', '#ff5c5c');
    }

    const sigilRepeats = (hasRelic('kaguraBell') && runState.castsThisTurn === 0) ? 2 : 1;
    runState.castsThisTurn += 1;
    if (trayCards.length === 1) runState.soloCastsThisTurn += 1;

    store.incrementSpellsCast();
    if (exactWord) {
      runState.lastCastWordEntry = exactWord;
    }

    let firstEditionTrueDmg = 0;
    if (isWordCombo) {
      store.recordWordCombo(wordStr);
      if (runState.playerClass.id === 'wordweaver') {
        runState.wordweaverEscalation = Number((runState.wordweaverEscalation + 0.18).toFixed(2));
      }
      if (hasRelic('lexiconBloom') && !runState.wordsUsedThisBattle.has(wordStr)) {
        firstEditionTrueDmg = 15;
      }
      runState.wordsUsedThisBattle.add(wordStr);

      if (exactWord.length >= 3) {
        spawnWispPickup(1);
        if (hasRelic('grandOrator')) {
          runState.mana += 1;
          runState.playerHp = Math.min(runState.playerMaxHp, runState.playerHp + 6);
          spawnFloatingText(byId('playerFighter'), '+1 💧 +6 💚 Prose!', '#51cf66');
        }
      }
    }

    let totalBlock = 0;
    let totalBurn = 0;
    let totalHeal = 0;
    let extraInk = 0;
    let thornsGain = 0;
    let wispDrops = 0;
    let detonateBurnCount = 0;

    const hasRepeatedChar = isWordCombo && new Set(trayCards.map((c) => c.kana)).size < trayCards.length;
    const echoBonusHit = (hasRelic('echoingVowel') && hasRepeatedChar) ? 1 : 0;

    const resolvedCards = resolveEffectiveCardsForCast(trayCards);
    const hitQueue = [];

    resolvedCards.forEach((c) => {
      if (c.gildedTurn) extraInk += 1;

      if (c.effectiveSigil === 'ouroborosInk') {
        upgradeCardAttackInRunDeck(c.uid, 2 * sigilRepeats);
      }

      const baseCardAtk = c.copiedAttack !== null ? c.copiedAttack : getEffectiveCardAttack(c);
      let hits = 1 + echoBonusHit;
      if (c.effectiveSigil === 'doubleStrike') {
        hits += sigilRepeats;
      }

      const isDiacritic = c.impactType === 'crush' || c.impactType === 'ensoNova';
      const oniMult = (isDiacritic && runState.playerClass.id === 'oniBerserker') ? 1.5 : 1.0;

      for (let h = 0; h < hits; h++) {
        let hitDmg = baseCardAtk > 0 ? Math.max(1, Math.round(baseCardAtk * mult * oniMult)) : 0;
        if (isDiacritic && hasRelic('dakutenFury') && h === 0) {
          hitDmg += 8;
        }
        hitQueue.push({
          kana: c.kana,
          impactType: c.impactType || 'arcanePillar',
          dmg: hitDmg,
          shatterShield: Boolean(isDiacritic && hasRelic('dakutenFury') && h === 0)
        });
      }

      if (hasRelic('katanaResonance') && c.impactType === 'slash') {
        totalBurn += 2;
      }

      if (hasRelic('infernoSutra') && /^(h|f)/.test(c.romaji)) {
        detonateBurnCount += 1;
      }

      totalBlock += getEffectiveCardBlock(c);

      for (let r = 0; r < sigilRepeats; r++) {
        if (c.effectiveSigil === 'venomInk') totalBurn += 3;
        if (c.effectiveSigil === 'vitalityBloom') totalHeal += 4;
        if (c.effectiveSigil === 'echoDraw') extraDraw += 1;
        if (c.effectiveSigil === 'inkSurge' && !runState.spellGhostUsed) extraInk += 1;
        if (c.effectiveSigil === 'thornWard') thornsGain += 4;
        if (c.effectiveSigil === 'wispFinder') wispDrops += 1;
      }
    });

    const ghostScale = runState.spellGhostUsed ? (hasRelic('ghostAlchemist') ? 0.85 : 0.5) : 1;
    const finalBlock = Math.round(totalBlock * mult);
    const finalBurn = Math.round(totalBurn * ghostScale);
    const finalHeal = Math.round(totalHeal * ghostScale);
    const finalThorns = Math.round(thornsGain * ghostScale);

    audio.speakJapanese(wordStr);

    const sortedDesc = runState.trayIndices.slice().sort((a, b) => b - a);
    const returningCards = [];
    sortedDesc.forEach((handIdx) => {
      const removed = runState.hand.splice(handIdx, 1)[0];
      removed.gildedTurn = false;
      if (removed.sigil === 'undying' && !removed.returnedOnce) {
        removed.returnedOnce = true;
        returningCards.push(removed);
      } else {
        runState.discardPile.push(removed);
      }
    });
    returningCards.forEach((rc) => runState.hand.push(rc));

    if (extraDraw > 0) drawCards(extraDraw);
    if (extraInk > 0) runState.mana += extraInk;
    if (wispDrops > 0) spawnWispPickup(wispDrops);
    if (finalBlock > 0) {
      runState.playerBlock += finalBlock;
      spawnFloatingText(byId('playerFighter'), `+${finalBlock} 🛡️`, '#4dabf7');
    }
    if (finalThorns > 0) runState.playerThorns += finalThorns;
    if (finalHeal > 0) {
      const before = runState.playerHp;
      runState.playerHp = Math.min(runState.playerMaxHp, runState.playerHp + finalHeal);
      if (runState.playerHp > before) {
        spawnFloatingText(byId('playerFighter'), `+${runState.playerHp - before} 💚`, '#51cf66');
      }
    }

    const usedGhost = runState.spellGhostUsed;
    runState.activeClueWord = null;
    clearWordTray();

    let totalDealt = 0;
    hitQueue.forEach((hit, idx) => {
      const isLast = idx === hitQueue.length - 1;
      setTimeout(() => {
        if (!runState) return;
        const pScale = isLast && isWordCombo ? Math.min(1.9, 1 + exactWord.length * 0.16) : 1.0;
        audio.playKanaImpact(hit.impactType, isLast && isWordCombo);
        if (vfx) vfx.triggerKanaAttackVfx(hit.kana, hit.impactType, pScale);

        if (hit.shatterShield && runState.enemy.block > 0) {
          runState.enemy.block = 0;
          spawnFloatingText(byId('enemyFighter'), 'SHATTERED!', '#ffa94d');
        }

        let actualHitDmg = hit.dmg;
        if (runState.playerClass.id === 'bladeSaint' && actualHitDmg > 0) {
          actualHitDmg = Math.round(actualHitDmg * (1 + runState.hitsLandedThisTurn * 0.15));
          runState.hitsLandedThisTurn += 1;
        }

        if (actualHitDmg > 0) {
          totalDealt += actualHitDmg;
          applyDamageToEnemy(actualHitDmg, false);
        }

        if (isLast) {
          if (firstEditionTrueDmg > 0 && runState.enemy.hp > 0) {
            totalDealt += firstEditionTrueDmg;
            applyDamageToEnemy(firstEditionTrueDmg, true);
          }
          if (finalBurn > 0) {
            runState.enemy.burn += finalBurn;
            spawnFloatingText(byId('enemyFighter'), `+${finalBurn} 🔥`, '#ffa94d');
          }
          if (detonateBurnCount > 0 && runState.enemy.burn > 0 && runState.enemy.hp > 0) {
            const burst = runState.enemy.burn * detonateBurnCount;
            totalDealt += burst;
            triggerBurnDamageOnEnemy(burst);
          }
        }

        renderBattle();

        if (isLast) {
          const ghostTag = usedGhost ? ` (${ghostScale}x Ghost)` : '';
          if (isWordCombo) {
            showSpellBanner(`言霊 COMBO: ${wordStr} (${exactWord.meaning}) — ${totalDealt} DMG${ghostTag}!`);
          } else {
            showSpellBanner(`${wordStr} Impact (${totalDealt} DMG)${ghostTag}!`);
          }

          if (runState.enemy.hp <= 0) {
            handleEnemyDefeated();
          } else {
            runState.inTurnTransition = false;
            renderBattle();
          }
        }
      }, idx * 115);
    });
  }

  function endPlayerTurn() {
    if (!runState || runState.inTurnTransition || runState.enemy.hp <= 0) return;
    runState.inTurnTransition = true;
    clearWordTray();

    while (runState.hand.length > 0) {
      const c = runState.hand.pop();
      c.gildedTurn = false;
      runState.discardPile.push(c);
    }
    renderBattle();

    setTimeout(() => {
      const enemy = runState.enemy;
      if (enemy.burn > 0) {
        triggerBurnDamageOnEnemy(enemy.burn);
        if (!hasRelic('infernoSutra')) {
          enemy.burn = Math.max(0, enemy.burn - 1);
        }
        renderBattle();
        if (enemy.hp <= 0) {
          handleEnemyDefeated();
          return;
        }
      }

      enemy.block = 0;
      const move = enemy.moves[enemy.moveIndex % enemy.moves.length];
      if (move.block > 0) enemy.block += move.block;
      if (move.buffAttack) enemy.bonusAttack += move.buffAttack;

      const incoming = move.damage > 0 ? move.damage + enemy.bonusAttack : 0;
      if (incoming > 0) {
        audio.playEnemyHit();
        if (vfx) vfx.shakeElement(byId('combatStage'), 9, 1.1, 240);
        let rem = incoming;
        if (runState.playerBlock > 0) {
          const absorbed = Math.min(runState.playerBlock, rem);
          runState.playerBlock -= absorbed;
          rem -= absorbed;
        }
        if (rem > 0) {
          runState.playerHp = Math.max(0, runState.playerHp - rem);
          flashFighter('playerFighter');
          spawnFloatingText(byId('playerFighter'), `-${rem}`, '#ff5c5c');
        } else {
          spawnFloatingText(byId('playerFighter'), 'Blocked!', '#74c0fc');
        }

        if (runState.playerThorns > 0 && enemy.hp > 0) {
          applyDamageToEnemy(runState.playerThorns, false);
        }

        if (hasRelic('shikigamiDoll') && enemy.hp > 0) {
          applyDamageToEnemy(9, false);
          enemy.burn += 3;
          if (vfx) vfx.triggerKanaAttackVfx('式', 'arcanePillar', 1.1);
        }

        if (enemy.hp <= 0) {
          renderBattle();
          handleEnemyDefeated();
          return;
        }
      }

      showSpellBanner(`${enemy.name} uses ${move.label}!`);
      enemy.moveIndex += 1;
      renderBattle();

      if (runState.playerHp <= 0) {
        setTimeout(() => showRunEndModal(false), 650);
      } else {
        setTimeout(() => startPlayerTurn(), 620);
      }
    }, 360);
  }

  function handleEnemyDefeated() {
    runState.inTurnTransition = true;
    audio.playVictory();
    spawnWispPickup(1);

    if (!runState.endlessActive && runState.stageIndex === data.yokaiRoster.length - 1) {
      store.incrementExpeditionClear();
      setTimeout(() => showRunEndModal(true), 650);
      return;
    }

    runState.playerHp = Math.min(runState.playerMaxHp, runState.playerHp + 12);
    renderBattle();
    setTimeout(() => openShrineModal(), 650);
  }

  function updateShrineChecklist() {
    const bStatus = shrineSession.pickedBlessing ? `Blessing: ${shrineSession.pickedBlessing.name} ✓` : 'Blessing: Unpicked';
    const wStatus = shrineSession.pickedWordPackIdx !== null ? 'Word Pack: Claimed ✓' : 'Word Pack: Unpicked';
    byId('shrineClaimChecklist').textContent = `${bStatus}  •  ${wStatus}`;
    const nextStageNum = runState.stageIndex + 2;
    byId('shrineContinueBtn').textContent = `Continue to Stage ${nextStageNum} →`;
  }

  function applyWordPackToMasterDeck(wordEntry, packSigil) {
    wordEntry.chars.forEach((ch, idx) => {
      const base = data.characterTileCatalog[ch];
      if (!base) return;
      const existingCopies = runState.masterDeck.filter((c) => c.kana === ch);
      const grantSigil = idx === 0 ? packSigil : (base.sigil || packSigil);

      if (existingCopies.length >= 2 || runState.masterDeck.length >= maxDeckSize) {
        const target = existingCopies[0] || runState.masterDeck[0];
        target.bonusAtk = (target.bonusAtk || 0) + 3;
        if (!target.sigil || idx === 0) target.sigil = grantSigil;
      } else {
        const hydrated = hydrateWithImpact([{
          ...structuredClone(base),
          uid: `pack_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          sigil: grantSigil,
          bonusAtk: 1
        }])[0];
        runState.masterDeck.push(hydrated);
      }
    });
  }

  function openShrineModal() {
    shrineSession = {
      pickedBlessing: null,
      pickedWordPackIdx: null,
      purgedThisShrine: false,
      infusedThisShrine: false,
      donorIdx: null,
      hostIdx: null,
      preMergeSnapshot: null
    };

    byId('shrineStageClearedBadge').textContent = `STAGE ${runState.stageIndex + 1} CLEARED • 神秘の祭壇`;

    const ownedIds = new Set(runState.relics.map((r) => r.id));
    let pool = data.shrineBlessings.filter((b) => !ownedIds.has(b.id));
    if (pool.length < 4) pool = data.shrineBlessings.slice();
    const availableBlessings = shuffleArray(pool).slice(0, 4);

    const blessingContainer = byId('blessingChoices');
    blessingContainer.innerHTML = '';
    availableBlessings.forEach((blessing) => {
      const card = document.createElement('button');
      card.className = 'blessingCard';
      card.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
          <span class="deckBadge" style="color:#38d9a9">${blessing.tag || 'Relic'}</span>
          <span class="blessingJp" style="margin:0">${blessing.jpName}</span>
        </div>
        <div class="blessingIcon">${blessing.icon}</div>
        <h4>${blessing.name}</h4>
        <p>${blessing.desc}</p>
      `;
      card.addEventListener('click', () => {
        shrineSession.pickedBlessing = blessing;
        Array.from(blessingContainer.children).forEach((el) => el.classList.remove('pickedBlessing'));
        card.classList.add('pickedBlessing');
        audio.playCardSelect();
        updateShrineChecklist();
      });
      blessingContainer.appendChild(card);
    });

    const deckCharSet = new Set(runState.masterDeck.map((c) => c.kana));
    const scoredWords = data.multiCharWords.map((w) => {
      let overlap = 0;
      w.chars.forEach((ch) => { if (deckCharSet.has(ch)) overlap += 1; });
      return { word: w, score: overlap / w.length + Math.random() * 0.55 };
    });
    scoredWords.sort((a, b) => b.score - a.score);
    const packCandidates = shuffleArray(scoredWords.slice(0, 18)).slice(0, 3).map((x) => x.word);
    const highSigils = ['xMultPrism', 'mirrorBlueprint', 'ouroborosInk', 'doubleStrike', 'wordCatalyst', 'inkSurge', 'echoDraw'];

    const draftContainer = byId('cardDraftChoices');
    draftContainer.innerHTML = '';
    packCandidates.forEach((w, pIdx) => {
      const packSigil = highSigils[Math.floor(Math.random() * highSigils.length)];
      const sigObj = data.sigilCatalog[packSigil];
      const packBtn = document.createElement('button');
      packBtn.className = 'wordPackCard';
      packBtn.innerHTML = `
        <div style="font-size:10px;font-weight:900;color:#74c0fc">${w.pos} • ${w.multiplier}x Word</div>
        <div style="font-size:17px;font-weight:900;color:#fff">${w.romajiChain}</div>
        <div style="font-size:13px;font-weight:800;color:#f4c472">"${w.meaning}"</div>
        ${renderSigilInline(packSigil)}
        <div style="font-size:10px;color:#a79fc2">Adds missing tiles &amp; buffs existing +3 ATK (${sigObj.short})</div>
      `;
      packBtn.addEventListener('click', () => {
        if (shrineSession.pickedWordPackIdx !== null) return;
        shrineSession.pickedWordPackIdx = pIdx;
        applyWordPackToMasterDeck(w, packSigil);
        packBtn.classList.add('pickedWordPack');
        Array.from(draftContainer.children).forEach((c) => { c.disabled = true; });
        audio.playRuneLock(2);
        renderStoneAndPurgePickers();
        updateShrineChecklist();
      });
      draftContainer.appendChild(packBtn);
    });

    byId('performSigilTransferBtn').disabled = false;
    byId('sigilTransferStatus').textContent = 'Pick Donor & Host above, then click Infuse Sigil.';
    byId('purgeStatusLabel').textContent = 'Click any card above to permanently remove it (1 per Shrine).';
    renderStoneAndPurgePickers();
    updateShrineChecklist();
    byId('shrineModal').classList.remove('hidden');
  }

  function finalizeShrineAndContinue() {
    if (shrineSession.pickedBlessing) {
      const blessing = shrineSession.pickedBlessing;
      const alreadyOwned = runState.relics.some((r) => r.id === blessing.id);
      if (!alreadyOwned) {
        runState.relics.push(structuredClone(blessing));
      }
      if (blessing.id === 'sakuraCharm') {
        runState.playerMaxHp += 20;
        runState.playerHp = Math.min(runState.playerMaxHp, runState.playerHp + 22);
      }
    }
    byId('shrineModal').classList.add('hidden');
    setupStageEnemy(runState.stageIndex + 1);
  }

  function renderStoneAndPurgePickers() {
    const donorBox = byId('donorChipList');
    const hostBox = byId('hostChipList');
    const purgeBox = byId('purgeChipList');
    donorBox.innerHTML = '';
    hostBox.innerHTML = '';
    purgeBox.innerHTML = '';

    runState.masterDeck.forEach((c, idx) => {
      if (c.sigil && data.sigilCatalog[c.sigil]) {
        const s = data.sigilCatalog[c.sigil];
        if (shrineSession.donorIdx === null) shrineSession.donorIdx = idx;
        const btn = document.createElement('button');
        btn.className = `stoneCardChip ${shrineSession.donorIdx === idx ? 'activeStonePick' : ''}`;
        btn.disabled = shrineSession.infusedThisShrine;
        btn.textContent = `${c.romaji.toUpperCase()} [${s.icon}]`;
        btn.addEventListener('click', () => {
          shrineSession.donorIdx = idx;
          audio.playCardSelect();
          renderStoneAndPurgePickers();
        });
        donorBox.appendChild(btn);
      }

      if (idx !== shrineSession.donorIdx) {
        if (shrineSession.hostIdx === null || shrineSession.hostIdx === shrineSession.donorIdx) {
          shrineSession.hostIdx = idx;
        }
        const curSig = c.sigil && data.sigilCatalog[c.sigil] ? data.sigilCatalog[c.sigil].icon : 'Empty';
        const hBtn = document.createElement('button');
        hBtn.className = `stoneCardChip ${shrineSession.hostIdx === idx ? 'activeStonePick' : ''}`;
        hBtn.disabled = shrineSession.infusedThisShrine;
        hBtn.textContent = `${c.romaji.toUpperCase()} (${curSig})`;
        hBtn.addEventListener('click', () => {
          shrineSession.hostIdx = idx;
          audio.playCardSelect();
          renderStoneAndPurgePickers();
        });
        hostBox.appendChild(hBtn);
      }

      const pBtn = document.createElement('button');
      pBtn.className = 'stoneCardChip';
      pBtn.disabled = shrineSession.purgedThisShrine || runState.masterDeck.length <= minDeckSize;
      const pSig = c.sigil && data.sigilCatalog[c.sigil] ? data.sigilCatalog[c.sigil].icon : '';
      pBtn.textContent = `${c.romaji.toUpperCase()} ${pSig}`;
      pBtn.addEventListener('click', () => {
        if (shrineSession.purgedThisShrine || runState.masterDeck.length <= minDeckSize) return;
        const removed = runState.masterDeck.splice(idx, 1)[0];
        shrineSession.purgedThisShrine = true;
        shrineSession.donorIdx = null;
        shrineSession.hostIdx = null;
        byId('purgeStatusLabel').textContent = `Purged "${removed.romaji.toUpperCase()}" — deck thinned to ${runState.masterDeck.length} cards!`;
        audio.playEnemyHit();
        renderStoneAndPurgePickers();
      });
      purgeBox.appendChild(pBtn);
    });
  }

  function showRunEndModal(victory) {
    byId('runEndSeal').textContent = victory ? '勝' : '敗';
    byId('runEndTitle').textContent = victory ? '3-Act Campaign Conquered!' : 'Your Brush Ink Faded...';
    byId('runEndSummary').textContent = victory
      ? `You vanquished Yamata-no-Orochi on Stage 15 as ${runState.playerClass.name}! Ready to test your game-breaking deck in the Endless Abyss?`
      : `Fallen on Stage ${runState.stageIndex + 1} against ${runState.enemy.name}. Total Word Combos cast: ${store.getState().totalWordCombos}.`;
    byId('enterEndlessBtn').classList.toggle('hidden', !victory);
    byId('runEndModal').classList.remove('hidden');
  }

  function renderBlitzIdle() {
    byId('blitzBestLabel').textContent = store.getState().blitzHighScore;
    if (!blitzState.running) {
      byId('blitzTimerLabel').textContent = '60.0s';
      byId('blitzPromptText').textContent = '準備';
      byId('blitzSubText').textContent = 'Press Start 60s Blitz to practice strict stroke-order speed casting';
    }
  }

  function startBlitzGame() {
    if (blitzState.timerId) clearInterval(blitzState.timerId);
    blitzState.running = true;
    blitzState.timeLeft = 60.0;
    blitzState.score = 0;
    blitzState.combo = 1;
    blitzState.streakCount = 0;

    byId('blitzSkipBtn').disabled = false;
    byId('startBlitzBtn').textContent = 'Restart Blitz';

    nextBlitzPrompt();
    updateBlitzHud();

    const startStamp = performance.now();
    blitzState.timerId = setInterval(() => {
      const elapsed = (performance.now() - startStamp) / 1000;
      blitzState.timeLeft = Math.max(0, 60 - elapsed);
      byId('blitzTimerLabel').textContent = `${blitzState.timeLeft.toFixed(1)}s`;
      if (blitzState.timeLeft <= 0) finishBlitzGame();
    }, 100);
  }

  function nextBlitzPrompt() {
    const deckCards = store.hydrateDeckCards();
    const pick = deckCards[Math.floor(Math.random() * deckCards.length)];
    blitzState.currentTile = pick;
    const spec = recognizer.getGlyphStrokeSpec(pick.kana);
    recognizer.warmGlyph(pick.kana);
    blitzPad.clearPad();
    byId('blitzDeckTag').textContent = `${pick.script.toUpperCase()} • ${spec.totalStrokes} STROKES`;
    byId('blitzPromptText').textContent = pick.romaji.toUpperCase();
    byId('blitzSubText').textContent = `Draw ${pick.script} "${pick.romaji}" from memory`;
    byId('blitzStrokeBadge').textContent = `Strokes: 0 / ${spec.totalStrokes}`;
  }

  function updateBlitzHud() {
    byId('blitzScoreLabel').textContent = blitzState.score;
    byId('blitzComboLabel').textContent = `x${blitzState.combo}`;
    byId('blitzBestLabel').textContent = store.getState().blitzHighScore;
  }

  function evaluateBlitzPad(strokes, width, height, manualSubmit) {
    if (!blitzState.running || !blitzState.currentTile) return;
    const target = blitzState.currentTile.kana;
    const res = recognizer.evaluateDrawing(strokes, target, width, height, manualSubmit);
    byId('blitzStrokeBadge').textContent = `Strokes: ${res.strokeCheck.drawn} / ${res.strokeCheck.expected}`;

    if (res.passed) {
      store.recordRuneResult(target, res.accuracy, false, true);
      blitzState.streakCount += 1;
      blitzState.combo = Math.min(5, 1 + Math.floor(blitzState.streakCount / 3));
      const pts = Math.round((100 + res.accuracy) * blitzState.combo);
      blitzState.score += pts;
      store.updateBlitzScore(blitzState.score);
      updateBlitzHud();
      audio.playRuneLock(1);
      audio.speakJapanese(target);
      showToast('blitzFeedbackToast', `+${pts} pts (${target})`, '#38d9a9');
      nextBlitzPrompt();
    } else if (res.orderError && (manualSubmit || res.strokeCheck.drawn >= res.strokeCheck.expected || !res.strokeCheck.validSoFar)) {
      audio.playMiss();
      showToast('blitzFeedbackToast', res.orderError, '#ff8787');
    }
  }

  function finishBlitzGame() {
    clearInterval(blitzState.timerId);
    blitzState.timerId = null;
    blitzState.running = false;
    byId('blitzSkipBtn').disabled = true;
    audio.playVictory();
    const isRecord = store.updateBlitzScore(blitzState.score);
    updateBlitzHud();
    byId('blitzPromptText').textContent = `${blitzState.score} PTS`;
    byId('blitzSubText').textContent = isRecord ? 'NEW HIGH SCORE!' : 'Time Up!';
  }

  function getDojoItems() {
    if (dojoState.tab === 'hiragana') {
      return [...data.hiraganaBase, ...data.hiraganaDakuten].map(([k, rom]) => ({
        label: k,
        sub: `${rom} (${recognizer.getGlyphStrokeSpec(k).totalStrokes}s)`,
        info: `Hiragana "${rom}" — ${recognizer.getGlyphStrokeSpec(k).totalStrokes} Strokes`,
        reading: k,
        wordEntry: null,
        runes: data.splitRunes(k)
      }));
    }
    if (dojoState.tab === 'katakana') {
      return [...data.katakanaBase, ...data.katakanaDakuten].map(([k, rom]) => ({
        label: k,
        sub: `${rom} (${recognizer.getGlyphStrokeSpec(k).totalStrokes}s)`,
        info: `Katakana "${rom}" — ${recognizer.getGlyphStrokeSpec(k).totalStrokes} Strokes`,
        reading: k,
        wordEntry: null,
        runes: data.splitRunes(k)
      }));
    }
    return data.multiCharWords.map((w) => ({
      label: w.word,
      sub: w.meaning,
      info: `${w.kanji} — "${w.meaning}" (${w.multiplier}x Word Combo)`,
      reading: w.word,
      wordEntry: w,
      runes: data.splitRunes(w.word)
    }));
  }

  function renderDojoGrid() {
    const items = getDojoItems();
    const grid = byId('dojoGrid');
    grid.innerHTML = '';
    if (!dojoState.selectedItem) dojoState.selectedItem = items[0];

    items.forEach((item) => {
      const mastery = store.getRuneMastery(item.runes[0].kana);
      const cell = document.createElement('button');
      const isSelected = dojoState.selectedItem && dojoState.selectedItem.label === item.label;
      cell.className = `dojoCell tier-${mastery.tier} ${isSelected ? 'activeDojoCell' : ''}`;
      cell.innerHTML = `
        <div class="dojoCellGlyph" style="font-size:${item.label.length > 2 ? '13px' : '19px'}">${item.label}</div>
        <div class="dojoCellSub">${item.sub}</div>
      `;
      cell.addEventListener('click', () => {
        dojoState.selectedItem = item;
        dojoState.runeIdx = 0;
        audio.speakJapanese(item.reading);
        renderDojoGrid();
      });
      grid.appendChild(cell);
    });

    renderDojoPracticeTarget();
  }

  function renderDojoPracticeTarget() {
    const item = dojoState.selectedItem;
    if (!item || !dojoPad) return;

    byId('dojoTargetGlyph').textContent = item.label;
    byId('dojoTargetInfo').textContent = item.info;

    const exBtn = byId('dojoOpenLexiconBtn');
    if (item.wordEntry) {
      exBtn.classList.remove('hidden');
      exBtn.onclick = () => openWordLexicon(item.wordEntry, true);
    } else {
      exBtn.classList.add('hidden');
    }

    const stepper = byId('dojoRuneStepper');
    stepper.innerHTML = '';
    item.runes.forEach((r, idx) => {
      const slot = document.createElement('div');
      slot.className = `runeSlot ${idx < dojoState.runeIdx ? 'doneSlot' : ''} ${idx === dojoState.runeIdx ? 'activeSlot' : ''}`;
      slot.innerHTML = `<span class="slotMain">${r.kana}</span><span class="slotSub">${r.romaji}</span>`;
      stepper.appendChild(slot);
    });

    const curRune = item.runes[dojoState.runeIdx];
    const spec = recognizer.getGlyphStrokeSpec(curRune.compareGlyph);
    byId('dojoStrokeBadge').textContent = `Strokes: 0 / ${spec.totalStrokes}`;
    recognizer.warmGlyph(curRune.compareGlyph);
    dojoPad.clearPad();
    dojoPad.setGhostGlyph(dojoState.ghostOn ? curRune.compareGlyph : null);
  }

  function evaluateDojoPad(strokes, width, height, manualSubmit) {
    const item = dojoState.selectedItem;
    if (!item) return;
    const curRune = item.runes[dojoState.runeIdx];
    const res = recognizer.evaluateDrawing(strokes, curRune.compareGlyph, width, height, manualSubmit);
    byId('dojoStrokeBadge').textContent = `Strokes: ${res.strokeCheck.drawn} / ${res.strokeCheck.expected}`;

    if (res.passed) {
      store.recordRuneResult(curRune.kana, res.accuracy, dojoState.ghostOn, true);
      audio.playRuneLock(dojoState.runeIdx);
      byId('dojoAccuracyLabel').textContent = `Stroke Order & Form Verified (${res.accuracy}%)!`;
      showToast('dojoFeedbackToast', `${curRune.kana} Mastered (${res.accuracy}%)`, '#38d9a9');

      setTimeout(() => {
        if (dojoState.runeIdx < item.runes.length - 1) {
          dojoState.runeIdx += 1;
        } else {
          dojoState.runeIdx = 0;
          audio.speakJapanese(item.reading);
        }
        renderDojoGrid();
      }, 360);
    } else if (res.orderError) {
      byId('dojoAccuracyLabel').textContent = res.orderError;
      if (manualSubmit || !res.strokeCheck.validSoFar) {
        audio.playMiss();
        showToast('dojoFeedbackToast', res.orderError, '#ff8787');
      }
    } else {
      byId('dojoAccuracyLabel').textContent = `Stroke ${res.strokeCheck.drawn} / ${res.strokeCheck.expected} ✓ — continue next stroke`;
    }
  }

  function installAntiDoubleClickGuard() {
    let lastClickStamp = 0;
    let lastClickX = -999;
    let lastClickY = -999;
    let lastClickTarget = null;

    window.addEventListener(
      'click',
      (e) => {
        if (!bounceGuardEnabled) return;
        if (!e.isTrusted) return;
        if (e.target && e.target.tagName === 'CANVAS') return;

        const now = performance.now();
        const dt = now - lastClickStamp;
        const dist = Math.hypot(e.clientX - lastClickX, e.clientY - lastClickY);

        if (dt < 260 && (e.target === lastClickTarget || dist < 44)) {
          e.preventDefault();
          e.stopImmediatePropagation();
          return;
        }

        lastClickStamp = now;
        lastClickX = e.clientX;
        lastClickY = e.clientY;
        lastClickTarget = e.target;
      },
      true
    );

    window.addEventListener(
      'dblclick',
      (e) => {
        if (!bounceGuardEnabled) return;
        e.preventDefault();
        e.stopImmediatePropagation();
      },
      true
    );
  }

  function bindEvents() {
    installAntiDoubleClickGuard();
    initDraggableLexicon();
    vfx.initArenaCanvas(byId('arenaVfxCanvas'));

    const initSt = store.getState();
    audio.setSoundEnabled(initSt.soundEnabled);
    audio.setVoiceEnabled(initSt.voiceEnabled);

    const sfxBtn = byId('toggleSoundBtn');
    const voiceBtn = byId('toggleVoiceBtn');
    const bounceBtn = byId('toggleBounceBtn');
    bounceGuardEnabled = initSt.bounceGuardEnabled !== false;
    bounceBtn.classList.toggle('active', bounceGuardEnabled);
    bounceBtn.textContent = bounceGuardEnabled ? 'Anti-DblClick' : 'DblClick Raw';

    bounceBtn.addEventListener('click', () => {
      bounceGuardEnabled = !bounceGuardEnabled;
      store.updateSettings({ bounceGuardEnabled });
      bounceBtn.classList.toggle('active', bounceGuardEnabled);
      bounceBtn.textContent = bounceGuardEnabled ? 'Anti-DblClick' : 'DblClick Raw';
    });

    sfxBtn.classList.toggle('active', initSt.soundEnabled);
    sfxBtn.textContent = initSt.soundEnabled ? 'SFX On' : 'SFX Off';
    voiceBtn.classList.toggle('active', initSt.voiceEnabled);
    voiceBtn.textContent = initSt.voiceEnabled ? 'Voice On' : 'Voice Off';

    sfxBtn.addEventListener('click', () => {
      const next = !audio.isSoundEnabled();
      audio.setSoundEnabled(next);
      store.updateSettings({ soundEnabled: next });
      sfxBtn.classList.toggle('active', next);
      sfxBtn.textContent = next ? 'SFX On' : 'SFX Off';
    });

    voiceBtn.addEventListener('click', () => {
      const next = !audio.isVoiceEnabled();
      audio.setVoiceEnabled(next);
      store.updateSettings({ voiceEnabled: next });
      voiceBtn.classList.toggle('active', next);
      voiceBtn.textContent = next ? 'Voice On' : 'Voice Off';
    });

    byId('minWinBtn').addEventListener('click', () => window.desktopApi && window.desktopApi.minimizeWindow());
    byId('maxWinBtn').addEventListener('click', () => window.desktopApi && window.desktopApi.toggleMaximizeWindow());
    byId('closeWinBtn').addEventListener('click', () => window.desktopApi && window.desktopApi.closeWindow());

    document.querySelectorAll('.navBtn').forEach((btn) => {
      btn.addEventListener('click', () => switchScreen(btn.dataset.screen));
    });

    byId('editDeckFromHubBtn').addEventListener('click', () => switchScreen('deckbuilderScreen'));
    byId('saveAndBattleBtn').addEventListener('click', startNewExpedition);

    document.querySelectorAll('#catalogFilters .filterBtn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#catalogFilters .filterBtn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        deckFilter = btn.dataset.filter;
        renderDeckbuilder();
      });
    });

    byId('startExpeditionBtn').addEventListener('click', startNewExpedition);
    byId('startBlitzHubBtn').addEventListener('click', () => {
      switchScreen('blitzScreen');
      startBlitzGame();
    });
    byId('openDojoHubBtn').addEventListener('click', () => switchScreen('dojoScreen'));

    battlePad = recognizer.createBrushPad(byId('battleBrushCanvas'), {
      onStrokeProgress: (strokes, w, h) => {
        if (!runState || !isCurrentTrayCastable()) return;
        const clampedIdx = Math.min(runState.trayIndices.length - 1, runState.activeRuneIndex);
        const curCard = runState.hand[runState.trayIndices[clampedIdx]];
        if (!curCard) return;
        const glyph = data.splitRunes(curCard.kana)[0].compareGlyph;
        const res = recognizer.evaluateDrawing(strokes, glyph, w, h, false);
        setResonanceProgress(res.resonance);
        byId('strokeCounterBadge').textContent = `Strokes: ${res.strokeCheck.drawn} / ${res.strokeCheck.expected}`;
        if (!res.strokeCheck.validSoFar && res.orderError) {
          showToast('padFeedbackToast', res.orderError, '#ff8787');
        }
      },
      onAutoEvaluate: (strokes, w, h) => evaluateBattlePad(strokes, w, h, false),
      onCleared: () => {
        setResonanceProgress(0);
        if (runState && isCurrentTrayCastable()) {
          const clampedIdx = Math.min(runState.trayIndices.length - 1, runState.activeRuneIndex);
          const curCard = runState.hand[runState.trayIndices[clampedIdx]];
          if (!curCard) return;
          const spec = recognizer.getGlyphStrokeSpec(data.splitRunes(curCard.kana)[0].compareGlyph);
          byId('strokeCounterBadge').textContent = `Strokes: 0 / ${spec.totalStrokes}`;
        }
      }
    });

    blitzPad = recognizer.createBrushPad(byId('blitzBrushCanvas'), {
      onStrokeProgress: (strokes, w, h) => {
        if (!blitzState.running || !blitzState.currentTile) return;
        const res = recognizer.evaluateDrawing(strokes, blitzState.currentTile.kana, w, h, false);
        byId('blitzStrokeBadge').textContent = `Strokes: ${res.strokeCheck.drawn} / ${res.strokeCheck.expected}`;
      },
      onAutoEvaluate: (strokes, w, h) => evaluateBlitzPad(strokes, w, h, false)
    });

    dojoPad = recognizer.createBrushPad(byId('dojoBrushCanvas'), {
      onStrokeProgress: (strokes, w, h) => {
        if (!dojoState.selectedItem) return;
        const curRune = dojoState.selectedItem.runes[dojoState.runeIdx];
        const res = recognizer.evaluateDrawing(strokes, curRune.compareGlyph, w, h, false);
        byId('dojoStrokeBadge').textContent = `Strokes: ${res.strokeCheck.drawn} / ${res.strokeCheck.expected}`;
      },
      onAutoEvaluate: (strokes, w, h) => evaluateDojoPad(strokes, w, h, false)
    });

    byId('clearTrayBtn').addEventListener('click', clearWordTray);
    byId('wordHintBtn').addEventListener('click', () => {
      if (!runState) return;
      const hints = data.computeHandWordHints(runState.hand, []);
      if (hints.possibleWords.length === 0) {
        showSpellBanner('No 2+ Kana word currently in hand — cast single tiles to cycle!');
        return;
      }
      runState.activeClueWord = hints.possibleWords[runState.hintCycleIdx % hints.possibleWords.length];
      runState.hintCycleIdx += 1;
      audio.playCardSelect();
      renderBattle();
    });

    byId('undoStrokeBtn').addEventListener('click', () => battlePad.undoStroke());
    byId('clearPadBtn').addEventListener('click', () => {
      battlePad.clearPad();
      setResonanceProgress(0);
      renderAltarAndTray();
    });

    byId('ghostHintBtn').addEventListener('click', () => {
      if (!runState || !isCurrentTrayCastable()) return;
      if (runState.currentGhostOn) return;
      if (runState.ghostCharges <= 0) {
        audio.playMiss();
        showToast('padFeedbackToast', '0 Ghost Guides left! Pick up wisps on the battlefield', '#ff8787');
        return;
      }
      runState.ghostCharges -= 1;
      runState.currentGhostOn = true;
      runState.spellGhostUsed = true;
      audio.playCardSelect();
      renderBattle();
      renderAltarAndTray();
    });

    byId('manualCheckBtn').addEventListener('click', () => {
      const sz = battlePad.getLogicalSize();
      evaluateBattlePad(battlePad.getStrokes(), sz.width, sz.height, true);
    });

    byId('speakPromptBtn').addEventListener('click', () => {
      if (!runState || runState.trayIndices.length === 0) return;
      const str = runState.trayIndices.map((i) => runState.hand[i].kana).join('');
      audio.speakJapanese(str);
    });

    byId('endTurnBtn').addEventListener('click', endPlayerTurn);
    byId('shrineContinueBtn').addEventListener('click', finalizeShrineAndContinue);

    byId('performSigilTransferBtn').addEventListener('click', () => {
      if (!runState || shrineSession.infusedThisShrine) return;
      const dIdx = shrineSession.donorIdx;
      const hIdx = shrineSession.hostIdx;
      if (dIdx === null || hIdx === null || dIdx === hIdx) return;
      const donor = runState.masterDeck[dIdx];
      const host = runState.masterDeck[hIdx];
      if (!donor || !host || !donor.sigil) return;

      host.sigil = donor.sigil;
      host.bonusAtk = (host.bonusAtk || 0) + (runState.playerClass.id === 'shadowOnmyoji' ? 4 : 2);

      if (runState.playerClass.id === 'shadowOnmyoji' && runState.masterDeck.length < maxDeckSize) {
        runState.masterDeck.push({
          ...structuredClone(host),
          uid: `twin_${Date.now()}`
        });
      }

      runState.masterDeck.splice(dIdx, 1);
      shrineSession.infusedThisShrine = true;
      byId('performSigilTransferBtn').disabled = true;
      const twinMsg = runState.playerClass.id === 'shadowOnmyoji' ? ' & Duplicated Twin Shikigami!' : ' (+2 ATK)!';
      byId('sigilTransferStatus').textContent = `Infused ${data.sigilCatalog[host.sigil].name} onto "${host.romaji.toUpperCase()}"${twinMsg}`;
      shrineSession.donorIdx = null;
      shrineSession.hostIdx = null;
      renderStoneAndPurgePickers();
      audio.playRuneLock(3);
    });

    byId('enterEndlessBtn').addEventListener('click', () => {
      if (!runState) return;
      runState.endlessActive = true;
      byId('runEndModal').classList.add('hidden');
      openShrineModal();
    });
    byId('playAgainRunBtn').addEventListener('click', startNewExpedition);
    byId('returnHubBtn').addEventListener('click', () => {
      byId('runEndModal').classList.add('hidden');
      switchScreen('hubScreen');
    });

    byId('startBlitzBtn').addEventListener('click', startBlitzGame);
    byId('blitzClearBtn').addEventListener('click', () => blitzPad.clearPad());
    byId('blitzSubmitBtn').addEventListener('click', () => {
      const sz = blitzPad.getLogicalSize();
      evaluateBlitzPad(blitzPad.getStrokes(), sz.width, sz.height, true);
    });
    byId('blitzSkipBtn').addEventListener('click', () => {
      if (!blitzState.running) return;
      blitzState.streakCount = 0;
      blitzState.combo = 1;
      updateBlitzHud();
      nextBlitzPrompt();
    });

    document.querySelectorAll('.dojoTabBtn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.dojoTabBtn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        dojoState.tab = btn.dataset.dojotab;
        dojoState.selectedItem = null;
        dojoState.runeIdx = 0;
        renderDojoGrid();
      });
    });

    byId('dojoSpeakBtn').addEventListener('click', () => {
      if (dojoState.selectedItem) audio.speakJapanese(dojoState.selectedItem.reading);
    });
    byId('dojoClearBtn').addEventListener('click', () => dojoPad.clearPad());
    byId('dojoGhostToggleBtn').addEventListener('click', () => {
      dojoState.ghostOn = !dojoState.ghostOn;
      const btn = byId('dojoGhostToggleBtn');
      btn.classList.toggle('active', dojoState.ghostOn);
      btn.textContent = dojoState.ghostOn ? 'Numbered Guide: On' : 'Numbered Guide: Off';
      renderDojoPracticeTarget();
    });
    byId('dojoCheckBtn').addEventListener('click', () => {
      const sz = dojoPad.getLogicalSize();
      evaluateDojoPad(dojoPad.getStrokes(), sz.width, sz.height, true);
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        const lexWin = byId('wordLexiconWindow');
        if (!lexWin.classList.contains('hidden')) {
          lexWin.classList.add('hidden');
          return;
        }
        dismissLiveWordWindow();
        return;
      }
      if (currentScreen === 'battleScreen' && runState && !runState.inTurnTransition) {
        if (e.key >= '1' && e.key <= '9') {
          const idx = Number(e.key) - 1;
          if (runState.hand[idx]) toggleCardInTray(idx);
        } else if (e.key.toLowerCase() === 'c') {
          battlePad.clearPad();
          setResonanceProgress(0);
          renderAltarAndTray();
        } else if (e.key.toLowerCase() === 'z') {
          battlePad.undoStroke();
        } else if (e.key.toLowerCase() === 'g') {
          byId('ghostHintBtn').click();
        } else if (e.key.toLowerCase() === 'a') {
          byId('speakPromptBtn').click();
        } else if (e.key.toLowerCase() === 'e') {
          endPlayerTurn();
        } else if (e.code === 'Space') {
          e.preventDefault();
          byId('manualCheckBtn').click();
        }
      }
    });
  }

  bindEvents();
  renderHub();
})();
