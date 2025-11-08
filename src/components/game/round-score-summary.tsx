'use client';

import { GameState, Player } from '@/lib/types';
import { calculateScore } from '@/lib/game';
import { Table, TableBody, TableCell, TableRow } from '@/components/ui/table';

interface RoundScoreSummaryProps {
  player: Player;
  gameState: GameState;
}

export function RoundScoreSummary({ player, gameState }: RoundScoreSummaryProps) {
  const { bid, tricksWon } = player;
  const currentRoundScore = bid !== null ? calculateScore(bid, tricksWon) : 0;

  return (
    <div className="tabela-turno origin-top-left sm:origin-top-right">
      <div className="text-white bg-black/30 rounded-md p-1 text-[10px] w-28 shadow-lg backdrop-blur-sm">
          <h3 className="font-bold text-xs text-center pb-0.5 border-b border-white/20 truncate px-1">{player.name}</h3>
          <Table>
              <TableBody>
                  <TableRow className="border-none">
                      <TableCell className="font-semibold p-0.5">Estimativa</TableCell>
                      <TableCell className="text-right p-0.5">{bid ?? '-'}</TableCell>
                  </TableRow>
                  <TableRow className="border-none">
                      <TableCell className="font-semibold p-0.5">Vazas Feitas</TableCell>
                      <TableCell className="text-right p-0.5">{tricksWon}</TableCell>
                  </TableRow>
                   <TableRow className="border-none">
                      <TableCell className="font-semibold p-0.5">Pontos</TableCell>
                      <TableCell className="text-right p-0.5">{bid !== null ? currentRoundScore : '-'}</TableCell>
                  </TableRow>
              </TableBody>
          </Table>
      </div>
    </div>
  );
}
