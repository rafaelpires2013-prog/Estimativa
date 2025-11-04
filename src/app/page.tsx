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
        title: 'Player Name Required',
        description: 'Please enter your name to create a game.',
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
        title: 'Player Name Required',
        description: 'Please enter your name to join a game.',
        variant: 'destructive',
      });
      return;
    }
    if (!gameId.trim()) {
      toast({
        title: 'Game Code Required',
        description: 'Please enter a game code to join.',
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
          Card Estimator
        </h1>
        <div className="flex gap-2 items-center">
          <Icons.diamond className="h-10 w-10 text-destructive" />
          <Icons.club className="h-10 w-10 text-primary" />
        </div>
      </div>
      <Card className="w-full max-w-md shadow-2xl">
        <CardHeader>
          <CardTitle className="font-headline text-3xl">Game Lobby</CardTitle>
          <CardDescription>Create a new game or join an existing one.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="player-name">Your Name</Label>
            <Input
              id="player-name"
              placeholder="e.g., Alex"
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
            />
          </div>
          <Button className="w-full" size="lg" onClick={handleCreateGame}>
            Create New Game
          </Button>
          <div className="relative my-4">
            <Separator />
            <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-card px-2 text-sm text-muted-foreground">OR</span>
          </div>
          <div className="space-y-2">
            <Label htmlFor="game-id">Game Code</Label>
            <Input
              id="game-id"
              placeholder="Enter game code"
              value={gameId}
              onChange={(e) => setGameId(e.target.value)}
            />
          </div>
           <Button className="w-full" variant="secondary" size="lg" onClick={handleJoinGame}>
            Join Game
          </Button>
        </CardContent>
         <CardFooter>
          <p className="text-xs text-muted-foreground text-center w-full">
            Based on the classic card game Estimativa.
          </p>
        </CardFooter>
      </Card>
    </main>
  );
}
