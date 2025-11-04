'use client';
import { GameState } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { PlayerAvatar } from './player-avatar';
import { Users, Crown } from 'lucide-react';

interface GameLobbyProps {
  gameState: GameState;
  onStartGame: () => void;
}

export function GameLobby({ gameState, onStartGame }: GameLobbyProps) {
  const me = gameState.players.find(p => p.isMe);

  return (
    <div className="flex min-h-screen w-full items-center justify-center p-4">
      <Card className="w-full max-w-2xl text-center shadow-xl">
        <CardHeader>
          <CardTitle className="font-headline text-4xl">Game Room</CardTitle>
          <CardDescription>Waiting for the host to start the game.</CardDescription>
          <div className="pt-2">
            <p className="text-sm font-semibold">Game Code:</p>
            <p className="font-mono text-2xl tracking-widest bg-muted rounded-md p-2 select-all">{gameState.id}</p>
          </div>
        </CardHeader>
        <CardContent>
          <h3 className="text-lg font-bold mb-4 flex items-center justify-center gap-2">
            <Users className="h-5 w-5" /> Players ({gameState.players.length}/6)
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-8">
            {gameState.players.map(player => (
              <div key={player.id} className="relative">
                {player.isHost && (
                  <div className="absolute -top-3 -right-3 bg-amber-400 text-white p-1.5 rounded-full z-10">
                    <Crown className="h-5 w-5" />
                  </div>
                )}
                <PlayerAvatar player={player} gameState={gameState} />
              </div>
            ))}
          </div>
          {me?.isHost && (
            <Button size="lg" className="mt-8" onClick={onStartGame} disabled={gameState.players.length < 3}>
              {gameState.players.length < 3 ? `Need at least 3 players` : 'Start Game'}
            </Button>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
