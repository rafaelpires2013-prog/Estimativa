'use client';
import { Card, GameState } from '@/lib/types';
import { PlayingCard } from './playing-card';
import { isCardPlayable, SUIT_STRENGTH, RANK_STRENGTH } from '@/lib/game';
import { useMemo } from 'react';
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

    const sortedCards = useMemo(() =>
        [...cards].sort((a, b) =>
            (SUIT_STRENGTH[a.suit] - SUIT_STRENGTH[b.suit]) || (RANK_STRENGTH[a.rank] - RANK_STRENGTH[b.rank])
        ), [cards]);

    const numCards = sortedCards.length;
    
    const handleCardInteraction = (card: Card) => {
        const isClickable = isMyTurn && isCardPlayable(card, me?.hand || [], leadSuit);
        if (isClickable) {
            onCardClick(card);
        }
    };

    // Define base dimensions and overlap
    const cardWidth = 50; // Approximate card width in pixels
    const overlap = numCards > 8 ? - (cardWidth * 0.6) : - (cardWidth * 0.4);
    
    // Calculate the total width required for all cards
    const totalHandWidth = numCards > 0 ? (cardWidth * numCards) + (overlap * (numCards - 1)) : 0;


    return (
        <div className="relative w-full h-[150px] sm:h-[200px] flex justify-center items-end">
            <div 
              className="relative h-full"
              style={{ width: `${totalHandWidth}px` }} // Dynamically set container width
            >
                {sortedCards.map((card, index) => {
                    const isDuringBidding = gameState.status === 'bidding';
                    const isTechnicallyPlayable = isCardPlayable(card, me?.hand || [], leadSuit);
                    const isCardActive = isMyTurn && isTechnicallyPlayable;

                    // Simplified positioning relative to the now-sized container
                    const xOffset = index * (cardWidth + overlap);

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
                                isCardActive && "playable"
                            )}
                            onClick={() => handleCardInteraction(card)}
                        >
                            <PlayingCard
                                card={card}
                                isPlayable={isCardActive}
                                isDraggingDisabled={!isMyTurn || gameState.status !== 'playing'}
                                className={cn(isDuringBidding && 'opacity-100')}
                            />
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
