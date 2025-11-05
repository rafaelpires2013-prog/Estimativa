import { GameState } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { calculateScore } from '@/lib/game';

interface RoundSummaryProps {
  gameState: GameState;
  onNextRound: () => void;
}

export function RoundSummary({ gameState, onNextRound }: RoundSummaryProps) {
    const me = gameState.players.find(p => p.isMe);
    // Usa os dados salvos no final da rodada para garantir consistência
    const playersForSummary = gameState.roundSummaryData || [];

    return (
        <Dialog open={true}>
            <DialogContent className="max-w-lg" onInteractOutside={(e) => e.preventDefault()}>
                <DialogHeader>
                    <DialogTitle className="font-headline text-3xl">Fim da Rodada {gameState.round}</DialogTitle>
                    <DialogDescription>Aqui estão os resultados desta rodada.</DialogDescription>
                </DialogHeader>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Jogador</TableHead>
                            <TableHead className="text-center">Estimativa</TableHead>
                            <TableHead className="text-center">Turnos Ganhos</TableHead>
                            <TableHead className="text-center">Pontos</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {playersForSummary.map(player => {
                            // Recalcula a pontuação para ter certeza que está correta
                            const score = calculateScore(player.bid || 0, player.tricksWon, gameState.round);
                            return (
                                <TableRow key={player.id}>
                                    <TableCell>{player.name}</TableCell>
                                    <TableCell className="text-center">{player.bid}</TableCell>
                                    <TableCell className="text-center">{player.tricksWon}</TableCell>
                                    <TableCell className="text-center font-bold">{score > 0 ? `+${score}` : score}</TableCell>
                                </TableRow>
                            );
                        })}
                    </TableBody>
                </Table>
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
