'use client';

import { useEffect, useState, useMemo } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { DndContext, type DragEndEvent } from '@dnd-kit/core';

import { type GameState, type Card as CardType, type Player } from '@/lib/types';
import { createDeck, shuffleDeck, dealCards, isCardPlayable, calculateScore, getTrickWinner } from '@/lib/game';
import { useToast } from '@/hooks/use-toast';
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
    if (gameState?.status !== 'bidding') return;
  
    // Lógica para os bots fazerem suas estimativas
    const botsNeedingToBid = gameState.players.filter(p => !p.isMe && p.bid === null);
    botsNeedingToBid.forEach(player => {
      setTimeout(() => {
        const maxBid = gameState.round;
        const botBid = Math.floor(Math.random() * (maxBid + 1));
        handlePlaceBid(player.id, botBid);
      }, BOT_THINK_TIME / 2);
    });

  }, [gameState?.status, gameState?.round, gameState?.players]);

  useEffect(() => {
    if (gameState?.status !== 'bidding') return;
    
    // Avança para o jogo se todos os jogadores já fizeram suas estimativas.
    const allBidsIn = gameState.players.every(p => p.bid !== null);
    if (allBidsIn) {
      setGameState(prev => {
        if (!prev) return null;
        return {
          ...prev,
          status: 'playing',
          // O jogador que começa a rodada é definido em 'starting-round'
          currentTurnPlayerId: prev.roundStartPlayerId,
        };
      });
    }
  }, [gameState?.players, gameState?.status]);

  useEffect(() => {
    if (gameState?.status !== 'playing' || !gameState.currentTurnPlayerId) return;

    const currentPlayer = gameState.players.find(p => p.id === gameState.currentTurnPlayerId);
    if (!currentPlayer || currentPlayer.isMe) return;

    const isTrickComplete = gameState.currentTrick.cards.length === gameState.players.length;
    if (isTrickComplete) return;

    // Lógica do bot para jogar uma carta
    const timer = setTimeout(() => {
      const playableCards = currentPlayer.hand.filter(card =>
        isCardPlayable(card, currentPlayer.hand, gameState.currentTrick.leadSuit)
      );
      // O bot escolhe uma carta aleatória entre as jogáveis
      const cardToPlay = playableCards[Math.floor(Math.random() * playableCards.length)];
      if (cardToPlay) {
        playCard(currentPlayer.id, cardToPlay);
      }
    }, BOT_THINK_TIME);

    return () => clearTimeout(timer);
  }, [gameState?.status, gameState?.currentTurnPlayerId, gameState?.players, gameState?.currentTrick]);
  
  const initializeGame = (hostName: string, gameId: string) => {
    setIsLoading(true);
    // Configuração inicial do jogo com jogadores (1 humano, 2 bots)
    const players: Player[] = [
      { id: 'player1', name: hostName, hand: [], bid: null, tricksWon: 0, isDisconnected: false, isHost: true, isMe: true },
      { id: 'player2', name: 'Alice', hand: [], bid: null, tricksWon: 0, isDisconnected: false, isHost: false, isMe: false },
      { id: 'player3', name: 'Bob', hand: [], bid: null, tricksWon: 0, isDisconnected: false, isHost: false, isMe: false },
    ];

    setGameState({
      id: gameId,
      players,
      deck: shuffleDeck(createDeck()), // Baralho é criado e embaralhado uma vez aqui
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
        
        // Garante que a estimativa não seja maior que a rodada
        const validBid = Math.max(0, Math.min(bid, prev.round));
        
        const newPlayers = prev.players.map(p =>
            p.id === playerId ? { ...p, bid: validBid } : p
        );

        return { ...prev, players: newPlayers };
    });
  };

  const handlePlayCard = async (card: CardType) => {
    if (!gameState || gameState.status !== 'playing' || !me) return;
    
    // Verifica se é a vez do jogador
    if (gameState.currentTurnPlayerId !== me.id) {
        toast({ title: 'Aguarde sua vez', variant: 'destructive' });
        return;
    }

    // Validação básica da jogada
    if (!isCardPlayable(card, me.hand, gameState.currentTrick.leadSuit)) {
       toast({
        title: 'Jogada Inválida',
        description: "Você deve seguir o naipe se tiver uma carta correspondente.",
        variant: 'destructive',
      });
      return;
    }
    
    // Validação opcional da IA
    const validationResult = await validateMove({
      gameState: JSON.stringify({ ...gameState, players: gameState.players.map(p => ({...p, hand: `[${p.hand.length} cards]`}))}), // Envia estado parcial para a IA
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
        
        // Remove a carta da mão do jogador
        const newHand = player.hand.filter(c => c.id !== card.id);
        const newPlayers = prev.players.map(p => 
            p.id === playerId ? { ...p, hand: newHand } : p
        );

        // Adiciona a carta jogada ao turno atual (vaza)
        const newTrick = {
            ...prev.currentTrick,
            cards: [...prev.currentTrick.cards, { playerId: playerId, card }],
            leadSuit: prev.currentTrick.leadSuit || card.suit,
        };

        const isTrickComplete = newTrick.cards.length === prev.players.length;

        if (isTrickComplete) {
            const winnerId = getTrickWinner(newTrick, newTrick.leadSuit!);
            
            // Atualiza o estado para mostrar o vencedor do turno (vaza)
            const stateWithWinner = { ...prev, players: newPlayers, currentTrick: { ...newTrick, winnerId: winnerId } };

            // Pausa para que os jogadores possam ver as cartas
            setTimeout(() => {
                setGameState(g => {
                    if (!g) return null;
                    
                    const playersAfterTrick = g.players.map(p => p.id === winnerId ? {...p, tricksWon: p.tricksWon + 1} : p);
                    const roundIsOver = playersAfterTrick[0].hand.length === 0;

                    if (roundIsOver) {
                        const newScores = { ...g.scores };
                        const newTotalScores = { ...g.totalScores };
                        // Salva uma cópia dos dados do jogador para o resumo da rodada
                        const playersForSummary = playersAfterTrick.map(p => ({...p, bid: g.players.find(gp => gp.id === p.id)?.bid || 0}));
                        
                        playersForSummary.forEach(p => {
                            const roundScore = calculateScore(p.bid!, p.tricksWon);
                            newScores[p.id] = [...(newScores[p.id] || []), roundScore];
                            newTotalScores[p.id] = (newTotalScores[p.id] || 0) + roundScore;
                        });

                        return { 
                            ...g, 
                            status: 'round-end', 
                            players: playersAfterTrick.map(p => ({...p, tricksWon: 0, bid: null})), // Reseta para a próxima rodada
                            scores: newScores,
                            totalScores: newTotalScores,
                            roundSummaryData: playersForSummary, // Salva os dados para o resumo
                        };
                    }
                    
                    // Inicia o próximo turno (vaza)
                    return {
                        ...g,
                        players: playersAfterTrick,
                        currentTrick: { leadSuit: null, cards: [], winnerId: null },
                        pastTricks: [...g.pastTricks, { ...g.currentTrick, winnerId }],
                        currentTurnPlayerId: winnerId, // O vencedor do turno começa o próximo
                    };
                });
            }, TRICK_END_PAUSE);

            return stateWithWinner;
        }

        // Se o turno (vaza) não está completo, passa para o próximo jogador
        const currentPlayerIndex = prev.players.findIndex(p => p.id === playerId);
        const nextPlayerIndex = (currentPlayerIndex + 1) % prev.players.length;
        const nextPlayerId = prev.players[nextPlayerIndex].id;
        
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
    const { players, roundStartPlayerId } = gameState;
    
    // Gira o jogador inicial (sentido horário, jogador à esquerda)
    const lastRoundStartPlayerIndex = players.findIndex(p => p.id === roundStartPlayerId);
    const newRoundStartPlayerIndex = (lastRoundStartPlayerIndex + 1) % players.length;
    const newRoundStartPlayerId = players[newRoundStartPlayerIndex].id;
    
    // Cria uma cópia profunda dos jogadores para a distribuição de cartas para evitar mutação.
    const playersForDealing = JSON.parse(JSON.stringify(players));
    const { players: playersWithCards, remainingDeck } = dealCards(playersForDealing, newRound, gameState.deck);
    
    setGameState(prev => {
        if (!prev) return null;

        // É crucial criar uma nova cópia dos players retornados por dealCards
        // para que o React detecte a mudança de estado e renderize novamente.
        const newPlayersState = playersWithCards.map(p => ({
            ...p,
            isMe: prev.players.find(pl => pl.id === p.id)?.isMe || false,
            isHost: prev.players.find(pl => pl.id === p.id)?.isHost || false,
            name: prev.players.find(pl => pl.id === p.id)?.name || p.name
        }));

        return {
            ...prev,
            status: 'bidding',
            round: newRound,
            players: newPlayersState, // Usa o estado de jogadores completamente novo
            deck: remainingDeck, // Atualiza o baralho com as cartas restantes
            roundStartPlayerId: newRoundStartPlayerId,
            currentTurnPlayerId: newRoundStartPlayerId, // O jogador inicial da rodada começa a estimar
            pastTricks: [],
            currentTrick: { leadSuit: null, cards: [], winnerId: null },
            roundSummaryData: undefined, // Limpa os dados do resumo anterior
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
