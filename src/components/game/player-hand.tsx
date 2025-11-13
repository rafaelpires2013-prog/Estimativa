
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
  selectedCardId?: string | null;
}

const calculateFanParameters = (numCards: number) => {
    if (numCards <= 5) {
        return { maxAngle: 30, horizontalSpacing: 20, arcHeight: 5 };
    }
    if (numCards <= 8) {
        return { maxAngle: 50, horizontalSpacing: 15, arcHeight: 10 };
    }
    if (numCards <= 10) {
        return { maxAngle: 60, horizontalSpacing: 12, arcHeight: 12 };
    }
    // 11+ cards
    return { maxAngle: 70, horizontalSpacing: 10, arcHeight: 15 };
};


export function PlayerHand({ cards, gameState, onCardClick, selectedCardId }: PlayerHandProps) {
  const me = gameState.players.find(p => p.isMe);
  const isMyTurn = gameState.currentTurnPlayerId === me?.id;
  const leadSuit = gameState.currentTrick.leadSuit;

  const sortedCards = useMemo(() => 
    [...cards].sort((a, b) => 
      (SUIT_STRENGTH[a.suit] - SUIT_STRENGTH[b.suit]) || (RANK_STRENGTH[a.rank] - RANK_STRENGTH[b.rank])
    ), [cards]);
    
  const numCards = sortedCards.length;
  const { maxAngle, horizontalSpacing, arcHeight } = calculateFanParameters(numCards);

  return (
    <div className="relative w-full h-[150px] sm:h-[200px]">
        <div className="relative w-full h-full flex justify-center items-end">
            {sortedCards.map((card, index) => {
                const isPlayableCard = isCardPlayable(card, me?.hand || [], leadSuit);

                const position = index - (numCards - 1) / 2; // e.g., -5, -4, ..., 0, ..., 4, 5 for 11 cards
                const angle = (numCards > 1) ? (position / ((numCards - 1) / 2)) * (maxAngle / 2) : 0;
                const horizontalOffset = position * horizontalSpacing;
                const verticalOffset = Math.abs(position) * -arcHeight;

                const style = {
                    transform: `translateX(${horizontalOffset}px) translateY(${verticalOffset}px) rotate(${angle}deg)`,
                    zIndex: numCards - Math.abs(position),
                };

                return (
                    <div
                        key={card.id}
                        style={style}
                        className={cn(
                          "card-fan-item",
                           isPlayableCard && "playable",
                           card.id === selectedCardId && "selected"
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
