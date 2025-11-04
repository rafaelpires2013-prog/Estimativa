import { GameState, Player } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Trophy } from 'lucide-react';

interface GameOverProps {
  gameState: GameState;
  onPlayAgain: () => void;
}

export function GameOver({ gameState, onPlayAgain }: GameOverProps) {
    const me = gameState.players.find(p => p.isMe);
    const sortedPlayers = [...gameState.players].sort((a, b) => gameState.totalScores[b.id] - gameState.totalScores[a.id]);
    const winner = sortedPlayers[0];

    return (
        <Dialog open={true}>
            <DialogContent className="max-w-lg" onInteractOutside={(e) => e.preventDefault()}>
                <DialogHeader className="text-center">
                    <DialogTitle className="font-headline text-4xl">Fim de Jogo!</DialogTitle>
                    <div className="flex justify-center items-center gap-4 pt-4">
                        <Trophy className="h-16 w-16 text-amber-400" />
                        <div>
                            <DialogDescription className="text-lg">O vencedor é</DialogDescription>
                            <p className="text-2xl font-bold font-headline">{winner.name}</p>
                        </div>
                    </div>
                </DialogHeader>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Posição</TableHead>
                            <TableHead>Jogador</TableHead>
                            <TableHead className="text-right">Pontuação Final</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {sortedPlayers.map((player, index) => (
                           <TableRow key={player.id}>
                               <TableCell className="font-bold text-lg">{index + 1}</TableCell>
                               <TableCell>{player.name}</TableCell>
                               <TableCell className="text-right font-bold">{gameState.totalScores[player.id]}</TableCell>
                           </TableRow>
                        ))}
                    </TableBody>
                </Table>
                {me?.isHost && (
                    <div className="flex justify-end mt-4">
                        <Button onClick={onPlayAgain}>Jogar Novamente</Button>
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
}
