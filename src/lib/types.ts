export type Suit = 'diamonds' | 'spades' | 'hearts' | 'clubs';
export type Rank = 'A' | 'K' | 'Q' | 'J' | '10' | '9' | '8' | '7' | '6' | '5' | '4' | '3' | '2';

export interface Card {
  id: string; // ID único para cada uma das 104 cartas, ex: "spades-A-0"
  suit: Suit;
  rank: Rank;
}

export interface Player {
  id: string; // Corresponds to Firebase Auth UID
  name: string;
  hand: Card[];
  bid: number | null;
  tricksWon: number;
  isDisconnected: boolean;
  isHost: boolean;
  isMe: boolean; // will be determined on the client-side, not stored in Firestore
}

export type GameStatus = 'lobby' | 'starting-round' | 'bidding' | 'playing' | 'round-end' | 'game-over' | 'trick-end';

export interface TrickCard {
  playerId: string;
  card: Card;
}

export interface Trick {
  leadSuit: Suit | null;
  cards: TrickCard[];
  winnerId: string | null;
}

export type Emote = 'laugh' | 'cry' | 'thinking' | 'wink';

export interface PlayerEmote {
  emote: Emote;
  timestamp: number;
}

export interface GameState {
  id: string;
  players: Player[];
  playerOrder: string[]; // New: To maintain turn order
  deck: Card[]; 
  round: number;
  currentTurnPlayerId: string | null;
  roundStartPlayerId: string | null;
  status: GameStatus;
  currentTrick: Trick;
  pastTricks: Trick[];
  scores: Record<string, number[]>;
  bids: Record<string, (number | null)[]>; 
  totalScores: Record<string, number>;
  createdAt: any; // Firestore ServerTimestamp
  biddingState?: Record<string, number>; // Hidden bids during bidding phase
  biddingStartTime?: any; // Firestore ServerTimestamp
  playerEmotes?: Record<string, PlayerEmote>; // Emotes being displayed by players
}

export interface MatchHistory {
  id: string;
  gameRoomId: string;
  endTime: any; // Firestore ServerTimestamp
  players: {
    name: string;
    score: number;
  }[];
  winnerName: string;
  totalRounds: number;
}
