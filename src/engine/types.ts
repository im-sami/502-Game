/**
 * Core domain types for the 502 card game engine and match history records.
 */

export type Suit = 'spades' | 'hearts' | 'diamonds' | 'clubs';

export type Rank =
  | 'A'
  | '2'
  | '3'
  | '4'
  | '5'
  | '6'
  | '7'
  | '8'
  | '9'
  | '10'
  | 'J'
  | 'Q'
  | 'K';

export interface Card {
  id: string;
  suit: Suit;
  rank: Rank;
}

export type GameMode = 'vs_ai' | 'pass_and_play';

export interface Player {
  id: string;
  name: string;
  isAI: boolean;
  hand: Card[];
  totalScore: number;
  eliminated: boolean;
  eliminatedInRound: number | null;
}

export type PendingPenalty =
  | { type: 'draw2'; count: number }
  | { type: 'aceSpades'; count: 5 }
  | { type: 'skip'; count: 0 }
  | null;

export interface RoundPlayerBreakdown {
  playerId: string;
  playerName: string;
  remainingCards: Card[];
  roundPoints: number;
  previousTotal: number;
  newTotal: number;
  newlyEliminated: boolean;
  winnerImmunity: boolean;
}

export interface RoundSummary {
  roundNumber: number;
  winnerId: string;
  winnerName: string;
  winReason: 'empty_hand' | 'seven_of_hearts';
  finalCardPenaltyNote: string | null;
  breakdowns: RoundPlayerBreakdown[];
}

export interface MatchPlayerRecord {
  id: string;
  name: string;
  isAI: boolean;
  finalScore: number;
  eliminated: boolean;
  rank: number;
}

export interface MatchRecord {
  id: string;
  createdAt: number;
  mode: GameMode;
  roundsPlayed: number;
  winnerId: string;
  winnerName: string;
  winnerScore: number;
  players: MatchPlayerRecord[];
  source?: 'cloud' | 'local';
}

export type GamePhase = 'playing' | 'round_over' | 'match_over';

export type SpecialEventType =
  | 'seven_hearts'
  | 'ace_spades'
  | 'draw2'
  | 'skip'
  | 'jack'
  | 'auto_skip'
  | 'penalty_draw';

export interface SpecialEvent {
  type: SpecialEventType;
  id: number;
}

export interface GameState {
  mode: GameMode;
  players: Player[];
  drawPile: Card[];
  discardPile: Card[];
  currentPlayerIndex: number;
  roundNumber: number;
  demandedSuit: Suit | null;
  pendingPenalty: PendingPenalty;
  phase: GamePhase;
  lastActionText: string;
  lastPlayedById: string | null;
  lastSpecialEvent: SpecialEvent | null;
  roundHistory: RoundSummary[];
  currentRoundSummary: RoundSummary | null;
  matchWinnerId: string | null;
  matchTieBreakUsed: boolean;
  needsPassScreen: boolean;
}
