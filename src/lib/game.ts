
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

export function getTrickWinner(trickCards: TrickCard[]): string {
  if (!trickCards || trickCards.length === 0) {
    throw new Error("Não é possível determinar o vencedor de uma vaza vazia.");
  }

  // Encontra a carta mais forte na mesa com base na hierarquia de naipes e, em seguida, de ranks.
  const winningCard = trickCards.reduce((winner, current) => {
    const winnerSuitStrength = SUIT_STRENGTH[winner.card.suit];
    const currentSuitStrength = SUIT_STRENGTH[current.card.suit];
    
    // Se os naipes são diferentes, a carta com o naipe mais forte vence.
    if (winnerSuitStrength !== currentSuitStrength) {
        return currentSuitStrength > winnerSuitStrength ? current : winner;
    }
    
    // Se os naipes são iguais, a carta com o rank mais forte vence.
    const winnerRankStrength = RANK_STRENGTH[winner.card.rank];
    const currentRankStrength = RANK_STRENGTH[current.card.rank];
    return currentRankStrength > winnerRankStrength ? current : winner;
  });

  return winningCard.playerId;
}


export const getGameRules = (): string => {
  return `
      Regras do Jogo de Estimativa
      - O jogo é para 3 ou 4 jogadores.
      - O jogo usa dois baralhos de 52 cartas.
      - A ordem de força dos naipes é: Ouros (mais forte), Espadas, Copas, Paus (mais fraco).
      - A ordem de força das cartas é: Ás (mais forte), K, Q, J, 10, 9, 8, 7, 6, 5, 4, 3, 2 (mais fraco).
      
      Observação: Na força das cartas, primeiro conta o naipe e depois o valor. Assim, por exemplo, 2 de Ouro é mais forte que Ás de Espadas.

      **Jogabilidade**
      1. O jogo consiste em 12 rodadas. Na rodada 1, uma carta é distribuída para cada jogador; na rodada 2, duas cartas, e assim por diante.
      2. **Estimativas**: No início de cada rodada, os jogadores estimam quantos turnos (vazas) eles ganharão.
      3. **Jogando uma Vaza**: O primeiro jogador joga uma carta. Os outros devem seguir o naipe, se possível. Se não tiverem cartas do naipe, podem jogar qualquer carta.
      4. **Vencedor da Vaza**:
          - A carta mais forte jogada na mesa vence a vaza, seguindo a hierarquia de naipes e ranks.
          - Exemplo: Se o naipe mais forte na mesa for Espadas, a carta de Espadas de maior rank vence. Se um 7 de Ouros for jogado e as outras cartas forem de naipes inferiores (Espadas, Copas, Paus), o 7 de Ouros vence.
      5. **Pontuação**:
          - Se um jogador acerta sua estimativa (ganha o número exato de vazas que estimou), ele marca 10 pontos + o número de sua estimativa.
          - Se um jogador erra sua estimativa, sua pontuação é a diferença entre as vazas ganhas e a estimativa (vazas ganhas - estimativa), podendo ser negativo.

      **Tempo de Estimativa e Apostas Automáticas**
      - **Rodadas 1-4**: 10 segundos para estimar.
        - Se não estimar nas rodadas 1-2, a aposta será 0.
        - Se não estimar nas rodadas 3-4, a aposta será 1.
      - **Rodadas 5-8**: 15 segundos para estimar.
        - Se não estimar nas rodadas 5-6, a aposta será 2.
        - Se não estimar nas rodadas 7-8, a aposta será 3.
      - **Rodadas 9-12**: 20 segundos para estimar.
        - Se não estimar, a aposta será 4.
  `;
};
