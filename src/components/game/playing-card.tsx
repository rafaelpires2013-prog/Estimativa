import { useDraggable } from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import { Card as CardType } from '@/lib/types';
import { cn } from '@/lib/utils';
import { Icons } from '@/components/icons';
import { useIsMobile } from '@/hooks/use-mobile';


interface PlayingCardProps {
  card: CardType;
  isPlayable?: boolean;
  isSelected?: boolean;
  isDraggingDisabled?: boolean;
  style?: React.CSSProperties;
  className?: string;
}

export function PlayingCard({ card, isPlayable = true, isSelected = false, isDraggingDisabled = false, style, className }: PlayingCardProps) {
  const isMobile = useIsMobile();
  const { attributes, listeners, setNodeRef, transform } = useDraggable({
    id: `card-${card.id}`,
    data: { card },
    disabled: isDraggingDisabled || !isPlayable || isMobile // Desabilita o drag em mobile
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

  const cardListeners = isMobile ? {} : listeners;

  return (
    <div
      ref={setNodeRef}
      style={{ ...style, ...dragStyle }}
      {...cardListeners}
      {...attributes}
      className={cn(
        'relative h-[72px] w-12 sm:h-24 sm:w-16 cursor-pointer rounded-md border bg-card p-1 shadow-md transition-all duration-200 ease-out will-change-transform',
        isRed ? 'text-destructive' : 'text-foreground',
        isPlayable ? 'hover:-translate-y-2 sm:hover:-translate-y-2' : 'opacity-50 cursor-not-allowed',
        isSelected && 'ring-2 ring-yellow-400 ring-offset-2 scale-105 -translate-y-2',
        transform && 'z-50 rotate-0 !scale-110 shadow-2xl',
        isMobile && 'active:scale-105',
        className
      )}
    >
      <div className="absolute top-0 left-0.5 text-xs sm:text-base font-bold font-headline">{card.rank}</div>
      <div className="absolute top-0.5 right-0.5 sm:top-1 sm:right-1">
        <SuitIcon className="h-1.5 w-1.5 sm:h-2 sm:w-2" />
      </div>
      <div className="absolute bottom-0 right-0.5 text-xs sm:text-base font-bold font-headline transform rotate-180">{card.rank}</div>
      <div className="absolute bottom-0.5 left-0.5 sm:bottom-1 sm:left-1 transform rotate-180">
        <SuitIcon className="h-1.5 w-1.5 sm:h-2 sm:w-2" />
      </div>
      <div className="flex h-full w-full items-center justify-center">
        <SuitIcon className="h-4 w-4 sm:h-5 sm:w-5" />
      </div>
    </div>
  );
}
