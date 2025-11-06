'use client';
import { GameState, Player, Card } from '@/lib/types';
import { PlayerAvatar } from './player-avatar';
import { PlayerHand } from './player-hand';
import { TableArea } from './table-area';
import { cn } from '@/lib/utils';
import { useMemo } from 'react';
import { RoundScoreSummary } from './round-score-summary';


interface GameBoardProps {
  gameState: GameState;
}

export type PlayerPosition = 'bottom' | 'left' | 'top' | 'right';
export type PlayerLayout = {
  [key in PlayerPosition]?: Player;
};

export function GameBoard({ gameState }: GameBoardProps) {
  const me = gameState.players.find(p => p.isMe);
  if (!me) return <div>Erro: Jogador atual não encontrado.</div>;
  
  // Mapeia jogadores para posições na tela para uso consistente
  const playerLayout: PlayerLayout = useMemo(() => {
    const layout: PlayerLayout = { bottom: me };
    const myIndex = gameState.players.findIndex(p => p.isMe);
    const totalPlayers = gameState.players.length;

    // Simplificado para 3 jogadores
    if (totalPlayers === 3) {
      const leftPlayerIndex = (myIndex + 2) % totalPlayers;
      layout.left = gameState.players[leftPlayerIndex];

      const rightPlayerIndex = (myIndex + 1) % totalPlayers;
      layout.top = gameState.players[rightPlayerIndex]; // Em um layout de 3, o jogador à direita fica no topo
    }
    // Adicionar lógica para 2, 4, etc. se necessário

    return layout;
  }, [gameState.players, me]);
  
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

          {/* Jogador da Direita (vazio em um jogo de 3) */}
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
