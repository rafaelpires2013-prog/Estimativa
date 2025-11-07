'use client';
import { Card, GameState } from '@/lib/types';
import { PlayingCard } from './playing-card';
import { isCardPlayable } from '@/lib/game';
import { useMemo } from 'react';
import { ScrollArea, ScrollBar } from '../ui/scroll-area';

interface PlayerHandProps {
  cards: Card[];
  gameState: GameState;
  onCardDoubleClick: (card: Card) => void;
}

export function PlayerHand({ cards, gameState, onCardDoubleClick }: PlayerHandProps) {
  const me = gameState.players.find(p => p.isMe);
  const isMyTurn = gameState.currentTurnPlayerId === me?.id;
  const leadSuit = gameState.currentTrick.leadSuit;

  const sortedCards = useMemo(() => 
    [...cards].sort((a, b) => 
      isCardPlayable(b, cards, leadSuit) ? 1 : -1
    ), [cards, leadSuit]);


  return (
    <ScrollArea className="w-full whitespace-nowrap">
      <div
        className="relative flex items-center justify-center h-[100px] sm:h-[180px] px-4"
      >
        {sortedCards.map((card, index) => {
          const isPlayableCard = isCardPlayable(card, me?.hand || [], leadSuit);
          return (
            <div
              key={card.id}
              className="inline-block transition-transform duration-300 mx-[-24px] sm:mx-[-24px] hover:z-10"
              onDoubleClick={() => isPlayableCard && onCardDoubleClick(card)}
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
      <ScrollBar orientation="horizontal" />
    </ScrollArea>
  );
}
