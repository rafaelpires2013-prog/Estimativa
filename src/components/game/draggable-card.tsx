
'use client';

import { useDraggable } from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import { Card as CardType } from '@/lib/types';
import { PlayingCard } from './playing-card';
import { useIsMobile } from '@/hooks/use-mobile';
import { cn } from '@/lib/utils';

interface DraggableCardProps {
  card: CardType;
  isPlayable: boolean;
  isShaded: boolean;
  isDraggingDisabled: boolean;
  isActive: boolean;
  style?: React.CSSProperties;
}

export function DraggableCard({ card, isPlayable, isShaded, isDraggingDisabled, isActive, style }: DraggableCardProps) {
  const isMobile = useIsMobile();
  const { attributes, listeners, setNodeRef, transform } = useDraggable({
    id: `card-${card.id}`,
    data: { card },
    disabled: isDraggingDisabled || !isPlayable || isMobile // Desabilita o drag em mobile
  });

  const dragStyle = transform ? {
    transform: CSS.Translate.toString(transform),
  } : undefined;

  const cardListeners = isMobile ? {} : listeners;

  return (
    <div
      ref={setNodeRef}
      style={{ ...style, ...dragStyle }}
      {...cardListeners}
      {...attributes}
      className={cn(
        // Classes para o container que será movido
        transform && 'z-50'
      )}
    >
      <PlayingCard
        card={card}
        isPlayable={isPlayable}
        isShaded={isShaded}
        isActive={isActive}
        // As classes de estilo visual vão para o PlayingCard
        className={cn(
            isMobile && 'active:scale-105',
            transform && 'rotate-0 !scale-110 shadow-2xl',
        )}
      />
    </div>
  );
}
