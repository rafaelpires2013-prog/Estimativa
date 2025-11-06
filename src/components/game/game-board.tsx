'use client';
import { GameState, Player, Card } from '@/lib/types';
import { PlayerAvatar } from './player-avatar';
import { PlayerHand } from './player-hand';
import { TableArea } from './table-area';
import { cn } from '@/lib/utils';
import { useMemo } from 'react';
import { RoundScoreSummary } from './round-score-summary';

interface GameBoardProps {
  gameState: GameState & { user?: { uid: string } };
}

export type PlayerPosition = 'bottom' | 'left' | 'top' | 'right';
export type PlayerLayout = {
  [key in PlayerPosition]?: Player & { isMe?: boolean };
};

export function GameBoard({ gameState }: GameBoardProps) {
  const me = useMemo(() => {
    if (!gameState.user || !gameState.players) return null;
    return gameState.players.find(p => p.id === gameState.user!.uid);
  }, [gameState.players, gameState.user]);

  const playerLayout: PlayerLayout = useMemo(() => {
    if (!me) return {};
    
    const meWithIsMe = { ...me, isMe: true };
    const layout: PlayerLayout = { bottom: meWithIsMe };
    const myIndex = gameState.playerOrder.findIndex(pId => pId === me.id);
    const totalPlayers = gameState.playerOrder.length;
    
    const getPlayerById = (id: string) => gameState.players.find(p => p.id === id);
    
    if (myIndex === -1) return { bottom: meWithIsMe };

    // Anti-clockwise order from "me" (bottom): left -> top -> right
    const playerIdsInOrder = gameState.playerOrder;
    
    if (totalPlayers === 2) {
      const topPlayerId = playerIdsInOrder[(myIndex + 1) % totalPlayers];
      layout.top = getPlayerById(topPlayerId);
    }
    if (totalPlayers === 3) {
      const leftPlayerId = playerIdsInOrder[(myIndex + 1) % totalPlayers];
      layout.left = getPlayerById(leftPlayerId);
      const rightPlayerId = playerIdsInOrder[(myIndex + 2) % totalPlayers];
      layout.right = getPlayerById(rightPlayerId);
    }
    if (totalPlayers >= 4) {
      const leftPlayerId = playerIdsInOrder[(myIndex + 1) % totalPlayers];
      layout.left = getPlayerById(leftPlayerId);
      const topPlayerId = playerIdsInOrder[(myIndex + 2) % totalPlayers];
      layout.top = getPlayerById(topPlayerId);
      const rightPlayerId = playerIdsInOrder[(myIndex + 3) % totalPlayers];
      layout.right = getPlayerById(rightPlayerId);
    }

    return layout;
  }, [gameState.playerOrder, gameState.players, me]);
  
    if (!me) {
        return <div className="flex h-screen w-full items-center justify-center text-white font-headline text-xl">Aguardando para entrar no jogo...</div>;
    }
  
  return (
    <div className="relative flex h-screen w-full flex-col overflow-hidden p-2 md:p-4 bg-green-800">
      <header className="absolute top-0 left-0 right-0 p-2 md:p-4 flex justify-between items-start z-20">
         <h1 className="font-headline text-lg md:text-2xl font-bold text-white">
          Rodada {gameState.round}
        </h1>
      </header>

      {/* Main game area grid */}
      <div className="absolute inset-0 grid grid-cols-4 grid-rows-3 md:grid-cols-3 md:grid-rows-3 gap-2">
        
        {/* Top Player */}
        <div className="col-span-4 md:col-start-2 row-start-1 flex justify-center items-start pt-2 md:pt-4">
            {playerLayout.top && <PlayerAvatar player={playerLayout.top} gameState={gameState} />}
        </div>
        
        {/* Left Player */}
        <div className="col-start-1 row-start-2 flex justify-start items-center pl-2 md:pl-8">
            {playerLayout.left && <PlayerAvatar player={playerLayout.left} gameState={gameState} />}
        </div>
        
        {/* Table Area */}
        <div className="col-span-2 md:col-start-2 row-start-2 flex justify-center items-center">
            <TableArea gameState={gameState} playerLayout={playerLayout} />
        </div>
        
        {/* Right Player */}
        <div className="col-start-4 md:col-start-3 row-start-2 flex justify-end items-center pr-2 md:pr-8">
            {playerLayout.right && <PlayerAvatar player={playerLayout.right} gameState={gameState} />}
        </div>
        
        {/* Bottom Player (me) */}
        <div className="col-span-4 md:col-start-2 row-start-3 flex justify-center items-end pb-20 sm:pb-24 md:pb-4">
            {playerLayout.bottom && <PlayerAvatar player={playerLayout.bottom} gameState={gameState} />}
        </div>

      </div>

      {/* Score Summaries - positioned absolutely for flexibility */}
      <div className="absolute inset-0 pointer-events-none">
        {playerLayout.top && (gameState.status === 'playing' || gameState.status === 'trick-end') && (
          <div className="absolute top-[15%] right-1/2 translate-x-1/2 md:top-28 md:right-1/2 md:translate-x-[14rem]">
            <RoundScoreSummary player={playerLayout.top} gameState={gameState} />
          </div>
        )}
        {playerLayout.left && (gameState.status === 'playing' || gameState.status === 'trick-end') && (
          <div className="absolute left-2 top-1/2 -translate-y-1/2 md:left-32 md:top-1/2 md:-translate-y-[10rem]">
            <RoundScoreSummary player={playerLayout.left} gameState={gameState} />
          </div>
        )}
        {playerLayout.right && (gameState.status === 'playing' || gameState.status === 'trick-end') && (
          <div className="absolute right-2 top-1/2 -translate-y-1/2 md:right-32 md:top-1/2 md:-translate-y-[10rem]">
            <RoundScoreSummary player={playerLayout.right} gameState={gameState} />
          </div>
        )}
        {playerLayout.bottom && (gameState.status === 'playing' || gameState.status === 'trick-end') && (
            <div className="absolute bottom-[25%] right-2 sm:bottom-48 sm:right-4">
                <RoundScoreSummary player={playerLayout.bottom} gameState={gameState} />
            </div>
        )}
      </div>
      
      <footer className="absolute bottom-0 left-0 right-0 flex justify-center items-center h-[130px] sm:h-[180px]">
        <PlayerHand cards={me.hand} gameState={gameState} />
      </footer>
    </div>
  );
}
