import { type Card, type Suit, type Rank, type Player, type GameState } from './types';

export const SUITS: Suit[] = ['clubs', 'hearts', 'spades', 'diamonds'];
export const RANKS: Rank[] = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
export const SUIT_STRENGTH: Record<Suit, number> = { 'clubs': 1, 'hearts': 2, 'spades': 3, 'diamonds': 4 };
export const RANK_STRENGTH: Record<Rank, number> = {
  '2': 1, '3': 2, '4': 3, '5': 4, '6': 5, '7': 6, '8': 7, '9': 8, '10': 9, 'J': 10, 'Q': 11, 'K': 12, 'A': 13
};

export const createDeck = (): Card[] => {
  let id = 1;
  const deck: Card[] = [];
  for (let i = 0; i < 2; i++) {
    for (const suit of SUITS) {
      for (const rank of RANKS) {
        deck.push({ id: id++, suit, rank });
      }
    }
  }
  return deck;
};

export const shuffleDeck = (deck: Card[]): Card[] => {
  const shuffled = [...deck];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
};

export const dealCards = (players: Player[], round: number, deck: Card[]) => {
  const deckCopy = [...deck];
  const playersWithHands = players.map(p => ({...p, hand: [] as Card[]}));

  for (let i = 0; i < round; i++) {
    for (const player of playersWithHands) {
      if(deckCopy.length > 0) {
        player.hand.push(deckCopy.pop()!);
      }
    }
  }
  return { players: playersWithHands, remainingDeck: deckCopy };
};

export const getGameRules = (): string => {
  return `
- Players: 3-6.
- Decks: 2 standard decks, no jokers (104 cards).
- Suit Strength (fixed): Diamonds > Spades > Hearts > Clubs.
- Rank Strength: A > K > Q > J > 10 > 9 > 8 > 7 > 6 > 5 > 4 > 3 > 2.
- Duplicate Cards: If identical cards are played in the same trick, the one played first wins.
- Rounds: 12 rounds. Round 'r' has 'r' cards per player.
- Trick Play:
  1. Must follow the lead suit if possible.
  2. If not, any card can be played.
  3. Winner of trick: The highest card of the strongest suit present in the trick.
- Bidding: Before round 1, players bid how many tricks they will win.
- Scoring:
  - Correct bid: 10 + bid points.
  - Bid more, made less: -(bid - made) points.
  - Bid less, made more: +(made - bid) points.
  `;
};

export const isCardPlayable = (card: Card, hand: Card[], leadSuit: Suit | null): boolean => {
    if (!leadSuit) return true; // Can lead with any card
    const hasLeadSuit = hand.some(c => c.suit === leadSuit);
    if (hasLeadSuit) {
        return card.suit === leadSuit;
    }
    return true; // Can play any card if not having the lead suit
}

export function calculateScore(bid: number, made: number): number {
    if (bid === made) return 10 + bid;
    if (made < bid) return -(bid - made);
    return made - bid;
}