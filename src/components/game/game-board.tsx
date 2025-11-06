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

  // Mapeia jogadores para posições na tela para uso consistente
  const playerLayout: PlayerLayout = useMemo(() => {
    if (!me) return {};
    
    const meWithIsMe = { ...me, isMe: true };
    const layout: PlayerLayout = { bottom: meWithIsMe };
    const myIndex = gameState.playerOrder.findIndex(pId => pId === me.id);
    const totalPlayers = gameState.playerOrder.length;
    
    const getPlayerById = (id: string) => gameState.players.find(p => p.id === id);
    
    if (myIndex === -1) return { bottom: meWithIsMe };

    // Ordem: eu -> esquerda -> topo -> direita (anti-horário)
    if (totalPlayers === 2) {
        const topPlayerId = gameState.playerOrder[(myIndex + 1) % totalPlayers];
        layout.top = getPlayerById(topPlayerId);
    }
    if (totalPlayers === 3) {
      const leftPlayerId = gameState.playerOrder[(myIndex + 1) % totalPlayers];
      layout.left = getPlayerById(leftPlayerId); // Para 3 jogadores, 'left' fica no topo esquerdo
      
      const rightPlayerId = gameState.playerOrder[(myIndex + 2) % totalPlayers];
      layout.right = getPlayerById(rightPlayerId); // e 'right' no topo direito
    }
    if (totalPlayers === 4) {
      const leftPlayerId = gameState.playerOrder[(myIndex + 1) % totalPlayers];
      layout.left = getPlayerById(leftPlayerId);

      const topPlayerId = gameState.playerOrder[(myIndex + 2) % totalPlayers];
      layout.top = getPlayerById(topPlayerId);
      
      const rightPlayerId = gameState.playerOrder[(myIndex + 3) % totalPlayers];
      layout.right = getPlayerById(rightPlayerId);
    }
    
    // Quick fix for 3 players layout where right becomes top-right and left becomes top-left
    if (totalPlayers === 3) {
        layout.top = undefined; // No player directly on top
    }


    return layout;
  }, [gameState.playerOrder, gameState.players, me]);
  
    if (!me) {
        return <div className="flex h-screen w-full items-center justify-center text-white font-headline text-xl">Aguardando para entrar no jogo...</div>;
    }
  
  return (
    <div className="relative flex h-screen w-full flex-col overflow-hidden p-4 bg-green-800">
      <header className="absolute top-0 left-0 right-0 p-4 flex justify-between items-start">
         <h1 className="font-headline text-2xl font-bold text-white">
          Rodada {gameState.round}
        </h1>
      </header>

      <div className="relative flex-grow flex items-center justify-center">
        {/* Sumários de pontuação da rodada */}
         {playerLayout.top && (gameState.status === 'playing' || gameState.status === 'trick-end') && (
          <div className="absolute top-32 right-1/2 translate-x-[14rem]">
            <RoundScoreSummary player={playerLayout.top} gameState={gameState} />
          </div>
        )}
        {playerLayout.left && (gameState.status === 'playing' || gameState.status === 'trick-end') && (
          <div className="absolute left-32 top-1/2 -translate-y-[10rem]">
            <RoundScoreSummary player={playerLayout.left} gameState={gameState} />
          </div>
        )}
        {playerLayout.right && (gameState.status === 'playing' || gameState.status === 'trick-end') && (
          <div className="absolute right-32 top-1/2 -translate-y-[10rem]">
            <RoundScoreSummary player={playerLayout.right} gameState={gameState} />
          </div>
        )}
        {playerLayout.bottom && (gameState.status === 'playing' || gameState.status === 'trick-end') && (
            <div className="absolute bottom-48 right-4">
                <RoundScoreSummary player={playerLayout.bottom} gameState={gameState} />
            </div>
        )}

        <div className="grid grid-cols-3 grid-rows-3 w-full h-full max-w-7xl mx-auto">
          {/* Jogador de Cima */}
          <div className="col-start-2 row-start-1 flex justify-center items-start pt-8">
            {playerLayout.top && <PlayerAvatar player={playerLayout.top} gameState={gameState} />}
          </div>
          
          {/* Jogador da Esquerda */}
          <div className="col-start-1 row-start-2 flex justify-start items-center pl-8">
             {playerLayout.left && <PlayerAvatar player={playerLayout.left} gameState={gameState} />}
          </div>
          
          {/* Área da Mesa */}
          <div className="col-start-2 row-start-2 flex justify-center items-center">
              <TableArea gameState={gameState} playerLayout={playerLayout} />
          </div>

          {/* Jogador da Direita */}
          <div className="col-start-3 row-start-2 flex justify-end items-center pr-8">
             {playerLayout.right && <PlayerAvatar player={playerLayout.right} gameState={gameState} />}
          </div>
          
          {/* Jogador Principal */}
          <div className="col-span-3 col-start-1 row-start-3 flex justify-center items-end pb-4">
             {playerLayout.bottom && <PlayerAvatar player={playerLayout.bottom} gameState={gameState} />}
          </div>
        </div>
      </div>
      
      <footer className="absolute bottom-0 left-0 right-0 flex justify-center items-center pb-8 h-[180px]">
        <PlayerHand cards={me.hand} gameState={gameState} />
      </footer>
    </div>
  );
}
