
'use client';
import { useState, useEffect } from 'react';
import { GameState } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Progress } from '@/components/ui/progress';

interface BiddingBarProps {
  gameState: GameState;
  onPlaceBid: (playerId: string, bid: number) => void;
  offlineTimeLeft?: number;
}

export function BiddingModal({ gameState, onPlaceBid, offlineTimeLeft }: BiddingBarProps) {
  const [selectedBid, setSelectedBid] = useState<number | null>(null);
  const me = gameState.players.find(p => p.isMe);
  const isOnline = gameState.id !== 'offline-game';
  const hasAlreadyBid = isOnline ? (me ? me.id in (gameState.biddingState || {}) : false) : me?.bid !== null;

  const [timeLeft, setTimeLeft] = useState(10);
  const [totalTime, setTotalTime] = useState(10);

  useEffect(() => {
    if (isOnline) {
      if (gameState.status !== 'bidding' || !gameState.biddingStartTime?.seconds) {
        return;
      }

      const getBiddingTime = () => {
          if (gameState.round <= 4) return 10;
          if (gameState.round <= 8) return 15;
          return 20;
      };

      const totalDuration = getBiddingTime();
      setTotalTime(totalDuration);

      const interval = setInterval(() => {
        const startTime = gameState.biddingStartTime.seconds;
        const now = Date.now() / 1000;
        const elapsed = now - startTime;
        const remaining = Math.max(0, totalDuration - elapsed);
        setTimeLeft(remaining);

        if (remaining === 0) {
          clearInterval(interval);
        }
      }, 500);

      return () => clearInterval(interval);
    } else { // Offline logic
        if (offlineTimeLeft !== undefined) {
             const getBiddingTime = () => {
                if (gameState.round <= 4) return 10;
                if (gameState.round <= 8) return 15;
                return 20;
            };
            const totalDuration = getBiddingTime();
            setTotalTime(totalDuration);
            setTimeLeft(offlineTimeLeft);
        }
    }
  }, [gameState.status, gameState.biddingStartTime, gameState.round, isOnline, offlineTimeLeft]);

  const handleBidSubmit = () => {
    if (me && !hasAlreadyBid && selectedBid !== null) {
       onPlaceBid(me.id, selectedBid);
    }
  };

  const bidOptions = Array.from({ length: gameState.round + 1 }, (_, i) => i);
  
  if (hasAlreadyBid) {
    return (
       <div className="absolute top-16 left-1/2 -translate-x-1/2 z-30 bg-background/80 backdrop-blur-sm text-foreground p-3 rounded-lg shadow-lg w-auto text-center">
        <p className="font-headline text-lg">Estimativa feita! Aguardando outros jogadores...</p>
      </div>
    );
  }

  return (
    <div className="absolute top-16 left-1/2 -translate-x-1/2 z-30 bg-background/80 backdrop-blur-sm p-2 rounded-lg shadow-lg w-[90vw] max-w-2xl">
      <div className="flex flex-col items-center justify-center gap-3">
        <div className="w-full px-2">
            <Progress value={(timeLeft / totalTime) * 100} className="h-2" />
            <p className="text-center text-sm font-bold mt-1 text-foreground">Tempo para estimar: {Math.ceil(timeLeft)}s</p>
        </div>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-4">
            <div className="text-center sm:text-left">
                <p className="font-headline text-md sm:text-lg text-foreground">Sua estimativa?</p>
            </div>
            <div className="flex items-center gap-1 overflow-x-auto p-1 max-w-[calc(90vw-150px)]">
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
    </div>
  );
}
