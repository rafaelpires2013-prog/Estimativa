export type Suit = 'diamonds' | 'spades' | 'hearts' | 'clubs';
export type Rank = 'A' | 'K' | 'Q' | 'J' | '10' | '9' | '8' | '7' | '6' | '5' | '4' | '3' | '2';

export interface Card {
  id: string; // ID único para cada uma das 104 cartas, ex: "spades-A-0"
  suit: Suit;
  rank: Rank;
}

export interface Player {
  id: string;
  name: string;
  hand: Card[];
  bid: number | null;
  tricksWon: number;
  isDisconnected: boolean;
  isHost: boolean;
  isMe: boolean;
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

export interface GameState {
  id: string;
  players: Player[];
  deck: Card[]; // Adiciona o baralho ao estado do jogo
  round: number;
  currentTurnPlayerId: string | null;
  roundStartPlayerId: string;
  status: GameStatus;
  currentTrick: Trick;
  pastTricks: Trick[];
  scores: Record<string, number[]>;
  bids: Record<string, number[]>; // Adicionado para armazenar o histórico de estimativas
  totalScores: Record<string, number>;
  roundSummaryData?: Player[]; // Adicionado para armazenar os dados do final da rodada
}
