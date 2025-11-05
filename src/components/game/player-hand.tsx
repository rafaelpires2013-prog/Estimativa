'use client';
import { Card, GameState } from '@/lib/types';
import { PlayingCard } from './playing-card';
import { isCardPlayable } from '@/lib/game';

interface PlayerHandProps {
  cards: Card[];
  gameState: GameState;
}

export function PlayerHand({ cards, gameState }: PlayerHandProps) {
  const me = gameState.players.find(p => p.isMe);
  const isMyTurn = gameState.currentTurnPlayerId === me?.id;
  const leadSuit = gameState.currentTrick.leadSuit;

  const cardWidth = 96; // w-24
  const totalCards = cards.length;
  // A largura da mão deve ser capaz de acomodar todas as cartas lado a lado.
  const handWidth = totalCards * cardWidth;

  return (
    <div
      className="flex justify-center transition-all duration-300 relative"
      style={{
        height: '144px', // h-36
        width: `${handWidth}px`,
        gap: '8px' // Espaçamento entre as cartas
      }}
    >
      {cards.map((card, index) => {
        return (
          <div
            key={card.id}
            className="relative transition-transform duration-300"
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
