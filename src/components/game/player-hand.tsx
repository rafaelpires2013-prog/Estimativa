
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
  
  return (
    <ScrollArea className="w-full whitespace-nowrap">
      <div
        className="relative flex items-end justify-center h-[82px] sm:h-[106px] w-full"
      >
        <div className="flex items-end px-4">
          {sortedCards.map((card, index) => {
            const isPlayableCard = isCardPlayable(card, me?.hand || [], leadSuit);
            return (
              <div
                key={card.id}
                className={cn(
                  "transition-transform duration-300 hover:z-10 border border-red-500",
                  "mx-[-24px] px-2"
                )}
                onClick={() => isPlayableCard && onCardClick(card)}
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
      </div>
      <ScrollBar orientation="horizontal" />
    </ScrollArea>
  );
}
