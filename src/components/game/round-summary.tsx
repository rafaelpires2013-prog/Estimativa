'use client';

import { GameState } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Scoreboard } from './scoreboard';
import { ScrollArea } from '../ui/scroll-area';

interface RoundSummaryProps {
  gameState: GameState;
  onNextRound: () => void;
}

export function RoundSummary({ gameState, onNextRound }: RoundSummaryProps) {
    const me = gameState.players.find(p => p.isMe);

    return (
        <Dialog open={true}>
            <DialogContent 
              className="w-[95vw] max-w-3xl max-h-[80vh] flex flex-col p-4 sm:p-6 top-4 translate-y-0" 
              onInteractOutside={(e) => e.preventDefault()}
            >
                <DialogHeader className="sr-only">
                    <DialogTitle>Resumo da Rodada</DialogTitle>
                </DialogHeader>
                <ScrollArea className="flex-grow min-h-0">
                    <Scoreboard gameState={gameState} showRoundInfo={true} />
                </ScrollArea>

                {me?.isHost ? (
                    <div className="flex justify-end mt-auto pt-2 border-t">
                        <Button onClick={onNextRound}>
                           {gameState.round === 12 ? 'Finalizar Jogo' : 'Próxima Rodada'}
                        </Button>
                    </div>
                ) : (
                    <div className="text-center mt-auto pt-2 border-t text-sm text-muted-foreground">
                        Aguardando o anfitrião iniciar a próxima rodada...
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
}
