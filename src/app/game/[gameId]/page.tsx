'use client';

import { useEffect, useState, useMemo } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { DndContext, type DragEndEvent } from '@dnd-kit/core';

import { type GameState, type Card as CardType, type Player } from '@/lib/types';
import { createDeck, shuffleDeck, dealCards, getGameRules, isCardPlayable } from '@/lib/game';
import { useToast } from '@/hooks/use-toast';
import { validateMove } from '@/app/actions';

import { GameBoard } from '@/components/game/game-board';
import { GameLobby } from '@/components/game/game-lobby';
import { BiddingModal } from '@/components/game/bidding-modal';
import { RoundSummary } from '@/components/game/round-summary';
import { GameOver } from '@/components/game/game-over';
import { Icons } from '@/components/icons';

export default function GamePage() {
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [playerName, setPlayerName] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);
  const [bidTimer, setBidTimer] = useState(30);
  const router = useRouter();
  const params = useParams();
  const { toast } = useToast();
  const gameId = params.gameId as string;

  useEffect(() => {
    const storedPlayerName = localStorage.getItem('playerName');
    if (!storedPlayerName) {
      toast({
        title: 'Please enter a name',
        description: 'Redirecting to lobby...',
        variant: 'destructive',
      });
      router.push('/');
    } else {
      setPlayerName(storedPlayerName);
      if (gameId) {
        initializeGame(storedPlayerName, gameId);
      }
    }
  }, [gameId, router, toast]);

  useEffect(() => {
    if (gameState?.status === 'bidding') {
      setBidTimer(30);
      const timer = setInterval(() => {
        setBidTimer(prev => {
          if (prev <= 1) {
            clearInterval(timer);
            // Time's up, proceed to playing state
            setGameState(g => {
              if (g?.status !== 'bidding') return g;
              const newPlayers = g.players.map(p => p.bid === null ? { ...p, bid: 0 } : p);
              return {
                ...g,
                players: newPlayers,
                status: 'playing',
                currentTurnPlayerId: g.roundStartPlayerId,
              };
            });
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [gameState?.status]);


  const initializeGame = (hostName: string, gameId: string) => {
    const players: Player[] = [
      { id: 'player1', name: hostName, hand: [], bid: null, tricksWon: 0, isDisconnected: false, isHost: true, isMe: true },
      { id: 'player2', name: 'Alice', hand: [], bid: null, tricksWon: 0, isDisconnected: false, isHost: false, isMe: false },
      { id: 'player3', name: 'Bob', hand: [], bid: null, tricksWon: 0, isDisconnected: false, isHost: false, isMe: false },
    ];

    setGameState({
      id: gameId,
      players,
      round: 0,
      currentTurnPlayerId: null,
      roundStartPlayerId: players[0].id,
      status: 'lobby',
      currentTrick: { leadSuit: null, cards: [], winnerId: null },
      pastTricks: [],
      scores: players.reduce((acc, p) => ({ ...acc, [p.id]: [] }), {}),
      totalScores: players.reduce((acc, p) => ({ ...acc, [p.id]: 0 }), {}),
    });
    setIsLoading(false);
  };
  
  const startGame = () => {
    setGameState(prev => {
      if (!prev) return null;
      const round = 1;
      const deck = shuffleDeck(createDeck());
      const { players: playersWithCards, remainingDeck } = dealCards(prev.players, round, deck);
      return {
        ...prev,
        status: 'bidding',
        round,
        players: playersWithCards,
        currentTurnPlayerId: prev.roundStartPlayerId,
      };
    });
  };

  const handlePlaceBid = (playerId: string, bid: number) => {
    setGameState(prev => {
      if (!prev || prev.status !== 'bidding') return prev;
      
      const newPlayers = prev.players.map(p => p.id === playerId ? { ...p, bid } : p);
      const allBidsIn = newPlayers.every(p => p.bid !== null);

      if (allBidsIn) {
        return {
            ...prev,
            players: newPlayers,
            status: 'playing',
            currentTurnPlayerId: prev.roundStartPlayerId,
        };
      }
      
      // Bidding is simultaneous, so we don't change turns here.
      // The timer or all bids being placed will move the game forward.
      return {
        ...prev,
        players: newPlayers,
      };
    });
  };

  const handlePlayCard = async (card: CardType) => {
    if (!gameState || gameState.status !== 'playing') return;
    
    const currentPlayer = gameState.players.find(p => p.id === gameState.currentTurnPlayerId);
    if (!currentPlayer || !currentPlayer.isMe) return;

    const validationResult = await validateMove({
      gameState: JSON.stringify(gameState),
      playerMove: `Player ${currentPlayer.name} plays ${card.rank} of ${card.suit}`,
    });

    if (!validationResult.isValid) {
      toast({
        title: 'Invalid Move',
        description: validationResult.reason || "You can't play that card.",
        variant: 'destructive',
      });
      return;
    }

    setGameState(prev => {
        if (!prev) return null;
        
        const newPlayers = prev.players.map(p => 
            p.id === currentPlayer.id ? { ...p, hand: p.hand.filter(c => c.id !== card.id) } : p
        );

        const newTrick = {
            ...prev.currentTrick,
            cards: [...prev.currentTrick.cards, { playerId: currentPlayer.id, card }],
            leadSuit: prev.currentTrick.leadSuit || card.suit,
        };

        const isTrickComplete = newTrick.cards.length === prev.players.length;

        if (isTrickComplete) {
            // This is a simplified trick-winning logic for the UI demo.
            const winnerId = newTrick.cards[0].playerId;
            const trickWinner = prev.players.find(p => p.id === winnerId)!;
            const updatedPlayers = newPlayers.map(p => p.id === winnerId ? {...p, tricksWon: p.tricksWon + 1} : p);
            const isRoundOver = updatedPlayers[0].hand.length === 0;

            if (isRoundOver) {
                 return { ...prev, status: 'round-end', players: updatedPlayers };
            }
            
            return {
                ...prev,
                players: updatedPlayers,
                currentTrick: { leadSuit: null, cards: [], winnerId: null },
                pastTricks: [...prev.pastTricks, { ...newTrick, winnerId }],
                currentTurnPlayerId: winnerId,
            };
        }

        const currentPlayerIndex = prev.players.findIndex(p => p.id === currentPlayer.id);
        const nextPlayerId = prev.players[(currentPlayerIndex + 1) % prev.players.length].id;
        
        return {
            ...prev,
            players: newPlayers,
            currentTrick: newTrick,
            currentTurnPlayerId: nextPlayerId
        };
    });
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
    setGameState(prev => {
        if (!prev) return null;
        
        if (prev.round >= 12) {
            return { ...prev, status: 'game-over' };
        }

        const newRound = prev.round + 1;
        const roundStartPlayerIndex = (prev.players.findIndex(p => p.id === prev.roundStartPlayerId) + 1) % prev.players.length;
        const newRoundStartPlayerId = prev.players[roundStartPlayerIndex].id;

        const deck = shuffleDeck(createDeck());
        const { players: playersWithCards } = dealCards(prev.players, newRound, deck);
        
        const resetPlayers = playersWithCards.map(p => ({...p, bid: null, tricksWon: 0}));

        return {
            ...prev,
            status: 'bidding',
            round: newRound,
            players: resetPlayers,
            roundStartPlayerId: newRoundStartPlayerId,
            currentTurnPlayerId: newRoundStartPlayerId,
            pastTricks: [],
        };
    });
  }

  const me = useMemo(() => gameState?.players.find(p => p.isMe), [gameState?.players]);

  if (isLoading || !gameState || !me) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <div className="flex gap-2 items-center">
            <Icons.spade className="h-8 w-8 animate-spin" />
            <Icons.heart className="h-8 w-8 animate-spin" style={{animationDelay: '100ms'}}/>
            <Icons.diamond className="h-8 w-8 animate-spin" style={{animationDelay: '200ms'}}/>
            <Icons.club className="h-8 w-8 animate-spin" style={{animationDelay: '300ms'}}/>
          </div>
          <p className="text-lg font-semibold font-headline">Loading Game...</p>
        </div>
      </div>
    );
  }
  
  return (
      <DndContext onDragEnd={handleDragEnd}>
        <div className="bg-background min-h-screen">
          {gameState.status === 'lobby' && <GameLobby gameState={gameState} onStartGame={startGame} />}
          {(gameState.status === 'playing' || gameState.status === 'bidding') && <GameBoard gameState={gameState} />}
          {gameState.status === 'bidding' && <BiddingModal gameState={gameState} onPlaceBid={handlePlaceBid} bidTimer={bidTimer} />}
          {gameState.status === 'round-end' && <RoundSummary gameState={gameState} onNextRound={nextRound} />}
          {gameState.status === 'game-over' && <GameOver gameState={gameState} onPlayAgain={() => initializeGame(playerName, gameId)} />}
        </div>
      </DndContext>
  );
}
