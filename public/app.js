(() => {
  "use strict";

  const SUITS = [
    { key: "S", symbol: "♠", color: "black" },
    { key: "H", symbol: "♥", color: "red" },
    { key: "D", symbol: "♦", color: "red" },
    { key: "C", symbol: "♣", color: "black" }
  ];
  const RANKS = [
    { value: 2, label: "2" }, { value: 3, label: "3" },
    { value: 4, label: "4" }, { value: 5, label: "5" },
    { value: 6, label: "6" }, { value: 7, label: "7" },
    { value: 8, label: "8" }, { value: 9, label: "9" },
    { value: 10, label: "10" }, { value: 11, label: "J" },
    { value: 12, label: "Q" }, { value: 13, label: "K" },
    { value: 14, label: "A" }
  ];
  const NAMES = ["Alex", "Jordan", "Morgan", "Riley", "Casey"];
  const $ = id => document.getElementById(id);

  let deck = [];
  let players = [];
  let board = [];
  let stage = 0; // 0 ready, 1 preflop, 2 flop, 3 turn, 4 river/showdown
  let handNumber = 0;
  let finished = false;

  function makeDeck() {
    const cards = [];
    for (const suit of SUITS) for (const rank of RANKS) {
      cards.push({ value: rank.value, rank: rank.label, suit: suit.symbol, color: suit.color, code: rank.label + suit.key });
    }
    for (let i = cards.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [cards[i], cards[j]] = [cards[j], cards[i]];
    }
    return cards;
  }
  function draw() { return deck.pop(); }

  function cardHTML(card, faceDown = false) {
    if (!card || faceDown) return '<div class="playing-card back" aria-label="Face-down card"></div>';
    return `<div class="playing-card ${card.color === "red" ? "red" : ""}" aria-label="${card.rank} ${card.suit}"><span class="rank">${card.rank}</span><span class="suit">${card.suit}</span></div>`;
  }
  function slots(count) { return Array.from({length: count}, () => '<div class="card-slot"></div>').join(""); }

  function renderSeats(reveal = false) {
    $("opponents").innerHTML = players.slice(1).map((p, i) => `
      <div class="seat">
        <div class="avatar">${p.name.slice(0,2).toUpperCase()}</div>
        <div class="seat-info"><strong>${p.name}</strong><span class="role">COMPUTER</span><span class="hand-status">${p.result ? p.result.name : (stage ? "In this hand" : "Ready")}</span></div>
        <div class="opponent-cards">${p.cards.length ? p.cards.map(c => cardHTML(c, !reveal)).join("") : ""}</div>
      </div>`).join("");
    $("player-cards").innerHTML = players.length && players[0].cards.length
      ? players[0].cards.map(c => cardHTML(c)).join("") : slots(2);
  }

  function renderBoard() {
    $("community-cards").innerHTML = board.map(c => cardHTML(c)).join("") + slots(5 - board.length);
    $("stage-label").textContent = ["Ready to deal", "Private cards dealt", "The flop", "The turn", "The river · showdown"][stage];
    $("player-status").textContent = players[0]?.result?.name || (stage ? "Your private cards" : "Waiting for a hand");
    $("hand-number").textContent = String(handNumber).padStart(2, "0");
  }

  function dealHand() {
    handNumber++;
    deck = makeDeck();
    board = [];
    stage = 1;
    finished = false;
    players = [{ name: "You", cards: [draw(), draw()], result: null }];
    for (const name of NAMES) players.push({ name, cards: [draw(), draw()], result: null });
    $("result-panel").hidden = true;
    $("prompt-title").textContent = "Your private cards are dealt";
    $("prompt-text").textContent = "Look at your two cards. Reveal the shared cards one stage at a time, then compare all six hands.";
    $("main-action").textContent = "Start over";
    $("main-action").innerHTML = 'New hand <span>↻</span>';
    $("next-action").disabled = false;
    $("next-action").textContent = "Reveal flop";
    renderSeats(false);
    renderBoard();
  }

  function revealNext() {
    if (!stage || finished) return;
    if (stage === 1) board.push(draw(), draw(), draw());
    else if (stage === 2) board.push(draw());
    else if (stage === 3) board.push(draw());
    else { finishHand(); return; }
    stage++;
    if (stage === 2) $("next-action").textContent = "Reveal turn";
    if (stage === 3) $("next-action").textContent = "Reveal river";
    if (stage === 4) $("next-action").textContent = "Show showdown";
    $("prompt-title").textContent = stage === 2 ? "The flop is out" : stage === 3 ? "The turn is revealed" : "The river is revealed";
    $("prompt-text").textContent = "Watch how the shared cards change the best possible five-card hand.";
    renderBoard();
  }

  function combinations(items, size) {
    const result = [];
    function walk(start, chosen) {
      if (chosen.length === size) { result.push(chosen); return; }
      for (let i = start; i <= items.length - (size - chosen.length); i++) walk(i + 1, chosen.concat(items[i]));
    }
    walk(0, []);
    return result;
  }

  // Scores are lexicographic: category first, then tie-break card values.
  function scoreFive(cards) {
    const values = cards.map(c => c.value).sort((a,b) => b-a);
    const counts = new Map();
    for (const v of values) counts.set(v, (counts.get(v) || 0) + 1);
    const groups = [...counts.entries()].sort((a,b) => b[1]-a[1] || b[0]-a[0]);
    const flush = cards.every(c => c.suit === cards[0].suit);
    const unique = [...new Set(values)].sort((a,b) => b-a);
    let straightHigh = 0;
    if (unique.length === 5) {
      if (unique[0] - unique[4] === 4) straightHigh = unique[0];
      else if (unique.join(",") === "14,5,4,3,2") straightHigh = 5;
    }
    if (flush && straightHigh === 14) return { score:[9,14], name:"Royal flush" };
    if (flush && straightHigh) return { score:[8,straightHigh], name:"Straight flush" };
    if (groups[0][1] === 4) return { score:[7,groups[0][0],groups[1][0]], name:"Four of a kind" };
    if (groups[0][1] === 3 && groups[1][1] === 2) return { score:[6,groups[0][0],groups[1][0]], name:"Full house" };
    if (flush) return { score:[5,...values], name:"Flush" };
    if (straightHigh) return { score:[4,straightHigh], name:"Straight" };
    if (groups[0][1] === 3) return { score:[3,groups[0][0],...groups.slice(1).map(g=>g[0]).sort((a,b)=>b-a)], name:"Three of a kind" };
    if (groups[0][1] === 2 && groups[1][1] === 2) {
      const pairs = [groups[0][0],groups[1][0]].sort((a,b)=>b-a);
      return { score:[2,...pairs,groups[2][0]], name:"Two pair" };
    }
    if (groups[0][1] === 2) return { score:[1,groups[0][0],...groups.slice(1).map(g=>g[0]).sort((a,b)=>b-a)], name:"One pair" };
    return { score:[0,...values], name:"High card" };
  }
  function compareScore(a,b) {
    const len = Math.max(a.length,b.length);
    for (let i=0;i<len;i++) {
      const diff = (a[i] || 0) - (b[i] || 0);
      if (diff) return diff;
    }
    return 0;
  }
  function bestHand(cards) {
    let best = null;
    for (const five of combinations(cards,5)) {
      const candidate = scoreFive(five);
      if (!best || compareScore(candidate.score,best.score)>0) best = candidate;
    }
    return best;
  }
  function finishHand() {
    if (finished) return;
    if (board.length !== 5) return;
    finished = true;
    const evaluated = players.map(p => ({...p, result:bestHand(p.cards.concat(board))}));
    const top = evaluated.reduce((best,p) => compareScore(p.result.score,best.result.score)>0 ? p : best);
    const winners = evaluated.filter(p => compareScore(p.result.score,top.result.score)===0);
    players = evaluated;
    renderSeats(true);
    renderBoard();
    const names = winners.map(p => p.name);
    $("result-title").textContent = names.length > 1 ? "It's a tie!" : (names[0] === "You" ? "You have the strongest hand!" : `${names[0]} wins this hand`);
    $("result-description").textContent = names.length > 1
      ? `The winning hand is ${top.result.name}. ${names.join(" and ")} share the top hand in this practice round.`
      : `${names[0]} wins with ${top.result.name}. Compare the revealed cards to see why this five-card combination is strongest.`;
    $("winner-list").innerHTML = evaluated
      .sort((a,b)=>compareScore(b.result.score,a.result.score))
      .map(p=>`<span class="winner-chip">${p.name}: ${p.result.name}${names.includes(p.name) ? " ★" : ""}</span>`).join("");
    $("result-panel").hidden = false;
    $("prompt-title").textContent = "Hand complete";
    $("prompt-text").textContent = "All six players' cards are revealed. Check the hand rankings below to learn how the winner was determined.";
    $("next-action").disabled = true;
    $("next-action").textContent = "Showdown complete";
    $("main-action").innerHTML = 'Deal another hand <span>→</span>';
  }

  $("main-action").addEventListener("click", dealHand);
  $("next-action").addEventListener("click", () => {
    if (stage === 4 && !finished) finishHand();
    else revealNext();
  });
  renderSeats(false);
  renderBoard();
})();
