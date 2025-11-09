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
  
  const shouldShrinkCards = gameState.round >= 9;

  return (
    <ScrollArea className="w-full whitespace-nowrap">
      <div
        className="relative flex justify-center items-end h-[82px] sm:h-[106px]"
      >
        <div className="flex items-end px-24">
          {sortedCards.map((card, index) => {
            const isPlayableCard = isCardPlayable(card, me?.hand || [], leadSuit);
            return (
              <div
                key={card.id}
                className={cn(
                  "inline-block transition-transform duration-300 hover:z-10",
                  shouldShrinkCards ? "mx-[-24px] sm:mx-[-20px]" : "mx-[-18px] sm:mx-[-16px]",
                )}
                onClick={() => isPlayableCard && onCardClick(card)}
              >
                <PlayingCard 
                  card={card}
                  isPlayable={isPlayableCard}
                  isSelected={card.id === selectedCardId}
                  isDraggingDisabled={!isMyTurn || gameState.status !== 'playing'}
                  className={shouldShrinkCards ? 'scale-80' : ''}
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
