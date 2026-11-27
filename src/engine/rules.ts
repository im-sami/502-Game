import {
  calculateHandPoints,
  createDeck,
  formatCardLabel,
  isAceOfSpades,
  isNeutralStartCard,
  isSevenOfHearts,
  shuffleDeck,
  SUIT_LABELS,
  SUIT_SYMBOLS,
} from './deck';
import {
  Card,
  GameMode,
  GameState,
  MatchPlayerRecord,
  MatchRecord,
  PendingPenalty,
  Player,
  RoundPlayerBreakdown,
  RoundSummary,
  SpecialEventType,
  Suit,
} from './types';

export const ELIMINATION_LIMIT = 502;
export const INITIAL_HAND_SIZE = 7;

export interface MatchConfig {
  mode: GameMode;
  playerNames: string[];
  aiCount?: number;
}

let eventCounter = 1;

function nextEvent(type: SpecialEventType) {
  eventCounter += 1;
  return { type, id: eventCounter };
}

/**
 * Returns the next non-eliminated player's index in fixed clockwise order.
 */
export function getNextActivePlayerIndex(players: readonly Player[], fromIndex: number): number {
  const total = players.length;
  for (let offset = 1; offset <= total; offset++) {
    const idx = (fromIndex + offset) % total;
    if (!players[idx].eliminated) {
      return idx;
    }
  }
  return fromIndex;
}

/**
 * Draws up to `count` cards from drawPile, reshuffling discardPile (except top card)
 * whenever the draw pile runs out.
 */
export function drawCardsFromDeck(
  drawPile: readonly Card[],
  discardPile: readonly Card[],
  count: number,
  rng: () => number = Math.random
): { drawn: Card[]; drawPile: Card[]; discardPile: Card[]; reshuffled: boolean } {
  let currentDraw = [...drawPile];
  let currentDiscard = [...discardPile];
  const drawn: Card[] = [];
  let reshuffled = false;

  for (let i = 0; i < count; i++) {
    if (currentDraw.length === 0) {
      if (currentDiscard.length <= 1) {
        break;
      }
      const topCard = currentDiscard[currentDiscard.length - 1];
      const recyclable = currentDiscard.slice(0, currentDiscard.length - 1);
      currentDraw = shuffleDeck(recyclable, rng);
      currentDiscard = [topCard];
      reshuffled = true;
    }

    const nextCard = currentDraw.pop();
    if (!nextCard) {
      break;
    }
    drawn.push(nextCard);
  }

  return {
    drawn,
    drawPile: currentDraw,
    discardPile: currentDiscard,
    reshuffled,
  };
}

/**
 * Creates a new 502 match with 2–6 players and deals Round 1.
 */
export function createMatch(config: MatchConfig, rng: () => number = Math.random): GameState {
  const players: Player[] = [];

  if (config.mode === 'vs_ai') {
    const humanName = (config.playerNames[0] || '').trim() || 'You';
    const aiCount = Math.max(1, Math.min(5, config.aiCount ?? 1));
    players.push({
      id: 'p-1',
      name: humanName,
      isAI: false,
      hand: [],
      totalScore: 0,
      eliminated: false,
      eliminatedInRound: null,
    });
    for (let i = 1; i <= aiCount; i++) {
      players.push({
        id: `ai-${i}`,
        name: `Bot ${i}`,
        isAI: true,
        hand: [],
        totalScore: 0,
        eliminated: false,
        eliminatedInRound: null,
      });
    }
  } else {
    const count = Math.max(2, Math.min(6, config.playerNames.length));
    for (let i = 0; i < count; i++) {
      const trimmed = (config.playerNames[i] || '').trim();
      players.push({
        id: `p-${i + 1}`,
        name: trimmed || `Player ${i + 1}`,
        isAI: false,
        hand: [],
        totalScore: 0,
        eliminated: false,
        eliminatedInRound: null,
      });
    }
  }

  const baseState: GameState = {
    mode: config.mode,
    players,
    drawPile: [],
    discardPile: [],
    currentPlayerIndex: 0,
    roundNumber: 1,
    demandedSuit: null,
    pendingPenalty: null,
    phase: 'playing',
    lastActionText: 'Round 1 started!',
    lastPlayedById: null,
    lastSpecialEvent: null,
    roundHistory: [],
    currentRoundSummary: null,
    matchWinnerId: null,
    matchTieBreakUsed: false,
    needsPassScreen: false,
  };

  return dealRound(baseState, 0, rng);
}

/**
 * Deals 7 cards to every non-eliminated player and selects a neutral starting card.
 */
export function dealRound(
  state: GameState,
  startingPlayerIndex: number,
  rng: () => number = Math.random
): GameState {
  const shuffled = shuffleDeck(createDeck(), rng);
  let cursor = shuffled.length;

  const nextPlayers = state.players.map((player) => {
    if (player.eliminated) {
      return { ...player, hand: [] };
    }
    const start = Math.max(0, cursor - INITIAL_HAND_SIZE);
    const hand = shuffled.slice(start, cursor);
    cursor = start;
    return { ...player, hand };
  });

  // Remaining cards form the draw pile (top of pile is end of array, popped during draw)
  const drawPile = shuffled.slice(0, cursor);

  // Pick a neutral starting card, rotating special cards to the bottom (index 0)
  let starterCard: Card | undefined;
  const maxAttempts = drawPile.length;
  for (let attempts = 0; attempts < maxAttempts; attempts++) {
    const candidate = drawPile.pop();
    if (!candidate) break;
    if (isNeutralStartCard(candidate)) {
      starterCard = candidate;
      break;
    }
    drawPile.unshift(candidate);
  }

  if (!starterCard) {
    starterCard = drawPile.pop()!;
  }

  const safeStarterIdx = nextPlayers[startingPlayerIndex]?.eliminated
    ? getNextActivePlayerIndex(nextPlayers, startingPlayerIndex)
    : startingPlayerIndex;

  const starterPlayer = nextPlayers[safeStarterIdx];

  return {
    ...state,
    players: nextPlayers,
    drawPile,
    discardPile: [starterCard],
    currentPlayerIndex: safeStarterIdx,
    demandedSuit: null,
    pendingPenalty: null,
    phase: 'playing',
    lastActionText: `Round ${state.roundNumber}: ${starterPlayer.name} starts on ${formatCardLabel(starterCard)}`,
    lastPlayedById: null,
    lastSpecialEvent: null,
    currentRoundSummary: null,
    needsPassScreen: state.mode === 'pass_and_play' && !starterPlayer.isAI,
  };
}

/**
 * Returns the IDs of all cards in the specified (or current) player's hand that are legal to play.
 */
export function getPlayableCardIds(state: GameState, playerIndex = state.currentPlayerIndex): string[] {
  if (state.phase !== 'playing') {
    return [];
  }
  const player = state.players[playerIndex];
  if (!player || player.eliminated) {
    return [];
  }

  // Pending penalty/skip pauses normal play: only exact counter rank is allowed.
  // Neither Jack nor 7 of Hearts can block a pending penalty or skip.
  if (state.pendingPenalty) {
    if (state.pendingPenalty.type === 'draw2') {
      return player.hand.filter((c) => c.rank === '2').map((c) => c.id);
    }
    if (state.pendingPenalty.type === 'aceSpades') {
      return player.hand.filter((c) => c.rank === 'A').map((c) => c.id);
    }
    if (state.pendingPenalty.type === 'skip') {
      return player.hand.filter((c) => c.rank === '8').map((c) => c.id);
    }
  }

  const topCard = state.discardPile[state.discardPile.length - 1];
  if (!topCard) {
    return player.hand.map((c) => c.id);
  }

  return player.hand
    .filter((card) => {
      // Unconditional wilds on any normal turn
      if (card.rank === 'J' || isSevenOfHearts(card)) {
        return true;
      }
      // Active Jack demand overrides top card's suit and rank
      if (state.demandedSuit !== null) {
        return card.suit === state.demandedSuit;
      }
      return card.suit === topCard.suit || card.rank === topCard.rank;
    })
    .map((c) => c.id);
}

/**
 * Finalizes a round, applies scoring + 502 elimination (with Winner Immunity), and checks match end.
 */
function finalizeRound(
  state: GameState,
  winnerId: string,
  winReason: 'empty_hand' | 'seven_of_hearts',
  finalCardPenaltyNote: string | null,
  actionText: string,
  specialEvent: SpecialEventType | null
): GameState {
  const breakdowns: RoundPlayerBreakdown[] = [];

  const updatedPlayers = state.players.map((player) => {
    if (player.eliminated) {
      return player;
    }

    const roundPoints =
      player.id === winnerId && winReason === 'empty_hand'
        ? 0
        : calculateHandPoints(player.hand);

    const previousTotal = player.totalScore;
    const newTotal = previousTotal + roundPoints;
    const isRoundWinner = player.id === winnerId;
    const crossedLimit = newTotal >= ELIMINATION_LIMIT;

    // Winner Immunity: the player who won this round cannot be eliminated in this round.
    const newlyEliminated = crossedLimit && !isRoundWinner;
    const winnerImmunity = crossedLimit && isRoundWinner;

    breakdowns.push({
      playerId: player.id,
      playerName: player.name,
      remainingCards: [...player.hand],
      roundPoints,
      previousTotal,
      newTotal,
      newlyEliminated,
      winnerImmunity,
    });

    return {
      ...player,
      totalScore: newTotal,
      eliminated: newlyEliminated ? true : player.eliminated,
      eliminatedInRound: newlyEliminated ? state.roundNumber : player.eliminatedInRound,
    };
  });

  const roundParticipants = updatedPlayers.filter(
    (p) => p.eliminatedInRound === null || p.eliminatedInRound === state.roundNumber
  );
  const activeAfter = updatedPlayers.filter((p) => !p.eliminated);
  const winnerPlayer = updatedPlayers.find((p) => p.id === winnerId)!;

  const summary: RoundSummary = {
    roundNumber: state.roundNumber,
    winnerId,
    winnerName: winnerPlayer.name,
    winReason,
    finalCardPenaltyNote,
    breakdowns,
  };

  let phase: GameState['phase'] = 'round_over';
  let matchWinnerId: string | null = null;
  let matchTieBreakUsed = false;

  if (activeAfter.length === 1) {
    phase = 'match_over';
    matchWinnerId = activeAfter[0].id;
  } else if (activeAfter.length === 0) {
    // Fallback tie-break if no active player remains
    phase = 'match_over';
    matchTieBreakUsed = true;
    const sorted = [...roundParticipants].sort((a, b) => a.totalScore - b.totalScore);
    matchWinnerId = sorted[0]?.id ?? winnerId;
  }

  return {
    ...state,
    players: updatedPlayers,
    phase,
    demandedSuit: null,
    pendingPenalty: null,
    lastActionText: actionText,
    lastPlayedById: winnerId,
    lastSpecialEvent: specialEvent ? nextEvent(specialEvent) : null,
    roundHistory: [...state.roundHistory, summary],
    currentRoundSummary: summary,
    matchWinnerId,
    matchTieBreakUsed,
    needsPassScreen: false,
  };
}

/**
 * Plays a card from the current player's hand and resolves all 502 card effects.
 */
export function playCard(
  state: GameState,
  cardId: string,
  chosenSuit?: Suit,
  rng: () => number = Math.random
): { state: GameState; error?: string } {
  if (state.phase !== 'playing') {
    return { state, error: 'Round is not active.' };
  }

  const currentIdx = state.currentPlayerIndex;
  const currentPlayer = state.players[currentIdx];
  if (!currentPlayer || currentPlayer.eliminated) {
    return { state, error: 'Current player is not active.' };
  }

  const card = currentPlayer.hand.find((c) => c.id === cardId);
  if (!card) {
    return { state, error: 'Card not found in hand.' };
  }

  const playableIds = getPlayableCardIds(state, currentIdx);
  if (!playableIds.includes(cardId)) {
    return { state, error: 'That card cannot be played right now.' };
  }

  const remainingHand = currentPlayer.hand.filter((c) => c.id !== cardId);

  if (card.rank === 'J' && remainingHand.length > 0 && !chosenSuit) {
    return { state, error: 'Choose a suit for the Jack.' };
  }

  const updatedDiscard = [...state.discardPile, card];
  let updatedDraw = [...state.drawPile];
  let finalDiscard = updatedDiscard;
  let updatedPlayers = state.players.map((p, idx) =>
    idx === currentIdx ? { ...p, hand: remainingHand } : p
  );

  const cardLabel = formatCardLabel(card);

  // Case 1: 7 of Hearts — instant round win (winner still scores remaining cards)
  if (isSevenOfHearts(card)) {
    const intermediateState: GameState = {
      ...state,
      players: updatedPlayers,
      drawPile: updatedDraw,
      discardPile: finalDiscard,
    };
    return {
      state: finalizeRound(
        intermediateState,
        currentPlayer.id,
        'seven_of_hearts',
        null,
        `${currentPlayer.name} played 7♥ — Instant Round Win!`,
        'seven_hearts'
      ),
    };
  }

  // Case 2: Player emptied their hand
  if (remainingHand.length === 0) {
    let finalCardPenaltyNote: string | null = null;
    let actionText = `${currentPlayer.name} played ${cardLabel} and emptied their hand!`;

    const isDraw2End = card.rank === '2';
    const isAceSpadesEnd =
      isAceOfSpades(card) || (card.rank === 'A' && state.pendingPenalty?.type === 'aceSpades');

    if (isDraw2End || isAceSpadesEnd) {
      const penaltyCount = isDraw2End
        ? (state.pendingPenalty?.type === 'draw2' ? state.pendingPenalty.count : 0) + 2
        : 5;

      const victimIdx = getNextActivePlayerIndex(updatedPlayers, currentIdx);
      const victim = updatedPlayers[victimIdx];
      const drawRes = drawCardsFromDeck(updatedDraw, finalDiscard, penaltyCount, rng);
      updatedDraw = drawRes.drawPile;
      finalDiscard = drawRes.discardPile;

      updatedPlayers = updatedPlayers.map((p, idx) =>
        idx === victimIdx ? { ...p, hand: [...p.hand, ...drawRes.drawn] } : p
      );

      finalCardPenaltyNote = `${victim.name} auto-drew ${drawRes.drawn.length} penalty card${
        drawRes.drawn.length === 1 ? '' : 's'
      } from final ${cardLabel}.`;
      actionText = `${currentPlayer.name} went out on ${cardLabel}! ${victim.name} auto-drew ${drawRes.drawn.length}.`;
    }

    const intermediateState: GameState = {
      ...state,
      players: updatedPlayers,
      drawPile: updatedDraw,
      discardPile: finalDiscard,
    };

    return {
      state: finalizeRound(
        intermediateState,
        currentPlayer.id,
        'empty_hand',
        finalCardPenaltyNote,
        actionText,
        isDraw2End || isAceSpadesEnd ? 'penalty_draw' : null
      ),
    };
  }

  // Case 3: Normal continuation with cards remaining
  let nextDemandedSuit: Suit | null = null;
  let nextPendingPenalty: PendingPenalty = null;
  let nextPlayerIdx = getNextActivePlayerIndex(updatedPlayers, currentIdx);
  let actionText = `${currentPlayer.name} played ${cardLabel}.`;
  let specialEvent: SpecialEventType | null = null;

  if (card.rank === 'J') {
    nextDemandedSuit = chosenSuit!;
    actionText = `${currentPlayer.name} played ${cardLabel} and demanded ${SUIT_LABELS[chosenSuit!]} ${SUIT_SYMBOLS[chosenSuit!]}.`;
    specialEvent = 'jack';
  } else if (card.rank === '2') {
    const prevCount = state.pendingPenalty?.type === 'draw2' ? state.pendingPenalty.count : 0;
    const totalCount = prevCount + 2;
    nextPendingPenalty = { type: 'draw2', count: totalCount };
    actionText = `${currentPlayer.name} played ${cardLabel} — Draw +${totalCount} pending!`;
    specialEvent = 'draw2';
  } else if (isAceOfSpades(card) || (card.rank === 'A' && state.pendingPenalty?.type === 'aceSpades')) {
    nextPendingPenalty = { type: 'aceSpades', count: 5 };
    actionText =
      state.pendingPenalty?.type === 'aceSpades'
        ? `${currentPlayer.name} passed A♠ with ${cardLabel} — Draw 5 still pending!`
        : `${currentPlayer.name} played A♠ — Draw 5 pending!`;
    specialEvent = 'ace_spades';
  } else if (card.rank === '8') {
    const targetPlayer = updatedPlayers[nextPlayerIdx];
    const targetHasEight = targetPlayer.hand.some((c) => c.rank === '8');

    if (!targetHasEight) {
      // Auto-skip immediately if target holds no 8
      const skippedName = targetPlayer.name;
      nextPlayerIdx = getNextActivePlayerIndex(updatedPlayers, nextPlayerIdx);
      nextPendingPenalty = null;
      actionText = `${currentPlayer.name} played ${cardLabel} — ${skippedName} had no 8 and was skipped!`;
      specialEvent = 'auto_skip';
    } else {
      nextPendingPenalty = { type: 'skip', count: 0 };
      actionText = `${currentPlayer.name} played ${cardLabel} — ${targetPlayer.name} can counter with an 8 or accept skip.`;
      specialEvent = 'skip';
    }
  }

  const nextPlayer = updatedPlayers[nextPlayerIdx];
  const needsPassScreen =
    state.mode === 'pass_and_play' && !nextPlayer.isAI && nextPlayerIdx !== currentIdx;

  return {
    state: {
      ...state,
      players: updatedPlayers,
      drawPile: updatedDraw,
      discardPile: finalDiscard,
      currentPlayerIndex: nextPlayerIdx,
      demandedSuit: nextDemandedSuit,
      pendingPenalty: nextPendingPenalty,
      lastActionText: actionText,
      lastPlayedById: currentPlayer.id,
      lastSpecialEvent: specialEvent ? nextEvent(specialEvent) : null,
      needsPassScreen,
    },
  };
}

/**
 * Current player draws 1 card (normal turn) OR accepts the active penalty / skip.
 */
export function drawOrAccept(
  state: GameState,
  rng: () => number = Math.random
): { state: GameState; error?: string } {
  if (state.phase !== 'playing') {
    return { state, error: 'Round is not active.' };
  }

  const currentIdx = state.currentPlayerIndex;
  const currentPlayer = state.players[currentIdx];
  if (!currentPlayer || currentPlayer.eliminated) {
    return { state, error: 'Current player is not active.' };
  }

  const nextPlayerIdx = getNextActivePlayerIndex(state.players, currentIdx);
  const nextPlayer = state.players[nextPlayerIdx];
  const needsPassScreen =
    state.mode === 'pass_and_play' && !nextPlayer.isAI && nextPlayerIdx !== currentIdx;

  // Accepting a skip penalty (draws 0 cards)
  if (state.pendingPenalty?.type === 'skip') {
    return {
      state: {
        ...state,
        currentPlayerIndex: nextPlayerIdx,
        pendingPenalty: null,
        lastActionText: `${currentPlayer.name} accepted the skip.`,
        lastPlayedById: currentPlayer.id,
        lastSpecialEvent: nextEvent('skip'),
        needsPassScreen,
      },
    };
  }

  // Accepting a Draw 2 / Ace of Spades penalty
  if (state.pendingPenalty) {
    const penaltyCount = state.pendingPenalty.count;
    const drawRes = drawCardsFromDeck(state.drawPile, state.discardPile, penaltyCount, rng);
    const updatedPlayers = state.players.map((p, idx) =>
      idx === currentIdx ? { ...p, hand: [...p.hand, ...drawRes.drawn] } : p
    );

    return {
      state: {
        ...state,
        players: updatedPlayers,
        drawPile: drawRes.drawPile,
        discardPile: drawRes.discardPile,
        currentPlayerIndex: nextPlayerIdx,
        pendingPenalty: null,
        lastActionText: `${currentPlayer.name} drew ${drawRes.drawn.length} penalty card${
          drawRes.drawn.length === 1 ? '' : 's'
        }.`,
        lastPlayedById: currentPlayer.id,
        lastSpecialEvent: nextEvent('penalty_draw'),
        needsPassScreen,
      },
    };
  }

  // Normal voluntary/forced 1-card draw: ends turn immediately, preserves demandedSuit
  const drawRes = drawCardsFromDeck(state.drawPile, state.discardPile, 1, rng);
  const updatedPlayers = state.players.map((p, idx) =>
    idx === currentIdx ? { ...p, hand: [...p.hand, ...drawRes.drawn] } : p
  );

  const actionText =
    drawRes.drawn.length > 0
      ? `${currentPlayer.name} drew 1 card${drawRes.reshuffled ? ' (deck reshuffled)' : ''}.`
      : `${currentPlayer.name} passed (no cards left to draw).`;

  return {
    state: {
      ...state,
      players: updatedPlayers,
      drawPile: drawRes.drawPile,
      discardPile: drawRes.discardPile,
      currentPlayerIndex: nextPlayerIdx,
      lastActionText: actionText,
      lastPlayedById: currentPlayer.id,
      lastSpecialEvent: null,
      needsPassScreen,
    },
  };
}

/**
 * Transitions from `round_over` to the next round.
 * The active player who scored the fewest points in the previous round starts.
 */
export function startNextRound(state: GameState, rng: () => number = Math.random): GameState {
  if (state.phase !== 'round_over' || !state.currentRoundSummary) {
    return state;
  }

  const summary = state.currentRoundSummary;
  let starterIndex = state.players.findIndex((p) => !p.eliminated);
  let lowestPoints = Number.POSITIVE_INFINITY;

  state.players.forEach((player, idx) => {
    if (player.eliminated) return;
    const breakdown = summary.breakdowns.find((b) => b.playerId === player.id);
    const pts = breakdown ? breakdown.roundPoints : Number.POSITIVE_INFINITY;

    if (
      pts < lowestPoints ||
      (pts === lowestPoints && player.id === summary.winnerId)
    ) {
      lowestPoints = pts;
      starterIndex = idx;
    }
  });

  const nextState: GameState = {
    ...state,
    roundNumber: state.roundNumber + 1,
  };

  return dealRound(nextState, Math.max(0, starterIndex), rng);
}

/**
 * Dismisses the Pass & Play privacy screen before a human reveals their hand.
 */
export function revealPassScreen(state: GameState): GameState {
  return {
    ...state,
    needsPassScreen: false,
  };
}

/**
 * Builds a serializable MatchRecord for Firestore / AsyncStorage persistence.
 */
export function buildMatchRecord(state: GameState): MatchRecord {
  const winnerId = state.matchWinnerId ?? state.players[0].id;
  const sortedPlayers = [...state.players].sort((a, b) => {
    if (a.id === winnerId) return -1;
    if (b.id === winnerId) return 1;
    if (a.eliminated !== b.eliminated) {
      return a.eliminated ? 1 : -1;
    }
    if ((a.eliminatedInRound ?? 999) !== (b.eliminatedInRound ?? 999)) {
      return (b.eliminatedInRound ?? 999) - (a.eliminatedInRound ?? 999);
    }
    return a.totalScore - b.totalScore;
  });

  const rankedPlayers: MatchPlayerRecord[] = sortedPlayers.map((p, index) => ({
    id: p.id,
    name: p.name,
    isAI: p.isAI,
    finalScore: p.totalScore,
    eliminated: p.eliminated,
    rank: index + 1,
  }));

  const winner = rankedPlayers[0];

  return {
    id: `match-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt: Date.now(),
    mode: state.mode,
    roundsPlayed: state.roundNumber,
    winnerId: winner.id,
    winnerName: winner.name,
    winnerScore: winner.finalScore,
    players: rankedPlayers,
  };
}
