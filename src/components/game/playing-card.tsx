
import { Card as CardType } from '@/lib/types';
import { cn } from '@/lib/utils';
import { Icons } from '@/components/icons';

interface PlayingCardProps {
  card: CardType;
  isPlayable?: boolean;
  isActive?: boolean;
  style?: React.CSSProperties;
  className?: string;
  isShaded?: boolean;
}

export function PlayingCard({ card, isPlayable = true, isActive = false, style, className, isShaded = false }: PlayingCardProps) {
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
      style={style}
      className={cn(
        'relative h-[72px] w-12 sm:h-24 sm:w-16 cursor-pointer rounded-md border bg-card p-1 shadow-md will-change-transform',
        isRed ? 'text-destructive' : 'text-foreground',
        isShaded && 'opacity-50 cursor-not-allowed',
        !isPlayable && 'cursor-not-allowed',
        className
      )}
    >
      <div className="absolute top-0 left-0.5 text-xs sm:text-base font-bold font-headline">{card.rank}</div>
      <div className="absolute top-0.5 right-0.5 sm:top-1 sm:right-1">
        <SuitIcon className="h-4 w-4 sm:h-5 sm:w-5" />
      </div>
      <div className="absolute bottom-0 right-0.5 text-xs sm:text-base font-bold font-headline transform rotate-180">{card.rank}</div>
      <div className="absolute bottom-0.5 left-0.5 sm:bottom-1 sm:left-1 transform rotate-180">
        <SuitIcon className="h-4 w-4 sm:h-5 sm:w-5" />
      </div>
      <div className="flex h-full w-full items-center justify-center">
        <SuitIcon className="h-4 w-4 sm:h-5 sm:w-5" />
      </div>
    </div>
  );
}
