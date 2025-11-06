import { GameState } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Scoreboard } from './scoreboard';

interface RoundSummaryProps {
  gameState: GameState;
  onNextRound: () => void;
}

export function RoundSummary({ gameState, onNextRound }: RoundSummaryProps) {
    const me = gameState.players.find(p => p.isMe);

    return (
        <Dialog open={true}>
            <DialogContent className="max-w-4xl" onInteractOutside={(e) => e.preventDefault()}>
                <DialogHeader>
                    <DialogTitle className="font-headline text-3xl">Fim da Rodada {gameState.round}</DialogTitle>
                    <DialogDescription>Aqui estão os resultados desta rodada e o placar geral.</DialogDescription>
                </DialogHeader>
                
                <div className="my-4">
                    <Scoreboard gameState={gameState} />
                </div>

                {me?.isHost ? (
                    <div className="flex justify-end mt-4">
                        <Button onClick={onNextRound}>
                           {gameState.round === 12 ? 'Finalizar Jogo' : 'Próxima Rodada'}
                        </Button>
                    </div>
                ) : (
                    <div className="text-center mt-4 text-sm text-muted-foreground">
                        Aguardando o anfitrião iniciar a próxima rodada...
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
}

    