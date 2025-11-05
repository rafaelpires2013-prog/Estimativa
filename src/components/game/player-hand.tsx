'use client';
import { Card, GameState } from '@/lib/types';
import { PlayingCard } from './playing-card';
import { isCardPlayable } from '@/lib/game';
import { useMemo } from 'react';

interface PlayerHandProps {
  cards: Card[];
  gameState: GameState;
}

const MAX_HAND_WIDTH_PERCENTAGE = 0.7; // Usa no máximo 70% da largura da tela
const CARD_WIDTH_PX = 96; // w-24

export function PlayerHand({ cards, gameState }: PlayerHandProps) {
  const me = gameState.players.find(p => p.isMe);
  const isMyTurn = gameState.currentTurnPlayerId === me?.id;
  const leadSuit = gameState.currentTrick.leadSuit;

  const handStyle = useMemo(() => {
    if (typeof window === 'undefined') {
      return { handWidth: 0, cardOverlap: 0 };
    }
    const totalCards = cards.length;
    if (totalCards === 0) {
      return { handWidth: 0, cardOverlap: 0 };
    }

    // Calcula a largura máxima disponível para a mão
    const maxHandWidth = window.innerWidth * MAX_HAND_WIDTH_PERCENTAGE;

    // Calcula a largura total se não houver sobreposição
    const fullWidth = totalCards * CARD_WIDTH_PX;

    let handWidth = fullWidth;
    let cardOverlap = 0;

    // Se a largura total exceder o espaço, calcula a sobreposição necessária
    if (fullWidth > maxHandWidth) {
      handWidth = maxHandWidth;
      const overlapNeeded = fullWidth - maxHandWidth;
      cardOverlap = overlapNeeded / (totalCards - 1);
    }

    return { handWidth, cardOverlap };
  }, [cards.length]);

  const { handWidth, cardOverlap } = handStyle;
  const cardSpacing = CARD_WIDTH_PX - cardOverlap;

  return (
    <div
      className="flex justify-center transition-all duration-300"
      style={{
        height: '144px', // h-36
      }}
    >
      <div className="relative" style={{ width: `${handWidth}px`, height: '144px'}}>
        {cards.map((card, index) => {
          return (
            <div
              key={card.id}
              className="absolute transition-transform duration-300"
              style={{
                left: `${index * cardSpacing}px`,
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
    </div>
  );
}
