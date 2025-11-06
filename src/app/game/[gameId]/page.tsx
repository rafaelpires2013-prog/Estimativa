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

        // Salva as estimativas da rodada atual
        const newBids = { ...prev.bids };
        prev.players.forEach(p => {
          if (!newBids[p.id]) newBids[p.id] = [];
          newBids[p.id][prev.round - 1] = p.bid!;
        });

        return {
          ...prev,
          bids: newBids,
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


  useEffect(() => {
    if (gameState?.status !== 'trick-end') return;

    const timer = setTimeout(() => {
      processTrickEnd();
    }, TRICK_END_PAUSE);

    return () => clearTimeout(timer);
  }, [gameState?.status]);


  const initializeGame = (hostName: string, gameId: string) => {
    setIsLoading(true);
    // Configuração inicial do jogo com jogadores (1 humano, 2 bots)
    // A ordem aqui define a ordem do jogo (anti-horário): Player -> Bob -> Alice -> Player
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
      bids: players.reduce((acc, p) => ({ ...acc, [p.id]: [] }), {}),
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

        // Atualiza a mão do jogador
        const newHand = player.hand.filter(c => c.id !== card.id);
        const newPlayers = prev.players.map(p =>
            p.id === playerId ? { ...p, hand: newHand } : p
        );

        // Adiciona a carta à vaza atual
        const newTrick = {
            ...prev.currentTrick,
            cards: [...prev.currentTrick.cards, { playerId: playerId, card }],
            leadSuit: prev.currentTrick.leadSuit || card.suit,
        };

        const isTrickComplete = newTrick.cards.length === prev.players.length;

        if (isTrickComplete) {
            // A vaza está completa. Atualiza o estado para mostrar as cartas e aguardar o processamento.
             const winnerId = getTrickWinner(newTrick);
             const updatedTrick = { ...newTrick, winnerId };

            return {
                ...prev,
                players: newPlayers,
                currentTrick: updatedTrick,
                status: 'trick-end', // Novo status para indicar o fim da vaza
                currentTurnPlayerId: null, // Bloqueia novas jogadas durante a pausa
            };
        }

        // A vaza não está completa, passa para o próximo jogador (sentido anti-horário)
        const currentPlayerIndex = prev.players.findIndex(p => p.id === playerId);
        const nextPlayerIndex = (currentPlayerIndex - 1 + prev.players.length) % prev.players.length;
        const nextPlayerId = prev.players[nextPlayerIndex].id;

        return {
            ...prev,
            players: newPlayers,
            currentTrick: newTrick,
            currentTurnPlayerId: nextPlayerId,
        };
    });
};

const processTrickEnd = () => {
  setGameState(prev => {
      if (!prev || prev.status !== 'trick-end' || !prev.currentTrick.winnerId) return null;

      const { currentTrick, players, pastTricks } = prev;
      const winnerId = currentTrick.winnerId!;

      const playersAfterTrickWin = players.map(p =>
          p.id === winnerId ? { ...p, tricksWon: p.tricksWon + 1 } : p
      );

      const roundIsOver = playersAfterTrickWin[0].hand.length === 0;

      if (roundIsOver) {
          const newScores = { ...prev.scores };
          const newTotalScores = { ...prev.totalScores };
          
          playersAfterTrickWin.forEach(p => {
              const roundScore = calculateScore(p.bid!, p.tricksWon);
              if (!newScores[p.id]) newScores[p.id] = [];
              newScores[p.id][prev.round - 1] = roundScore;
              newTotalScores[p.id] = (newTotalScores[p.id] || 0) + roundScore;
          });

          return {
              ...prev,
              status: 'round-end',
              players: playersAfterTrickWin.map(p => ({ ...p, tricksWon: 0, bid: null })),
              scores: newScores,
              totalScores: newTotalScores,
              roundSummaryData: playersAfterTrickWin,
              currentTrick: { leadSuit: null, cards: [], winnerId: null },
              pastTricks: [...pastTricks, currentTrick],
              currentTurnPlayerId: null, 
          };
      } else {
          // A rodada não acabou, prepara a próxima vaza
          return {
              ...prev,
              status: 'playing',
              players: playersAfterTrickWin,
              currentTrick: { leadSuit: null, cards: [], winnerId: null },
              pastTricks: [...pastTricks, currentTrick],
              currentTurnPlayerId: winnerId, // O vencedor começa a próxima vaza
          };
      }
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
        return { ...prev, status: 'starting-round' };
    });
  }

  useEffect(() => {
    if (gameState?.status !== 'starting-round') return;
  
    setGameState(prev => {
        if (!prev) return null;
  
        const newRound = prev.round + 1;
        const { players, roundStartPlayerId } = prev;
        
        // Gira o jogador inicial (sentido anti-horário, jogador à direita)
        const lastRoundStartPlayerIndex = players.findIndex(p => p.id === roundStartPlayerId);
        const newRoundStartPlayerIndex = (lastRoundStartPlayerIndex - 1 + players.length) % players.length;
        const newRoundStartPlayerId = players[newRoundStartPlayerIndex].id;
        
        // Se o baralho tiver menos cartas do que o necessário, recria e embaralha
        const cardsNeeded = players.length * newRound;
        let deck = prev.deck;
        if (deck.length < cardsNeeded) {
            deck = shuffleDeck(createDeck());
        }
    
        const { players: playersWithCards, remainingDeck } = dealCards(players, newRound, deck);
        
        const newPlayersState = prev.players.map(originalPlayer => {
          const newPlayerData = playersWithCards.find((p: Player) => p.id === originalPlayer.id);
          // Reinicia o estado da rodada para cada jogador
          const playerWithResetState = { ...originalPlayer, tricksWon: 0, bid: null };
          return newPlayerData ? { ...playerWithResetState, hand: newPlayerData.hand } : playerWithResetState;
        });

        return {
            ...prev,
            status: 'bidding',
            round: newRound,
            players: newPlayersState, 
            deck: remainingDeck,
            roundStartPlayerId: newRoundStartPlayerId,
            currentTurnPlayerId: newRoundStartPlayerId, // O jogador que inicia a rodada é o primeiro a fazer a estimativa/jogar
            pastTricks: [],
            currentTrick: { leadSuit: null, cards: [], winnerId: null },
            roundSummaryData: undefined,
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
          {(gameState.status === 'playing' || gameState.status === 'bidding' || gameState.status === 'starting-round' || gameState.status === 'round-end' || gameState.status === 'trick-end') && <GameBoard gameState={gameState} />}
          {gameState.status === 'bidding' && <BiddingModal gameState={gameState} onPlaceBid={handlePlaceBid} />}
          {gameState.status === 'round-end' && <RoundSummary gameState={gameState} onNextRound={nextRound} />}
          {gameState.status === 'game-over' && <GameOver gameState={gameState} onPlayAgain={() => initializeGame(playerName, gameId)} />}
        </div>
      </DndContext>
  );
}

    

    