'use client';
import { GameState, Player, Card } from '@/lib/types';
import { PlayerAvatar } from './player-avatar';
import { PlayerHand } from './player-hand';
import { TableArea } from './table-area';
import { Scoreboard } from './scoreboard';
import { cn } from '@/lib/utils';

interface GameBoardProps {
  gameState: GameState;
  onPlayCard: (card: Card) => void;
}

export function GameBoard({ gameState, onPlayCard }: GameBoardProps) {
  const me = gameState.players.find(p => p.isMe);
  if (!me) return <div>Error: Current player not found.</div>;

  const otherPlayers = gameState.players.filter(p => !p.isMe);
  const topPlayer = otherPlayers.length > 0 ? otherPlayers[0] : null;
  const leftPlayer = otherPlayers.length > 1 ? otherPlayers[1] : null;
  const rightPlayer = otherPlayers.length > 2 ? otherPlayers[2] : null;
  // This layout supports up to 4 players for simplicity. More complex layouts needed for 5-6.

  return (
    <div className="relative flex h-screen w-full flex-col overflow-hidden p-4 bg-gradient-to-br from-background to-blue-50/50">
      <header className="absolute top-0 left-0 right-0 p-4 flex justify-between items-start">
         <h1 className="font-headline text-2xl font-bold">
          Round {gameState.round}
        </h1>
        <Scoreboard gameState={gameState} />
      </header>

      <div className="relative flex-grow flex items-center justify-center">
        <div className="grid grid-cols-3 grid-rows-3 w-full h-full max-w-7xl mx-auto">
          {/* Top Player */}
          <div className="col-start-2 row-start-1 flex justify-center items-start pt-8">
            {topPlayer && <PlayerAvatar player={topPlayer} gameState={gameState} />}
          </div>
          
          {/* Left Player */}
          <div className="col-start-1 row-start-2 flex justify-start items-center pl-8">
             {leftPlayer && <PlayerAvatar player={leftPlayer} gameState={gameState} />}
          </div>
          
          {/* Table Area */}
          <div className="col-start-2 row-start-2 flex justify-center items-center">
              <TableArea gameState={gameState} />
          </div>

          {/* Right Player */}
          <div className="col-start-3 row-start-2 flex justify-end items-center pr-8">
             {rightPlayer && <PlayerAvatar player={rightPlayer} gameState={gameState} />}
          </div>
          
          {/* Main Player */}
          <div className="col-span-3 col-start-1 row-start-3 flex justify-center items-end pb-4">
             <PlayerAvatar player={me} gameState={gameState} />
          </div>
        </div>
      </div>
      
      <footer className="absolute bottom-0 left-0 right-0 flex justify-center pb-20">
        <PlayerHand cards={me.hand} onPlayCard={onPlayCard} gameState={gameState} />
      </footer>
    </div>
  );
}
