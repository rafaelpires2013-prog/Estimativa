import { useState } from 'react';
import { GameState } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface BiddingModalProps {
  gameState: GameState;
  onPlaceBid: (playerId: string, bid: number) => void;
}

export function BiddingModal({ gameState, onPlaceBid }: BiddingModalProps) {
  const [bid, setBid] = useState(0);
  const me = gameState.players.find(p => p.isMe);
  const isMyTurnToBid = gameState.currentTurnPlayerId === me?.id && me?.bid === null;

  const handleBidSubmit = () => {
    if (me) {
      onPlaceBid(me.id, bid);
    }
  };
  
  return (
    <Dialog open={isMyTurnToBid}>
      <DialogContent className="sm:max-w-[425px]" onInteractOutside={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle className="font-headline text-2xl">Round {gameState.round}: Place Your Bid</DialogTitle>
          <DialogDescription>
            Look at your cards and estimate how many tricks you will win this round.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="bid-amount" className="text-right">
              Bid Amount
            </Label>
            <Input
              id="bid-amount"
              type="number"
              value={bid}
              onChange={(e) => setBid(Math.max(0, Math.min(gameState.round, parseInt(e.target.value) || 0)))}
              className="col-span-3"
              min="0"
              max={gameState.round}
            />
          </div>
        </div>
        <DialogFooter>
          <Button type="submit" onClick={handleBidSubmit}>Place Bid</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
