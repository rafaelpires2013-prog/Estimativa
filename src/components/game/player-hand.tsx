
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
    <ScrollArea className="w-full whitespace-nowrap z-50">
      <div
        className="relative grid h-[82px] sm:h-[106px] w-full px-8"
        style={{ gridTemplateColumns: `repeat(${sortedCards.length}, 32px)` }}
      >
        {sortedCards.map((card, index) => {
          const isPlayableCard = isCardPlayable(card, me?.hand || [], leadSuit);
          return (
            <div
              key={card.id}
              onClick={() => isPlayableCard && onCardClick(card)}
              className="relative cursor-pointer"
              style={{ gridColumn: `${index + 1} / span 2` }}
            >
              <PlayingCard 
                card={card}
                isPlayable={isPlayableCard}
                isSelected={card.id === selectedCardId}
                isDraggingDisabled={!isMyTurn || gameState.status !== 'playing'}
                className="absolute inset-0"
              />
            </div>
          );
        })}
      </div>
      <ScrollBar orientation="horizontal" />
    </ScrollArea>
  );
}
