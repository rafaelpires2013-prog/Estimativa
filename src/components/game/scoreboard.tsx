import { GameState } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Star, Swords } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ScoreboardProps {
  gameState: GameState;
}

export function Scoreboard({ gameState }: ScoreboardProps) {
  return (
    <Card className="max-w-sm shadow-lg">
      <CardHeader className="p-4">
        <CardTitle className="font-headline text-xl">Scoreboard</CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Player</TableHead>
              <TableHead className="text-center">Score</TableHead>
              <TableHead className="text-center flex items-center gap-1 justify-center"><Star className="h-4 w-4 text-amber-500" /> Bid</TableHead>
              <TableHead className="text-center flex items-center gap-1 justify-center"><Swords className="h-4 w-4 text-blue-500" /> Won</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {gameState.players.map((player) => (
              <TableRow key={player.id} className={cn(player.isMe && "bg-primary/10")}>
                <TableCell className="font-medium">{player.name} {player.isMe && '(You)'}</TableCell>
                <TableCell className="text-center font-bold">{gameState.totalScores[player.id]}</TableCell>
                <TableCell className="text-center">{player.bid ?? '-'}</TableCell>
                <TableCell className="text-center">{player.tricksWon}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
