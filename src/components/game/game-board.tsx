
'use client';
import { GameState, Player, Card } from '@/lib/types';
import { PlayerHand } from './player-hand';
import { TableArea } from './table-area';
import { useMemo } from 'react';
import { RoundScoreSummary } from './round-score-summary';
import { BiddingModal } from './bidding-modal';
import { cn } from '@/lib/utils';

interface GameBoardProps {
  gameState: GameState & { user?: { uid: string } };
  onCardClick: (card: Card) => void;
  onPlaceBid: (playerId: string, bid: number) => void;
  offlineTimeLeft?: number;
}

export type PlayerPosition = 'bottom' | 'left' | 'top' | 'right';
export type PlayerLayout = {
  [key in PlayerPosition]?: Player & { isMe?: boolean };
};

export function GameBoard({ gameState, onCardClick, onPlaceBid, offlineTimeLeft }: GameBoardProps) {
  const me = useMemo(() => {
    if (!gameState.user || !gameState.players) return null;
    return gameState.players.find(p => p.id === gameState.user!.uid);
  }, [gameState.players, gameState.user]);

  const playerLayout: PlayerLayout = useMemo(() => {
    if (!me || !gameState.playerOrder?.length) return {};
  
    const meWithIsMe = { ...me, isMe: true };
    const myIndex = gameState.playerOrder.indexOf(me.id);
    if (myIndex === -1) {
      // Se 'me' não está na ordem dos jogadores, apenas me renderiza na parte inferior.
      return { bottom: meWithIsMe };
    }
  
    const totalPlayers = gameState.playerOrder.length;
    const layout: PlayerLayout = { bottom: meWithIsMe };
    const getPlayerById = (id: string) => gameState.players.find(p => p.id === id);
  
    // Esta é a correção crucial: A lógica de posicionamento deve ser baseada
    // na ordem relativa dos jogadores, não em como eles são renderizados na tela.
    // A ordem de renderização (sentido horário) é: Esquerda -> Topo -> Direita.
    
    // Jogador à esquerda: O próximo na ordem de jogo depois de mim.
    const leftPlayerId = gameState.playerOrder[(myIndex + 1) % totalPlayers];
    layout.left = getPlayerById(leftPlayerId);
  
    // Jogador no topo: O segundo depois de mim.
    if (totalPlayers > 2) {
      const topPlayerId = gameState.playerOrder[(myIndex + 2) % totalPlayers];
      layout.top = getPlayerById(topPlayerId);
    }
  
    // Jogador à direita: O terceiro depois de mim (ou o anterior, dependendo do total de jogadores).
    if (totalPlayers > 3) {
      const rightPlayerId = gameState.playerOrder[(myIndex + 3) % totalPlayers];
      layout.right = getPlayerById(rightPlayerId);
    } else if (totalPlayers === 3) {
      // Em um jogo de 3, a ordem é Você -> Esquerda -> Direita.
      // O jogador à direita é o segundo depois de você.
      const rightPlayerId = gameState.playerOrder[(myIndex + 2) % totalPlayers];
      // O jogador do topo é o mesmo que o da direita neste layout.
      layout.top = getPlayerById(rightPlayerId);
    }
    
    return layout;
  }, [gameState.playerOrder, gameState.players, me]);
  
    if (!me) {
        return <div className="flex h-screen w-full items-center justify-center text-white font-headline text-xl">Aguardando para entrar no jogo...</div>;
    }
  
  return (
    <div className="relative flex h-screen w-full flex-col bg-green-800 p-2 md:p-4 overflow-hidden">
      <header className="absolute right-4 top-1 z-20">
        <h1 className="font-headline text-3xl font-bold text-white drop-shadow-lg">
            Rodada {gameState.round}
        </h1>
      </header>

      {gameState.status === 'bidding' && <BiddingModal gameState={gameState} onPlaceBid={onPlaceBid} offlineTimeLeft={offlineTimeLeft} />}
      
      <div className="absolute inset-0 flex items-center justify-center">
        <TableArea gameState={gameState} playerLayout={playerLayout} />
      </div>

      <div className="absolute inset-2 md:inset-4 pointer-events-none">
        {/* Player Summaries */}
        {playerLayout.top && (
          <div className="absolute top-0 left-1/2 -translate-x-1/2">
            <RoundScoreSummary player={playerLayout.top} gameState={gameState} />
          </div>
        )}
        {playerLayout.left && (
          <div className={cn("absolute top-1/3 -translate-y-1/2", "left-0 -translate-x-8")}>
            <RoundScoreSummary player={playerLayout.left} gameState={gameState} />
          </div>
        )}
         {playerLayout.right && (
          <div className={cn("absolute top-1/3 -translate-y-1/2", "right-0 translate-x-8")}>
            <RoundScoreSummary player={playerLayout.right} gameState={gameState} />
          </div>
        )}
        {playerLayout.bottom && (
          <div className={cn("absolute bottom-1", "left-1 -translate-x-8")}>
            <RoundScoreSummary player={playerLayout.bottom} gameState={gameState} />
          </div>
        )}
      </div>
      
      <footer className="absolute bottom-0 left-0 right-0 z-20 h-[150px] sm:h-[200px]">
        <PlayerHand cards={me.hand} gameState={gameState} onCardClick={onCardClick} />
      </footer>
    </div>
  );
}
