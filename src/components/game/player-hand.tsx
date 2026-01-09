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
            // Ordenação decrescente: maior naipe e maior valor primeiro (esquerda)
            (SUIT_STRENGTH[b.suit] - SUIT_STRENGTH[a.suit]) || (RANK_STRENGTH[b.rank] - RANK_STRENGTH[a.rank])
        ), [cards]);

    const numCards = sortedCards.length;

    const handleCardInteraction = (card: Card) => {
        const isClickable = isMyTurn && isCardPlayable(card, me?.hand || [], leadSuit);
        if (isClickable) {
            onCardClick(card);
        }
    };
    
    // Cálculos para o efeito de leque
    const maxRotation = Math.min(numCards * 4, 45); 
    const cardWidth = 50; 
    const yOffsetBase = 10; 
    const cardSpacing = -15 - Math.max(0, numCards - 8) * 2; // Sobreposição aumenta com mais cartas

    return (
        <div className="relative w-full h-[150px] sm:h-[200px] flex justify-center items-end">
            {/* O container agora se ajusta dinamicamente ao tamanho do leque de cartas */}
            <div className="relative h-full" style={{ width: `${Math.max(0, numCards -1) * (cardWidth + cardSpacing) + cardWidth}px`}}>
                {sortedCards.map((card, index) => {
                    const isDuringBidding = gameState.status === 'bidding';
                    // A carta é jogável se não estiver na fase de aposta, for o turno do jogador e a jogada for válida.
                    const isTechnicallyPlayable = isCardPlayable(card, me?.hand || [], leadSuit);
                    const isCardActive = !isDuringBidding && isMyTurn && isTechnicallyPlayable;
                    
                    // Lógica para o efeito de leque
                    const rotationIncrement = numCards > 1 ? maxRotation / (numCards - 1) : 0;
                    const rotation = -maxRotation / 2 + index * rotationIncrement;
                    
                    const xOffset = index * (cardWidth + cardSpacing);
                    const yOffset = yOffsetBase + Math.abs(rotation) * 0.4;

                    const style = {
                        // Posiciona cada carta
                        transform: `translateY(${yOffset}px) rotate(${rotation}deg)`,
                        transformOrigin: 'bottom center',
                        // Garante a ordem de empilhamento correta
                        zIndex: index, 
                        // Posicionamento absoluto dentro do container dinâmico
                        position: 'absolute',
                        left: `${xOffset}px`,
                        bottom: 0,
                    };

                    return (
                        <div
                            // CORREÇÃO: Usar a ID única e estável da carta como chave (key).
                            // Isso evita que o React confunda os elementos ao reordenar a mão,
                            // resolvendo o bug da "carta escondida".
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
                                // CORREÇÃO: O sombreamento só ocorre se NÃO for o turno do jogador E a carta não for jogável.
                                // Durante a aposta, as cartas nunca são sombreadas.
                                isShaded={isDuringBidding ? false : (isMyTurn && !isTechnicallyPlayable)}
                                isDraggingDisabled={!isCardActive}
                            />
                        </div>
                    );
                })}
            </div>
        </div>
    );
}