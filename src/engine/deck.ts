import { Card, Rank, Suit } from './types';

export const SUITS: readonly Suit[] = ['spades', 'hearts', 'diamonds', 'clubs'];

export const RANKS: readonly Rank[] = [
  'A',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
  '10',
  'J',
  'Q',
  'K',
];

export const SUIT_SYMBOLS: Record<Suit, string> = {
  spades: '♠',
  hearts: '♥',
  diamonds: '♦',
  clubs: '♣',
};

export const SUIT_LABELS: Record<Suit, string> = {
  spades: 'Spades',
  hearts: 'Hearts',
  diamonds: 'Diamonds',
  clubs: 'Clubs',
};

const RANK_ORDER: Record<Rank, number> = {
  A: 1,
  '2': 2,
  '3': 3,
  '4': 4,
  '5': 5,
  '6': 6,
  '7': 7,
  '8': 8,
  '9': 9,
  '10': 10,
  J: 11,
  Q: 12,
  K: 13,
};

const SUIT_ORDER: Record<Suit, number> = {
  spades: 0,
  hearts: 1,
  clubs: 2,
  diamonds: 3,
};

/**
 * Generates a fresh 52-card standard deck with deterministic card IDs.
 */
export function createDeck(): Card[] {
  const deck: Card[] = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push({ id: `${rank}-${suit}`, suit, rank });
    }
  }
  return deck;
}

/**
 * Fisher-Yates shuffle returning a new array without mutating input.
 */
export function shuffleDeck(cards: readonly Card[], rng: () => number = Math.random): Card[] {
  const copy = [...cards];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

export function isSevenOfHearts(card: Card): boolean {
  return card.rank === '7' && card.suit === 'hearts';
}

export function isAceOfSpades(card: Card): boolean {
  return card.rank === 'A' && card.suit === 'spades';
}

/**
 * Neutral Start Rule: 2s, Jacks, Aces, and 7 of Hearts cannot begin the discard pile.
 */
export function isNeutralStartCard(card: Card): boolean {
  if (card.rank === '2' || card.rank === 'J' || card.rank === 'A') {
    return false;
  }
  if (isSevenOfHearts(card)) {
    return false;
  }
  return true;
}

/**
 * Official 502 point values for cards remaining in a player's hand at round end.
 */
export function getCardPoints(card: Card): number {
  if (isSevenOfHearts(card) || isAceOfSpades(card)) {
    return 100;
  }
  if (card.rank === '2' || card.rank === '8' || card.rank === 'J') {
    return 30;
  }
  if (card.rank === 'A') {
    return 20;
  }
  if (card.rank === '10' || card.rank === 'Q' || card.rank === 'K') {
    return 10;
  }
  return 5;
}

export function calculateHandPoints(hand: readonly Card[]): number {
  return hand.reduce((sum, card) => sum + getCardPoints(card), 0);
}

export function formatCardLabel(card: Card): string {
  return `${card.rank}${SUIT_SYMBOLS[card.suit]}`;
}

export function sortHand(hand: readonly Card[], by: 'suit' | 'rank'): Card[] {
  return [...hand].sort((a, b) => {
    if (by === 'suit') {
      const suitDiff = SUIT_ORDER[a.suit] - SUIT_ORDER[b.suit];
      if (suitDiff !== 0) return suitDiff;
      return RANK_ORDER[a.rank] - RANK_ORDER[b.rank];
    }
    const rankDiff = RANK_ORDER[a.rank] - RANK_ORDER[b.rank];
    if (rankDiff !== 0) return rankDiff;
    return SUIT_ORDER[a.suit] - SUIT_ORDER[b.suit];
  });
}
