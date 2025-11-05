'use client';
import { Card, GameState } from '@/lib/types';
import { PlayingCard } from './playing-card';
import { isCardPlayable } from '@/lib/game';
import { useMemo } from 'react';

interface PlayerHandProps {
  cards: Card[];
  gameState: GameState;
}

export function PlayerHand({ cards, gameState }: PlayerHandProps) {
  const me = gameState.players.find(p => p.isMe);
  const isMyTurn = gameState.currentTurnPlayerId === me?.id;
  const leadSuit = gameState.currentTrick.leadSuit;

  const handStyle = useMemo(() => {
    const totalCards = cards.length;
    if (totalCards === 0) return { transform: 'translateX(0px)' };

    const cardWidth = 96; // Corresponde a w-24
    const overlap = 48; // Sobreposição de 48px
    
    // Largura total da mão
    const handWidth = totalCards * cardWidth - (totalCards - 1) * overlap;
    
    // Centraliza a mão
    const translateX = -handWidth / 2;

    return { handWidth, cardWidth, overlap, translateX };
  }, [cards.length]);


  return (
    <div
      className="relative transition-all duration-300"
      style={{
        height: '144px', // h-36
        width: `${handStyle.handWidth}px`,
        transform: `translateX(${handStyle.translateX}px)`
      }}
    >
      {cards.map((card, index) => {
        return (
          <div
            key={card.id}
            className="absolute transition-transform duration-300"
            style={{
              left: `${index * (handStyle.cardWidth - handStyle.overlap)}px`,
            }}
          >
            <PlayingCard 
              card={card}
              isPlayable={isCardPlayable(card, me?.hand || [], leadSuit)}
              isDraggingDisabled={!isMyTurn || gameState.status !== 'playing'}
            />
          </div>
        );
      })}
    </div>
  );
}
