import { useDraggable } from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import { Card as CardType } from '@/lib/types';
import { cn } from '@/lib/utils';
import { Icons } from '@/components/icons';

interface PlayingCardProps {
  card: CardType;
  isPlayable?: boolean;
  isDraggingDisabled?: boolean;
  style?: React.CSSProperties;
}

export function PlayingCard({ card, isPlayable = true, isDraggingDisabled = false, style }: PlayingCardProps) {
  const { attributes, listeners, setNodeRef, transform } = useDraggable({
    id: `card-${card.id}`,
    data: { card },
    disabled: isDraggingDisabled || !isPlayable
  });

  const dragStyle = transform ? {
    transform: CSS.Translate.toString(transform),
  } : undefined;

  const suitIconMap = {
    spades: Icons.spade,
    hearts: Icons.heart,
    diamonds: Icons.diamond,
    clubs: Icons.club,
  };

  const SuitIcon = suitIconMap[card.suit];
  const isRed = card.suit === 'hearts' || card.suit === 'diamonds';

  return (
    <div
      ref={setNodeRef}
      style={{ ...style, ...dragStyle }}
      {...listeners}
      {...attributes}
      className={cn(
        'relative h-28 w-20 sm:h-36 sm:w-24 cursor-grab rounded-lg border-2 bg-card p-1 shadow-lg transition-all duration-200 ease-out will-change-transform',
        isRed ? 'text-destructive' : 'text-foreground',
        isPlayable ? 'hover:-translate-y-2 sm:hover:-translate-y-4 hover:shadow-2xl active:cursor-grabbing' : 'opacity-50 cursor-not-allowed',
        transform && 'z-50 rotate-0 !scale-110 shadow-2xl'
      )}
    >
      <div className="absolute top-1 left-2 text-lg sm:text-xl font-bold font-headline">{card.rank}</div>
      <div className="absolute top-2 right-2">
        <SuitIcon className="h-3 w-3 sm:h-4 sm:w-4" />
      </div>
      <div className="absolute bottom-1 right-2 text-lg sm:text-xl font-bold font-headline transform rotate-180">{card.rank}</div>
      <div className="absolute bottom-2 left-2 transform rotate-180">
        <SuitIcon className="h-3 w-3 sm:h-4 sm:w-4" />
      </div>
      <div className="flex h-full w-full items-center justify-center">
        <SuitIcon className="h-8 w-8 sm:h-10 sm:w-10" />
      </div>
    </div>
  );
}
