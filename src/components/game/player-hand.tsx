
'use client';
import { Card, GameState } from '@/lib/types';
import { PlayingCard } from './playing-card';
import { isCardPlayable, SUIT_STRENGTH, RANK_STRENGTH } from '@/lib/game';
import { useMemo } from 'react';
import { ScrollArea, ScrollBar } from '../ui/scroll-area';
import { cn } from '@/lib/utils';

interface PlayerHandProps {
  cards: Card[];
  gameState: GameState;
  onCardClick: (card: Card) => void;
  selectedCardId?: string | null;
}

export function PlayerHand({ cards, gameState, onCardClick, selectedCardId }: PlayerHandProps) {
  const me = gameState.players.find(p => p.isMe);
  const isMyTurn = gameState.currentTurnPlayerId === me?.id;
  const leadSuit = gameState.currentTrick.leadSuit;

  const sortedCards = useMemo(() => 
    [...cards].sort((a, b) => 
      (SUIT_STRENGTH[b.suit] - SUIT_STRENGTH[a.suit]) || (RANK_STRENGTH[b.rank] - RANK_STRENGTH[a.rank])
    ), [cards]);
  
  const cardWidth = '48px'; // approx w-12
  const overlap = '2.5rem'; // approx ml-10

  return (
    <ScrollArea className="w-full whitespace-nowrap z-50">
      <div 
        className="relative h-[82px] sm:h-[106px] px-4"
        style={{ width: `calc(${sortedCards.length} * (${cardWidth} - ${overlap}) + ${overlap} + 2 * 1rem)` }}
      >
        {sortedCards.map((card, index) => {
          const isPlayableCard = isCardPlayable(card, me?.hand || [], leadSuit);
          return (
            <div
              key={card.id}
              onClick={() => isPlayableCard && onCardClick(card)}
              className={cn(
                "absolute top-0 cursor-pointer transition-transform duration-200 ease-out h-full flex items-end",
              )}
              style={{ left: `calc(${index} * (${cardWidth} - ${overlap}) + 1rem)` }}
            >
              <PlayingCard 
                card={card}
                isPlayable={isPlayableCard}
                isSelected={card.id === selectedCardId}
                isDraggingDisabled={!isMyTurn || gameState.status !== 'playing'}
              />
            </div>
          );
        })}
      </div>
      <ScrollBar orientation="horizontal" />
    </ScrollArea>
  );
}
