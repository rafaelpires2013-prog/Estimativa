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

    return (
        <Dialog open={true}>
            <DialogContent className="max-w-lg" onInteractOutside={(e) => e.preventDefault()}>
                <DialogHeader>
                    <DialogTitle className="font-headline text-3xl">End of Round {gameState.round}</DialogTitle>
                    <DialogDescription>Here are the results for this round.</DialogDescription>
                </DialogHeader>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Player</TableHead>
                            <TableHead className="text-center">Bid</TableHead>
                            <TableHead className="text-center">Made</TableHead>
                            <TableHead className="text-center">Round Score</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {gameState.players.map(player => {
                            const score = calculateScore(player.bid || 0, player.tricksWon);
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
                {me?.isHost && (
                    <div className="flex justify-end mt-4">
                        <Button onClick={onNextRound}>
                           {gameState.round === 12 ? 'Finish Game' : 'Start Next Round'}
                        </Button>
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
}

// Simplified score calculation for demo
function calculateScore(bid: number, made: number): number {
    if (bid === made) return 10 + bid;
    if (made < bid) return -(bid - made);
    return made - bid;
}
