import { useState } from 'react';
import { GameState } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { ScrollArea } from '../ui/scroll-area';

interface BiddingModalProps {
  gameState: GameState;
  onPlaceBid: (playerId: string, bid: number) => void;
}

export function BiddingModal({ gameState, onPlaceBid }: BiddingModalProps) {
  const [selectedBid, setSelectedBid] = useState<number | null>(null);
  const me = gameState.players.find(p => p.isMe);
  const hasAlreadyBid = me?.bid !== null;

  const handleBidSubmit = () => {
    if (me && !hasAlreadyBid && selectedBid !== null) {
       onPlaceBid(me.id, selectedBid);
    }
  };

  const bidOptions = Array.from({ length: gameState.round + 1 }, (_, i) => i);
  
  return (
    <Dialog open={!hasAlreadyBid}>
      <DialogContent className="max-w-xs sm:max-w-md p-4" onInteractOutside={(e) => e.preventDefault()}>
        <DialogHeader className="space-y-1">
          <DialogTitle className="font-headline text-xl sm:text-2xl">Rodada {gameState.round}: Faça sua Estimativa</DialogTitle>
          <DialogDescription>
            Quantos turnos você acha que vai ganhar?
          </DialogDescription>
        </DialogHeader>
        <ScrollArea className="max-h-52 w-full pr-4 py-2">
          <div className="grid grid-cols-4 sm:grid-cols-5 gap-2">
            {bidOptions.map(bid => (
              <Button
                key={bid}
                variant={selectedBid === bid ? 'default' : 'outline'}
                className={cn(
                  "h-12 text-lg sm:h-14 sm:text-xl font-bold",
                  selectedBid === bid && "ring-2 ring-primary-foreground ring-offset-2"
                )}
                onClick={() => setSelectedBid(bid)}
                disabled={hasAlreadyBid}
              >
                {bid}
              </Button>
            ))}
          </div>
        </ScrollArea>
        <DialogFooter className="pt-2">
          <Button 
            type="submit" 
            onClick={handleBidSubmit} 
            disabled={hasAlreadyBid || selectedBid === null}
            className="w-full"
          >
            {hasAlreadyBid ? 'Aguardando outros...' : 'Confirmar Estimativa'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
