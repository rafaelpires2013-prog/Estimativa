
'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Icons } from '@/components/icons';
import { useToast } from '@/hooks/use-toast';
import { useAuth, useUser } from '@/firebase';
import { signInAnonymously } from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { RulesModal } from '@/components/game/rules-modal';
import { NewRulesModal } from '@/components/game/new-rules-modal'; // Importando o novo modal
import { Loader2 } from 'lucide-react';
import { createDeck, shuffleDeck } from '@/lib/game';
import { GameState } from '@/lib/types';
import { getFirestore } from 'firebase/firestore';
import { Badge } from '@/components/ui/badge';


export default function HomePage() {
  const [playerName, setPlayerName] = useState('');
  const [gameId, setGameId] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [isJoining, setIsJoining] = useState(false);
  const [showRules, setShowRules] = useState(false);
  const [showNewRules, setShowNewRules] = useState(false); // Estado para o novo modal
  const [showOnlineSection, setShowOnlineSection] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const router = useRouter();
  const { toast } = useToast();
  const auth = useAuth();
  const { user, isUserLoading } = useUser();

  useEffect(() => {
    // A condição foi simplificada para `!user` para garantir que a tentativa de login anônimo
    // ocorra assim que o `auth` estiver pronto e se não houver um usuário, evitando loops.
    if (auth && !user) {
      signInAnonymously(auth).catch((error) => {
        console.error("Anonymous sign-in failed:", error);
        toast({
          title: 'Authentication Failed',
          description: 'Could not connect to the game service.',
          variant: 'destructive',
        });
      });
    }
  }, [user, auth, toast]);

  useEffect(() => {
    const storedPlayerName = localStorage.getItem('playerName');
    if (storedPlayerName) {
      setPlayerName(storedPlayerName);
    }
    // Pre-load notification sound
    audioRef.current = new Audio('https://cdn.pixabay.com/download/audio/2021/08/04/audio_bb630cc098.mp3');
    audioRef.current.load();
  }, []);

  const primeAudio = () => {
    if (audioRef.current && audioRef.current.paused) {
        audioRef.current.play().then(() => {
            audioRef.current?.pause();
            audioRef.current!.currentTime = 0;
        }).catch(() => {
            // User gesture still required
        });
    }
  };
  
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
    localStorage.setItem('playerName', playerName);
    primeAudio();

    const newGameId = Math.random().toString(36).substring(2, 9);
    
    try {
      const firestore = getFirestore(auth.app);
      const gameRef = doc(firestore, 'gameRooms', newGameId);
      
      const initialGameState: Partial<GameState> = {
        id: newGameId,
        players: [],
        playerOrder: [],
        deck: shuffleDeck(createDeck()),
        round: 0,
        currentTurnPlayerId: null,
        roundStartPlayerId: null, // Será definido quando o primeiro jogador entrar
        status: 'lobby',
        currentTrick: { leadSuit: null, cards: [], winnerId: null },
        pastTricks: [],
        scores: {},
        bids: {},
        totalScores: {},
        createdAt: serverTimestamp(),
      };
      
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
    if (!playerName.trim() || !gameId.trim()) {
      toast({
        title: 'Informações Incompletas',
        description: 'Por favor, insira seu nome e o código do jogo.',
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
    primeAudio();

    try {
      const firestore = getFirestore(auth.app);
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
  
  const isAuthBusy = isUserLoading || !user;

  const renderOnlineSection = () => {
    if (isAuthBusy) {
        return (
            <Button className="w-full" size="lg" disabled>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Autenticando...
            </Button>
        );
    }

    return (
      <Button className="w-full" size="lg" onClick={() => { setShowOnlineSection(true); primeAudio(); }} disabled={!playerName.trim()}>
         Jogar Online
      </Button>
    );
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
          <div className="flex justify-between items-center">
            <CardTitle className="font-headline text-3xl">Bem-vindo!</CardTitle>
            <Badge variant="default" className="bg-green-600 hover:bg-green-700">Em breve: Ranking</Badge>
          </div>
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
            />
          </div>
          
          {!showOnlineSection ? (
             <div className="space-y-3 pt-2">
                {renderOnlineSection()}
                 <Button className="w-full" size="lg" variant="secondary" onClick={handleOfflineGame} disabled={!playerName.trim()}>
                  Treinar Sozinho
                </Button>
                <Button className="w-full" size="lg" variant="outline" onClick={() => setShowRules(true)}>
                  Regras do Jogo
                </Button>
                 <Button className="w-full bg-yellow-200 text-yellow-800 hover:bg-yellow-300" size="lg" variant="outline" onClick={() => setShowNewRules(true)}>
                  Regras do Jogo
                </Button>
            </div>
          ) : (
            <>
              <Button className="w-full" size="lg" onClick={handleCreateGame} disabled={isCreating || isJoining || !playerName.trim()}>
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
                  disabled={isCreating || isJoining}
                />
              </div>
              <Button className="w-full" variant="secondary" size="lg" onClick={handleJoinGame} disabled={!gameId.trim() || isJoining || isCreating || !playerName.trim()}>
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
         <CardFooter className="flex flex-col gap-2 pt-6">
           <p className="text-xs text-muted-foreground">
            Baseado no clássico jogo de cartas Estimativa.
          </p>
        </CardFooter>
      </Card>
      <RulesModal isOpen={showRules} onClose={() => setShowRules(false)} />
      <NewRulesModal isOpen={showNewRules} onClose={() => setShowNewRules(false)} />
    </main>
  );
}

    