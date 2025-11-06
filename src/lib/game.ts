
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
  // Cria uma cópia profunda dos jogadores para evitar mutação do estado original
  const playersWithHands = JSON.parse(JSON.stringify(players)).map((p: Player) => ({ ...p, hand: [] as Card[] }));

  for (let i = 0; i < round; i++) {
    for (const player of playersWithHands) {
      if (deckCopy.length > 0) {
        // Pega a carta do topo do baralho para garantir uma distribuição sequencial do baralho embaralhado
        const card = deckCopy.pop();
        if (card) {
          player.hand.push(card);
        }
      }
    }
  }

  // Organiza a mão de cada jogador por força do naipe e depois pelo valor da carta
  playersWithHands.forEach((p: Player) => p.hand.sort((a, b) => SUIT_STRENGTH[b.suit] - SUIT_STRENGTH[a.suit] || RANK_STRENGTH[b.rank] - RANK_STRENGTH[a.rank]));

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

export function getTrickWinner(trick: { cards: TrickCard[] }): string {
    if (!trick.cards || trick.cards.length === 0) {
        throw new Error("Não é possível determinar o vencedor de um turno vazio.");
    }
    
    // A primeira carta jogada é a vencedora inicial.
    let winningTrickCard = trick.cards[0];

    // Itera sobre as cartas restantes na vaza, começando da segunda.
    for (let i = 1; i < trick.cards.length; i++) {
        const currentTrickCard = trick.cards[i];
        
        const winningCard = winningTrickCard.card;
        const currentCard = currentTrickCard.card;

        const winningSuitStrength = SUIT_STRENGTH[winningCard.suit];
        const currentSuitStrength = SUIT_STRENGTH[currentCard.suit];
        
        const winningRankStrength = RANK_STRENGTH[winningCard.rank];
        const currentRankStrength = RANK_STRENGTH[currentCard.rank];

        // Regra 1: A carta com o naipe mais forte vence.
        if (currentSuitStrength > winningSuitStrength) {
            winningTrickCard = currentTrickCard;
        } 
        // Se os naipes são iguais, a carta com o valor mais alto vence.
        else if (currentSuitStrength === winningSuitStrength && currentRankStrength > winningRankStrength) {
            winningTrickCard = currentTrickCard;
        }
        // Se houver um empate (mesma carta), a primeira jogada vence (a lógica já lida com isso
        // por não substituir a `winningTrickCard` se a carta atual não for estritamente mais forte).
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
          - A vaza é ganha pela carta mais forte jogada, seguindo a hierarquia de naipes e valores.
          - Em caso de empate com cartas idênticas, o jogador que jogou a carta primeiro vence a vaza.
      5. **Pontuação**:
          - Se um jogador acerta sua estimativa (ganha o número exato de vazas que estimou), ele marca 10 pontos + o número de sua estimativa.
          - Se um jogador erra sua estimativa, sua pontuação é a diferença entre as vazas ganhas e a estimativa (vazas ganhas - estimativa), podendo ser negativo.
  `;
};




