import { calculateHandPoints, getCardPoints, isAceOfSpades, isSevenOfHearts, SUITS } from './deck';
import { getPlayableCardIds } from './rules';
import { Card, GameState, Suit } from './types';

export type AIMove =
  | { action: 'play'; cardId: string; chosenSuit?: Suit }
  | { action: 'draw_or_accept' };

/**
 * Picks the suit with the highest point weight (and card count) in the remaining hand.
 */
function pickBestSuitForJack(remainingHand: readonly Card[]): Suit {
  const scores: Record<Suit, number> = {
    spades: 0,
    hearts: 0,
    diamonds: 0,
    clubs: 0,
  };

  for (const card of remainingHand) {
    scores[card.suit] += getCardPoints(card) + 10;
  }

  let bestSuit: Suit = SUITS[0];
  let bestScore = -1;
  for (const suit of SUITS) {
    if (scores[suit] > bestScore) {
      bestScore = scores[suit];
      bestSuit = suit;
    }
  }
  return bestSuit;
}

/**
 * Strategic AI decision maker for 502.
 */
export function chooseAIMove(state: GameState): AIMove {
  const player = state.players[state.currentPlayerIndex];
  if (!player || player.eliminated || state.phase !== 'playing') {
    return { action: 'draw_or_accept' };
  }

  const playableIds = getPlayableCardIds(state);
  if (playableIds.length === 0) {
    return { action: 'draw_or_accept' };
  }

  const playableCards = player.hand.filter((c) => playableIds.includes(c.id));

  // Under pending penalty, play the lowest-value counter (e.g., avoid shedding A♠ if another Ace exists)
  if (state.pendingPenalty) {
    const sortedCounters = [...playableCards].sort(
      (a, b) => getCardPoints(a) - getCardPoints(b)
    );
    return { action: 'play', cardId: sortedCounters[0].id };
  }

  const activeOpponents = state.players.filter(
    (p) => !p.eliminated && p.id !== player.id
  );
  const opponentCloseToWinning = activeOpponents.some((p) => p.hand.length <= 2);

  // Evaluate 7 of Hearts: great as last card, when hand is light, or when an opponent is low
  const sevenHearts = playableCards.find(isSevenOfHearts);
  if (sevenHearts) {
    const remainingWithout7H = player.hand.filter((c) => c.id !== sevenHearts.id);
    const remainingPts = calculateHandPoints(remainingWithout7H);
    const projectedTotal = player.totalScore + remainingPts;

    if (
      remainingWithout7H.length === 0 ||
      playableCards.length === 1 ||
      (remainingPts <= 45 && projectedTotal < 460) ||
      opponentCloseToWinning
    ) {
      return { action: 'play', cardId: sevenHearts.id };
    }
  }

  // Prefer shedding high-point non-wild cards first (especially A♠, 2, 8, A)
  const nonWildPlayable = playableCards.filter(
    (c) => c.rank !== 'J' && !isSevenOfHearts(c)
  );

  if (nonWildPlayable.length > 0) {
    const sorted = [...nonWildPlayable].sort((a, b) => {
      // Slightly prefer A♠ if opponents are active, otherwise highest point card
      const scoreA = getCardPoints(a) + (isAceOfSpades(a) ? 20 : 0);
      const scoreB = getCardPoints(b) + (isAceOfSpades(b) ? 20 : 0);
      return scoreB - scoreA;
    });
    return { action: 'play', cardId: sorted[0].id };
  }

  // Play Jack if available
  const jack = playableCards.find((c) => c.rank === 'J');
  if (jack) {
    const remaining = player.hand.filter((c) => c.id !== jack.id);
    return {
      action: 'play',
      cardId: jack.id,
      chosenSuit: remaining.length > 0 ? pickBestSuitForJack(remaining) : undefined,
    };
  }

  // Fallback (e.g., 7♥ was the only playable card)
  return { action: 'play', cardId: playableCards[0].id };
}
