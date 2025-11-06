'use client';

import { useEffect, useState, useMemo } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { DndContext, type DragEndEvent } from '@dnd-kit/core';
import { doc, updateDoc, arrayUnion, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore';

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

  const { firestore } = useFirebase();
  const { user, isUserLoading } = useUser();

  const gameRef = useMemoFirebase(() => gameId ? doc(firestore, 'gameRooms', gameId) : null, [firestore, gameId]);

  useEffect(() => {
    if (!gameId || !gameRef) return;

    setIsLoading(true);
    const unsubscribe = onSnapshot(gameRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data() as GameState;
        // Hotfix: Firestore can return array-like objects instead of arrays.
        if (data.players && typeof data.players === 'object' && !Array.isArray(data.players)) {
            data.players = Object.values(data.players);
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
  }, [gameId, gameRef, router, toast]);

  const me = useMemo(() => {
    if (!gameState || !user || !Array.isArray(gameState.players)) return null;
    const player = gameState.players.find(p => p.id === user.uid);
    if (!player) return null;
    return { ...player, isMe: true };
  }, [gameState, user]);

  useEffect(() => {
    if (isUserLoading || !gameRef || !user || !gameState || me) return;
  
    // This effect runs if the user is loaded, the game state is loaded,
    // but the user is NOT found in the game state's player list.
    // This happens when a user joins a game they didn't create.
    const playerExists = gameState.players.find(p => p.id === user.uid);
  
    if (gameState.status === 'lobby' && !playerExists) {
      const playerName = localStorage.getItem('playerName') || 'Jogador Anônimo';
      const newPlayer: Player = {
        id: user.uid,
        name: playerName,
        hand: [],
        bid: null,
        tricksWon: 0,
        isDisconnected: false,
        isHost: false, // Only the creator is host
      };
  
      // Use setDoc with merge:true to avoid overwriting the whole document
      // and arrayUnion to add the player if they don't exist.
      setDoc(gameRef, {
        players: arrayUnion(newPlayer),
        playerOrder: arrayUnion(user.uid),
        scores: { ...gameState.scores, [user.uid]: [] },
        bids: { ...gameState.bids, [user.uid]: [] },
        totalScores: { ...gameState.totalScores, [user.uid]: 0 },
      }, { merge: true }).catch(error => {
        console.error("Error adding player to game:", error);
        toast({ title: "Erro", description: "Não foi possível entrar na sala.", variant: "destructive" });
      });
    }
  }, [isUserLoading, user, gameState, me, gameRef, toast]);


  useEffect(() => {
    if (!gameState || gameState.status !== 'bidding' || !me?.isHost) return;
  
    const botsNeedingToBid = gameState.players.filter(p => p.id.startsWith('bot') && p.bid === null);
    if(botsNeedingToBid.length > 0) {
      const updates: Record<string, any> = {};
      botsNeedingToBid.forEach(player => {
        const maxBid = gameState.round;
        const botBid = Math.floor(Math.random() * (maxBid + 1));
        const playerIndex = gameState.players.findIndex(p => p.id === player.id);
        updates[`players.${playerIndex}.bid`] = botBid;
      });
      setTimeout(() => updateDoc(gameRef!, updates), BOT_THINK_TIME / 2);
    }

  }, [gameState?.status, gameState?.round, gameState?.players, me?.isHost, gameRef]);

  useEffect(() => {
    if (!gameState || gameState.status !== 'bidding' || !me?.isHost) return;
    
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
  }, [gameState?.status, gameState?.players.map(p => p.bid).join(','), me?.isHost, gameRef]);

  useEffect(() => {
     if (!gameState || gameState.status !== 'playing' || !me?.isHost || !gameState.currentTurnPlayerId) return;

    const currentPlayer = gameState.players.find(p => p.id === gameState.currentTurnPlayerId);
    if (!currentPlayer || !currentPlayer.id.startsWith('bot')) return; // It's a human player's turn or not a bot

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
  }, [gameState?.status, gameState?.currentTurnPlayerId, gameState?.players, gameState?.currentTrick, me?.isHost, gameRef]);


  useEffect(() => {
    if (!gameState || gameState.status !== 'trick-end' || !me?.isHost) return;

    const timer = setTimeout(() => {
      processTrickEnd();
    }, TRICK_END_PAUSE);

    return () => clearTimeout(timer);
  }, [gameState?.status, me?.isHost]);


  const startGame = () => {
    if (!gameRef || !gameState || !me?.isHost) return;
  
    const currentPlayers = [...gameState.players];
    const botsToAdd: Player[] = [];
    const botsToCreate = 3 - currentPlayers.length;
  
    if (botsToCreate > 0) {
      for (let i = 0; i < botsToCreate; i++) {
        const botId = `bot${currentPlayers.length + i + 1}`;
        botsToAdd.push({
          id: botId,
          name: `Bot ${currentPlayers.length + i + 1}`,
          hand: [], bid: null, tricksWon: 0, isDisconnected: false, isHost: false
        });
      }
    }
  
    const newPlayers = [...currentPlayers, ...botsToAdd];
    const newPlayerOrder = newPlayers.map(p => p.id);
    
    // Initialize scores/bids for new bots
    const newScores = { ...gameState.scores };
    const newBids = { ...gameState.bids };
    const newTotalScores = { ...gameState.totalScores };
  
    botsToAdd.forEach(bot => {
      newScores[bot.id] = [];
      newBids[bot.id] = [];
      newTotalScores[bot.id] = 0;
    });
  
    const updates: Partial<GameState> = {
      status: 'starting-round',
      players: newPlayers,
      playerOrder: newPlayerOrder,
      scores: newScores,
      bids: newBids,
      totalScores: newTotalScores,
    };
  
    updateDoc(gameRef, updates as any);
  };


  const handlePlaceBid = (playerId: string, bid: number) => {
    if (!gameRef || !gameState) return;
    const playerIndex = gameState.players.findIndex(p => p.id === playerId);
    if (playerIndex === -1) return;
    
    const validBid = Math.max(0, Math.min(bid, gameState.round));
    updateDoc(gameRef, {
      [`players.${playerIndex}.bid`]: validBid
    });
  };

  const handlePlayCard = async (card: CardType) => {
    if (!gameState || gameState.status !== 'playing' || !me) return;
    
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
    const newTrickCards = [...gameState.currentTrick.cards, { playerId: playerId, card }];
    const newLeadSuit = gameState.currentTrick.leadSuit || card.suit;

    const isTrickComplete = newTrickCards.length === gameState.players.length;

    if (isTrickComplete) {
      const winnerId = getTrickWinner({ cards: newTrickCards });
      const updatedTrick = { cards: newTrickCards, leadSuit: newLeadSuit, winnerId };

      updateDoc(gameRef, {
        [`players.${playerIndex}.hand`]: newHand,
        currentTrick: updatedTrick,
        status: 'trick-end',
        currentTurnPlayerId: null,
      });

    } else {
        const currentPlayerOrderIndex = gameState.playerOrder.indexOf(playerId);
        const nextPlayerId = gameState.playerOrder[(currentPlayerOrderIndex + 1) % gameState.playerOrder.length];

        updateDoc(gameRef, {
            [`players.${playerIndex}.hand`]: newHand,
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
  const newTricksWon = players[winnerIndex].tricksWon + 1;
  const newPastTricks = [...pastTricks, currentTrick];

  const roundIsOver = players[0].hand.length === 0; // Check hand of any player

  if (roundIsOver) {
      const newScores = { ...gameState.scores };
      const newTotalScores = { ...gameState.totalScores };
      
      const updatedPlayers = gameState.players.map(p => {
        const finalTricksWon = p.id === winnerId ? newTricksWon : p.tricksWon;
        const roundScore = calculateScore(p.bid!, finalTricksWon);
        if (!newScores[p.id]) newScores[p.id] = [];
        newScores[p.id][gameState.round - 1] = roundScore;
        newTotalScores[p.id] = (newTotalScores[p.id] || 0) + roundScore;
        return { ...p, tricksWon: 0, bid: null, hand: [] }; // Reset for next round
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
      const updates: Record<string, any> = {
        status: 'playing',
        [`players.${winnerIndex}.tricksWon`]: newTricksWon,
        currentTrick: { leadSuit: null, cards: [], winnerId: null },
        pastTricks: newPastTricks,
        currentTurnPlayerId: winnerId,
      };
      updateDoc(gameRef, updates);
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

  useEffect(() => {
    if (!gameRef || !gameState || gameState.status !== 'starting-round' || !me?.isHost) return;
  
    const newRound = gameState.round + 1;
    const { players, roundStartPlayerId, playerOrder } = gameState;
    
    // Determine the next player to start the round
    const lastRoundStartPlayerIndex = playerOrder.indexOf(roundStartPlayerId);
    const newRoundStartPlayerId = playerOrder[(lastRoundStartPlayerIndex + 1) % playerOrder.length];
    
    // Deal cards
    const cardsNeeded = players.length * newRound;
    let deck = gameState.deck;
    if (deck.length < cardsNeeded) {
        deck = shuffleDeck(createDeck());
    }
    const { players: playersWithCards, remainingDeck } = dealCards(players, newRound, deck);
    
    // Create a new players array with updated hands and reset bid/tricksWon
    const newPlayersState = gameState.players.map(originalPlayer => {
      const newPlayerData = playersWithCards.find((p: Player) => p.id === originalPlayer.id);
      return {
        ...originalPlayer,
        tricksWon: 0,
        bid: null,
        hand: newPlayerData ? newPlayerData.hand : []
      };
    });
  
    // Update the game state in Firestore to start the bidding phase
    updateDoc(gameRef, {
        status: 'bidding',
        round: newRound,
        players: newPlayersState, 
        deck: remainingDeck,
        roundStartPlayerId: newRoundStartPlayerId,
        currentTurnPlayerId: newRoundStartPlayerId, // Bidding starts with this player
        pastTricks: [],
        currentTrick: { leadSuit: null, cards: [], winnerId: null },
    });
  
  }, [gameState?.status, me?.isHost, gameRef]);


  const getPlayerWithMeProp = (players: Player[]): (Player & {isMe: boolean})[] => {
    if (!user || !Array.isArray(players)) return (players || []).map(p => ({...p, isMe: false}));
    return players.map(p => ({...p, isMe: p.id === user.uid}));
  }

  if (isLoading || !gameState || isUserLoading || !me) {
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

  // Add `isMe` property to players for client-side rendering
  const playersWithMe = getPlayerWithMeProp(gameState.players);
  const clientGameState = { ...gameState, players: playersWithMe };
  
  return (
      <DndContext onDragEnd={handleDragEnd}>
        <div className="bg-green-800 min-h-screen">
          {clientGameState.status === 'lobby' && <GameLobby gameState={clientGameState} onStartGame={startGame} />}
          {(clientGameState.status === 'playing' || clientGameState.status === 'bidding' || clientGameState.status === 'starting-round' || clientGameState.status === 'round-end' || clientGameState.status === 'trick-end') && <GameBoard gameState={clientGameState} user={user} />}
          {clientGameState.status === 'bidding' && <BiddingModal gameState={clientGameState} onPlaceBid={handlePlaceBid} />}
          {clientGameState.status === 'round-end' && <RoundSummary gameState={clientGameState} onNextRound={nextRound} />}
          {clientGameState.status === 'game-over' && <GameOver gameState={clientGameState} onPlayAgain={() => { /* Implement play again for online */}} />}
        </div>
      </DndContext>
  );
}

    
 
