
'use client';
import { Card, GameState } from '@/lib/types';
import { PlayingCard } from './playing-card';
import { isCardPlayable, SUIT_STRENGTH, RANK_STRENGTH } from '@/lib/game';
import { useMemo, useState } from 'react';
import { cn } from '@/lib/utils';
import { useUser } from '@/firebase/provider';

interface PlayerHandProps {
  cards: Card[];
  gameState: GameState & { user?: { uid: string } };
  onCardClick: (card: Card) => void;
}

export function PlayerHand({ cards, gameState, onCardClick }: PlayerHandProps) {
    const me = useMemo(() => {
    if (!gameState.user || !gameState.players) return null;
    return gameState.players.find(p => p.id === gameState.user!.uid);
  }, [gameState.players, gameState.user]);

  const isMyTurn = gameState.currentTurnPlayerId === me?.id;
  const leadSuit = gameState.currentTrick.leadSuit;

  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);

  const sortedCards = useMemo(() => 
    [...cards].sort((a, b) => 
      (SUIT_STRENGTH[b.suit] - SUIT_STRENGTH[a.suit]) || (RANK_STRENGTH[b.rank] - RANK_STRENGTH[a.rank])
    ), [cards]);
    
  const numCards = sortedCards.length;

  const handleCardInteraction = (card: Card) => {
    const isClickable = isCardPlayable(card, me?.hand || [], leadSuit);

    if (isMyTurn && isClickable) {
      onCardClick(card);
      // After playing, there's no selection
      setSelectedCardId(null); 
    } else if (isClickable) {
      // If it's not my turn but the card is playable, allow selection
      setSelectedCardId(card.id);
    }
  };

  return (
    <div className="relative w-full h-[150px] sm:h-[200px] flex justify-center items-end">
      <div className="relative h-full">
        {sortedCards.map((card, index) => {
          const isDuringBidding = gameState.status === 'bidding';
          const isTechnicallyPlayable = isCardPlayable(card, me?.hand || [], leadSuit);
          const isCardActive = isDuringBidding || (isMyTurn && isTechnicallyPlayable);

          // Dynamic overlapping logic
          const containerWidth = typeof window !== 'undefined' ? window.innerWidth * 0.8 : 800;
          const cardWidth = 64; // Corresponds to sm:w-16
          const maxHandWidth = containerWidth;
          
          let overlap;
          const totalNaturalWidth = numCards * cardWidth;

          if (totalNaturalWidth > maxHandWidth) {
            overlap = (totalNaturalWidth - maxHandWidth) / (numCards - 1);
          } else {
            // If they fit, add a minimum separation
            overlap = -20;
          }

          const cardSpacing = cardWidth - overlap;
          const totalWidth = cardSpacing * (numCards - 1) + cardWidth;
          const startOffset = -totalWidth / 2;
          const xOffset = startOffset + index * cardSpacing;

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
                isCardActive && isMyTurn && "playable",
                card.id === selectedCardId && "selected"
              )}
              onClick={() => handleCardInteraction(card)}
            >
              <PlayingCard 
                card={card}
                isPlayable={isCardActive}
                isDraggingDisabled={!isMyTurn || gameState.status !== 'playing'}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
