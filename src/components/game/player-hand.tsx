
'use client';
import { Card, GameState } from '@/lib/types';
import { DraggableCard } from './draggable-card';
import { isCardPlayable, SUIT_STRENGTH, RANK_STRENGTH } from '@/lib/game';
import { useMemo } from 'react';
import { cn } from '@/lib/utils';
import type { User } from 'firebase/auth';

interface PlayerHandProps {
  cards: Card[];
  gameState: GameState;
  onPlayCard: (card: Card) => void;
  activeId: string | null;
  currentUser: User | { uid: string } | null;
}

export function PlayerHand({ cards, gameState, onPlayCard, activeId, currentUser }: PlayerHandProps) {
    const me = useMemo(() => {
        if (!currentUser || !gameState.players) return null;
        return gameState.players.find(p => p.id === currentUser.uid);
    }, [gameState.players, currentUser]);

    const isMyTurn = gameState.currentTurnPlayerId === me?.id;
    const leadSuit = gameState.currentTrick.leadSuit;

    const sortedCards = useMemo(() =>
        [...cards].sort((a, b) =>
            (SUIT_STRENGTH[b.suit] - SUIT_STRENGTH[a.suit]) || (RANK_STRENGTH[b.rank] - RANK_STRENGTH[a.rank])
        ), [cards]);
        
    const trickCardIds = useMemo(() => new Set(gameState.currentTrick.cards.map(tc => tc.card.id)), [gameState.currentTrick.cards]);
    const displayCards = useMemo(() => sortedCards.filter(card => !trickCardIds.has(card.id)), [sortedCards, trickCardIds]);

    const numCards = displayCards.length;

    const handleCardInteraction = (card: Card) => {
        const isClickable = isMyTurn && isCardPlayable(card, me?.hand || [], leadSuit);
        if (isClickable) {
            onPlayCard(card);
        }
    };
    
    // Configurações para o layout em leque
    const maxRotation = Math.min(numCards * 3.5, 40); 
    const cardWidth = 50; 
    const overlap = 25 + Math.max(0, numCards - 8) * 1.5;
    const handWidth = numCards * (cardWidth - overlap) + overlap;
    
    // Offset para centralizar a mão
    const xOffsetBase = -handWidth / 2;

    return (
        <div className="relative w-full h-full flex justify-center items-end">
            <div className="relative" style={{ width: `${handWidth}px`, height: '100%'}}>
                {displayCards.map((card, index) => {
                    const isDuringBidding = gameState.status === 'bidding';
                    const isTechnicallyPlayable = isCardPlayable(card, me?.hand || [], leadSuit);
                    const isCardActive = !isDuringBidding && isMyTurn && isTechnicallyPlayable;
                    
                    const rotationIncrement = numCards > 1 ? maxRotation / (numCards - 1) : 0;
                    const rotation = -maxRotation / 2 + index * rotationIncrement;
                    
                    const xOffset = xOffsetBase + index * (cardWidth - overlap);
                    const yOffset = Math.sin(Math.abs(rotation) * (Math.PI / 180)) * 50;


                    const style = {
                        transform: `translateX(${xOffset}px) translateY(-${yOffset}px) rotate(${rotation}deg)`,
                        transformOrigin: 'bottom center',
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
                            <DraggableCard
                                card={card}
                                isPlayable={isCardActive}
                                isShaded={isDuringBidding ? false : (isMyTurn && !isTechnicallyPlayable)}
                                isDraggingDisabled={!isCardActive}
                                isActive={activeId === `card-${card.id}`}
                            />
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
