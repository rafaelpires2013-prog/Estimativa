import { GameState, Player } from '@/lib/types';
import { calculateScore } from '@/lib/game';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableRow } from '@/components/ui/table';

interface RoundScoreSummaryProps {
  player: Player;
  gameState: GameState;
}

export function RoundScoreSummary({ player, gameState }: RoundScoreSummaryProps) {
  const { bid, tricksWon } = player;
  const currentRoundScore = bid !== null ? calculateScore(bid, tricksWon) : 0;

  return (
    <div className="tabela-turno text-white bg-black/30 rounded-lg p-1 text-xs w-28 sm:w-48 shadow-lg backdrop-blur-sm">
        <h3 className="font-bold text-[10px] sm:text-base text-center pb-1 border-b border-white/20 truncate px-1">{player.name}</h3>
        <Table>
            <TableBody>
                <TableRow className="border-none">
                    <TableCell className="font-semibold p-1 text-[9px] sm:text-sm">Estimativa</TableCell>
                    <TableCell className="text-right p-1 text-[9px] sm:text-sm">{bid ?? '-'}</TableCell>
                </TableRow>
                <TableRow className="border-none">
                    <TableCell className="font-semibold p-1 text-[9px] sm:text-sm">Vazas Feitas</TableCell>
                    <TableCell className="text-right p-1 text-[9px] sm:text-sm">{tricksWon}</TableCell>
                </TableRow>
                 <TableRow className="border-none">
                    <TableCell className="font-semibold p-1 text-[9px] sm:text-sm">Pontos Rodada</TableCell>
                    <TableCell className="text-right p-1 text-[9px] sm:text-sm">{bid !== null ? currentRoundScore : '-'}</TableCell>
                </TableRow>
            </TableBody>
        </Table>
    </div>
  );
}
