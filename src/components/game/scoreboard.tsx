
import React from 'react';
import { GameState } from '@/lib/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';

interface ScoreboardProps {
  gameState: GameState;
  showRoundInfo?: boolean;
}

const MAX_ROUNDS = 12;

export function Scoreboard({ gameState, showRoundInfo = false }: ScoreboardProps) {
  const rounds = Array.from({ length: MAX_ROUNDS }, (_, i) => i + 1);

  // Calculate player rankings
  const sortedPlayerIds = Object.keys(gameState.totalScores).sort(
    (a, b) => gameState.totalScores[b] - gameState.totalScores[a]
  );

  const playerRanks: { [playerId: string]: number } = {};
  let rank = 1;
  for (let i = 0; i < sortedPlayerIds.length; i++) {
    if (i > 0 && gameState.totalScores[sortedPlayerIds[i]] < gameState.totalScores[sortedPlayerIds[i - 1]]) {
      rank = i + 1;
    }
    playerRanks[sortedPlayerIds[i]] = rank;
  }

  // Ensure players are rendered in their original order
  const orderedPlayers = [...gameState.players].sort((a, b) => {
    return gameState.playerOrder.indexOf(a.id) - gameState.playerOrder.indexOf(b.id);
  });

  return (
    <Card className="shadow-lg w-full border-none shadow-none">
      <CardContent className="p-0">
        <ScrollArea>
          <Table className="min-w-max text-xs">
            <TableHeader>
              <TableRow>
                <TableHead className="w-[120px] sticky left-0 bg-card z-10 font-bold">Jogador</TableHead>
                <TableHead className="w-[80px] text-xs text-muted-foreground">Info</TableHead>
                {rounds.map(round => (
                  <TableHead key={`header-round-${round}`} className={cn("text-center w-[25px] px-0 text-xs", round === gameState.round && "bg-primary/10")}>
                    {round}
                  </TableHead>
                ))}
                <TableHead className="text-right sticky right-0 bg-card z-10 w-[60px] font-bold">Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {orderedPlayers.map(player => (
                <React.Fragment key={player.id}>
                  <TableRow className={cn('border-t-2 border-border', player.isMe && "bg-muted/40")}>
                    <TableCell rowSpan={2} className={cn(
                        "w-[120px] sticky left-0 z-10 font-bold align-middle py-1",
                        player.isMe ? "bg-muted/40" : "bg-card"
                      )}>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-sm text-muted-foreground">{playerRanks[player.id]}º</span>
                        <span>{player.name} {player.isMe && '(Você)'}</span>
                      </div>
                    </TableCell>
                    <td className="h-6 text-xs text-muted-foreground p-1 pl-4 w-[80px]">Estimativa</td>
                    {rounds.map(round => (
                      <TableCell key={`${player.id}-bid-round-${round}`} className={cn("text-center px-0 py-1 text-xs", round === gameState.round && "bg-primary/10")}>
                        {gameState.bids[player.id]?.[round - 1] !== undefined ? gameState.bids[player.id][round - 1] : (round === gameState.round && player.bid !== null ? player.bid : '')}
                      </TableCell>
                    ))}
                    <TableCell rowSpan={2} className={cn(
                        "text-right font-bold text-base sticky right-0 z-10 align-middle w-[60px]",
                         player.isMe ? "bg-muted/40" : "bg-card"
                        )}>
                        {gameState.totalScores[player.id]}
                    </TableCell>
                  </TableRow>
                  <TableRow className={cn(player.isMe && "bg-muted/40")}>
                     <td className="h-6 text-xs text-muted-foreground p-1 pl-4 w-[80px]">Pontos</td>
                    {rounds.map(round => {
                      const score = gameState.scores[player.id]?.[round - 1];
                      return (
                        <TableCell key={`${player.id}-score-round-${round}`} className={cn("text-center font-semibold px-0 py-1 text-xs", round === gameState.round && "bg-primary/10")}>
                          {score !== undefined ? (score > 0 ? `+${score}`: score) : ''}
                        </TableCell>
                      );
                    })}
                  </TableRow>
                </React.Fragment>
              ))}
            </TableBody>
          </Table>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
