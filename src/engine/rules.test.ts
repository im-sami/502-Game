/// <reference types="node" />
import assert from 'node:assert/strict';
import test from 'node:test';
import { chooseAIMove } from './ai';
import {
  calculateHandPoints,
  createDeck,
  getCardPoints,
  isNeutralStartCard,
} from './deck';
import {
  buildMatchRecord,
  createMatch,
  drawCardsFromDeck,
  drawOrAccept,
  ELIMINATION_LIMIT,
  getPlayableCardIds,
  playCard,
  startNextRound,
} from './rules';
import { Card, GameState, Player } from './types';

function c(rank: Card['rank'], suit: Card['suit']): Card {
  return { id: `${rank}-${suit}`, rank, suit };
}

function makePlayer(
  id: string,
  name: string,
  hand: Card[],
  totalScore = 0,
  overrides: Partial<Player> = {}
): Player {
  return {
    id,
    name,
    isAI: false,
    hand,
    totalScore,
    eliminated: false,
    eliminatedInRound: null,
    ...overrides,
  };
}

function makeState(partial: Partial<GameState>): GameState {
  return {
    mode: 'pass_and_play',
    players: [
      makePlayer('p1', 'Alice', [c('5', 'spades')]),
      makePlayer('p2', 'Bob', [c('9', 'hearts')]),
    ],
    drawPile: [c('3', 'clubs'), c('4', 'diamonds'), c('6', 'spades'), c('9', 'clubs')],
    discardPile: [c('5', 'hearts')],
    currentPlayerIndex: 0,
    roundNumber: 1,
    demandedSuit: null,
    pendingPenalty: null,
    phase: 'playing',
    lastActionText: '',
    lastPlayedById: null,
    lastSpecialEvent: null,
    roundHistory: [],
    currentRoundSummary: null,
    matchWinnerId: null,
    matchTieBreakUsed: false,
    needsPassScreen: false,
    ...partial,
  };
}

test('Neutral Start Rule rejects 2, J, A, and 7♥ across 30 seeded deals', () => {
  for (let seed = 1; seed <= 30; seed++) {
    let s = seed;
    const rng = () => {
      s = (s * 1664525 + 1013904223) % 4294967296;
      return s / 4294967296;
    };
    const match = createMatch({ mode: 'vs_ai', playerNames: ['Tester'], aiCount: 3 }, rng);
    assert.equal(match.players.length, 4);
    for (const p of match.players) {
      assert.equal(p.hand.length, 7);
    }
    assert.equal(match.discardPile.length, 1);
    assert.equal(isNeutralStartCard(match.discardPile[0]), true);
  }
});

test('Official 502 scoring table matches all card ranks and suits', () => {
  assert.equal(getCardPoints(c('7', 'hearts')), 100);
  assert.equal(getCardPoints(c('A', 'spades')), 100);

  for (const suit of ['spades', 'hearts', 'diamonds', 'clubs'] as const) {
    assert.equal(getCardPoints(c('2', suit)), 30);
    assert.equal(getCardPoints(c('8', suit)), 30);
    assert.equal(getCardPoints(c('J', suit)), 30);
    assert.equal(getCardPoints(c('10', suit)), 10);
    assert.equal(getCardPoints(c('Q', suit)), 10);
    assert.equal(getCardPoints(c('K', suit)), 10);
    for (const rank of ['3', '4', '5', '6', '9'] as const) {
      assert.equal(getCardPoints(c(rank, suit)), 5);
    }
  }

  for (const suit of ['hearts', 'diamonds', 'clubs'] as const) {
    assert.equal(getCardPoints(c('A', suit)), 20);
  }
  for (const suit of ['spades', 'diamonds', 'clubs'] as const) {
    assert.equal(getCardPoints(c('7', suit)), 5);
  }

  assert.equal(
    calculateHandPoints([c('7', 'hearts'), c('A', 'hearts'), c('K', 'clubs'), c('4', 'spades')]),
    135
  );
});

test('Normal matching, voluntary draw, and turn ending immediately', () => {
  const state = makeState({
    players: [
      makePlayer('p1', 'Alice', [c('5', 'clubs'), c('9', 'diamonds')]),
      makePlayer('p2', 'Bob', [c('6', 'hearts')]),
    ],
    discardPile: [c('5', 'hearts')],
    drawPile: [c('K', 'hearts')],
  });

  // Only 5♣ matches 5♥
  assert.deepEqual(getPlayableCardIds(state), ['5-clubs']);

  // Reject illegal play
  const bad = playCard(state, '9-diamonds');
  assert.ok(bad.error);

  // Voluntary draw is allowed even when holding playable 5♣, and immediately ends turn
  const afterDraw = drawOrAccept(state);
  assert.equal(afterDraw.error, undefined);
  assert.equal(afterDraw.state.players[0].hand.length, 3);
  assert.equal(afterDraw.state.currentPlayerIndex, 1);
});

test('Jack demands suit only, persists across draws, and cannot block pending penalties', () => {
  const state = makeState({
    players: [
      makePlayer('p1', 'Alice', [c('J', 'spades'), c('4', 'clubs')]),
      makePlayer('p2', 'Bob', [c('5', 'diamonds'), c('3', 'hearts')]),
    ],
    discardPile: [c('5', 'clubs')],
  });

  // Jack requires suit choice when > 1 card in hand
  const missingSuit = playCard(state, 'J-spades');
  assert.ok(missingSuit.error);

  const afterJack = playCard(state, 'J-spades', 'hearts');
  assert.equal(afterJack.error, undefined);
  assert.equal(afterJack.state.demandedSuit, 'hearts');
  assert.equal(afterJack.state.currentPlayerIndex, 1);

  // Bob holds 5♦ (matches rank of Jack? NO! Must follow demanded suit ♥!) and 3♥
  assert.deepEqual(getPlayableCardIds(afterJack.state), ['3-hearts']);

  // If Bob draws voluntarily, demandedSuit persists to next player
  const bobDraws = drawOrAccept(afterJack.state);
  assert.equal(bobDraws.state.demandedSuit, 'hearts');

  // Pending 2 penalty blocks Jack and 7♥
  const penaltyState = makeState({
    players: [
      makePlayer('p1', 'Alice', [c('J', 'hearts'), c('7', 'hearts'), c('4', 'clubs')]),
      makePlayer('p2', 'Bob', [c('9', 'hearts')]),
    ],
    pendingPenalty: { type: 'draw2', count: 2 },
    discardPile: [c('2', 'hearts')],
  });
  assert.deepEqual(getPlayableCardIds(penaltyState), []);
});

test('7 of Hearts wins round immediately, even under Jack demand, and winner still scores remaining hand', () => {
  const state = makeState({
    players: [
      makePlayer('p1', 'Alice', [c('7', 'hearts'), c('A', 'spades'), c('4', 'clubs')], 100),
      makePlayer('p2', 'Bob', [c('10', 'diamonds'), c('2', 'clubs')], 50),
    ],
    demandedSuit: 'spades',
    discardPile: [c('J', 'clubs')],
  });

  assert.equal(getPlayableCardIds(state).includes('7-hearts'), true);
  const res = playCard(state, '7-hearts');
  assert.equal(res.error, undefined);
  assert.equal(res.state.phase, 'round_over');
  assert.equal(res.state.currentRoundSummary?.winReason, 'seven_of_hearts');
  // Alice still scores A♠ (100) + 4♣ (5) = 105
  assert.equal(res.state.players[0].totalScore, 205);
  // Bob scores 10♦ (10) + 2♣ (30) = 40
  assert.equal(res.state.players[1].totalScore, 90);
});

test('2 stacks +2 -> +4 -> +6 and drawing applies accumulated count', () => {
  let state = makeState({
    players: [
      makePlayer('p1', 'Alice', [c('2', 'hearts'), c('4', 'clubs')]),
      makePlayer('p2', 'Bob', [c('2', 'spades'), c('9', 'diamonds')]),
      makePlayer('p3', 'Cara', [c('K', 'clubs'), c('3', 'hearts')]),
    ],
    discardPile: [c('5', 'hearts')],
  });

  state = playCard(state, '2-hearts').state;
  assert.deepEqual(state.pendingPenalty, { type: 'draw2', count: 2 });
  assert.deepEqual(getPlayableCardIds(state), ['2-spades']);

  state = playCard(state, '2-spades').state;
  assert.deepEqual(state.pendingPenalty, { type: 'draw2', count: 4 });
  assert.equal(state.currentPlayerIndex, 2);

  state = drawOrAccept(state).state;
  assert.equal(state.pendingPenalty, null);
  assert.equal(state.players[2].hand.length, 6); // 2 initial + 4 penalty
});

test('Ace of Spades penalty passes with any Ace and stays fixed at 5 cards', () => {
  let state = makeState({
    players: [
      makePlayer('p1', 'Alice', [c('A', 'spades'), c('4', 'clubs')]),
      makePlayer('p2', 'Bob', [c('A', 'hearts'), c('9', 'diamonds')]),
      makePlayer('p3', 'Cara', [c('K', 'clubs')]),
    ],
    discardPile: [c('6', 'spades')],
  });

  state = playCard(state, 'A-spades').state;
  assert.deepEqual(state.pendingPenalty, { type: 'aceSpades', count: 5 });
  assert.deepEqual(getPlayableCardIds(state), ['A-hearts']);

  state = playCard(state, 'A-hearts').state;
  // Stays at 5 (does NOT stack to 10)
  assert.deepEqual(state.pendingPenalty, { type: 'aceSpades', count: 5 });
  assert.equal(state.currentPlayerIndex, 2);

  // Normal non-spade Ace has no penalty
  const normalAce = makeState({
    players: [
      makePlayer('p1', 'Alice', [c('A', 'hearts'), c('4', 'clubs')]),
      makePlayer('p2', 'Bob', [c('9', 'diamonds')]),
    ],
    discardPile: [c('5', 'hearts')],
  });
  const afterNormalAce = playCard(normalAce, 'A-hearts').state;
  assert.equal(afterNormalAce.pendingPenalty, null);
});

test('8 Skip auto-skips player without 8, or pauses for counter if player holds an 8', () => {
  // Auto-skip when next player has no 8
  const autoSkipState = makeState({
    players: [
      makePlayer('p1', 'Alice', [c('8', 'hearts'), c('4', 'clubs')]),
      makePlayer('p2', 'Bob', [c('9', 'diamonds')]),
      makePlayer('p3', 'Cara', [c('K', 'clubs')]),
    ],
    discardPile: [c('5', 'hearts')],
  });
  const afterAutoSkip = playCard(autoSkipState, '8-hearts').state;
  assert.equal(afterAutoSkip.pendingPenalty, null);
  assert.equal(afterAutoSkip.currentPlayerIndex, 2); // Skipped Bob (1) straight to Cara (2)

  // Counterable skip when next player holds an 8
  let counterState = makeState({
    players: [
      makePlayer('p1', 'Alice', [c('8', 'hearts'), c('4', 'clubs')]),
      makePlayer('p2', 'Bob', [c('8', 'clubs'), c('9', 'diamonds')]),
      makePlayer('p3', 'Cara', [c('K', 'clubs')]),
    ],
    discardPile: [c('5', 'hearts')],
  });
  counterState = playCard(counterState, '8-hearts').state;
  assert.deepEqual(counterState.pendingPenalty, { type: 'skip', count: 0 });
  assert.equal(counterState.currentPlayerIndex, 1);
  assert.deepEqual(getPlayableCardIds(counterState), ['8-clubs']);

  // Bob counters with 8♣; Cara has no 8 -> Cara is auto-skipped back to Alice!
  counterState = playCard(counterState, '8-clubs').state;
  assert.equal(counterState.pendingPenalty, null);
  assert.equal(counterState.currentPlayerIndex, 0);

  // Accepting skip draws 0 cards
  let acceptState = makeState({
    players: [
      makePlayer('p1', 'Alice', [c('8', 'hearts'), c('4', 'clubs')]),
      makePlayer('p2', 'Bob', [c('8', 'clubs'), c('9', 'diamonds')]),
      makePlayer('p3', 'Cara', [c('K', 'clubs')]),
    ],
    discardPile: [c('5', 'hearts')],
  });
  acceptState = playCard(acceptState, '8-hearts').state;
  acceptState = drawOrAccept(acceptState).state;
  assert.equal(acceptState.players[1].hand.length, 2);
  assert.equal(acceptState.currentPlayerIndex, 2);
});

test('Final-card penalty: emptying hand on 2 or A♠ forces next player to auto-draw before scoring', () => {
  const state = makeState({
    players: [
      makePlayer('p1', 'Alice', [c('2', 'hearts')]),
      makePlayer('p2', 'Bob', [c('4', 'clubs')]),
    ],
    discardPile: [c('5', 'hearts')],
    drawPile: [c('A', 'spades'), c('K', 'diamonds')], // Popped from end: K♦ (10) and A♠ (100)
  });

  const res = playCard(state, '2-hearts').state;
  assert.equal(res.phase, 'round_over');
  assert.equal(res.players[0].totalScore, 0);
  // Bob had 4♣ (5) + auto-drew K♦ (10) + A♠ (100) = 115
  assert.equal(res.players[1].totalScore, 115);
  assert.ok(res.currentRoundSummary?.finalCardPenaltyNote);
});

test('502 elimination, Winner Immunity deferral, and lowest-round-score starter', () => {
  // Alice wins via 7♥ while crossing 502; Bob stays under 502; Cara crosses 502 -> Cara eliminated, Alice immune!
  let state = makeState({
    players: [
      makePlayer('p1', 'Alice', [c('7', 'hearts'), c('A', 'spades')], 420),
      makePlayer('p2', 'Bob', [c('4', 'clubs')], 100),
      makePlayer('p3', 'Cara', [c('A', 'diamonds'), c('2', 'spades')], 460),
    ],
    discardPile: [c('5', 'hearts')],
  });

  state = playCard(state, '7-hearts').state;
  assert.equal(state.phase, 'round_over');
  assert.equal(state.players[0].totalScore, 520);
  assert.equal(state.players[0].eliminated, false); // Winner Immunity!
  assert.equal(state.players[1].totalScore, 105);
  assert.equal(state.players[1].eliminated, false);
  assert.equal(state.players[2].totalScore, 510);
  assert.equal(state.players[2].eliminated, true);

  // Next round starts with Bob (scored 5 pts < Alice's 100 pts)
  state = startNextRound(state);
  assert.equal(state.phase, 'playing');
  assert.equal(state.roundNumber, 2);
  assert.equal(state.currentPlayerIndex, 1); // Bob
  assert.equal(state.players[2].hand.length, 0);

  // Now if Bob wins Round 2, Alice (still >= 502 without immunity) is eliminated and Bob wins the match!
  state = {
    ...state,
    players: [
      { ...state.players[0], hand: [c('3', 'clubs')] },
      { ...state.players[1], hand: [c('4', 'hearts')] },
      state.players[2],
    ],
    discardPile: [c('9', 'hearts')],
    currentPlayerIndex: 1,
  };
  state = playCard(state, '4-hearts').state;
  assert.equal(state.phase, 'match_over');
  assert.equal(state.players[0].eliminated, true);
  assert.equal(state.matchWinnerId, 'p2');
});

test('Draw pile exhaustion reshuffles discard pile except top card', () => {
  const res = drawCardsFromDeck(
    [],
    [c('3', 'clubs'), c('4', 'diamonds'), c('5', 'hearts')],
    2
  );
  assert.equal(res.reshuffled, true);
  assert.equal(res.drawn.length, 2);
  assert.deepEqual(res.discardPile, [c('5', 'hearts')]);
  assert.equal(res.drawPile.length, 0);
});

test('50 full AI matches (2-6 players) terminate cleanly with legal moves and valid MatchRecord', () => {
  const fullDeckSize = createDeck().length;
  assert.equal(fullDeckSize, 52);

  for (let matchIdx = 0; matchIdx < 50; matchIdx++) {
    let s = matchIdx + 100;
    const rng = () => {
      s = (s * 1664525 + 1013904223) % 4294967296;
      return s / 4294967296;
    };

    const aiCount = 1 + (matchIdx % 5); // 2 to 6 players
    let state = createMatch({ mode: 'vs_ai', playerNames: ['Bot0'], aiCount }, rng);
    // Make player 0 AI for automated simulation
    state = {
      ...state,
      players: state.players.map((p) => ({ ...p, isAI: true })),
    };

    let guardSteps = 0;
    while (state.phase !== 'match_over' && guardSteps < 20000) {
      guardSteps += 1;
      if (state.phase === 'round_over') {
        state = startNextRound(state, rng);
        continue;
      }

      const move = chooseAIMove(state);
      const res =
        move.action === 'play'
          ? playCard(state, move.cardId, move.chosenSuit, rng)
          : drawOrAccept(state, rng);

      assert.equal(res.error, undefined, `Unexpected error on match ${matchIdx}: ${res.error}`);
      state = res.state;
    }

    assert.equal(state.phase, 'match_over', `Match ${matchIdx} did not finish within guardSteps`);
    assert.ok(state.matchWinnerId);

    const winner = state.players.find((p) => p.id === state.matchWinnerId)!;
    assert.ok(winner);
    if (!state.matchTieBreakUsed) {
      assert.equal(winner.eliminated, false);
    }
    const others = state.players.filter((p) => p.id !== winner.id);
    assert.ok(others.every((p) => p.eliminated && p.totalScore >= ELIMINATION_LIMIT));

    const record = buildMatchRecord(state);
    assert.equal(record.players[0].rank, 1);
    assert.equal(record.players[0].id, winner.id);
  }
});
