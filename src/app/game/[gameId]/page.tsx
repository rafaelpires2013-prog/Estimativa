
'use client';

import { useEffect, useState, useMemo, useRef } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { DndContext, type DragEndEvent, type DragStartEvent } from '@dnd-kit/core';
import { doc, updateDoc, arrayUnion, onSnapshot, serverTimestamp, setDoc, getDoc, type FieldValue, addDoc, collection, arrayRemove } from 'firebase/firestore';

import { type GameState, type Card as CardType, type Player, Trick, type MatchHistory, type Emote } from '@/lib/types';
import { createDeck, shuffleDeck, dealCards, isCardPlayable, calculateScore, getTrickWinner, RANK_STRENGTH, SUIT_STRENGTH } from '@/lib/game';
import { useToast } from '@/hooks/use-toast';
import { useFirebase, useUser, useMemoFirebase } from '@/firebase/provider';
import { useIsMobile } from '@/hooks/use-mobile';

import { GameBoard } from '@/components/game/game-board';
import { GameLobby } from '@/components/game/game-lobby';
import { RoundSummary } from '@/components/game/round-summary';
import { GameOver } from '@/components/game/game-over';
import { Icons } from '@/components/icons';
import { OrientationLock } from '@/components/game/orientation-lock';
import { Button } from '@/components/ui/button';
import { LogOut } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"


const BOT_THINK_TIME = 1500;
const TRICK_END_PAUSE = 2000;

// Helper function to determine the current winning card on the table
const getCurrentWinningCard = (trick: Trick): { playerId: string, card: CardType } | null => {
    if (!trick || trick.cards.length === 0) {
        return null;
    }
    return trick.cards.reduce((winner, current) => {
        const winnerSuitStrength = SUIT_STRENGTH[winner.card.suit];
        const currentSuitStrength = SUIT_STRENGTH[current.card.suit];
        if (winnerSuitStrength !== currentSuitStrength) {
            return currentSuitStrength > winnerSuitStrength ? current : winner;
        }
        const winnerRankStrength = RANK_STRENGTH[winner.card.rank];
        const currentRankStrength = RANK_STRENGTH[current.card.rank];
        return currentRankStrength > winnerRankStrength ? current : winner;
    });
};


export default function GamePage() {
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isExitConfirmOpen, setIsExitConfirmOpen] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const isMobile = useIsMobile();
  const router = useRouter();
  const { toast } = useToast();
  const [initialLoadComplete, setInitialLoadComplete] = useState(false); // << Essencial
  const previousPlayerCount = useRef(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);


  const { firestore } = useFirebase();
  const { user, isUserLoading } = useUser();
  const gameId = useParams().gameId as string;

  const gameRef = useMemoFirebase(() => gameId ? doc(firestore, 'gameRooms', gameId) : null, [firestore, gameId]);

  const isHost = useMemo(() => {
    if (!user || !gameState || !gameState.players) return false;
    const me = gameState.players.find(p => p.id === user.uid);
    return me?.isHost || false;
  }, [user, gameState?.players]);
  
  const me = useMemo(() => {
    if (!user || !gameState || !Array.isArray(gameState.players)) return null;
    const player = gameState.players.find(p => p.id === user.uid);
    if (!player) return null;
    return { ...player, isMe: true };
  }, [user, gameState?.players]);


  // Efeito para ouvir o estado do jogo em tempo real
  useEffect(() => {
    if (!gameId || !gameRef) return;

    // Load audio element on mount
    if (!audioRef.current) {
        audioRef.current = new Audio('https://cdn.pixabay.com/download/audio/2021/08/04/audio_bb630cc098.mp3');
        audioRef.current.load();
    }

    setIsLoading(true);
    const unsubscribe = onSnapshot(gameRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data() as GameState;
        
        // Proteção contra estado corrompido
        if (data.players && !Array.isArray(data.players)) {
             console.error("Corrupted game state detected: players is not an array. Attempting to recover.");
             getDoc(gameRef).then(freshSnap => {
                if(freshSnap.exists()) setGameState(freshSnap.data() as GameState);
             });
             return;
        }

        // Lógica para notificar entrada de novos jogadores
        if (initialLoadComplete && data.status === 'lobby' && Array.isArray(data.players)) {
            if (data.players.length > previousPlayerCount.current) {
                const newPlayer = data.players[data.players.length - 1];
                if (newPlayer && newPlayer.id !== user?.uid) { // Play for everyone except the new player
                    toast({
                        title: 'Novo Jogador!',
                        description: `${newPlayer.name} entrou na sala.`,
                    });
                     if (audioRef.current) {
                        audioRef.current.play().catch(e => console.log("Audio play failed, requires user interaction."));
                    }
                }
            }
        }

        setGameState(data);

        if (Array.isArray(data.players)) {
            previousPlayerCount.current = data.players.length;
        }
        
        if (!initialLoadComplete) {
            setInitialLoadComplete(true);
        }

      } else {
        // Lógica para jogo não encontrado
        toast({
          title: 'Jogo não encontrado',
          description: 'Redirecionando para a página inicial...',
          variant: 'destructive',
        });
        router.push('/');
      }
      setIsLoading(false);
    }, (error) => {
      // Lógica de erro de conexão
      console.error("Error listening to game state:", error);
      toast({
        title: 'Erro de Conexão',
        description: 'Não foi possível conectar à sala de jogo.',
        variant: 'destructive',
      });
      router.push('/');
    });

    return () => unsubscribe();
  }, [gameId, gameRef, router, toast, initialLoadComplete, user?.uid]);

  // Efeito para adicionar o jogador à sala (CRÍTICO!) - CORRIGIDO
  useEffect(() => {
    // Só executa se todas as condições estiverem prontas.
    if (isUserLoading || !gameRef || !user || !gameState || !initialLoadComplete || gameState.status !== 'lobby') return;
  
    const playerExists = gameState.players?.some(p => p.id === user.uid);
  
    // Adiciona o jogador apenas se ele ainda não existir e a sala não estiver cheia
    if (!playerExists && (gameState.players || []).length < 4) {
      const playerName = localStorage.getItem('playerName') || 'Jogador Anônimo';
      
      const newPlayer: Omit<Player, 'isMe'> = {
        id: user.uid,
        name: playerName,
        hand: [],
        bid: null,
        tricksWon: 0,
        isDisconnected: false,
        isHost: (gameState.players || []).length === 0,
      };

      const updatePayload: { [key: string]: FieldValue | any } = {
          players: arrayUnion(newPlayer),
          playerOrder: arrayUnion(user.uid),
          // Inicializa os campos de pontuação para o novo jogador
          [`scores.${user.uid}`]: [],
          [`bids.${user.uid}`]: [],
          [`totalScores.${user.uid}`]: 0,
      };

      updateDoc(gameRef, updatePayload).catch(error => {
        console.error("Error adding player to game:", error);
        toast({ title: "Erro", description: "Não foi possível entrar na sala.", variant: "destructive" });
      });
    } else if ((gameState.players || []).length >= 4 && !playerExists) {
        toast({ title: "Sala Cheia", description: "Esta sala já atingiu o número máximo de 4 jogadores.", variant: "destructive" });
        router.push('/');
    }
  // A lista de dependências agora re-avalia esta lógica sempre que qualquer uma das condições mudar.
  }, [isUserLoading, user, gameState, gameRef, toast, initialLoadComplete, router]);


  useEffect(() => {
    if (!gameState || gameState.status !== 'bidding' || !isHost) return;
  
    const botsNeedingToBid = gameState.players.filter(p => p.id.startsWith('bot') && !(p.id in (gameState.biddingState || {})));
    if(botsNeedingToBid.length > 0) {
        const updatedBiddingState = { ...gameState.biddingState };

        botsNeedingToBid.forEach(p => {
            const highCards = p.hand.filter(c => RANK_STRENGTH[c.rank] >= 11).length;
            const mediumCards = p.hand.filter(c => RANK_STRENGTH[c.rank] >= 8 && RANK_STRENGTH[c.rank] < 11).length;
            const maxBid = gameState.round;

            let botBid = Math.round(highCards * 0.8 + mediumCards * 0.3);

            if (Math.random() > 0.8) {
              botBid += Math.random() > 0.5 ? 1 : -1;
            }
            
            updatedBiddingState[p.id] = Math.max(0, Math.min(botBid, maxBid));
        });

      setTimeout(() => updateDoc(gameRef!, { biddingState: updatedBiddingState }), BOT_THINK_TIME / 2);
    }

  }, [gameState, gameRef, isHost]);

  // Host logic to check for bidding completion or timeout
  useEffect(() => {
    if (!gameRef || !isHost || gameState?.status !== 'bidding') return;
  
    const { round, biddingStartTime, biddingState = {}, players } = gameState;
  
    // Function to finalize bids
    const finalizeBidding = (finalBids: Record<string, number>) => {
        const newPlayers = players.map(p => ({
            ...p,
            bid: finalBids[p.id] ?? null,
        }));
        
        const newBidsHistory = { ...gameState.bids };
        newPlayers.forEach(p => {
          if (!newBidsHistory[p.id]) newBidsHistory[p.id] = [];
          newBidsHistory[p.id][round - 1] = p.bid;
        });

        updateDoc(gameRef, {
          status: 'playing',
          players: newPlayers,
          bids: newBidsHistory,
          biddingState: {},
          biddingStartTime: null,
          currentTurnPlayerId: gameState.roundStartPlayerId,
        });
    };
  
    // 1. Check if all players have bid
    const allPlayersHaveBid = players.length > 0 && players.every(p => p.id in biddingState);
    if (allPlayersHaveBid) {
        finalizeBidding(biddingState);
        return;
    }
  
    // 2. Check for timeout
    if (!biddingStartTime?.seconds) return; // Wait for timestamp to be available
  
    const getBiddingTime = () => {
        if (round <= 4) return 10;
        if (round <= 8) return 15;
        return 20;
    };
    const maxTime = getBiddingTime();
    const startTime = biddingStartTime.seconds;
  
    const interval = setInterval(() => {
        const now = Date.now() / 1000;
        if (now - startTime > maxTime) {
            clearInterval(interval);
            const finalBids = { ...biddingState };

            players.forEach(player => {
                if (!(player.id in finalBids) && !player.id.startsWith('bot_')) {
                    let autoBid = 0;
                    if (round <= 2) autoBid = 0;
                    else if (round <= 4) autoBid = 1;
                    else if (round <= 6) autoBid = 2;
                    else if (round <= 8) autoBid = 3;
                    else autoBid = 4;
                    finalBids[player.id] = autoBid;
                }
            });
            finalizeBidding(finalBids);
        }
    }, 1000);
  
    return () => clearInterval(interval);
  
  }, [gameState, gameRef, isHost]);


  useEffect(() => {
     if (!gameState || gameState.status !== 'playing' || !isHost || !gameState.currentTurnPlayerId) return;

    const currentPlayer = gameState.players.find(p => p.id === gameState.currentTurnPlayerId);
    if (!currentPlayer || !currentPlayer.id.startsWith('bot')) return;

    const isTrickComplete = gameState.currentTrick.cards.length === gameState.players.length;
    if (isTrickComplete) return;

    const timer = setTimeout(() => {
      let playableCards = currentPlayer.hand.filter(card =>
        isCardPlayable(card, currentPlayer.hand, gameState.currentTrick.leadSuit)
      );

      // Sort playable cards from weakest to strongest
      playableCards.sort((a, b) => (SUIT_STRENGTH[a.suit] - SUIT_STRENGTH[b.suit]) || (RANK_STRENGTH[a.rank] - RANK_STRENGTH[b.rank]));

      let cardToPlay: CardType | undefined;
      const needsToWin = currentPlayer.bid! > currentPlayer.tricksWon;
      
      if (needsToWin) {
        // Strategy: Win the trick with the weakest possible winning card
        const winningCardOnTable = getCurrentWinningCard(gameState.currentTrick);
        
        let possibleWinningCards = playableCards.filter(myCard => {
            if (!winningCardOnTable) return true; // If I'm first, any card is a "winning" card
            
            // Can I beat the current winner?
            const mySuitStrength = SUIT_STRENGTH[myCard.suit];
            const winnerSuitStrength = SUIT_STRENGTH[winningCardOnTable.card.suit];

            if (mySuitStrength > winnerSuitStrength) return true;
            if (mySuitStrength === winnerSuitStrength) {
                return RANK_STRENGTH[myCard.rank] > RANK_STRENGTH[winningCardOnTable.card.rank];
            }
            return false;
        });

        if (possibleWinningCards.length > 0) {
          cardToPlay = possibleWinningCards[0]; // Play the weakest of my winning cards
        } else {
          cardToPlay = playableCards[0]; // Can't win, so discard my weakest card
        }
        
      } else {
        // Strategy: Lose the trick if possible
        cardToPlay = playableCards[0]; // Play the absolute weakest card
      }

      if (cardToPlay) {
        playCard(currentPlayer.id, cardToPlay);
      } else {
        // Fallback in case logic fails
        playCard(currentPlayer.id, playableCards[0]);
      }

    }, BOT_THINK_TIME);

    return () => clearTimeout(timer);
  }, [gameState, gameRef, isHost]);


  useEffect(() => {
    if (!gameState || gameState.status !== 'trick-end' || !isHost) return;

    const timer = setTimeout(() => {
      processTrickEnd();
    }, TRICK_END_PAUSE);

    return () => clearTimeout(timer);
  }, [gameState?.status, isHost]);

  useEffect(() => {
    if (!gameRef || !gameState || gameState.status !== 'starting-round' || !isHost) return;

    const newRound = gameState.round + 1;
    const { players, roundStartPlayerId, playerOrder } = gameState;
    
    const lastRoundStartPlayerIndex = playerOrder.indexOf(roundStartPlayerId);
    const newRoundStartPlayerIndex = (lastRoundStartPlayerIndex + 1) % playerOrder.length;
    const newRoundStartPlayerId = playerOrder[newRoundStartPlayerIndex];
    
    let deck = gameState.deck;
    if (deck.length < players.length * newRound) {
        deck = shuffleDeck(createDeck());
    }

    const { players: playersWithCards, remainingDeck } = dealCards(players, newRound, deck);
    
    const newPlayersState = players.map(originalPlayer => {
      const newPlayerData = playersWithCards.find((p: Player) => p.id === originalPlayer.id);
      return {
        ...originalPlayer,
        tricksWon: 0,
        bid: null,
        hand: newPlayerData ? newPlayerData.hand : []
      };
    });

    updateDoc(gameRef, {
        status: 'bidding',
        round: newRound,
        players: newPlayersState, 
        deck: remainingDeck,
        roundStartPlayerId: newRoundStartPlayerId,
        currentTurnPlayerId: newRoundStartPlayerId,
        pastTricks: [],
        currentTrick: { leadSuit: null, cards: [], winnerId: null },
        biddingState: {},
        biddingStartTime: serverTimestamp(),
    });

}, [gameState?.status, gameState?.round, gameRef, isHost, gameState?.playerOrder]);

  const startGame = () => {
    if (!gameRef || !gameState || !isHost || gameState.players.length < 3) return;
    
    updateDoc(gameRef, { 
      status: 'starting-round',
    });
  };


  const handlePlaceBid = (playerId: string, bid: number) => {
    if (!gameRef || !gameState || gameState.status !== 'bidding') return;
  
    const validBid = Math.max(0, Math.min(bid, gameState.round));
    const newBiddingState = {
      ...gameState.biddingState,
      [playerId]: validBid
    };
  
    updateDoc(gameRef, {
      biddingState: newBiddingState
    }).catch(error => {
      console.error("Error placing bid:", error);
      toast({ title: "Erro ao estimar", description: "Não foi possível registrar sua estimativa.", variant: "destructive" });
    });
  };

  const handlePlayCard = (card: CardType) => {
    if (!gameState || gameState.status !== 'playing') return;
    const me = gameState.players.find(p => p.id === user?.uid);
    if(!me) return;

    if (gameState.currentTurnPlayerId !== me.id) {
        toast({ title: 'Aguarde sua vez', variant: 'destructive' });
        return;
    }

    if (!isCardPlayable(card, me.hand, gameState.currentTrick.leadSuit)) {
       toast({
        title: 'Jogada Inválida',
        description: "Você deve seguir o naipe se tiver uma carta correspondente.",
        variant: 'destructive',
      });
      return;
    }
    
    playCard(me.id, card);
  };
  
 const playCard = (playerId: string, card: CardType) => {
    if (!gameRef || !gameState || gameState.status !== 'playing') return;

    const playerIndex = gameState.players.findIndex(p => p.id === playerId);
    const player = gameState.players[playerIndex];
    if (!player) return;
    
    const newHand = player.hand.filter(c => c.id !== card.id);
    const newPlayers = [...gameState.players];
    newPlayers[playerIndex] = { ...player, hand: newHand };

    const newTrickCards = [...gameState.currentTrick.cards, { playerId: playerId, card }];
    const newLeadSuit = gameState.currentTrick.leadSuit || card.suit;

    const isTrickComplete = newTrickCards.length === gameState.players.length;

    if (isTrickComplete) {
      const winnerId = getTrickWinner(newTrickCards);
      const updatedTrick = { cards: newTrickCards, leadSuit: newLeadSuit, winnerId: winnerId };

      updateDoc(gameRef, {
        players: newPlayers,
        currentTrick: updatedTrick,
        status: 'trick-end',
        currentTurnPlayerId: null,
      });

    } else {
        const { playerOrder } = gameState;
        const totalPlayers = playerOrder.length;
        const currentPlayerOrderIndex = playerOrder.indexOf(playerId);
        const nextPlayerIndex = (currentPlayerOrderIndex + 1) % totalPlayers;
        const nextPlayerId = playerOrder[nextPlayerIndex];

        updateDoc(gameRef, {
            players: newPlayers,
            currentTrick: {
                ...gameState.currentTrick,
                cards: newTrickCards,
                leadSuit: newLeadSuit,
            },
            currentTurnPlayerId: nextPlayerId,
        });
    }
};

const processTrickEnd = () => {
  if (!gameRef || !gameState || gameState.status !== 'trick-end' || !gameState.currentTrick.winnerId) return;

  const { currentTrick, players, pastTricks, round } = gameState;
  const winnerId = currentTrick.winnerId!;

  const winnerIndex = players.findIndex(p => p.id === winnerId);
  if(winnerIndex === -1) return;

  const newPlayers = players.map(p => {
    if (p.id === winnerId) {
      return { ...p, tricksWon: p.tricksWon + 1 };
    }
    return p;
  });

  const newPastTricks = [...pastTricks, currentTrick];
  const roundIsOver = newPastTricks.length === round;

  if (roundIsOver) {
      const newScores = { ...gameState.scores };
      const newTotalScores = { ...gameState.totalScores };
      
      const updatedPlayers = newPlayers.map(p => {
        const roundScore = calculateScore(p.bid!, p.tricksWon);
        if (!newScores[p.id]) newScores[p.id] = [];
        newScores[p.id][gameState.round - 1] = roundScore;
        newTotalScores[p.id] = (newTotalScores[p.id] || 0) + roundScore;
        return { ...p, tricksWon: 0, bid: null };
      });

      updateDoc(gameRef, {
          status: 'round-end',
          players: updatedPlayers,
          scores: newScores,
          totalScores: newTotalScores,
          currentTrick: { leadSuit: null, cards: [], winnerId: null },
          pastTricks: [],
          currentTurnPlayerId: null, 
      });
  } else {
      updateDoc(gameRef, {
        status: 'playing',
        players: newPlayers,
        currentTrick: { leadSuit: null, cards: [], winnerId: null },
        pastTricks: newPastTricks,
        currentTurnPlayerId: winnerId,
      });
  }
};


  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as string);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveId(null);
    if (event.over && event.over.id === 'table-area') {
      const card = event.active.data.current?.card as CardType;
      if (card) {
        handlePlayCard(card);
      }
    }
  };
  
  const saveMatchHistory = async () => {
    if (!firestore || !gameState) return;

    const sortedPlayers = [...gameState.players].sort((a, b) => gameState.totalScores[b.id] - gameState.totalScores[a.id]);
    const winner = sortedPlayers[0];

    // Generate a unique ID for this match
    const matchId = `${gameState.id}-${Date.now()}`;

    const matchData: Omit<MatchHistory, 'id'> = {
        gameRoomId: gameState.id,
        endTime: serverTimestamp(),
        players: gameState.players.map(p => ({
            name: p.name,
            score: gameState.totalScores[p.id] || 0,
        })),
        winnerName: winner.name,
        totalRounds: gameState.round,
    };
    
    // Reference the single document that aggregates all matches
    const historyRef = doc(firestore, 'aggregates', 'matchHistory');

    try {
        // Atomically add the new match data to a map within the aggregate document.
        // The key is the new matchId, ensuring no overwrites.
        await setDoc(historyRef, {
            [matchId]: matchData
        }, { merge: true }); // merge: true creates the doc if it doesn't exist and merges the new match in

    } catch (error) {
        console.error("Error saving match history:", error);
        toast({
            title: 'Erro ao Salvar Histórico',
            description: 'Não foi possível registrar os resultados da partida.',
            variant: 'destructive',
        });
    }
  };

  const nextRound = () => {
    if(!gameRef || !gameState) return;
    if (gameState.round >= 12) {
        if(isHost) {
          saveMatchHistory();
          updateDoc(gameRef, { status: 'game-over' });
        }
    } else {
        updateDoc(gameRef, { status: 'starting-round' });
    }
  }

  const handleSendEmote = (emote: Emote) => {
    if (!gameRef || !user) return;
    const key = `playerEmotes.${user.uid}`;
    updateDoc(gameRef, {
        [key]: {
            emote,
            timestamp: Date.now(),
        }
    });
  };

  const handleExitGame = async () => {
    if (!gameRef || !user || !me) return;
    setIsExitConfirmOpen(false); // Close dialog first

    const botId = `bot_${user.uid.substring(0, 5)}`;
    const botPlayer: Omit<Player, 'isMe'> = {
        ...me,
        id: botId,
        name: `${me.name} (Bot)`,
        isHost: false,
    };

    // Prepare batch update
    const currentPlayers = gameState?.players || [];
    const playerIndex = currentPlayers.findIndex(p => p.id === user.uid);
    if (playerIndex === -1) { 
        router.push('/');
        return;
    }

    const newPlayers = [...currentPlayers];
    newPlayers[playerIndex] = botPlayer;
    
    const currentPlayerOrder = gameState?.playerOrder || [];
    const playerOrderIndex = currentPlayerOrder.indexOf(user.uid);
    const newPlayerOrder = [...currentPlayerOrder];
    if(playerOrderIndex > -1) {
        newPlayerOrder[playerOrderIndex] = botId;
    }

    const updatePayload: { [key: string]: any } = {
        players: newPlayers,
        playerOrder: newPlayerOrder,
    };

    if (gameState?.currentTurnPlayerId === user.uid) {
        updatePayload.currentTurnPlayerId = botId;
    }

    try {
        await updateDoc(gameRef, updatePayload);
        toast({ title: "Você saiu da partida.", description: "Um bot assumiu o seu lugar." });
        router.push('/');
    } catch (error) {
        console.error("Error leaving game:", error);
        toast({ title: 'Erro ao Sair', description: 'Não foi possível abandonar a partida.', variant: 'destructive' });
    }
};

  
  const getPlayerWithMeProp = (players: Player[]): (Player & {isMe: boolean})[] => {
    if (!user || !Array.isArray(players)) return (players || []).map(p => ({...p, isMe: false}));
    return players.map(p => ({...p, isMe: p.id === user.uid}));
  }

  if (isLoading || isUserLoading || !gameState) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <div className="flex gap-2 items-center">
            <Icons.spade className="h-8 w-8 animate-spin" />
            <Icons.heart className="h-8 w-8 animate-spin" style={{animationDelay: '100ms'}}/>
            <Icons.diamond className="h-8 w-8 animate-spin" style={{animationDelay: '200ms'}}/>
            <Icons.club className="h-8 w-8 animate-spin" style={{animationDelay: '300ms'}}/>
          </div>
          <p className="text-lg font-semibold font-headline">Carregando Jogo...</p>
        </div>
      </div>
    );
  }

  if (!me) {
     return (
      <div className="flex h-screen w-full items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <p className="text-lg font-semibold font-headline">Entrando na sala...</p>
          <p className="text-sm text-muted-foreground">Se demorar muito, atualize a página.</p>
        </div>
      </div>
    );
  }
  
  const clientGameState = { ...gameState, players: getPlayerWithMeProp(gameState.players) };
  const isInLobby = clientGameState.status === 'lobby';
  
  return (
      <DndContext onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
        <OrientationLock />
        <div className="bg-green-800 min-h-screen overflow-hidden relative">
          
           {!isInLobby && (
                <>
                    <Button
                        variant="destructive"
                        size="icon"
                        className="absolute top-2 left-2 z-50 h-8 w-8"
                        onClick={() => setIsExitConfirmOpen(true)}
                    >
                        <LogOut className="h-4 w-4" />
                        <span className="sr-only">Sair da Partida</span>
                    </Button>
                    <AlertDialog open={isExitConfirmOpen} onOpenChange={setIsExitConfirmOpen}>
                        <AlertDialogContent>
                            <AlertDialogHeader>
                                <AlertDialogTitle>Sair da Partida?</AlertDialogTitle>
                                <AlertDialogDescription>
                                    Tem certeza de que deseja abandonar a partida? Um bot assumirá o seu lugar e você não poderá retornar.
                                </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                <AlertDialogAction onClick={handleExitGame}>Sair</AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                </>
            )}

          {isInLobby && <GameLobby gameState={clientGameState} onStartGame={startGame} />}
          {(clientGameState.status === 'playing' || clientGameState.status === 'bidding' || clientGameState.status === 'starting-round' || clientGameState.status === 'trick-end') && (
            <GameBoard 
              gameState={clientGameState} 
              onPlayCard={handlePlayCard} 
              onPlaceBid={handlePlaceBid}
              onSendEmote={handleSendEmote}
              activeId={activeId}
              currentUser={user}
            />
          )}
          {clientGameState.status === 'round-end' && <RoundSummary gameState={clientGameState} onNextRound={nextRound} />}
          {clientGameState.status === 'game-over' && <GameOver gameState={clientGameState} onPlayAgain={() => { /* Implement play again for online */}} />}
        </div>
      </DndContext>
  );
}
