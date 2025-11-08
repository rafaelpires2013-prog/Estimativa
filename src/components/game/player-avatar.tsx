'use client';
import { GameState, Player } from '@/lib/types';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import { cn } from '@/lib/utils';
import { Swords, Star, Timer } from 'lucide-react';

interface PlayerAvatarProps {
  player: Player;
  gameState: GameState;
}

export function PlayerAvatar({ player, gameState }: PlayerAvatarProps) {
  const avatarUrl = PlaceHolderImages.find(img => img.id === player.id.replace('player', 'player'))?.imageUrl || "https://picsum.photos/seed/default/100/100";
  const isCurrentTurn = gameState.currentTurnPlayerId === player.id;
  
  return (
    <div className={cn("relative flex flex-col items-center gap-2 transition-all duration-300", isCurrentTurn && gameState.status === 'playing' && "scale-110")}>
       {isCurrentTurn && gameState.status === 'playing' && (
         <div className="absolute -top-3 sm:-top-6">
            <Badge variant="secondary" className="flex items-center gap-1.5 bg-yellow-400/20 border-yellow-500/50 text-yellow-100">
                <Timer className="h-3 w-3 sm:h-4 sm:w-4 animate-pulse" />
                <span className="text-xs sm:text-sm">Pensando...</span>
            </Badge>
         </div>
      )}
      <Avatar className={cn("h-16 w-16 sm:h-20 sm:w-20 border-4", isCurrentTurn && gameState.status === 'playing' ? "border-yellow-400" : "border-transparent")}>
        <AvatarImage src={avatarUrl} alt={player.name} data-ai-hint="person portrait" />
        <AvatarFallback>{player.name.charAt(0)}</AvatarFallback>
      </Avatar>
      <div className="text-center text-white">
        <p className="font-bold font-headline text-base sm:text-lg">{player.name}</p>
      </div>
    </div>
  );
}
