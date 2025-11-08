'use client';

import { GameState } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Trophy } from 'lucide-react';
import { Scoreboard } from './scoreboard';
import { useRouter } from 'next/navigation';
import { ScrollArea } from '../ui/scroll-area';

interface GameOverProps {
  gameState: GameState;
  onPlayAgain: () => void;
}

export function GameOver({ gameState, onPlayAgain }: GameOverProps) {
    const me = gameState.players.find(p => p.isMe);
    const sortedPlayers = [...gameState.players].sort((a, b) => gameState.totalScores[b.id] - gameState.totalScores[a.id]);
    const winner = sortedPlayers[0];
    const router = useRouter();

    return (
        <Dialog open={true}>
            <DialogContent 
              className="w-[95vw] max-w-3xl max-h-[80vh] flex flex-col p-4 sm:p-6 top-4 translate-y-0" 
              onInteractOutside={(e) => e.preventDefault()}
            >
                <DialogHeader className="text-center">
                    <div className="flex justify-center items-center gap-4 text-center">
                        <Trophy className="h-16 w-16 text-amber-400" />
                        <div>
                            <DialogTitle className="text-2xl font-bold font-headline">Fim de Jogo!</DialogTitle>
                            <DialogDescription className="text-lg">O vencedor é <span className="font-bold">{winner.name}</span></DialogDescription>
                        </div>
                    </div>
                </DialogHeader>
                
                <div className="flex-grow min-h-0">
                    <ScrollArea className="h-full">
                        <Scoreboard gameState={gameState} />
                    </ScrollArea>
                </div>

                <div className="flex justify-end gap-2 mt-auto pt-4 border-t">
                    <Button onClick={() => router.push('/')} variant="outline">Voltar ao Menu</Button>
                    {me?.isHost && (
                        <Button onClick={onPlayAgain}>Jogar Novamente</Button>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
}
