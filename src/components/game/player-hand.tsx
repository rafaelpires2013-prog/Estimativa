
'use client';
import { Card, GameState } from '@/lib/types';
import { PlayingCard } from './playing-card';
import { isCardPlayable, SUIT_STRENGTH, RANK_STRENGTH } from '@/lib/game';
import { useMemo } from 'react';
import { cn } from '@/lib/utils';

interface PlayerHandProps {
  cards: Card[];
  gameState: GameState;
  onCardClick: (card: Card) => void;
}

export function PlayerHand({ cards, gameState, onCardClick }: PlayerHandProps) {
  const me = gameState.players.find(p => p.isMe);
  const isMyTurn = gameState.currentTurnPlayerId === me?.id;
  const leadSuit = gameState.currentTrick.leadSuit;

  const sortedCards = useMemo(() => 
    [...cards].sort((a, b) => 
      (SUIT_STRENGTH[b.suit] - SUIT_STRENGTH[a.suit]) || (RANK_STRENGTH[b.rank] - RANK_STRENGTH[a.rank])
    ), [cards]);
    
  const numCards = sortedCards.length;

  return (
    <div className="relative w-full h-[150px] sm:h-[200px] flex justify-center items-end">
      <div className="relative h-full w-[95vw] max-w-4xl">
        {sortedCards.map((card, index) => {
          const isPlayableCard = isCardPlayable(card, me?.hand || [], leadSuit);
          
          const cardWidth = 64; // Corresponds to w-16 in PlayingCard for sm screens
          const maxHandWidth = 0.8 * window.innerWidth;
          
          let overlap = 35;
          if (numCards > 1) {
              const requiredWidth = numCards * cardWidth - (numCards - 1) * overlap;
              if (requiredWidth > maxHandWidth) {
                  overlap = (numCards * cardWidth - maxHandWidth) / (numCards - 1);
              }
          }

          const totalWidth = numCards * cardWidth - (numCards - 1) * overlap;
          const xOffset = (index * (cardWidth - overlap)) - (totalWidth / 2) + (cardWidth / 2);
          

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
                isPlayableCard && isMyTurn && "playable"
              )}
              onClick={() => isPlayableCard && onCardClick(card)}
            >
              <PlayingCard 
                card={card}
                isPlayable={isPlayableCard}
                isDraggingDisabled={!isMyTurn || gameState.status !== 'playing'}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
