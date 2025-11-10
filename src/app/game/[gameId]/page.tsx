
'use client';

import { useEffect, useState, useMemo, useRef } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { DndContext, type DragEndEvent } from '@dnd-kit/core';
import { doc, updateDoc, arrayUnion, onSnapshot, serverTimestamp, setDoc, getDoc } from 'firebase/firestore';

import { type GameState, type Card as CardType, type Player, Trick } from '@/lib/types';
import { createDeck, shuffleDeck, dealCards, isCardPlayable, calculateScore, getTrickWinner, RANK_STRENGTH, SUIT_STRENGTH } from '@/lib/game';
import { useToast } from '@/hooks/use-toast';
import { useFirebase, useUser, useMemoFirebase } from '@/firebase';
import { validateMove } from '@/app/actions';
import { useIsMobile } from '@/hooks/use-mobile';

import { GameBoard } from '@/components/game/game-board';
import { GameLobby } from '@/components/game/game-lobby';
import { BiddingModal } from '@/components/game/bidding-modal';
import { RoundSummary } from '@/components/game/round-summary';
import { GameOver } from '@/components/game/game-over';
import { Icons } from '@/components/icons';
import { OrientationLock } from '@/components/game/orientation-lock';

const BOT_THINK_TIME = 1500;
const TRICK_END_PAUSE = 4000;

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
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const isMobile = useIsMobile();
  const router = useRouter();
  const params = useParams();
  const { toast } = useToast();
  const gameId = params.gameId as string;
  const previousPlayerCount = useRef(0);

  const { firestore } = useFirebase();
  const { user, isUserLoading } = useUser();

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


  useEffect(() => {
    if (!gameId || !gameRef) return;

    setIsLoading(true);
    const unsubscribe = onSnapshot(gameRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data() as GameState;
        
        if (data.players && !Array.isArray(data.players)) {
            console.error("Game state corruption: players is not an array. Reloading state from server.");
             getDoc(gameRef).then(freshSnap => {
                if(freshSnap.exists()) {
                    setGameState(freshSnap.data() as GameState);
                }
             });
             return;
        }
        
        // This effect handles adding the player to the game
        // It's inside the onSnapshot to react to the most recent game state
        if (user && data.status === 'lobby') {
            const playerExists = data.players?.some(p => p.id === user.uid);
            if (!playerExists) {
                const playerName = localStorage.getItem('playerName') || 'Jogador Anônimo';
                const newPlayer: Player = {
                    id: user.uid,
                    name: playerName,
                    hand: [],
                    bid: null,
                    tricksWon: 0,
                    isDisconnected: false,
                    isHost: (data.players || []).length === 0, // First player is host
                    isMe: true,
                };
                
                const currentScores = data.scores || {};
                const currentBids = data.bids || {};
                const currentTotalScores = data.totalScores || {};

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
        }


        if (data.status === 'lobby' && Array.isArray(data.players) && data.players.length > previousPlayerCount.current) {
            if (previousPlayerCount.current > 0) {
                const newPlayer = data.players[data.players.length - 1];
                if (newPlayer && newPlayer.id !== user?.uid) {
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
  }, [gameId, gameRef, router, toast, user]);


  useEffect(() => {
    if (!gameState || gameState.status !== 'bidding' || !isHost) return;
  
    const botsNeedingToBid = gameState.players.filter(p => p.id.startsWith('bot') && p.bid === null);
    if(botsNeedingToBid.length > 0) {
      const currentPlayers = gameState.players;
      const updatedPlayers = currentPlayers.map(p => {
          if (p.id.startsWith('bot') && p.bid === null) {
              const highCards = p.hand.filter(c => RANK_STRENGTH[c.rank] >= 11).length;
              const mediumCards = p.hand.filter(c => RANK_STRENGTH[c.rank] >= 8 && RANK_STRENGTH[c.rank] < 11).length;
              const maxBid = gameState.round;

              let botBid = Math.round(highCards * 0.8 + mediumCards * 0.3);

              if (Math.random() > 0.8) {
                botBid += Math.random() > 0.5 ? 1 : -1;
              }

              return {...p, bid: Math.max(0, Math.min(botBid, maxBid)) };
          }
          return p;
      });
      
      setTimeout(() => updateDoc(gameRef!, { players: updatedPlayers }), BOT_THINK_TIME / 2);
    }

  }, [gameState, gameRef, isHost]);

  useEffect(() => {
    if (!gameState || gameState.status !== 'bidding' || !isHost) return;
    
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
  }, [gameState, gameRef, isHost, gameState?.players]);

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
    });

}, [gameState?.status, gameState?.round, gameRef, isHost, gameState?.playerOrder]);

  const startGame = () => {
    if (!gameRef || !gameState || !isHost || gameState.players.length < 3) return;
    
    updateDoc(gameRef, { 
      status: 'starting-round',
    });
  };


  const handlePlaceBid = (playerId: string, bid: number) => {
    if (!gameRef || !gameState) return;
  
    const currentPlayers = gameState.players;
    const playerIndex = currentPlayers.findIndex(p => p.id === playerId);
    if (playerIndex === -1) return;
  
    const newPlayers = [...currentPlayers];
    const validBid = Math.max(0, Math.min(bid, gameState.round));
    newPlayers[playerIndex] = { ...newPlayers[playerIndex], bid: validBid };
  
    updateDoc(gameRef, {
      players: newPlayers
    }).catch(error => {
      console.error("Error placing bid:", error);
      toast({ title: "Erro ao estimar", description: "Não foi possível registrar sua estimativa.", variant: "destructive" });
    });
  };

  const handleCardClick = (card: CardType) => {
    if (isMobile) {
      if (selectedCardId === card.id) {
        handlePlayCard(card);
        setSelectedCardId(null);
      } else {
        setSelectedCardId(card.id);
      }
    } else {
      handlePlayCard(card);
    }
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
    setSelectedCardId(null);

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
        </div>
      </div>
    );
  }
  
  const clientGameState = { ...gameState, players: getPlayerWithMeProp(gameState.players), user };
  
  return (
      <DndContext onDragEnd={handleDragEnd}>
        <OrientationLock />
        <div className="bg-green-800 min-h-screen overflow-hidden">
          {clientGameState.status === 'lobby' && <GameLobby gameState={clientGameState} onStartGame={startGame} />}
          {(clientGameState.status === 'playing' || clientGameState.status === 'bidding' || clientGameState.status === 'starting-round' || clientGameState.status === 'round-end' || clientGameState.status === 'trick-end') && <GameBoard gameState={clientGameState} onCardClick={handleCardClick} onPlaceBid={handlePlaceBid} selectedCardId={selectedCardId} />}
          {clientGameState.status === 'round-end' && <RoundSummary gameState={clientGameState} onNextRound={nextRound} />}
          {clientGameState.status === 'game-over' && <GameOver gameState={clientGameState} onPlayAgain={() => { /* Implement play again for online */}} />}
        </div>
      </DndContext>
  );
}
