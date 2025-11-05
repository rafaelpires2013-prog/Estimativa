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
         <div className="absolute -top-6">
            <Badge variant="secondary" className="flex items-center gap-1.5 bg-yellow-400/20 border-yellow-500/50 text-yellow-100">
                <Timer className="h-4 w-4 animate-pulse" />
                Pensando...
            </Badge>
         </div>
      )}
      <Avatar className={cn("h-20 w-20 border-4", isCurrentTurn && gameState.status === 'playing' ? "border-yellow-400" : "border-transparent")}>
        <AvatarImage src={avatarUrl} alt={player.name} data-ai-hint="person portrait" />
        <AvatarFallback>{player.name.charAt(0)}</AvatarFallback>
      </Avatar>
      <div className="text-center text-white">
        <p className="font-bold font-headline text-lg">{player.name}</p>
        <div className="flex items-center justify-center gap-3 text-sm text-gray-300">
            <div className="flex items-center gap-1" title="Estimativa">
                <Star className="h-4 w-4 text-amber-400" />
                <span>Est: {player.bid ?? '-'}</span>
            </div>
            <div className="flex items-center gap-1" title="Turnos ganhos">
                <Swords className="h-4 w-4 text-sky-400"/>
                <span>Venceu: {player.tricksWon}</span>
            </div>
        </div>
      </div>
    </div>
  );
}
