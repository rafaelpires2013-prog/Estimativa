
import { type Card, type Suit, type Rank, type Player, type GameState, type TrickCard } from './types';

export const SUITS: Suit[] = ['clubs', 'hearts', 'spades', 'diamonds'];
export const RANKS: Rank[] = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
export const SUIT_STRENGTH: Record<Suit, number> = { 'clubs': 1, 'hearts': 2, 'spades': 3, 'diamonds': 4 };
export const RANK_STRENGTH: Record<Rank, number> = {
  '2': 1, '3': 2, '4': 3, '5': 4, '6': 5, '7': 6, '8': 7, '9': 8, '10': 9, 'J': 10, 'Q': 11, 'K': 12, 'A': 13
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
  playersWithHands.forEach((p: Player) => p.hand.sort((a, b) => SUIT_STRENGTH[a.suit] - SUIT_STRENGTH[b.suit] || RANK_STRENGTH[a.rank] - RANK_STRENGTH[b.rank]));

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
    return -Math.abs(bid - made);
}

export function getTrickWinner(trick: { cards: TrickCard[] }, leadSuit: Suit): string {
    if (!trick.cards || trick.cards.length === 0) {
        throw new Error("Não é possível determinar o vencedor de um turno vazio.");
    }

    let winningTrickCard = trick.cards[0];

    for (let i = 1; i < trick.cards.length; i++) {
        const currentTrickCard = trick.cards[i];
        const winningCard = winningTrickCard.card;
        const currentCard = currentTrickCard.card;

        // Regra 1: Se a carta atual for do naipe principal e a vencedora não, a atual vence.
        if (currentCard.suit === leadSuit && winningCard.suit !== leadSuit) {
            winningTrickCard = currentTrickCard;
            continue;
        }

        // Regra 2: Se ambas são do naipe principal, a de maior valor vence.
        if (currentCard.suit === leadSuit && winningCard.suit === leadSuit) {
            if (RANK_STRENGTH[currentCard.rank] > RANK_STRENGTH[winningCard.rank]) {
                winningTrickCard = currentTrickCard;
            }
            continue;
        }
        
        // Regra 3: Se nenhuma for do naipe principal (corte/trunfo)
        if (currentCard.suit !== leadSuit && winningCard.suit !== leadSuit) {
             // O naipe mais forte vence.
             if (SUIT_STRENGTH[currentCard.suit] > SUIT_STRENGTH[winningCard.suit]) {
                winningTrickCard = currentTrickCard;
            // Se os naipes forem iguais, a carta de maior valor vence.
            } else if (currentCard.suit === winningCard.suit) {
                 if (RANK_STRENGTH[currentCard.rank] > RANK_STRENGTH[winningCard.rank]) {
                    winningTrickCard = currentTrickCard;
                }
            }
            continue;
        }
    }
    return winningTrickCard.playerId;
}

export const getGameRules = (): string => {
  return `
      O Jogo de Estimativa:
      - O jogo usa dois baralhos de 52 cartas.
      - A ordem de força dos naipes é: Ouros (mais forte), Espadas, Copas, Paus (mais fraco).
      - A ordem de força das cartas é: Ás (mais forte), K, Q, J, 10, 9, 8, 7, 6, 5, 4, 3, 2 (mais fraco).

      Jogabilidade:
      1.  O jogo consiste em 12 rodadas. Na rodada 1, uma carta é distribuída para cada jogador, na rodada 2, duas cartas, e assim por diante.
      2.  **Estimativas**: No início de cada rodada, os jogadores estimam quantos turnos eles ganharão.
      3.  **Turnos**:
          - O primeiro jogador de um turno joga uma carta. Este é o "naipe principal".
          - Os outros jogadores devem seguir o naipe, se tiverem uma carta do naipe principal.
          - Se um jogador não tiver uma carta do naipe principal, ele pode jogar qualquer carta (isso é chamado de "corte" ou "trunfo").
      4.  **Vencedor do Turno**:
          - Se todos jogarem o naipe principal, a carta mais alta do naipe principal vence.
          - Se uma ou mais cartas de "corte" (trunfo) forem jogadas, a carta de trunfo do naipe mais forte vence.
          - Se houver duas cartas de "corte" do mesmo naipe, a de maior valor vence.
          - O vencedor do turno começa o próximo turno.
      5.  **Pontuação**:
          - Se um jogador acerta sua estimativa (ganha o número exato de turnos que estimou), ele marca 10 pontos + o número de sua estimativa.
          - Se um jogador erra sua estimativa, ele perde pontos equivalentes à diferença entre a estimativa e o que foi feito.
  `;
};
