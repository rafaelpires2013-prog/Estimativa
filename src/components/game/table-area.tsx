import { GameState, TrickCard } from '@/lib/types';
import { PlayingCard } from './playing-card';
import { useDroppable } from '@dnd-kit/core';
import { cn } from '@/lib/utils';
import { Icons } from '../icons';

interface TableAreaProps {
  gameState: GameState;
}

function CardOnTable({ trickCard, index, totalCards }: { trickCard: TrickCard, index: number, totalCards: number }) {
  // Posiciona as cartas em círculo
  const angle = (360 / totalCards) * index;
  const radius = 80; // pixels
  const x = Math.sin(angle * (Math.PI / 180)) * radius;
  const y = -Math.cos(angle * (Math.PI / 180)) * radius;

  return (
    <div
      className="absolute transition-all duration-500"
      style={{
        transform: `translate(${x}px, ${y}px)`
      }}
    >
      <PlayingCard card={trickCard.card} isDraggingDisabled={true} />
    </div>
  );
}

export function TableArea({ gameState }: TableAreaProps) {
  const { setNodeRef, isOver } = useDroppable({ id: 'table-area' });
  const leadSuit = gameState.currentTrick.leadSuit;

  return (
    <div
      ref={setNodeRef}
      className={cn(
        "relative flex h-80 w-80 items-center justify-center rounded-full border-4 border-dashed bg-blue-500/20 transition-colors duration-300",
        isOver ? "border-primary bg-primary/10" : "border-blue-400"
      )}
    >
      {gameState.currentTrick.cards.length === 0 && (
         <div className="text-center text-gray-300">
           <p className="font-bold font-headline">Arraste a carta aqui</p>
           {leadSuit && (
            <div className="flex items-center justify-center gap-2 mt-1">
                <p>Naipe do turno:</p>
                <div className={cn("flex items-center justify-center h-6 w-6 rounded-full", leadSuit === 'hearts' || leadSuit === 'diamonds' ? 'bg-destructive/20 text-destructive' : 'bg-primary/20 text-primary')}>
                    {leadSuit === 'spades' && <Icons.spade className="h-4 w-4" />}
                    {leadSuit === 'hearts' && <Icons.heart className="h-4 w-4" />}
                    {leadSuit === 'diamonds' && <Icons.diamond className="h-4 w-4" />}
                    {leadSuit === 'clubs' && <Icons.club className="h-4 w-4" />}
                </div>
            </div>
           )}
         </div>
      )}
      {gameState.currentTrick.cards.map((trickCard, index) => (
        <CardOnTable
          key={`${trickCard.playerId}-${trickCard.card.id}-${index}`}
          trickCard={trickCard}
          index={index}
          totalCards={gameState.players.length}
        />
      ))}
    </div>
  );
}
