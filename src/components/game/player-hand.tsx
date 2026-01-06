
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
  
  // Constantes de layout
  const cardWidth = 64; // w-16
  const cardPeek = 16; // Quanto de uma carta sobreposta fica visível

  return (
    <div className="relative w-full h-[150px] sm:h-[200px] flex justify-center items-end">
      <div 
        className="relative h-full flex justify-center"
        style={{ width: `${(numCards - 1) * (cardWidth - cardPeek) + cardWidth}px`, maxWidth: '95vw' }}
      >
        {sortedCards.map((card, index) => {
          const isPlayableCard = isCardPlayable(card, me?.hand || [], leadSuit);
          
          const maxHandWidth = typeof window !== 'undefined' ? window.innerWidth * 0.95 : 1000;
          const totalCardsWidth = numCards * cardWidth;
          const overlap = totalCardsWidth > maxHandWidth 
            ? (totalCardsWidth - maxHandWidth) / (numCards - 1)
            : -10; // Negative overlap for spacing

          const xOffset = index * (cardWidth - overlap);

          const style = {
            position: 'absolute',
            left: `${xOffset}px`,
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
