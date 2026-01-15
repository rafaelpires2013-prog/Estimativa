
'use client';
import { GameState } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { PlayerAvatar } from './player-avatar';
import { Users, Crown, Copy } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { useEffect, useState } from 'react';

interface GameLobbyProps {
  gameState: GameState;
  onStartGame: () => void;
}

export function GameLobby({ gameState, onStartGame }: GameLobbyProps) {
  const [gameUrl, setGameUrl] = useState('');
  const me = gameState.players.find(p => p.isMe);
  const { toast } = useToast();

  useEffect(() => {
    // This ensures window is defined, as it's only available on the client
    setGameUrl(`${window.location.origin}/game/${gameState.id}`);
  }, [gameState.id]);

  const handleCopyLink = () => {
    if (!gameUrl) return;
    navigator.clipboard.writeText(gameUrl).then(() => {
      toast({
        title: 'Link Copiado!',
        description: 'Agora você pode compartilhar o link com seus amigos.',
      });
    }, (err) => {
      console.error('Could not copy text: ', err);
      toast({
        title: 'Erro ao Copiar',
        description: 'Não foi possível copiar o link.',
        variant: 'destructive',
      });
    });
  };

  const canStart = gameState.players.length >= 3;

  return (
    <div className="flex min-h-screen w-full items-center justify-center p-4">
      <Card className="w-full max-w-2xl text-center shadow-xl">
        <CardHeader>
          <CardTitle className="font-headline text-4xl">Sala de Jogo</CardTitle>
          <CardDescription>Compartilhe o código ou o link para seus amigos entrarem. O jogo é para 3 ou 4 jogadores.</CardDescription>
          <div className="pt-4 space-y-4">
            <div className='space-y-1'>
                <Label htmlFor="game-code">Código do Jogo</Label>
                <p id="game-code" className="font-mono text-2xl tracking-widest bg-muted rounded-md p-2 select-all">{gameState.id}</p>
            </div>
             <div className='space-y-1'>
                <Label htmlFor="game-link">Link de Convite</Label>
                <div className="flex w-full items-center space-x-2">
                    <Input id="game-link" type="text" value={gameUrl} readOnly />
                    <Button type="button" size="icon" onClick={handleCopyLink} disabled={!gameUrl}>
                        <Copy className="h-4 w-4" />
                        <span className="sr-only">Copiar Link</span>
                    </Button>
                </div>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <h3 className="text-lg font-bold mb-4 flex items-center justify-center gap-2">
            <Users className="h-5 w-5" /> Jogadores ({gameState.players.length}/4)
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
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
            <Button size="lg" className="mt-8" onClick={onStartGame} disabled={!canStart}>
              { canStart ? 'Iniciar Jogo' : 'Aguardando Jogadores...' }
            </Button>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
