'use client';

import { GameState } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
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
              className="w-[95vw] max-w-3xl h-auto top-4 bottom-4 translate-y-0 flex flex-col p-4 sm:p-6" 
              onInteractOutside={(e) => e.preventDefault()}
            >
                <DialogHeader className="sr-only">
                     <DialogTitle className="text-2xl font-bold font-headline flex justify-center items-center gap-2">
                        <Trophy className="h-8 w-8 text-amber-400" />
                        Fim de Jogo!
                    </DialogTitle>
                    <DialogDescription className="text-lg">O vencedor é <span className="font-bold">{winner.name}</span></DialogDescription>
                </DialogHeader>
                
                <ScrollArea className="flex-grow min-h-0">
                    <Scoreboard gameState={gameState} />
                </ScrollArea>

                <DialogFooter className="flex-row justify-end gap-2 shrink-0 pt-4 border-t">
                    <Button onClick={() => router.push('/')} variant="outline">Voltar ao Menu</Button>
                    {me?.isHost && (
                        <Button onClick={onPlayAgain}>Jogar Novamente</Button>
                    )}
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
