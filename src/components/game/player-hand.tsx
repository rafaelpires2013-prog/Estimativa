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
        className="relative flex items-end h-[82px] sm:h-[106px] justify-center"
      >
        <div className="flex items-end px-4">
          {sortedCards.map((card, index) => {
            const isPlayableCard = isCardPlayable(card, me?.hand || [], leadSuit);
            return (
              <div
                key={card.id}
                className={cn(
                  "inline-block transition-transform duration-300 hover:z-10 px-2", // Added px-2 to create a hitbox
                  "mx-[-24px] sm:mx-[-22px]", // Adjusted margin to compensate for padding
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
