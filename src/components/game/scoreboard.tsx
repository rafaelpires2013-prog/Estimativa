import React from 'react';
import { GameState } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';

interface ScoreboardProps {
  gameState: GameState;
}

const MAX_ROUNDS = 12;

export function Scoreboard({ gameState }: ScoreboardProps) {
  const rounds = Array.from({ length: MAX_ROUNDS }, (_, i) => i + 1);

  return (
    <Card className="tabela-rodada shadow-lg w-full">
      <CardHeader className="p-2 sm:p-4">
        <CardTitle className="font-headline text-lg sm:text-xl">Placar do Jogo</CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <ScrollArea>
          <Table className="min-w-max text-[10px] sm:text-sm">
            <TableHeader>
              <TableRow>
                <TableHead className="w-[80px] sm:w-[120px] sticky left-0 bg-card z-10 text-[10px] sm:text-sm">Jogador</TableHead>
                <TableHead className="w-[60px] text-[8px] sm:text-xs text-muted-foreground">Info</TableHead>
                {rounds.map(round => (
                  <TableHead key={`header-round-${round}`} className={cn("text-center w-[25px] sm:w-[40px] text-[10px] sm:text-sm", round === gameState.round && "bg-primary/10")}>
                    {round}
                  </TableHead>
                ))}
                <TableHead className="text-right sticky right-0 bg-card z-10 w-[40px] sm:w-[60px] text-[10px] sm:text-sm">Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {gameState.players.map(player => (
                <React.Fragment key={player.id}>
                  <TableRow className={cn('border-t-2 border-border', player.isMe && "bg-muted/40")}>
                    <TableCell rowSpan={2} className={cn(
                        "w-[80px] sm:w-[120px] sticky left-0 z-10 font-bold align-middle text-[10px] sm:text-sm",
                        player.isMe ? "bg-muted/40" : "bg-card"
                      )}>
                      {player.name} {player.isMe && '(Você)'}
                    </TableCell>
                    <td className="h-6 sm:h-8 text-[8px] sm:text-xs text-muted-foreground p-1 pl-2 sm:pl-4 w-[60px]">Estimativa</td>
                    {rounds.map(round => (
                      <TableCell key={`${player.id}-bid-round-${round}`} className={cn("text-center text-xs sm:text-sm p-1 w-[25px] sm:w-[40px]", round === gameState.round && "bg-primary/10")}>
                        {gameState.bids[player.id]?.[round - 1] !== undefined ? gameState.bids[player.id][round - 1] : (round === gameState.round && player.bid !== null ? player.bid : '')}
                      </TableCell>
                    ))}
                    <TableCell rowSpan={2} className={cn(
                        "text-right font-bold text-base sm:text-lg sticky right-0 z-10 align-middle w-[40px] sm:w-[60px]",
                         player.isMe ? "bg-muted/40" : "bg-card"
                        )}>
                        {gameState.totalScores[player.id]}
                    </TableCell>
                  </TableRow>
                  <TableRow className={cn(player.isMe && "bg-muted/40")}>
                     <td className="h-6 sm:h-8 text-[8px] sm:text-xs text-muted-foreground p-1 pl-2 sm:pl-4 w-[60px]">Pontos</td>
                    {rounds.map(round => {
                      const score = gameState.scores[player.id]?.[round - 1];
                      return (
                        <TableCell key={`${player.id}-score-round-${round}`} className={cn("text-center font-semibold text-xs sm:text-sm p-1 w-[25px] sm:w-[40px]", round === gameState.round && "bg-primary/10")}>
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
