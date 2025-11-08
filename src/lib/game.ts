
import { type Card, type Suit, type Rank, type Player, type GameState, type TrickCard } from './types';

export const SUITS: Suit[] = ['clubs', 'hearts', 'spades', 'diamonds'];
export const RANKS: Rank[] = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
export const SUIT_STRENGTH: Record<Suit, number> = { 'clubs': 1, 'hearts': 2, 'spades': 3, 'diamonds': 4 };
export const RANK_STRENGTH: Record<Rank, number> = {
  '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8, '9': 9, '10': 10, 'J': 11, 'Q': 12, 'K': 13, 'A': 14
};

export const createDeck = (): Card[] => {
  const deck: Card[] = [];
  for (let i = 0; i < 2; i++) { // Cria dois baralhos
    for (const suit of SUITS) {
      for (const rank of RANKS) {
        const id = `${suit}-${rank}-${i}`; // ID único para cada carta
        deck.push({ id, suit, rank });
      }
    }
  }
  return deck;
};

export const shuffleDeck = (deck: Card[]): Card[] => {
    const shuffled = [...deck];
    // Algoritmo Fisher-Yates para embaralhar
    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
};

export const dealCards = (players: Player[], round: number, deck: Card[]) => {
  let deckCopy = [...deck];
  const playersWithHands = players.map(p => ({ ...p, hand: [] as Card[] }));

  for (let i = 0; i < round; i++) {
    for (const player of playersWithHands) {
      if (deckCopy.length > 0) {
        const card = deckCopy.pop();
        if (card) {
          player.hand.push(card);
        }
      }
    }
  }

  playersWithHands.forEach(p => p.hand.sort((a, b) => SUIT_STRENGTH[a.suit] - SUIT_STRENGTH[b.suit] || RANK_STRENGTH[a.rank] - RANK_STRENGTH[b.rank]));

  return { players: playersWithHands, remainingDeck: deckCopy };
};


export const isCardPlayable = (card: Card, hand: Card[], leadSuit: Suit | null): boolean => {
    if (!leadSuit) return true; // Qualquer carta pode ser jogada se for a primeira do turno.
    const hasLeadSuit = hand.some(c => c.suit === leadSuit);
    if (hasLeadSuit) {
        return card.suit === leadSuit; // Se tem o naipe, deve jogar uma carta desse naipe.
    }
    return true; // Se não tem o naipe, pode jogar qualquer carta.
}

export function calculateScore(bid: number, made: number): number {
    if (bid === made) {
        return 10 + bid;
    }
    return made - bid;
}

export function getTrickWinner(trickCards: TrickCard[], leadSuit: Suit | null): string {
    if (!trickCards || trickCards.length === 0) {
        throw new Error("Cannot determine winner of an empty trick.");
    }
    
    // The first card played in the trick defines the lead suit if it's not already defined.
    const effectiveLeadSuit = leadSuit || trickCards[0].card.suit;

    let winningTrickCard: TrickCard = trickCards[0];

    for (let i = 1; i < trickCards.length; i++) {
        const currentCard = trickCards[i].card;
        const winningCard = winningTrickCard.card;

        // If the current card matches the lead suit and the winning card doesn't, the current card wins.
        if (currentCard.suit === effectiveLeadSuit && winningCard.suit !== effectiveLeadSuit) {
            winningTrickCard = trickCards[i];
            continue;
        }

        // If both cards are of the lead suit, the one with the higher rank wins.
        if (currentCard.suit === effectiveLeadSuit && winningCard.suit === effectiveLeadSuit) {
            if (RANK_STRENGTH[currentCard.rank] > RANK_STRENGTH[winningCard.rank]) {
                winningTrickCard = trickCards[i];
            }
        }
        
        // If neither card is of the lead suit, this is a trumping scenario. The highest trump card wins.
        // This game doesn't have a pre-defined trump suit, but uses suit strength.
        // However, the rule is you must follow suit. If you can't, you can discard anything, but you can't win.
        // Let's re-evaluate logic. The winner is the highest card of the lead suit.
        // If no one follows suit, the first card played wins, which is already handled by initialization.
    }
    
    // The logic needs to be: The winner is the highest card of the lead suit.
    let highestCardOfLeadSuit: TrickCard | null = null;
    for (const trickCard of trickCards) {
        if (trickCard.card.suit === effectiveLeadSuit) {
            if (!highestCardOfLeadSuit || RANK_STRENGTH[trickCard.card.rank] > RANK_STRENGTH[highestCardOfLeadSuit.card.rank]) {
                highestCardOfLeadSuit = trickCard;
            }
        }
    }
    
    if (highestCardOfLeadSuit) {
        return highestCardOfLeadSuit.playerId;
    }

    // If no card of the lead suit was played, the first player who played wins the trick (as they set the non-trump suit).
    // This case seems wrong based on the rules. The rule is about suit strength if lead suit is not played.
    // Let's go with the suit strength logic from before if no one has the lead suit.

    let highestOverallCard: TrickCard = trickCards[0];
    for (let i = 1; i < trickCards.length; i++) {
        const currentCard = trickCards[i].card;
        const winningCard = highestOverallCard.card;

        if (SUIT_STRENGTH[currentCard.suit] > SUIT_STRENGTH[winningCard.suit]) {
            highestOverallCard = trickCards[i];
        } else if (SUIT_STRENGTH[currentCard.suit] === SUIT_STRENGTH[winningCard.suit]) {
            if (RANK_STRENGTH[currentCard.rank] > RANK_STRENGTH[winningCard.rank]) {
                highestOverallCard = trickCards[i];
            }
        }
    }
    
    return highestOverallCard.playerId;
}


export const getGameRules = (): string => {
  return `
      Regras do Jogo de Estimativa
      - O jogo usa dois baralhos de 52 cartas.
      - A ordem de força dos naipes é: Ouros (mais forte), Espadas, Copas, Paus (mais fraco).
      - A ordem de força das cartas é: Ás (mais forte), K, Q, J, 10, 9, 8, 7, 6, 5, 4, 3, 2 (mais fraco).

      Jogabilidade
      1. O jogo consiste em 12 rodadas. Na rodada 1, uma carta é distribuída para cada jogador; na rodada 2, duas cartas, e assim por diante.
      2. **Estimativas**: No início de cada rodada, os jogadores estimam quantos turnos (vazas) eles ganharão.
      3. **Jogando uma Vaza**: O primeiro jogador joga uma carta. Os outros devem seguir o naipe, se possível. Se não tiverem cartas do naipe, podem jogar qualquer carta.
      4. **Vencedor da Vaza**:
          - O jogador que jogar a carta mais alta do naipe que iniciou a vaza, vence a vaza.
          - Se um jogador não tiver o naipe que iniciou a vaza, ele pode jogar qualquer outra carta (descartar), mas não poderá vencer a vaza.
      5. **Pontuação**:
          - Se um jogador acerta sua estimativa (ganha o número exato de vazas que estimou), ele marca 10 pontos + o número de sua estimativa.
          - Se um jogador erra sua estimativa, sua pontuação é a diferença entre as vazas ganhas e a estimativa (vazas ganhas - estimativa), podendo ser negativo.
  `;
};

    