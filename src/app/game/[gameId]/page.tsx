'use client';

import { useEffect, useState, useMemo } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { DndContext, type DragEndEvent } from '@dnd-kit/core';

import { type GameState, type Card as CardType, type Player } from '@/lib/types';
import { createDeck, shuffleDeck, dealCards, getGameRules, isCardPlayable, calculateScore, getTrickWinner } from '@/lib/game';
import { useToast } from '@/hooks/use-toast';
import { validateMove } from '@/app/actions';

import { GameBoard } from '@/components/game/game-board';
import { GameLobby } from '@/components/game/game-lobby';
import { BiddingModal } from '@/components/game/bidding-modal';
import { RoundSummary } from '@/components/game/round-summary';
import { GameOver } from '@/components/game/game-over';
import { Icons } from '@/components/icons';

const BOT_THINK_TIME = 1500;

export default function GamePage() {
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [playerName, setPlayerName] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();
  const params = useParams();
  const { toast } = useToast();
  const gameId = params.gameId as string;

  const me = useMemo(() => gameState?.players.find(p => p.isMe), [gameState?.players]);

  useEffect(() => {
    const storedPlayerName = localStorage.getItem('playerName');
    if (!storedPlayerName) {
      toast({
        title: 'Por favor, insira um nome',
        description: 'Redirecionando para a sala de espera...',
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
            const allBidsIn = gameState.players.every(p => p.bid !== null);
            if (allBidsIn) {
                setGameState(prev => {
                    if (!prev) return null;
                    return {
                        ...prev,
                        status: 'playing',
                        currentTurnPlayerId: prev.roundStartPlayerId,
                    };
                });
                return;
            }

            // Lógica de lances dos bots
            const botsNeedingToBid = gameState.players.filter(p => !p.isMe && p.bid === null);
            if (botsNeedingToBid.length > 0) {
                botsNeedingToBid.forEach(player => {
                    setTimeout(() => {
                        const maxBid = gameState.round > 0 ? gameState.round : 1;
                        const botBid = Math.floor(Math.random() * (maxBid + 1));
                        handlePlaceBid(player.id, botBid);
                    }, BOT_THINK_TIME / 2);
                });
            }
        }
    }, [gameState?.status, gameState?.players, gameState?.round]);


   useEffect(() => {
    if (gameState?.status !== 'playing') return;

    const currentPlayer = gameState.players.find(p => p.id === gameState.currentTurnPlayerId);
    if (!currentPlayer || currentPlayer.isMe) return;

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
  }, [gameState?.status, gameState?.currentTurnPlayerId, gameState?.players, gameState?.currentTrick]);
  
  const initializeGame = (hostName: string, gameId: string) => {
    setIsLoading(true);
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
      return { ...prev, status: 'starting-round' };
    });
  };

  const handlePlaceBid = (playerId: string, bid: number) => {
    setGameState(prev => {
        if (!prev || prev.status !== 'bidding') return prev;

        const newPlayers = prev.players.map(p =>
            p.id === playerId ? { ...p, bid } : p
        );

        return { ...prev, players: newPlayers };
    });
};

  const handlePlayCard = async (card: CardType) => {
    if (!gameState || gameState.status !== 'playing' || !me) return;
    
    if (gameState.currentTurnPlayerId !== me.id) {
        toast({ title: 'Aguarde sua vez', variant: 'destructive' });
        return;
    }

    // A validação da IA pode ser lenta, então verificamos primeiro o básico.
    const isPlayableBasic = isCardPlayable(card, me.hand, gameState.currentTrick.leadSuit);
    
    if (!isPlayableBasic) {
       toast({
        title: 'Jogada Inválida',
        description: "Você deve seguir o naipe do turno se tiver uma carta correspondente.",
        variant: 'destructive',
      });
      return;
    }

    // Opcional: validação da IA para regras mais complexas
    const validationResult = await validateMove({
      gameState: JSON.stringify(gameState), // Considere enviar um estado menor e relevante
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
     setGameState(prev => {
        if (!prev || prev.status !== 'playing') return prev;

        const player = prev.players.find(p => p.id === playerId);
        if (!player) return prev;
        
        const newHand = player.hand.filter(c => c.id !== card.id);
        const newPlayers = prev.players.map(p => 
            p.id === playerId ? { ...p, hand: newHand } : p
        );

        const newTrick = {
            ...prev.currentTrick,
            cards: [...prev.currentTrick.cards, { playerId: playerId, card }],
            leadSuit: prev.currentTrick.leadSuit || card.suit,
        };

        const isTrickComplete = newTrick.cards.length === prev.players.length;

        if (isTrickComplete) {
            const winnerId = getTrickWinner(newTrick, newTrick.leadSuit!);
            
            // Define winnerId imediatamente para mostrar quem ganhou na UI
            const stateWithWinner = { ...prev, players: newPlayers, currentTrick: { ...newTrick, winnerId: winnerId } };

            setTimeout(() => {
                setGameState(g => {
                    if (!g) return null;
                    
                    const playersAfterTrick = g.players.map(p => p.id === winnerId ? {...p, tricksWon: p.tricksWon + 1} : p);
                    const roundIsOver = playersAfterTrick[0].hand.length === 0;

                    if (roundIsOver) {
                        const newScores = { ...g.scores };
                        const newTotalScores = { ...g.totalScores };
                        const playersForSummary = [...playersAfterTrick]; // Cópia para o resumo
                        playersForSummary.forEach(p => {
                            const roundScore = calculateScore(p.bid!, p.tricksWon, g.round);
                            newScores[p.id] = [...(newScores[p.id] || []), roundScore];
                            newTotalScores[p.id] = (newTotalScores[p.id] || 0) + roundScore;
                        });

                        return { 
                            ...g, 
                            status: 'round-end', 
                            players: playersAfterTrick.map(p => ({...p, tricksWon: 0, bid: null})), // Redefine para o resumo do próximo turno
                            scores: newScores,
                            totalScores: newTotalScores,
                            roundSummaryData: playersForSummary, // Salva os dados para o resumo
                        };
                    }
                    
                    // Inicia o próximo turno
                    return {
                        ...g,
                        players: playersAfterTrick,
                        currentTrick: { leadSuit: null, cards: [], winnerId: null },
                        pastTricks: [...g.pastTricks, { ...g.currentTrick, winnerId }],
                        currentTurnPlayerId: winnerId, // O vencedor do turno começa o próximo
                    };
                });
            }, 4000); // Pausa para ver o turno completo

            return stateWithWinner;
        }

        // Turno não completo, passa para o próximo jogador
        const currentPlayerIndex = prev.players.findIndex(p => p.id === playerId);
        const nextPlayerId = prev.players[(currentPlayerIndex + 1) % prev.players.length].id;
        
        return { ...prev, players: newPlayers, currentTrick: newTrick, currentTurnPlayerId: nextPlayerId };
    });
  }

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
        return { ...prev, status: 'starting-round' };
    });
  }

  useEffect(() => {
    if (gameState?.status !== 'starting-round') return;

    const newRound = gameState.round + 1;
    // Gira o jogador inicial para a nova rodada
    const lastRoundStartPlayerIndex = gameState.players.findIndex(p => p.id === gameState.roundStartPlayerId);
    const newRoundStartPlayerIndex = (lastRoundStartPlayerIndex + 1) % gameState.players.length;
    const newRoundStartPlayerId = gameState.players[newRoundStartPlayerIndex].id;
    
    const deck = shuffleDeck(createDeck());
    const { players: playersWithCards } = dealCards(gameState.players, newRound, deck);
    
    const resetPlayers = playersWithCards.map(p => ({
        ...p, 
        hand: p.hand, 
        bid: null, 
        tricksWon: 0
    }));

    setGameState(prev => {
        if (!prev) return null;
        return {
            ...prev,
            status: 'bidding',
            round: newRound,
            players: resetPlayers,
            roundStartPlayerId: newRoundStartPlayerId,
            currentTurnPlayerId: newRoundStartPlayerId,
            pastTricks: [],
            currentTrick: { leadSuit: null, cards: [], winnerId: null },
            roundSummaryData: undefined, // Limpa os dados do resumo da rodada anterior
        };
    });

  }, [gameState?.status]);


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
          <p className="text-lg font-semibold font-headline">Carregando Jogo...</p>
        </div>
      </div>
    );
  }
  
  return (
      <DndContext onDragEnd={handleDragEnd}>
        <div className="bg-green-800 min-h-screen">
          {gameState.status === 'lobby' && <GameLobby gameState={gameState} onStartGame={startGame} />}
          {(gameState.status === 'playing' || gameState.status === 'bidding' || gameState.status === 'starting-round' || gameState.status === 'round-end') && <GameBoard gameState={gameState} />}
          {gameState.status === 'bidding' && <BiddingModal gameState={gameState} onPlaceBid={handlePlaceBid} />}
          {gameState.status === 'round-end' && <RoundSummary gameState={gameState} onNextRound={nextRound} />}
          {gameState.status === 'game-over' && <GameOver gameState={gameState} onPlayAgain={() => initializeGame(playerName, gameId)} />}
        </div>
      </DndContext>
  );
}

    