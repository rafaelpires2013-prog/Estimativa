'use client';
import { Card, GameState } from '@/lib/types';
import { PlayingCard } from './playing-card';
import { isCardPlayable } from '@/lib/game';
import { DndProvider } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';

interface PlayerHandProps {
  cards: Card[];
  onPlayCard: (card: Card) => void;
  gameState: GameState;
}

export function PlayerHand({ cards, onPlayCard, gameState }: PlayerHandProps) {
  const me = gameState.players.find(p => p.isMe);
  const isMyTurn = gameState.currentTurnPlayerId === me?.id;
  const leadSuit = gameState.currentTrick.leadSuit;

  const cardWidth = 96; // 24 in tailwind units
  const handWidth = cards.length * (cardWidth / 2) + (cardWidth / 2);

  return (
    <div
      className="flex justify-center transition-all duration-300"
      style={{
        height: '160px', // h-40 + hover translation
        width: `${handWidth}px`,
      }}
    >
      {cards.map((card, index) => {
        const rotation = (index - (cards.length - 1) / 2) * 5;
        const translateY = Math.abs(index - (cards.length - 1) / 2) * 4;
        
        return (
          <div
            key={card.id}
            className="absolute transition-transform duration-300"
            style={{
              transform: `rotate(${rotation}deg) translateY(${translateY}px)`,
              transformOrigin: 'bottom center',
            }}
          >
            <PlayingCard 
              card={card}
              isPlayable={isCardPlayable(card, me?.hand || [], leadSuit)}
              isDraggingDisabled={!isMyTurn}
            />
          </div>
        );
      })}
    </div>
  );
}
