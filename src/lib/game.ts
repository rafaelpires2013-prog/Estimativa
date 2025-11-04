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
   playersWithHands.forEach(p => p.hand.sort((a, b) => SUIT_STRENGTH[a.suit] - SUIT_STRENGTH[b.suit] || RANK_STRENGTH[a.rank] - RANK_STRENGTH[b.rank]));

  return { players: playersWithHands, remainingDeck: deckCopy };
};

export const getGameRules = (): string => {
  return `
- Jogadores: 3-6.
- Baralhos: 2 baralhos padrão, sem coringas (104 cartas).
- Força dos Naipes (fixa): Ouros > Espadas > Copas > Paus.
- Força das Cartas: A > K > Q > J > 10 > 9 > 8 > 7 > 6 > 5 > 4 > 3 > 2.
- Cartas Duplicadas: Se cartas idênticas forem jogadas na mesma vaza, a que foi jogada primeiro vence.
- Rodadas: 12 rodadas. A rodada 'r' tem 'r' cartas por jogador.
- Jogo da Vaza:
  1. Deve-se seguir o naipe da primeira carta jogada, se possível.
  2. Caso contrário, qualquer carta pode ser jogada.
  3. Vencedor da vaza: A carta mais alta do naipe mais forte presente na vaza.
- Estimativas: Antes da rodada 1, os jogadores estimam quantas vazas irão ganhar.
- Pontuação:
  - Acertar a estimativa: 10 + pontos da estimativa.
  - Estimar mais, fazer menos: -(estimativa - feitas) pontos.
  - Estimar menos, fazer mais: +(feitas - estimativa) pontos.
  `;
};

export const isCardPlayable = (card: Card, hand: Card[], leadSuit: Suit | null): boolean => {
    if (!leadSuit) return true; // Pode iniciar com qualquer carta
    const hasLeadSuit = hand.some(c => c.suit === leadSuit);
    if (hasLeadSuit) {
        return card.suit === leadSuit;
    }
    return true; // Pode jogar qualquer carta se não tiver o naipe que iniciou
}

export function calculateScore(bid: number, made: number): number {
    if (bid === made) return 10 + bid;
    if (made < bid) return -(bid - made);
    return made - bid;
}
