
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

  playersWithHands.forEach(p => p.hand.sort((a, b) => SUIT_STRENGTH[b.suit] - SUIT_STRENGTH[a.suit] || RANK_STRENGTH[b.rank] - RANK_STRENGTH[a.rank]));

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

export function getTrickWinner(trickCards: TrickCard[], leadSuit: Suit): string {
    if (!trickCards || trickCards.length === 0) {
        throw new Error("Cannot determine winner of an empty trick.");
    }

    // 1. Separate cards by lead suit and other suits
    const leadSuitCards = trickCards.filter(tc => tc.card.suit === leadSuit);
    const otherCards = trickCards.filter(tc => tc.card.suit !== leadSuit);

    let winningTrickCard: TrickCard;

    if (leadSuitCards.length > 0) {
        // 2. If there are cards of the lead suit, the winner is among them.
        winningTrickCard = leadSuitCards[0];
        for (let i = 1; i < leadSuitCards.length; i++) {
            const current = leadSuitCards[i];
            const winnerRank = RANK_STRENGTH[winningTrickCard.card.rank];
            const currentRank = RANK_STRENGTH[current.card.rank];

            if (currentRank > winnerRank) {
                winningTrickCard = current;
            }
        }
    } else {
        // 3. If no one followed the lead suit, the winner is determined by the strongest off-suit card.
        winningTrickCard = otherCards[0];
        for (let i = 1; i < otherCards.length; i++) {
            const current = otherCards[i];
            const winnerSuit = SUIT_STRENGTH[winningTrickCard.card.suit];
            const currentSuit = SUIT_STRENGTH[current.card.suit];
            const winnerRank = RANK_STRENGTH[winningTrickCard.card.rank];
            const currentRank = RANK_STRENGTH[current.card.rank];

            if (currentSuit > winnerSuit) {
                winningTrickCard = current;
            } else if (currentSuit === winnerSuit && currentRank > winnerRank) {
                winningTrickCard = current;
            }
        }
    }

    return winningTrickCard.playerId;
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
          - Se uma ou mais cartas do naipe principal forem jogadas, a mais alta delas ganha.
          - Se nenhuma carta do naipe principal for jogada, a carta do naipe mais forte ganha (Ouros > Espadas > Copas > Paus).
          - Em caso de empate no naipe e no valor, a carta jogada primeiro vence.
      5. **Pontuação**:
          - Se um jogador acerta sua estimativa (ganha o número exato de vazas que estimou), ele marca 10 pontos + o número de sua estimativa.
          - Se um jogador erra sua estimativa, sua pontuação é a diferença entre as vazas ganhas e a estimativa (vazas ganhas - estimativa), podendo ser negativo.
  `;
};

