'use client';

import { GameState } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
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
                <DialogHeader>
                    <DialogTitle>Resumo da Rodada {gameState.round}</DialogTitle>
                    <DialogDescription>
                        Confira o placar antes de ir para a próxima rodada.
                    </DialogDescription>
                </DialogHeader>
                <div className="flex-grow min-h-0">
                    <ScrollArea className="h-full">
                        <Scoreboard gameState={gameState} />
                    </ScrollArea>
                </div>
                {me?.isHost ? (
                    <div className="flex justify-end mt-auto pt-4 border-t">
                        <Button onClick={onNextRound}>
                           {gameState.round === 12 ? 'Finalizar Jogo' : 'Próxima Rodada'}
                        </Button>
                    </div>
                ) : (
                    <div className="text-center mt-auto pt-4 border-t text-sm text-muted-foreground">
                        Aguardando o anfitrião iniciar a próxima rodada...
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
}
