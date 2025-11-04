'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Icons } from '@/components/icons';
import { useToast } from '@/hooks/use-toast';

export default function HomePage() {
  const [playerName, setPlayerName] = useState('');
  const [gameId, setGameId] = useState('');
  const router = useRouter();
  const { toast } = useToast();

  const handleCreateGame = () => {
    if (!playerName.trim()) {
      toast({
        title: 'Nome do Jogador Necessário',
        description: 'Por favor, insira seu nome para criar um jogo.',
        variant: 'destructive',
      });
      return;
    }
    const newGameId = Math.random().toString(36).substring(2, 9);
    localStorage.setItem('playerName', playerName);
    router.push(`/game/${newGameId}`);
  };

  const handleJoinGame = () => {
    if (!playerName.trim()) {
       toast({
        title: 'Nome do Jogador Necessário',
        description: 'Por favor, insira seu nome para entrar em um jogo.',
        variant: 'destructive',
      });
      return;
    }
    if (!gameId.trim()) {
      toast({
        title: 'Código do Jogo Necessário',
        description: 'Por favor, insira o código do jogo para entrar.',
        variant: 'destructive',
      });
      return;
    }
    localStorage.setItem('playerName', playerName);
    router.push(`/game/${gameId}`);
  };

  return (
    <main className="flex min-h-screen w-full flex-col items-center justify-center bg-background p-4">
      <div className="absolute inset-0 -z-10 h-full w-full bg-[radial-gradient(#e5e7eb_1px,transparent_1px)] [background-size:16px_16px]"></div>
       <div className="flex items-center gap-4 mb-8 text-center">
        <div className="flex gap-2 items-center">
          <Icons.spade className="h-10 w-10 text-primary" />
          <Icons.heart className="h-10 w-10 text-destructive" />
        </div>
        <h1 className="font-headline text-5xl font-bold tracking-tight text-foreground">
          Estimativa
        </h1>
        <div className="flex gap-2 items-center">
          <Icons.diamond className="h-10 w-10 text-destructive" />
          <Icons.club className="h-10 w-10 text-primary" />
        </div>
      </div>
      <Card className="w-full max-w-md shadow-2xl">
        <CardHeader>
          <CardTitle className="font-headline text-3xl">Lobby do Jogo</CardTitle>
          <CardDescription>Crie um novo jogo ou junte-se a um existente.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="player-name">Seu Nome</Label>
            <Input
              id="player-name"
              placeholder="Ex: Alex"
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
            />
          </div>
          <Button className="w-full" size="lg" onClick={handleCreateGame}>
            Criar Novo Jogo
          </Button>
          <div className="relative my-4">
            <Separator />
            <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-card px-2 text-sm text-muted-foreground">OU</span>
          </div>
          <div className="space-y-2">
            <Label htmlFor="game-id">Código do Jogo</Label>
            <Input
              id="game-id"
              placeholder="Digite o código do jogo"
              value={gameId}
              onChange={(e) => setGameId(e.target.value)}
            />
          </div>
           <Button className="w-full" variant="secondary" size="lg" onClick={handleJoinGame}>
            Entrar no Jogo
          </Button>
        </CardContent>
         <CardFooter>
          <p className="text-xs text-muted-foreground text-center w-full">
            Baseado no clássico jogo de cartas Estimativa.
          </p>
        </CardFooter>
      </Card>
    </main>
  );
}
