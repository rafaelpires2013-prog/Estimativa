'use client';

import { Player, GameState } from '@/lib/types';
import { calculateScore } from '@/lib/game';
import { Card, CardContent } from '@/components/ui/card';

interface RoundScoreSummaryProps {
  player: Player;
  gameState: GameState;
}

export function RoundScoreSummary({ player, gameState }: RoundScoreSummaryProps) {
  // Não mostra o resumo até que o jogador tenha feito uma estimativa
  if (player.bid === null || gameState.status === 'bidding' || gameState.status === 'starting-round') {
    return null;
  }

  const currentRoundPoints = calculateScore(player.bid, player.tricksWon);

  return (
    <Card className="bg-black/50 border-slate-400/50 text-white text-xs p-2 w-40 shadow-lg">
      <CardContent className="p-0 space-y-1">
        <div className="flex justify-between">
          <span className="font-semibold text-gray-300">Estimativa:</span>
          <span className="font-bold text-lg">{player.bid}</span>
        </div>
        <div className="flex justify-between">
          <span className="font-semibold text-gray-300">Vazas Feitas:</span>
          <span className="font-bold text-lg">{player.tricksWon}</span>
        </div>
        <div className="flex justify-between items-center pt-1 mt-1 border-t border-slate-400/50">
          <span className="font-semibold text-gray-300">Pontos Rodada:</span>
          <span className="font-bold text-xl">{currentRoundPoints > 0 ? `+${currentRoundPoints}`: currentRoundPoints}</span>
        </div>
      </CardContent>
    </Card>
  );
}
