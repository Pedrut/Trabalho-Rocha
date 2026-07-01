const basePath = "Jorel's Card Pack";

// Redireciona console.log também para o painel de logs em tela (se existir)
(function hijackConsoleLog() {
  const originalLog = console.log.bind(console);
  console.log = (...args) => {
    originalLog(...args);
    try {
      const el = document.getElementById('mergeLog');
      if (el) {
        const text = args.map(a => (typeof a === 'string' ? a : JSON.stringify(a))).join(' ');
        el.textContent += text + '\n';
        el.scrollTop = el.scrollHeight;
      }
    } catch (e) {
      originalLog('Error appending to mergeLog:', e);
    }
  };
})();

const fullDeck = [
  'club_0001', 'club_0002', 'club_0003', 'club_0004', 'club_0005', 'club_0006', 'club_0007', 'club_0008', 'club_0009', 'club_0010', 'club_0011', 'club_0012', 'club_0013',
  'diamond_0001', 'diamond_0002', 'diamond_0003', 'diamond_0004', 'diamond_0005', 'diamond_0006', 'diamond_0007', 'diamond_0008', 'diamond_0009', 'diamond_0010', 'diamond_0011', 'diamond_0012', 'diamond_0013',
  'heart_0001', 'heart_0002', 'heart_0003', 'heart_0004', 'heart_0005', 'heart_0006', 'heart_0007', 'heart_0008', 'heart_0009', 'heart_0010', 'heart_0011', 'heart_0012', 'heart_0013',
  'spade_0001', 'spade_0002', 'spade_0003', 'spade_0004', 'spade_0005', 'spade_0006', 'spade_0007', 'spade_0008', 'spade_0009', 'spade_0010', 'spade_0011', 'spade_0012', 'spade_0013'
];

let cardPool = [];

function shuffleCards(cards) {
  const copy = [...cards];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function takeCardFromPool(filterFn) {
  if (cardPool.length === 0) {
    cardPool = shuffleCards(fullDeck);
  }

  let index = cardPool.findIndex(filterFn);
  if (index === -1) {
    cardPool = shuffleCards(fullDeck);
    index = cardPool.findIndex(filterFn);
  }

  if (index === -1) {
    return null;
  }

  return cardPool.splice(index, 1)[0];
}

function buildInitialHand() {
  const hand = [];
  const suits = ['club', 'diamond', 'heart', 'spade'];

  suits.forEach((suit) => {
    const card = takeCardFromPool((cardId) => cardId.startsWith(suit));
    if (card) hand.push(card);
  });

  while (hand.length < 8) {
    const card = takeCardFromPool(() => true);
    if (card && !hand.includes(card)) {
      hand.push(card);
    }
  }

  return hand;
}

const state = {
  phase: 'divide',
  rows: [],
  splitCount: 0,
  comparisonCount: 0,
  mergeCount: 0,
  complete: false,
};

const board = document.getElementById('board');
const status = document.getElementById('status');
const hintBox = document.getElementById('hintBox');
const splitBtn = document.getElementById('splitBtn');
const mergeBtn = document.getElementById('mergeBtn');
const nextBtn = document.getElementById('nextBtn');
const comparisonCountEl = document.getElementById('comparisonCount');
const modeLabel = document.getElementById('modeLabel');

function cardValue(cardId) {
  const value = parseInt(cardId.split('_').pop(), 10);
  return Number.isNaN(value) ? 0 : value;
}

function cardImage(cardId) {
  const suit = cardId.includes('club')
    ? 'Clubs'
    : cardId.includes('diamond')
      ? 'Diamonds'
      : cardId.includes('heart')
        ? 'Hearts'
        : 'Spades';
  return `${basePath}/${suit}/${cardId}.png`;
}

function createCardElement(cardId) {
  const image = document.createElement('img');
  image.src = cardImage(cardId);
  image.alt = cardId;
  image.className = 'card-animate';
  return image;
}

function cardLabel(cardId) {
  const value = parseInt(cardId.split('_').pop(), 10);
  const labelMap = { 1: 'A', 11: 'J', 12: 'Q', 13: 'K' };
  return labelMap[value] || String(value);
}

function humanCardName(cardId) {
  const num = parseInt(cardId.split('_').pop(), 10);
  const suit = cardId.includes('club')
    ? 'Paus'
    : cardId.includes('diamond')
      ? 'Ouros'
      : cardId.includes('heart')
        ? 'Copas'
        : 'Espadas';

  const names = {
    1: 'Ás', 2: 'Dois', 3: 'Três', 4: 'Quatro', 5: 'Cinco', 6: 'Seis', 7: 'Sete', 8: 'Oito', 9: 'Nove', 10: 'Dez', 11: 'Valete', 12: 'Dama', 13: 'Rei'
  };

  const name = names[num] || String(num);
  return `${name} de ${suit}`;
}

function render() {
  board.innerHTML = '';

  state.rows.forEach((row) => {
    const rowEl = document.createElement('div');
    rowEl.className = 'stage-row';

    const label = document.createElement('div');
    label.className = 'stage-label';
    label.textContent = row.label;
    rowEl.appendChild(label);

    const pilesRow = document.createElement('div');
    pilesRow.className = 'piles-row';

    row.piles.forEach((pile, index) => {
      const pileEl = document.createElement('div');
      pileEl.className = 'pile';

      const count = document.createElement('div');
      count.className = 'pile-count';
      count.textContent = pile.length === 1 ? '1 card' : `${pile.length} cards`;
      pileEl.appendChild(count);

      pile.forEach((cardId) => {
        pileEl.appendChild(createCardElement(cardId));
      });

      if (index === 0 && state.phase === 'merge' && row.piles.length > 1) {
        pileEl.classList.add('active-pile');
      }

      pilesRow.appendChild(pileEl);
    });

    rowEl.appendChild(pilesRow);
    board.appendChild(rowEl);
  });

  comparisonCountEl.textContent = state.comparisonCount;
  modeLabel.textContent = state.phase === 'divide' ? 'Dividir' : 'Combinar';
}

function setupInitialBoard() {
  const logEl = document.getElementById('mergeLog');
  if (logEl) logEl.textContent = '';
  const hand = buildInitialHand();
  state.rows = [{ label: 'Estágio 1', piles: [[...hand]] }];
  status.textContent = 'Comece a fase de divisão separando a mão de 8 cartas ao meio.';
  hintBox.textContent = 'Passo 1: divida a pilha com o botão DIVIDIR.';
  render();
}

function resetGame() {
  Object.assign(state, {
    phase: 'divide',
    rows: [],
    splitCount: 0,
    comparisonCount: 0,
    mergeCount: 0,
    complete: false,
  });
  const logEl = document.getElementById('mergeLog');
  if (logEl) logEl.textContent = '';
  setupInitialBoard();
}

function splitStep() {
  if (state.phase !== 'divide' || state.complete) return;

  const lastRow = state.rows[state.rows.length - 1];
  const currentPiles = lastRow.piles;
  const nextPiles = [];
  let canSplit = false;

  currentPiles.forEach((pile) => {
    if (pile.length > 1) {
      canSplit = true;
      const mid = Math.ceil(pile.length / 2);
      nextPiles.push(pile.slice(0, mid), pile.slice(mid));
    } else {
      nextPiles.push(pile);
    }
  });

  if (!canSplit) {
    state.phase = 'merge';
    status.textContent = 'Caso base alcançado. Cada carta agora é uma lista simples e ordenada.';
    hintBox.textContent = 'Passo 2: use COMBINAR para juntar as pilhas vizinhas na ordem certa.';
    render();
    return;
  }

  state.rows.push({ label: `Estágio ${state.rows.length + 1}`, piles: nextPiles });
  state.splitCount += 1;

  if (state.splitCount === 1) {
    status.textContent = 'A mão de 8 cartas foi dividida em dois grupos de 4.';
    hintBox.textContent = 'Passo 2: cada grupo tem 4 cartas. DIVIDA novamente.';
  } else if (state.splitCount === 2) {
    status.textContent = 'Cada grupo de 4 cartas foi dividido em dois de 2.';
    hintBox.textContent = 'Passo 3: divida mais uma vez para chegar ao caso base.';
  } else {
    status.textContent = 'As pilhas foram reduzidas a cartas isoladas.';
    hintBox.textContent = 'Caso base alcançado! Cada carta já é uma lista ordenada.';
    state.phase = 'merge';
  }

  render();
}

function mergePair(leftPile, rightPile) {
  const merged = [];
  let leftIndex = 0;
  let rightIndex = 0;

  while (leftIndex < leftPile.length && rightIndex < rightPile.length) {
    state.comparisonCount += 1;

    const i = leftIndex;
    const j = rightIndex;
    const leftId = leftPile[i];
    const rightId = rightPile[j];
    const leftFile = `${leftId}.png`;
    const rightFile = `${rightId}.png`;
    const leftVal = cardValue(leftId);
    const rightVal = cardValue(rightId);
    const leftHuman = humanCardName(leftId);
    const rightHuman = humanCardName(rightId);
    const expression = `${leftVal} <= ${rightVal}`;
    const resultBool = leftVal <= rightVal;

    const chosen = resultBool ? leftId : rightId;
    const chosenFile = `${chosen}.png`;
    const kIndex = merged.length;

    console.log('======================================================================');
    console.log(`[FASE DE FUSÃO] -> COMPARANDO PONTEIROS: Esquerda[i=${i}] vs Direita[j=${j}]`);
    console.log('======================================================================\n');
    console.log('1. IDENTIFICAÇÃO DOS ASSETS VISUAIS:');
    console.log(`   - Carta Esquerda (i): '${leftFile}'`);
    console.log(`   - Carta Direita  (j): '${rightFile}'\n`);
    console.log('2. EXTRAÇÃO DE VALOR INTERNO (Parser Log):');
    console.log(`   - Esquerda: Extraindo ID numérico de '${leftId}' -> ID: ${leftVal} (${leftHuman})`);
    console.log(`   - Direita:  Extraindo ID numérico de '${rightId}' -> ID: ${rightVal} (${rightHuman})\n`);
    console.log('3. OPERAÇÃO LÓGICA NO PROCESSADOR:');
    console.log(`   - Expressão: ${expression}`);
    console.log(`   - Avaliação: ${expression} -> RETORNA: ${resultBool ? 'TRUE' : 'FALSE'}\n`);
    console.log('4. DECISÃO DO ALGORITMO:');
    console.log(`   - [AÇÃO]: Como o resultado foi ${resultBool ? 'TRUE' : 'FALSE'}, a carta '${chosenFile}' possui o menor valor atual.`);
    console.log(`   - Movendo '${chosenFile}' para a Memória Auxiliar no índice K=${kIndex}.`);

    if (resultBool) {
      console.log(`   - Incrementando ponteiro leftIndex (${leftIndex} -> ${leftIndex + 1}).`);
      merged.push(leftId);
      leftIndex += 1;
    } else {
      console.log(`   - Incrementando ponteiro rightIndex (${rightIndex} -> ${rightIndex + 1}).`);
      merged.push(rightId);
      rightIndex += 1;
    }

    console.log('======================================================================');
  }

  return merged.concat(leftPile.slice(leftIndex), rightPile.slice(rightIndex));
}

function mergeStep() {
  if (state.phase !== 'merge' || state.complete) return;

  const lastRow = state.rows[state.rows.length - 1];
  const piles = lastRow.piles;
  if (piles.length < 2) return;

  const nextPiles = [];
  for (let i = 0; i < piles.length; i += 2) {
    if (piles[i] && piles[i + 1]) {
      nextPiles.push(mergePair(piles[i], piles[i + 1]));
    } else if (piles[i]) {
      nextPiles.push(piles[i]);
    }
  }

  state.rows.push({ label: `Estágio ${state.rows.length + 1}`, piles: nextPiles });
  state.mergeCount += 1;
  status.textContent = 'Pilhas vizinhas foram combinadas em uma pilha ordenada.';
  hintBox.textContent = 'Continue combinando até a lista final de 8 cartas ficar completamente ordenada.';

  if (nextPiles.length === 1) {
    state.complete = true;
    const finalCards = nextPiles[0].map(cardLabel).join(', ');
    status.textContent = `VOCÊ ORDENOU! Lista final: [${finalCards}]`;
    hintBox.textContent = 'Vitória! A mão agora está ordenada pelo mergesort.';
  }

  render();
}

splitBtn.addEventListener('click', splitStep);
mergeBtn.addEventListener('click', mergeStep);
nextBtn.addEventListener('click', resetGame);

setupInitialBoard();
