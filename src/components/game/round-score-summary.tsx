
'use client';

import { GameState, Player, PlayerEmote } from '@/lib/types';
import { calculateScore } from '@/lib/game';
import { Table, TableBody, TableCell, TableRow } from '@/components/ui/table';
import { cn } from '@/lib/utils';
import { Timer, CheckCircle2, Laugh, MessageCircleQuestion, Smile, Hand } from 'lucide-react';
import { useEffect, useState } from 'react';


interface RoundScoreSummaryProps {
  player: Player;
  gameState: GameState;
}

const PLAYER_COLORS = [
  'bg-blue-500',
  'bg-red-500',
  'bg-yellow-500',
  'bg-purple-500',
  'bg-orange-500',
  'bg-pink-500',
];

const EmoteDisplay = ({ playerEmote }: { playerEmote: PlayerEmote | undefined }) => {
    const [isVisible, setIsVisible] = useState(false);

    useEffect(() => {
        if (playerEmote) {
            // Check if the emote is recent (within 1.5 seconds)
            if (Date.now() - playerEmote.timestamp < 1500) {
                setIsVisible(true);
                const timer = setTimeout(() => {
                    setIsVisible(false);
                }, 1500); // Emote visible for 1.5 seconds

                return () => clearTimeout(timer);
            } else {
                setIsVisible(false);
            }
        }
    }, [playerEmote]);


    if (!isVisible || !playerEmote) {
        return null;
    }

    const emoteMap = {
        laugh: '😂',
        cry: '😭',
        thinking: '🤔',
        wink: '😉',
    };

    return (
        <div className="absolute -right-4 -top-4 text-2xl animate-in fade-in zoom-in">
            {emoteMap[playerEmote.emote]}
        </div>
    );
};


export function RoundScoreSummary({ player, gameState }: RoundScoreSummaryProps) {
  const { bid, tricksWon } = player;
  const currentRoundScore = bid !== null ? calculateScore(bid, tricksWon) : 0;
  const playerIndex = gameState.playerOrder.findIndex(pId => pId === player.id);
  const playerColor = PLAYER_COLORS[playerIndex % PLAYER_COLORS.length];
  const isCurrentTurn = gameState.currentTurnPlayerId === player.id && gameState.status === 'playing';
  const isRoundStarter = gameState.roundStartPlayerId === player.id && (gameState.status === 'bidding' || gameState.status === 'playing' || gameState.status === 'trick-end');
  const hasBid = gameState.biddingState && player.id in gameState.biddingState;
  const playerEmote = gameState.playerEmotes?.[player.id];

  const renderBid = () => {
    if (gameState.status === 'bidding') {
        if (hasBid) {
            return (
                <div className="flex items-center justify-end gap-1 text-green-400">
                    <CheckCircle2 className="h-3 w-3" />
                    <span>Feita</span>
                </div>
            );
        }
        return '-';
    }
    return bid ?? '-';
  }

  return (
      <div className={cn(
        "relative text-white bg-black/30 rounded-md p-1.5 text-xs w-32 shadow-lg backdrop-blur-sm tabela-turno overflow-visible transition-all duration-300 transform scale-75", // Alterado para overflow-visible
        isCurrentTurn && "ring-2 ring-yellow-400 ring-offset-2 ring-offset-green-800"
      )}>
        <EmoteDisplay playerEmote={playerEmote} />
        {isCurrentTurn && (
             <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-10">
                <div className="flex items-center gap-1.5 bg-yellow-400/20 text-yellow-100 px-2 py-0.5 rounded-full border border-yellow-500/50">
                    <Timer className="h-3 w-3 animate-pulse" />
                    <span className="text-xs font-bold">Sua vez</span>
                </div>
            </div>
        )}
        {isRoundStarter && (
            <div className="absolute -top-5 left-1/2 -translate-x-1/2 z-20"> 
                <div className="bg-primary/80 text-primary-foreground px-2 py-0.5 rounded-full">
                    <span className="text-xs font-bold">Iniciou</span>
                </div>
            </div>
        )}
          <h3 className={cn(
            "font-bold text-center p-1 truncate text-white",
            playerColor,
             isRoundStarter ? 'mt-3' : '' // Adiciona margem se a label "Iniciou" estiver presente
          )}>
            {player.name}
          </h3>
          <Table>
              <TableBody>
                  <TableRow className="border-none">
                      <TableCell className="font-semibold p-1">Estimativa</TableCell>
                      <TableCell className="text-right p-1">{renderBid()}</TableCell>
                  </TableRow>
                  <TableRow className="border-none">
                      <TableCell className="font-semibold p-1">Vazas Feitas</TableCell>
                      <TableCell className="text-right p-1">{tricksWon}</TableCell>
                  </TableRow>
                   <TableRow className="border-none">
                      <TableCell className="font-semibold p-1">Pontos</TableCell>
                      <TableCell className="text-right p-1">{bid !== null && gameState.status !== 'bidding' ? currentRoundScore : '-'}</TableCell>
                  </TableRow>
              </TableBody>
          </Table>
      </div>
  );
}
