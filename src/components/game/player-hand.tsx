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
            (SUIT_STRENGTH[b.suit] - SUIT_STRENGTH[a.suit]) || (RANK_STRENGTH[b.rank] - RANK_STRENGTH[a.rank])
        ), [cards]);

    const numCards = sortedCards.length;

    const handleCardInteraction = (card: Card) => {
        const isClickable = isMyTurn && isCardPlayable(card, me?.hand || [], leadSuit);
        if (isClickable) {
            onCardClick(card);
        }
    };
    
    // Configurações para o layout em leque
    const maxRotation = Math.min(numCards * 4, 45); // Ângulo máximo de rotação para o leque
    const cardWidth = 50; // Largura da carta em pixels
    const yOffsetBase = 10; // Deslocamento vertical base

    return (
        <div className="relative w-full h-[150px] sm:h-[200px] flex justify-center items-end">
             {/* Este container agora é apenas um ponto de referência para o posicionamento absoluto */}
            <div className="relative h-full w-full">
                {sortedCards.map((card, index) => {
                    const isDuringBidding = gameState.status === 'bidding';
                    const isTechnicallyPlayable = isCardPlayable(card, me?.hand || [], leadSuit);
                    const isCardActive = isMyTurn && isTechnicallyPlayable;
                    
                    // Lógica para criar o layout de leque
                    const rotationIncrement = numCards > 1 ? maxRotation / (numCards - 1) : 0;
                    const rotation = -maxRotation / 2 + index * rotationIncrement;
                    
                    const overlap = -15 - Math.max(0, numCards - 8) * 2;
                    const totalWidth = numCards * (cardWidth + overlap);
                    const xOffset = index * (cardWidth + overlap) - totalWidth / 2 + cardWidth / 2;

                    const yOffset = yOffsetBase + Math.abs(rotation) * 0.4;

                    const style = {
                        transform: `translateX(-50%) translateX(${xOffset}px) translateY(${yOffset}px) rotate(${rotation}deg)`,
                        transformOrigin: 'bottom center',
                        zIndex: index,
                        left: '50%', // Centraliza a origem da transformação
                        bottom: 0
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
