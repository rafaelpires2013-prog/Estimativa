'use client';
import { Card, GameState } from '@/lib/types';
import { PlayingCard } from './playing-card';
import { isCardPlayable } from '@/lib/game';
import { useMemo } from 'react';
import { ScrollArea, ScrollBar } from '../ui/scroll-area';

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

  // A ordenação aqui foi removida. As cartas agora mantêm sua ordem natural.
  const sortedCards = useMemo(() => 
    [...cards].sort((a, b) => 
      (SUIT_STRENGTH[a.suit] - SUIT_STRENGTH[b.suit]) || (RANK_STRENGTH[a.rank] - RANK_STRENGTH[b.rank])
    ), [cards]);

  return (
    <ScrollArea className="w-full whitespace-nowrap">
      <div
        className="relative flex items-center justify-center h-[72px] sm:h-[96px] px-8"
      >
        {sortedCards.map((card, index) => {
          const isPlayableCard = isCardPlayable(card, me?.hand || [], leadSuit);
          return (
            <div
              key={card.id}
              className="inline-block transition-transform duration-300 mx-[-10px] hover:z-10"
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
      <ScrollBar orientation="horizontal" />
    </ScrollArea>
  );
}
