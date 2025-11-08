import { useState } from 'react';
import { GameState } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface BiddingBarProps {
  gameState: GameState;
  onPlaceBid: (playerId: string, bid: number) => void;
}

export function BiddingModal({ gameState, onPlaceBid }: BiddingBarProps) {
  const [selectedBid, setSelectedBid] = useState<number | null>(null);
  const me = gameState.players.find(p => p.isMe);
  const hasAlreadyBid = me?.bid !== null;

  const handleBidSubmit = () => {
    if (me && !hasAlreadyBid && selectedBid !== null) {
       onPlaceBid(me.id, selectedBid);
    }
  };

  const bidOptions = Array.from({ length: gameState.round + 1 }, (_, i) => i);
  
  if (hasAlreadyBid) {
    return (
       <div className="absolute top-16 left-1/2 -translate-x-1/2 z-30 bg-background/80 backdrop-blur-sm text-foreground p-3 rounded-lg shadow-lg w-auto text-center">
        <p className="font-headline text-lg">Aguardando outros jogadores...</p>
      </div>
    );
  }

  return (
    <div className="absolute top-20 left-1/2 -translate-x-1/2 z-30 bg-background/80 backdrop-blur-sm p-2 rounded-lg shadow-lg w-[90vw] max-w-lg">
      <div className="flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-4">
        <div className="text-center sm:text-left">
            <p className="font-headline text-md sm:text-lg text-foreground">Sua estimativa?</p>
        </div>
        <div className="flex items-center gap-1 overflow-x-auto p-1">
          {bidOptions.map(bid => (
            <Button
              key={bid}
              variant={selectedBid === bid ? 'default' : 'outline'}
              size="sm"
              className={cn(
                "h-8 w-8 text-sm sm:h-9 sm:w-9 sm:text-md font-bold shrink-0",
                selectedBid === bid && "ring-2 ring-primary-foreground ring-offset-2"
              )}
              onClick={() => setSelectedBid(bid)}
            >
              {bid}
            </Button>
          ))}
        </div>
        <Button 
          type="submit" 
          onClick={handleBidSubmit} 
          disabled={selectedBid === null}
          size="sm"
          className="shrink-0"
        >
          Confirmar
        </Button>
      </div>
    </div>
  );
}

    