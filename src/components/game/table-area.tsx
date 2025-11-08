'use client';
import { GameState, TrickCard, Player } from '@/lib/types';
import { PlayingCard } from './playing-card';
import { useDroppable } from '@dnd-kit/core';
import { cn } from '@/lib/utils';
import { Icons } from '../icons';
import { PlayerLayout, PlayerPosition } from './game-board';

interface TableAreaProps {
  gameState: GameState;
  playerLayout: PlayerLayout;
}

const positionStyles: Record<PlayerPosition, string> = {
  bottom: "bottom-[-1rem] sm:bottom-[-2rem]",
  left: "left-[-2rem] sm:left-[-2rem] rotate-90",
  top: "top-[-2rem] sm:top-[-2rem] rotate-180",
  right: "right-[-2rem] sm:right-[-2rem] -rotate-90",
};

// Encontra a posição de um jogador no layout
const getPlayerPosition = (playerId: string, layout: PlayerLayout): PlayerPosition | null => {
  for (const pos in layout) {
    // Handling cases where a player might be undefined in the layout
    if (layout[pos as PlayerPosition] && layout[pos as PlayerPosition]?.id === playerId) {
      return pos as PlayerPosition;
    }
  }
  return null;
}

export function TableArea({ gameState, playerLayout }: TableAreaProps) {
  const { setNodeRef, isOver } = useDroppable({ id: 'table-area' });
  const leadSuit = gameState.currentTrick.leadSuit;

  return (
    <div
      ref={setNodeRef}
      className={cn(
        "relative flex h-32 w-32 sm:h-48 sm:w-48 items-center justify-center rounded-full border-4 border-dashed bg-blue-500/20 transition-all duration-300",
        isOver ? "border-primary bg-primary/10" : "border-blue-400"
      )}
    >
      {gameState.currentTrick.cards.length === 0 && (
         <div className="text-center text-gray-300 px-4">
           <p className="font-bold font-headline text-sm">Arraste a carta aqui</p>
           {leadSuit && (
            <div className="flex items-center justify-center gap-2 mt-1">
                <p className="text-xs">Naipe:</p>
                <div className={cn("flex items-center justify-center h-5 w-5 rounded-full", leadSuit === 'hearts' || leadSuit === 'diamonds' ? 'bg-destructive/20 text-destructive' : 'bg-primary/20 text-primary')}>
                    {leadSuit === 'spades' && <Icons.spade className="h-3 w-3" />}
                    {leadSuit === 'hearts' && <Icons.heart className="h-3 w-3" />}
                    {leadSuit === 'diamonds' && <Icons.diamond className="h-3 w-3" />}
                    {leadSuit === 'clubs' && <Icons.club className="h-3 w-3" />}
                </div>
            </div>
           )}
         </div>
      )}
      
      {/* Mapeia as cartas jogadas e as posiciona em frente ao jogador correto */}
      {gameState.currentTrick.cards.map((trickCard) => {
        const position = getPlayerPosition(trickCard.playerId, playerLayout);
        if (!position) return null;

        return (
          <div
            key={`${trickCard.playerId}-${trickCard.card.id}`}
            className={cn("absolute", positionStyles[position])}
          >
            <PlayingCard card={trickCard.card} isDraggingDisabled={true} />
          </div>
        );
      })}
    </div>
  );
}
