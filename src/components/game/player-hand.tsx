
'use client';
import { Card, GameState } from '@/lib/types';
import { PlayingCard } from './playing-card';
import { isCardPlayable, SUIT_STRENGTH, RANK_STRENGTH } from '@/lib/game';
import { useMemo, useState } from 'react';
import { cn } from '@/lib/utils';
import { useUser } from '@/firebase';

interface PlayerHandProps {
  cards: Card[];
  gameState: GameState;
  onCardClick: (card: Card) => void;
}

export function PlayerHand({ cards, gameState, onCardClick }: PlayerHandProps) {
  const { user } = useUser();
  const me = gameState.players.find(p => p.id === user?.uid);
  const isMyTurn = gameState.currentTurnPlayerId === me?.id;
  const leadSuit = gameState.currentTrick.leadSuit;
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);

  const sortedCards = useMemo(() => 
    [...cards].sort((a, b) => 
      // Invertido para mostrar do mais forte para o mais fraco
      (SUIT_STRENGTH[b.suit] - SUIT_STRENGTH[a.suit]) || (RANK_STRENGTH[b.rank] - RANK_STRENGTH[a.rank])
    ), [cards]);
    
  const numCards = sortedCards.length;

  const handleCardInteraction = (card: Card) => {
    // A carta só é jogada se for a vez do jogador e a carta for jogável.
    if (isMyTurn && isCardPlayable(card, me?.hand || [], leadSuit)) {
      setSelectedCardId(card.id); // Seleciona visualmente a carta
      onCardClick(card); // Executa a lógica de jogar a carta
    }
  };

  return (
    <div className="relative w-full h-[150px] sm:h-[200px] flex justify-center items-end">
      <div className="relative h-full">
        {sortedCards.map((card, index) => {
          const isPlayableCard = isCardPlayable(card, me?.hand || [], leadSuit);
          
          // Overlapping logic:
          const cardWidth = 50; // Approximate card width in pixels for calculation
          const overlap = numCards > 8 ? - (cardWidth * 0.6) : - (cardWidth * 0.4);
          const totalWidth = numCards * cardWidth + (numCards - 1) * overlap;
          const startOffset = -totalWidth / 2;
          const xOffset = startOffset + index * (cardWidth + overlap) + cardWidth/2;

          const style = {
            transform: `translateX(${xOffset}px)`,
            zIndex: index,
          };

          return (
            <div
              key={card.id}
              style={style}
              className={cn(
                "card-container",
                isMyTurn && isPlayableCard && "playable",
                card.id === selectedCardId && "selected"
              )}
              onClick={() => handleCardInteraction(card)}
            >
              <PlayingCard 
                card={card}
                isPlayable={isMyTurn && isPlayableCard}
                isDraggingDisabled={!isMyTurn || gameState.status !== 'playing'}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
