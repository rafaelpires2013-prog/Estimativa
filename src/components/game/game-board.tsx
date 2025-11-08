
'use client';
import { GameState, Player, Card } from '@/lib/types';
import { PlayerHand } from './player-hand';
import { TableArea } from './table-area';
import { useMemo } from 'react';
import { RoundScoreSummary } from './round-score-summary';
import { BiddingModal } from './bidding-modal';

interface GameBoardProps {
  gameState: GameState & { user?: { uid: string } };
  onCardClick: (card: Card) => void;
  onPlaceBid: (playerId: string, bid: number) => void;
  selectedCardId?: string | null;
}

export type PlayerPosition = 'bottom' | 'left' | 'top' | 'right';
export type PlayerLayout = {
  [key in PlayerPosition]?: Player & { isMe?: boolean };
};

export function GameBoard({ gameState, onCardClick, onPlaceBid, selectedCardId }: GameBoardProps) {
  const me = useMemo(() => {
    if (!gameState.user || !gameState.players) return null;
    return gameState.players.find(p => p.id === gameState.user!.uid);
  }, [gameState.players, gameState.user]);

  const playerLayout: PlayerLayout = useMemo(() => {
    if (!me || !gameState.playerOrder.length) return {};
    
    const meWithIsMe = { ...me, isMe: true };
    const layout: PlayerLayout = { bottom: meWithIsMe };
    const myIndex = gameState.playerOrder.indexOf(me.id);
    const totalPlayers = gameState.playerOrder.length;
    
    const getPlayerById = (id: string) => gameState.players.find(p => p.id === id);
    
    if (myIndex === -1) return { bottom: meWithIsMe };

    // Horário (Clockwise)
    if (totalPlayers === 2) {
      const topPlayerId = gameState.playerOrder[(myIndex + 1) % totalPlayers];
      layout.top = getPlayerById(topPlayerId);
    }
    if (totalPlayers === 3) {
      // Sentido Horário: Direita -> Topo -> Esquerda
      const rightPlayerId = gameState.playerOrder[(myIndex + 1) % totalPlayers];
      layout.right = getPlayerById(rightPlayerId);
      const leftPlayerId = gameState.playerOrder[(myIndex + 2) % totalPlayers]; // Este é o jogador do "topo" no layout de 3
      layout.left = getPlayerById(leftPlayerId);
    }
    if (totalPlayers >= 4) {
       // Sentido Horário: Direita -> Topo -> Esquerda
      const rightPlayerId = gameState.playerOrder[(myIndex + 1) % totalPlayers];
      layout.right = getPlayerById(rightPlayerId);
      const topPlayerId = gameState.playerOrder[(myIndex + 2) % totalPlayers];
      layout.top = getPlayerById(topPlayerId);
      const leftPlayerId = gameState.playerOrder[(myIndex + 3) % totalPlayers];
      layout.left = getPlayerById(leftPlayerId);
    }

    return layout;
  }, [gameState.playerOrder, gameState.players, me]);
  
    if (!me) {
        return <div className="flex h-screen w-full items-center justify-center text-white font-headline text-xl">Aguardando para entrar no jogo...</div>;
    }
  
  return (
    <div className="relative flex h-screen w-full flex-col overflow-hidden bg-green-800 p-2 md:p-4">
      <header className="absolute left-4 top-1 z-20">
        <h1 className="font-headline text-3xl font-bold text-white drop-shadow-lg">
            Rodada {gameState.round}
        </h1>
      </header>

      {gameState.status === 'bidding' && <BiddingModal gameState={gameState} onPlaceBid={onPlaceBid} />}
      
      <div className="absolute inset-0 flex items-center justify-center">
        <TableArea gameState={gameState} playerLayout={playerLayout} />
      </div>

      <div className="absolute inset-2 md:inset-4 pointer-events-none">
        {/* Player Summaries */}
        {playerLayout.top && (
          <div className="absolute top-2 sm:top-4 left-1/2 -translate-x-1/2">
            <RoundScoreSummary player={playerLayout.top} gameState={gameState} />
          </div>
        )}
        {playerLayout.left && (
          <div className="absolute left-4 top-1/3 -translate-y-1/2">
            <RoundScoreSummary player={playerLayout.left} gameState={gameState} />
          </div>
        )}
         {playerLayout.right && (
          <div className="absolute right-4 top-1/3 -translate-y-1/2">
            <RoundScoreSummary player={playerLayout.right} gameState={gameState} />
          </div>
        )}
        {playerLayout.bottom && (
          <div className="absolute bottom-4 left-4">
            <RoundScoreSummary player={playerLayout.bottom} gameState={gameState} />
          </div>
        )}
      </div>
      
      <footer className="absolute bottom-0 left-0 right-0 flex justify-center items-center h-[82px] sm:h-[106px]">
        <PlayerHand cards={me.hand} gameState={gameState} onCardClick={onCardClick} selectedCardId={selectedCardId} />
      </footer>
    </div>
  );
}
