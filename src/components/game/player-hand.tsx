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
  const overlap = 48; // Overlap by 48px
  const totalCards = cards.length;
  // A largura da mão agora considera a sobreposição
  const handWidth = totalCards > 0 ? (totalCards - 1) * (cardWidth - overlap) + cardWidth : 0;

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
                left: `${index * (cardWidth - overlap)}px`,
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

    