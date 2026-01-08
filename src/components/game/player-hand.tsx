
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

  const sortedCards = useMemo(() => 
    [...cards].sort((a, b) => 
      (SUIT_STRENGTH[b.suit] - SUIT_STRENGTH[a.suit]) || (RANK_STRENGTH[b.rank] - RANK_STRENGTH[a.rank])
    ), [cards]);
    
  const numCards = sortedCards.length;

  const handleCardInteraction = (card: Card) => {
    // A carta só é jogável se for a vez do jogador
    const isClickable = isCardPlayable(card, me?.hand || [], leadSuit);
    if (isMyTurn && isClickable) {
      onCardClick(card);
    }
  };

  return (
    <div className="relative w-full h-[150px] sm:h-[200px] flex justify-center items-end">
      <div className="relative h-full">
        {sortedCards.map((card, index) => {
          const isDuringBidding = gameState.status === 'bidding';
          // A carta é tecnicamente jogável se seguir as regras do jogo.
          const isTechnicallyPlayable = isCardPlayable(card, me?.hand || [], leadSuit);
          // A carta está visualmente "ativa" (sem sombra) se estivermos na fase de estimativa, OU se for a vez do jogador e a carta for jogável.
          const isCardActive = isDuringBidding || (isMyTurn && isTechnicallyPlayable);

          // Lógica de posicionamento para garantir que a mão caiba na tela
          const containerWidth = typeof window !== 'undefined' ? window.innerWidth * 0.8 : 1000;
          const cardWidth = 64; // sm:w-16
          let overlap = (numCards * cardWidth - containerWidth) / (numCards - 1);
          if (overlap < -cardWidth * 0.8) overlap = -cardWidth * 0.8;
          if (overlap > -20) overlap = -20;
          
          const totalWidth = numCards * cardWidth - (numCards - 1) * overlap;
          const startOffset = -totalWidth / 2;
          const xOffset = startOffset + index * (cardWidth - overlap) + cardWidth/2;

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
                isCardActive && isMyTurn && "playable", // Efeito de hover só se a carta for ativa E for a vez do jogador
              )}
              onClick={() => handleCardInteraction(card)}
            >
              <PlayingCard 
                card={card}
                // A carta é considerada "jogável" para o componente filho (para remover opacidade) se estiver ativa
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

