'use client';
import { GameState, Player, Card } from '@/lib/types';
import { PlayerAvatar } from './player-avatar';
import { PlayerHand } from './player-hand';
import { TableArea } from './table-area';
import { Scoreboard } from './scoreboard';
import { cn } from '@/lib/utils';

interface GameBoardProps {
  gameState: GameState;
}

export function GameBoard({ gameState }: GameBoardProps) {
  const me = gameState.players.find(p => p.isMe);
  if (!me) return <div>Erro: Jogador atual não encontrado.</div>;

  const otherPlayers = gameState.players.filter(p => !p.isMe);
  // This logic places players around the table relative to 'me'
  const myIndex = gameState.players.findIndex(p => p.isMe);
  const totalPlayers = gameState.players.length;

  const getPlayerAtPosition = (offset: number) => {
    const playerIndex = (myIndex + offset + totalPlayers) % totalPlayers;
    return gameState.players[playerIndex];
  };

  const topPlayer = totalPlayers >= 3 ? getPlayerAtPosition(Math.floor(totalPlayers/2)) : null;
  const leftPlayer = totalPlayers >= 2 ? getPlayerAtPosition(totalPlayers - 1) : null;
  const rightPlayer = totalPlayers >= 4 ? getPlayerAtPosition(1) : null;
  // A more complex layout would be needed for > 4 players to look good.
  // This is a simplified setup.

  return (
    <div className="relative flex h-screen w-full flex-col overflow-hidden p-4 bg-gradient-to-br from-background to-blue-50/50">
      <header className="absolute top-0 left-0 right-0 p-4 flex justify-between items-start">
         <h1 className="font-headline text-2xl font-bold">
          Rodada {gameState.round}
        </h1>
        <Scoreboard gameState={gameState} />
      </header>

      <div className="relative flex-grow flex items-center justify-center">
        <div className="grid grid-cols-3 grid-rows-3 w-full h-full max-w-7xl mx-auto">
          {/* Top Player */}
          <div className="col-start-2 row-start-1 flex justify-center items-start pt-8">
            {topPlayer && !topPlayer.isMe && <PlayerAvatar player={topPlayer} gameState={gameState} />}
          </div>
          
          {/* Left Player */}
          <div className="col-start-1 row-start-2 flex justify-start items-center pl-8">
             {leftPlayer && !leftPlayer.isMe && <PlayerAvatar player={leftPlayer} gameState={gameState} />}
          </div>
          
          {/* Table Area */}
          <div className="col-start-2 row-start-2 flex justify-center items-center">
              <TableArea gameState={gameState} />
          </div>

          {/* Right Player */}
          <div className="col-start-3 row-start-2 flex justify-end items-center pr-8">
             {rightPlayer && !rightPlayer.isMe && <PlayerAvatar player={rightPlayer} gameState={gameState} />}
          </div>
          
          {/* Main Player */}
          <div className="col-span-3 col-start-1 row-start-3 flex justify-center items-end pb-4">
             <PlayerAvatar player={me} gameState={gameState} />
          </div>
        </div>
      </div>
      
      <footer className="absolute bottom-0 left-0 right-0 flex justify-center pb-20">
        <PlayerHand cards={me.hand} gameState={gameState} />
      </footer>
    </div>
  );
}
