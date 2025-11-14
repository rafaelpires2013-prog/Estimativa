'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Icons } from '@/components/icons';
import { useToast } from '@/hooks/use-toast';
import { useAuth, useFirebase, useUser } from '@/firebase';
import { signInAnonymously } from 'firebase/auth';
import { doc, setDoc, getDoc, serverTimestamp } from 'firebase/firestore';
import { createDeck, shuffleDeck } from '@/lib/game';
import { type GameState } from '@/lib/types';
import { RulesModal } from '@/components/game/rules-modal';
import { Loader2 } from 'lucide-react';

export default function HomePage() {
  const [playerName, setPlayerName] = useState('');
  const [gameId, setGameId] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [isJoining, setIsJoining] = useState(false);
  const [showRules, setShowRules] = useState(false);
  const [showOnlineSection, setShowOnlineSection] = useState(false);
  const [authAttempted, setAuthAttempted] = useState(false); // New state to track auth attempt

  const router = useRouter();
  const { toast } = useToast();
  const { auth, firestore } = useFirebase();
  const { user, isUserLoading } = useUser();

  useEffect(() => {
    // This effect handles the anonymous sign-in logic.
    // It will only attempt to sign in if:
    // 1. Auth service is ready (`auth` is available).
    // 2. We are not currently in the middle of an auth state change (`!isUserLoading`).
    // 3. There is no user object (`!user`).
    // 4. We haven't already attempted to sign in (`!authAttempted`).
    if (auth && !isUserLoading && !user && !authAttempted) {
      setAuthAttempted(true); // Mark that we are attempting to sign in.
      signInAnonymously(auth).catch((error) => {
        console.error("Anonymous sign-in failed:", error);
        toast({
          title: 'Authentication Failed',
          description: 'Could not connect to the game service.',
          variant: 'destructive',
        });
        setAuthAttempted(false); // Reset on failure to allow retry if needed.
      });
    }
  }, [auth, user, isUserLoading, authAttempted, toast]);


  useEffect(() => {
    const storedPlayerName = localStorage.getItem('playerName');
    if (storedPlayerName) {
      setPlayerName(storedPlayerName);
    }
  }, []);
  
  const handleOfflineGame = () => {
    if (!playerName.trim()) {
      toast({
        title: 'Nome do Jogador Necessário',
        description: 'Por favor, insira seu nome para jogar.',
        variant: 'destructive',
      });
      return;
    }
    localStorage.setItem('playerName', playerName);
    router.push('/game/offline');
  };

  const handleCreateGame = async () => {
    if (!playerName.trim()) {
      toast({
        title: 'Nome do Jogador Necessário',
        description: 'Por favor, insira seu nome para criar um jogo.',
        variant: 'destructive',
      });
      return;
    }
     if (!user) {
      toast({
        title: 'Aguardando autenticação',
        description: 'Por favor, aguarde um momento e tente novamente.',
        variant: 'destructive',
      });
      return;
    }

    setIsCreating(true);
    const newGameId = Math.random().toString(36).substring(2, 9);
    localStorage.setItem('playerName', playerName);

    try {
      const initialGameState: Partial<GameState> = {
        id: newGameId,
        players: [],
        playerOrder: [],
        deck: shuffleDeck(createDeck()),
        round: 0,
        currentTurnPlayerId: null,
        roundStartPlayerId: '', // Will be set by the first player joining
        status: 'lobby',
        currentTrick: { leadSuit: null, cards: [], winnerId: null },
        pastTricks: [],
        scores: {},
        bids: {},
        totalScores: {},
        createdAt: serverTimestamp(),
      };

      const gameRef = doc(firestore, 'gameRooms', newGameId);
      await setDoc(gameRef, initialGameState);
      
      router.push(`/game/${newGameId}`);

    } catch (error) {
      console.error("Error creating game:", error);
      toast({
        title: 'Erro ao Criar Jogo',
        description: 'Não foi possível criar la sala. Tente novamente.',
        variant: 'destructive',
      });
      setIsCreating(false);
    }
  };

  const handleJoinGame = async () => {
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
    if (!user) {
      toast({
        title: 'Aguardando autenticação',
        description: 'Por favor, aguarde um momento e tente novamente.',
        variant: 'destructive',
      });
      return;
    }

    setIsJoining(true);
    localStorage.setItem('playerName', playerName);

    try {
      const gameRef = doc(firestore, 'gameRooms', gameId);
      const gameSnap = await getDoc(gameRef);

      if (!gameSnap.exists()) {
        toast({
          title: 'Jogo não encontrado',
          description: 'Verifique o código e tente novamente.',
          variant: 'destructive',
        });
        setIsJoining(false);
        return;
      }
      
      router.push(`/game/${gameId}`);

    } catch (error) {
       console.error("Error joining game:", error);
      toast({
        title: 'Erro ao Entrar no Jogo',
        description: 'Não foi possível entrar na sala. Tente novamente.',
        variant: 'destructive',
      });
       setIsJoining(false);
    }
  };
  
  const isLoading = isUserLoading && !user;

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
          <CardTitle className="font-headline text-3xl">Bem-vindo!</CardTitle>
          <CardDescription>Escolha um modo de jogo ou aprenda as regras.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="player-name">Seu Nome</Label>
            <Input
              id="player-name"
              placeholder="Ex: Alex"
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              disabled={isLoading}
            />
          </div>
          
          {!showOnlineSection ? (
             <div className="space-y-3 pt-2">
                <Button className="w-full" size="lg" onClick={() => setShowOnlineSection(true)} disabled={isLoading}>
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Autenticando...
                    </>
                  ): 'Jogar Online'}
                </Button>
                 <Button className="w-full" size="lg" variant="secondary" onClick={handleOfflineGame}>
                  Treinar Sozinho
                </Button>
                <Button className="w-full" size="lg" variant="outline" onClick={() => setShowRules(true)}>
                  Regras do Jogo
                </Button>
            </div>
          ) : (
            <>
              <Button className="w-full" size="lg" onClick={handleCreateGame} disabled={isCreating || isJoining || isLoading}>
                {isCreating ? (
                  <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Criando...</>
                ) : 'Criar Novo Jogo Online'}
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
                  disabled={isCreating || isJoining || isLoading}
                />
              </div>
              <Button className="w-full" variant="secondary" size="lg" onClick={handleJoinGame} disabled={isJoining || isCreating || isLoading}>
                 {isJoining ? (
                   <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Entrando...</>
                 ) : 'Entrar no Jogo'}
              </Button>
               <Button className="w-full mt-4" variant="link" size="sm" onClick={() => setShowOnlineSection(false)}>
                Voltar
              </Button>
            </>
          )}

        </CardContent>
         <CardFooter>
          <p className="text-xs text-muted-foreground text-center w-full">
            Baseado no clássico jogo de cartas Estimativa.
          </p>
        </CardFooter>
      </Card>
      <RulesModal isOpen={showRules} onClose={() => setShowRules(false)} />
    </main>
  );
}
