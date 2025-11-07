import { GameState } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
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
            <DialogContent className="w-[90vw] max-w-4xl max-h-[90vh] flex flex-col" onInteractOutside={(e) => e.preventDefault()}>
                <DialogHeader>
                    <DialogTitle className="font-headline text-3xl">Fim da Rodada {gameState.round}</DialogTitle>
                    <DialogDescription>Aqui estão os resultados desta rodada e o placar geral.</DialogDescription>
                </DialogHeader>
                
                <ScrollArea className="my-4">
                    <Scoreboard gameState={gameState} />
                </ScrollArea>

                {me?.isHost ? (
                    <div className="flex justify-end mt-auto pt-4">
                        <Button onClick={onNextRound}>
                           {gameState.round === 12 ? 'Finalizar Jogo' : 'Próxima Rodada'}
                        </Button>
                    </div>
                ) : (
                    <div className="text-center mt-auto pt-4 text-sm text-muted-foreground">
                        Aguardando o anfitrião iniciar a próxima rodada...
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
}
