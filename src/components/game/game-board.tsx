'use client';
import { GameState, Player, Card, Emote } from '@/lib/types';
import { PlayerHand } from './player-hand';
import { TableArea } from './table-area';
import { useMemo } from 'react';
import { RoundScoreSummary } from './round-score-summary';
import { BiddingModal } from './bidding-modal';
import { cn } from '@/lib/utils';
import { Icons } from '../icons';
import type { User } from 'firebase/auth';
import { EmotePicker } from './emote-picker';

interface GameBoardProps {
  gameState: GameState;
  onPlayCard: (card: Card) => void;
  onPlaceBid: (playerId: string, bid: number) => void;
  onSendEmote: (emote: Emote) => void;
  offlineTimeLeft?: number;
  activeId: string | null;
  currentUser: User | { uid: string } | null;
}

export type PlayerPosition = 'bottom' | 'left' | 'top' | 'right';
export type PlayerLayout = {
  [key in PlayerPosition]?: Player & { isMe?: boolean };
};

export function GameBoard({ gameState, onPlayCard, onPlaceBid, onSendEmote, offlineTimeLeft, activeId, currentUser }: GameBoardProps) {
  const me = useMemo(() => {
    if (!currentUser || !gameState.players) return null;
    return gameState.players.find(p => p.id === currentUser.uid);
  }, [gameState.players, currentUser]);

  const playerLayout: PlayerLayout = useMemo(() => {
    if (!me || !gameState.playerOrder?.length) return {};

    const meWithIsMe = { ...me, isMe: true };
    const myIndex = gameState.playerOrder.indexOf(me.id);

    if (myIndex === -1) {
      // Fallback para quando o jogador ainda não está na ordem (acontece brevemente no lobby)
      const layout: PlayerLayout = { bottom: meWithIsMe };
      const otherPlayers = gameState.players.filter(p => p.id !== me.id);
      if (otherPlayers.length > 0) layout.left = otherPlayers[0];
      if (otherPlayers.length > 1) layout.top = otherPlayers[1];
      if (otherPlayers.length > 2) layout.right = otherPlayers[2];
      return layout;
    }

    const totalPlayers = gameState.playerOrder.length;
    const layout: PlayerLayout = { bottom: meWithIsMe };
    const getPlayerById = (id: string) => gameState.players.find(p => p.id === id);

    // Posiciona os outros jogadores no sentido horário
    if (totalPlayers > 1) {
        const leftPlayerId = gameState.playerOrder[(myIndex + 1) % totalPlayers];
        layout.left = getPlayerById(leftPlayerId);
    }
    if (totalPlayers > 2) {
      const topOrRightPlayerId = gameState.playerOrder[(myIndex + 2) % totalPlayers];
      if (totalPlayers === 3) {
        layout.right = getPlayerById(topOrRightPlayerId);
      } else {
        layout.top = getPlayerById(topOrRightPlayerId);
      }
    }
    if (totalPlayers > 3) {
        const rightPlayerId = gameState.playerOrder[(myIndex + 3) % totalPlayers];
        layout.right = getPlayerById(rightPlayerId);
    }
    
    return layout;
  }, [gameState.playerOrder, gameState.players, me]);

  const roundStartPlayer = useMemo(() => {
    if (!gameState.roundStartPlayerId) return null;
    return gameState.players.find(p => p.id === gameState.roundStartPlayerId);
  }, [gameState.roundStartPlayerId, gameState.players]);
  
    if (!me) {
        return <div className="flex h-screen w-full items-center justify-center text-white font-headline text-xl">Aguardando para entrar no jogo...</div>;
    }
  
  return (
    <div className="relative flex h-screen w-full flex-col bg-green-800 p-2 md:p-4 overflow-hidden">
       <div className="absolute left-2 top-2 z-50">
         <EmotePicker onSendEmote={onSendEmote} />
       </div>
      <header className="absolute right-4 top-2 z-20 flex flex-col items-end">
        <h1 className="font-headline text-3xl font-bold text-white drop-shadow-lg">
            Rodada {gameState.round}
        </h1>
        {roundStartPlayer && (
          <div className="bg-primary/80 text-primary-foreground px-2 py-0.5 rounded-full text-xs font-bold mt-1">
              {roundStartPlayer.name} iniciou
          </div>
        )}
      </header>

      {gameState.status === 'bidding' && <BiddingModal gameState={gameState} onPlaceBid={onPlaceBid} offlineTimeLeft={offlineTimeLeft} />}
      
      <div className="absolute inset-0 flex items-center justify-center">
        <TableArea gameState={gameState} playerLayout={playerLayout} />
      </div>

      <div className="absolute inset-0 pointer-events-none">
        {/* Player Summaries */}
        {playerLayout.top && (
          <div className="absolute top-2 left-1/2 -translate-x-1/2">
            <RoundScoreSummary player={playerLayout.top} gameState={gameState} />
          </div>
        )}
        {playerLayout.left && (
           <div className="absolute top-12 left-2">
            <RoundScoreSummary player={playerLayout.left} gameState={gameState} />
          </div>
        )}
         {playerLayout.right && (
          <div className="absolute top-1/2 right-2 -translate-y-1/2">
            <RoundScoreSummary player={playerLayout.right} gameState={gameState} />
          </div>
        )}
      </div>
      
      <footer className="absolute bottom-2 left-2 z-10">
         {playerLayout.bottom && (
            <RoundScoreSummary player={playerLayout.bottom} gameState={gameState} />
          )}
      </footer>
      
      <div className="absolute bottom-0 left-0 right-0 z-20">
        <PlayerHand 
          cards={me.hand} 
          gameState={gameState} 
          onPlayCard={onPlayCard}
          activeId={activeId}
          currentUser={currentUser}
        />
      </div>
    </div>
  );
}
