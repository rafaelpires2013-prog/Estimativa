'use client';

import { useEffect, useState, useMemo, useRef } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { DndContext, type DragEndEvent } from '@dnd-kit/core';
import { doc, updateDoc, arrayUnion, onSnapshot, serverTimestamp, setDoc, getDoc } from 'firebase/firestore';

import { type GameState, type Card as CardType, type Player } from '@/lib/types';
import { createDeck, shuffleDeck, dealCards, isCardPlayable, calculateScore, getTrickWinner } from '@/lib/game';
import { useToast } from '@/hooks/use-toast';
import { useFirebase, useUser, useMemoFirebase } from '@/firebase';
import { validateMove } from '@/app/actions';

import { GameBoard } from '@/components/game/game-board';
import { GameLobby } from '@/components/game/game-lobby';
import { BiddingModal } from '@/components/game/bidding-modal';
import { RoundSummary } from '@/components/game/round-summary';
import { GameOver } from '@/components/game/game-over';
import { Icons } from '@/components/icons';

const BOT_THINK_TIME = 1500;
const TRICK_END_PAUSE = 4000;

export default function GamePage() {
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();
  const params = useParams();
  const { toast } = useToast();
  const gameId = params.gameId as string;
  const previousPlayerCount = useRef(0);

  const { firestore } = useFirebase();
  const { user, isUserLoading } = useUser();

  const gameRef = useMemoFirebase(() => gameId ? doc(firestore, 'gameRooms', gameId) : null, [firestore, gameId]);

  useEffect(() => {
    if (!gameId || !gameRef) return;

    setIsLoading(true);
    const unsubscribe = onSnapshot(gameRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data() as GameState;
        
        // Ensure players is an array, if not, something is wrong, force a reload.
        if (data.players && !Array.isArray(data.players)) {
            console.error("Game state corruption: players is not an array. Reloading state from server.");
            // This is a recovery mechanism. It's better to find the root cause.
             getDoc(gameRef).then(freshSnap => {
                if(freshSnap.exists()) {
                    setGameState(freshSnap.data() as GameState);
                }
             });
             return;
        }

        // Notify on new player joining
        if (data.status === 'lobby' && Array.isArray(data.players) && data.players.length > previousPlayerCount.current) {
            if (previousPlayerCount.current > 0) { // Don't notify for the very first player (host)
                const newPlayer = data.players[data.players.length - 1];
                if (newPlayer && newPlayer.id !== user?.uid) { // Don't notify for myself
                    toast({
                        title: 'Novo Jogador!',
                        description: `${newPlayer.name} entrou na sala.`,
                    });
                }
            }
        }
        if (Array.isArray(data.players)) {
            previousPlayerCount.current = data.players.length;
        }


        setGameState(data);
      } else {
        toast({
          title: 'Jogo não encontrado',
          description: 'Redirecionando para a página inicial...',
          variant: 'destructive',
        });
        router.push('/');
      }
      setIsLoading(false);
    }, (error) => {
      console.error("Error listening to game state:", error);
      toast({
        title: 'Erro de Conexão',
        description: 'Não foi possível conectar à sala de jogo.',
        variant: 'destructive',
      });
      setIsLoading(false);
      router.push('/');
    });

    return () => unsubscribe();
  }, [gameId, gameRef, router, toast, user?.uid]);

  useEffect(() => {
    if (isUserLoading || !gameRef || !user || !gameState) return;
  
    const playerExists = gameState.players?.some(p => p.id === user.uid);
  
    if (gameState.status === 'lobby' && !playerExists) {
      const playerName = localStorage.getItem('playerName') || 'Jogador Anônimo';
      const newPlayer: Player = {
        id: user.uid,
        name: playerName,
        hand: [],
        bid: null,
        tricksWon: 0,
        isDisconnected: false,
        isHost: (gameState.players || []).length === 0, // First player is the host
      };
      
      const currentScores = gameState.scores || {};
      const currentBids = gameState.bids || {};
      const currentTotalScores = gameState.totalScores || {};

      updateDoc(gameRef, {
        players: arrayUnion(newPlayer),
        playerOrder: arrayUnion(user.uid),
        scores: { ...currentScores, [user.uid]: [] },
        bids: { ...currentBids, [user.uid]: [] },
        totalScores: { ...currentTotalScores, [user.uid]: 0 },
      }).catch(error => {
        console.error("Error adding player to game:", error);
        toast({ title: "Erro", description: "Não foi possível entrar na sala.", variant: "destructive" });
      });
    }
  }, [isUserLoading, user, gameState, gameRef, toast]);


  useEffect(() => {
    if (!gameState || gameState.status !== 'bidding' || !isHost()) return;
  
    const botsNeedingToBid = gameState.players.filter(p => p.id.startsWith('bot') && p.bid === null);
    if(botsNeedingToBid.length > 0) {
      const currentPlayers = gameState.players;
      const updatedPlayers = currentPlayers.map(p => {
          if (p.id.startsWith('bot') && p.bid === null) {
              const maxBid = gameState.round;
              const botBid = Math.floor(Math.random() * (maxBid + 1));
              return {...p, bid: botBid};
          }
          return p;
      });
      
      setTimeout(() => updateDoc(gameRef!, { players: updatedPlayers }), BOT_THINK_TIME / 2);
    }

  }, [gameState?.status, gameState?.players, gameRef]);

  useEffect(() => {
    if (!gameState || gameState.status !== 'bidding' || !isHost()) return;
    
    const allBidsIn = gameState.players.every(p => p.bid !== null);
    if (allBidsIn) {
        const newBids = { ...gameState.bids };
        gameState.players.forEach(p => {
          if (!newBids[p.id]) newBids[p.id] = [];
          newBids[p.id][gameState.round - 1] = p.bid!;
        });

        updateDoc(gameRef!, {
          bids: newBids,
          status: 'playing',
          currentTurnPlayerId: gameState.roundStartPlayerId,
        });
    }
  }, [gameState?.status, gameState?.players, gameRef, isHost]);

  useEffect(() => {
     if (!gameState || gameState.status !== 'playing' || !isHost() || !gameState.currentTurnPlayerId) return;

    const currentPlayer = gameState.players.find(p => p.id === gameState.currentTurnPlayerId);
    if (!currentPlayer || !currentPlayer.id.startsWith('bot')) return;

    const isTrickComplete = gameState.currentTrick.cards.length === gameState.players.length;
    if (isTrickComplete) return;

    const timer = setTimeout(() => {
      const playableCards = currentPlayer.hand.filter(card =>
        isCardPlayable(card, currentPlayer.hand, gameState.currentTrick.leadSuit)
      );
      const cardToPlay = playableCards[Math.floor(Math.random() * playableCards.length)];
      if (cardToPlay) {
        playCard(currentPlayer.id, cardToPlay);
      }
    }, BOT_THINK_TIME);

    return () => clearTimeout(timer);
  }, [gameState?.status, gameState?.currentTurnPlayerId, gameRef, isHost]);


  useEffect(() => {
    if (!gameState || gameState.status !== 'trick-end' || !isHost()) return;

    const timer = setTimeout(() => {
      processTrickEnd();
    }, TRICK_END_PAUSE);

    return () => clearTimeout(timer);
  }, [gameState?.status, gameRef, isHost]);

  useEffect(() => {
    if (!gameRef || !gameState || gameState.status !== 'starting-round' || !isHost()) return;

    const newRound = gameState.round + 1;
    const { players, roundStartPlayerId, playerOrder } = gameState;
    
    // Determine the next starting player in anti-clockwise order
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
    });

}, [gameState?.status, gameRef, isHost]);

   const isHost = () => {
        if (!user || !gameState || !gameState.players) return false;
        const me = gameState.players.find(p => p.id === user.uid);
        return me?.isHost || false;
    }


  const startGame = () => {
    if (!gameRef || !gameState || !isHost()) return;
    
    const currentPlayers = gameState.players;
    const playersNeeded = 3 - currentPlayers.length;
    let newPlayers = [...currentPlayers];
    let newPlayerOrder = [...gameState.playerOrder];

    if (playersNeeded > 0) {
      for (let i = 0; i < playersNeeded; i++) {
        const botId = `bot${i + 1}`;
        const botPlayer: Player = {
          id: botId,
          name: `Bot ${i + 1}`,
          hand: [],
          bid: null,
          tricksWon: 0,
          isDisconnected: false,
          isHost: false,
        };
        newPlayers.push(botPlayer);
        newPlayerOrder.push(botId);
      }
    }
    
    updateDoc(gameRef, { 
      players: newPlayers,
      playerOrder: newPlayerOrder,
      status: 'starting-round',
    });
  };


  const handlePlaceBid = (playerId: string, bid: number) => {
    if (!gameRef || !gameState) return;

    const currentPlayers = gameState.players;
    const playerIndex = currentPlayers.findIndex(p => p.id === playerId);
    if (playerIndex === -1) return;

    // Create a new array of players with the updated bid
    const newPlayers = currentPlayers.map((player, index) => {
        if (index === playerIndex) {
            const validBid = Math.max(0, Math.min(bid, gameState.round));
            return { ...player, bid: validBid };
        }
        return player;
    });

    // Update the entire players array in Firestore
    updateDoc(gameRef, {
      players: newPlayers
    }).catch(error => {
        console.error("Error placing bid:", error);
        toast({ title: "Erro ao estimar", description: "Não foi possível registrar sua estimativa.", variant: "destructive" });
    });
  };

  const handlePlayCard = async (card: CardType) => {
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
    
    const validationResult = await validateMove({
      gameState: JSON.stringify({ ...gameState, players: gameState.players.map(p => ({...p, hand: `[${p.hand.length} cards]`}))}),
      playerMove: `Jogador ${me.name} joga ${card.rank} de ${card.suit}`,
    });

    if (!validationResult.isValid) {
      toast({
        title: 'Jogada Inválida (IA)',
        description: validationResult.reason || "A IA determinou que esta jogada é inválida.",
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
      const winnerId = getTrickWinner({ cards: newTrickCards, leadSuit: newLeadSuit });
      const updatedTrick = { cards: newTrickCards, leadSuit: newLeadSuit, winnerId };

      updateDoc(gameRef, {
        players: newPlayers,
        currentTrick: updatedTrick,
        status: 'trick-end',
        currentTurnPlayerId: null,
      });

    } else {
        const { playerOrder } = gameState;
        const currentPlayerOrderIndex = playerOrder.indexOf(playerId);
        // Anti-clockwise turn order
        const nextPlayerIndex = (currentPlayerOrderIndex + 1) % playerOrder.length;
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

  const { currentTrick, players, pastTricks } = gameState;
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

  const roundIsOver = newPlayers[0].hand.length === 0;

  if (roundIsOver) {
      const newScores = { ...gameState.scores };
      const newTotalScores = { ...gameState.totalScores };
      
      const updatedPlayers = newPlayers.map(p => {
        const roundScore = calculateScore(p.bid!, p.tricksWon);
        if (!newScores[p.id]) newScores[p.id] = [];
        newScores[p.id][gameState.round - 1] = roundScore;
        newTotalScores[p.id] = (newTotalScores[p.id] || 0) + roundScore;
        return { ...p, tricksWon: 0, bid: null, hand: [] };
      });

      updateDoc(gameRef, {
          status: 'round-end',
          players: updatedPlayers,
          scores: newScores,
          totalScores: newTotalScores,
          currentTrick: { leadSuit: null, cards: [], winnerId: null },
          pastTricks: newPastTricks,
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


  const handleDragEnd = (event: DragEndEvent) => {
    if (event.over && event.over.id === 'table-area') {
      const card = event.active.data.current?.card as CardType;
      if (card) {
        handlePlayCard(card);
      }
    }
  };

  const nextRound = () => {
    if(!gameRef || !gameState) return;
    if (gameState.round >= 12) {
        updateDoc(gameRef, { status: 'game-over' });
    } else {
        updateDoc(gameRef, { status: 'starting-round' });
    }
  }
  
  const getPlayerWithMeProp = (players: Player[]): (Player & {isMe: boolean})[] => {
    if (!user || !Array.isArray(players)) return (players || []).map(p => ({...p, isMe: false}));
    return players.map(p => ({...p, isMe: p.id === user.uid}));
  }

  if (isLoading || !gameState || isUserLoading) {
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

  const playersWithMe = getPlayerWithMeProp(gameState.players);
  const me = playersWithMe.find(p => p.isMe);

  if (!me) {
     return (
      <div className="flex h-screen w-full items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <p className="text-lg font-semibold font-headline">Entrando na sala...</p>
        </div>
      </div>
    );
  }
  
  const clientGameState = { ...gameState, players: playersWithMe, user };
  
  return (
      <DndContext onDragEnd={handleDragEnd}>
        <div className="bg-green-800 min-h-screen">
          {clientGameState.status === 'lobby' && <GameLobby gameState={clientGameState} onStartGame={startGame} />}
          {(clientGameState.status === 'playing' || clientGameState.status === 'bidding' || clientGameState.status === 'starting-round' || clientGameState.status === 'round-end' || clientGameState.status === 'trick-end') && <GameBoard gameState={clientGameState} />}
          {clientGameState.status === 'bidding' && <BiddingModal gameState={clientGameState} onPlaceBid={handlePlaceBid} />}
          {clientGameState.status === 'round-end' && <RoundSummary gameState={clientGameState} onNextRound={nextRound} />}
          {clientGameState.status === 'game-over' && <GameOver gameState={clientGameState} onPlayAgain={() => { /* Implement play again for online */}} />}
        </div>
      </DndContext>
  );
}
