
'use client';

import { useEffect, useState, useMemo, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { DndContext, type DragEndEvent, type DragStartEvent } from '@dnd-kit/core';

import { type GameState, type Card as CardType, type Player, Trick } from '@/lib/types';
import { createDeck, shuffleDeck, dealCards, isCardPlayable, calculateScore, getTrickWinner, RANK_STRENGTH, SUIT_STRENGTH } from '@/lib/game';
import { useToast } from '@/hooks/use-toast';

import { GameBoard } from '@/components/game/game-board';
import { RoundSummary } from '@/components/game/round-summary';
import { GameOver } from '@/components/game/game-over';
import { Icons } from '@/components/icons';
import { OrientationLock } from '@/components/game/orientation-lock';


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

export default function OfflineGamePage() {
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [biddingTimeLeft, setBiddingTimeLeft] = useState<number | undefined>(undefined);
  const [activeId, setActiveId] = useState<string | null>(null);
  const biddingIntervalRef = useRef<NodeJS.Timeout | null>(null);
  
  const router = useRouter();
  const { toast } = useToast();
  
  const me = useMemo(() => {
    if (!gameState) return null;
    const player = gameState.players.find(p => p.id === 'player1');
    if (!player) return null;
    return { ...player, isMe: true };
  }, [gameState]);

  // Mock user for offline mode
  const offlineUser = useMemo(() => ({ uid: 'player1' }), []);


  // Initial game setup effect
  useEffect(() => {
    const playerName = localStorage.getItem('playerName') || 'Você';

    const humanPlayer: Player = {
      id: 'player1',
      name: playerName,
      hand: [],
      bid: null,
      tricksWon: 0,
      isDisconnected: false,
      isHost: true, // In offline, player is always host,
      isMe: true,
    };
    const bot2: Player = { id: 'bot2', name: 'Velma', hand: [], bid: null, tricksWon: 0, isDisconnected: false, isHost: false, isMe: false };
    const bot3: Player = { id: 'bot3', name: 'John Wick', hand: [], bid: null, tricksWon: 0, isDisconnected: false, isHost: false, isMe: false };
    
    const players = [humanPlayer, bot2, bot3];
    const playerOrder = [humanPlayer.id, bot2.id, bot3.id]; // Clockwise from player

    setGameState({
      id: 'offline-game',
      players,
      playerOrder,
      deck: shuffleDeck(createDeck()),
      round: 0,
      currentTurnPlayerId: 'player1', // Start with player 1
      roundStartPlayerId: 'player1',
      status: 'starting-round',
      currentTrick: { leadSuit: null, cards: [], winnerId: null },
      pastTricks: [],
      scores: players.reduce((acc, p) => ({ ...acc, [p.id]: [] }), {}),
      bids: players.reduce((acc, p) => ({ ...acc, [p.id]: [] }), {}),
      totalScores: players.reduce((acc, p) => ({ ...acc, [p.id]: 0 }), {}),
      createdAt: new Date(),
    });
    setIsLoading(false);
  }, []);

  // Offline bidding timer logic
  useEffect(() => {
    if (gameState?.status !== 'bidding') {
        if (biddingIntervalRef.current) clearInterval(biddingIntervalRef.current);
        setBiddingTimeLeft(undefined);
        return;
    }

    const getBiddingTime = () => {
        if (gameState.round <= 4) return 10;
        if (gameState.round <= 8) return 15;
        return 20;
    };
    const totalDuration = getBiddingTime();
    setBiddingTimeLeft(totalDuration);

    biddingIntervalRef.current = setInterval(() => {
        setBiddingTimeLeft(prevTime => {
            if (prevTime === undefined) return undefined;
            const newTime = prevTime - 1;
            if (newTime <= 0) {
                if (biddingIntervalRef.current) clearInterval(biddingIntervalRef.current);
                return 0;
            }
            return newTime;
        });
    }, 1000);

    return () => {
        if (biddingIntervalRef.current) clearInterval(biddingIntervalRef.current);
    };

  }, [gameState?.status, gameState?.round]);

  // Bot bidding logic
  useEffect(() => {
    if (gameState?.status !== 'bidding') return;
  
    const botsNeedingToBid = gameState.players.filter(p => p.id.startsWith('bot') && p.bid === null);
    if (botsNeedingToBid.length > 0) {
      setTimeout(() => {
         setGameState(prev => {
          if (!prev) return null;
          const newPlayers = [...prev.players];
          botsNeedingToBid.forEach(bot => {
            const botIndex = newPlayers.findIndex(p => p.id === bot.id);
            if (botIndex !== -1) {
              const highCards = bot.hand.filter(c => RANK_STRENGTH[c.rank] >= 11).length;
              const mediumCards = bot.hand.filter(c => RANK_STRENGTH[c.rank] >= 8 && RANK_STRENGTH[c.rank] < 11).length;
              const maxBid = prev.round;

              let botBid = Math.round(highCards * 0.8 + mediumCards * 0.3);

              if (Math.random() > 0.8) {
                botBid += Math.random() > 0.5 ? 1 : -1;
              }

              newPlayers[botIndex] = {...newPlayers[botIndex], bid: Math.max(0, Math.min(botBid, maxBid)) };
            }
          });
          return { ...prev, players: newPlayers };
        });
      }, BOT_THINK_TIME / 2);
    }
  }, [gameState?.status, gameState?.players]);

  // Check for bidding completion (all bids in or timer runs out)
  useEffect(() => {
    if (gameState?.status !== 'bidding') return;
    
    const allBidsIn = gameState.players.every(p => p.bid !== null);
    const timerFinished = biddingTimeLeft === 0;

    if (allBidsIn || timerFinished) {
      setGameState(prev => {
        if (!prev) return null;

        let newPlayers = [...prev.players];

        // Apply auto-bid for human player if timer finished and they haven't bid
        if (timerFinished) {
            newPlayers = newPlayers.map(p => {
                if (p.id === 'player1' && p.bid === null) {
                    let autoBid = 0;
                    if (prev.round <= 2) autoBid = 0;
                    else if (prev.round <= 4) autoBid = 1;
                    else if (prev.round <= 6) autoBid = 2;
                    else if (prev.round <= 8) autoBid = 3;
                    else autoBid = 4;
                    return { ...p, bid: autoBid };
                }
                return p;
            });
        }

        const newBids = { ...prev.bids };
        newPlayers.forEach(p => {
          if (!newBids[p.id]) newBids[p.id] = [];
          newBids[p.id][prev.round - 1] = p.bid!;
        });

        return {
          ...prev,
          players: newPlayers,
          bids: newBids,
          status: 'playing',
          currentTurnPlayerId: prev.roundStartPlayerId,
        };
      });
    }
  }, [gameState?.status, gameState?.players, biddingTimeLeft]);


  // Bot playing logic
  useEffect(() => {
    if (!gameState || gameState?.status !== 'playing' || !gameState.currentTurnPlayerId?.startsWith('bot')) return;

    const currentPlayer = gameState.players.find(p => p.id === gameState.currentTurnPlayerId);
    if (!currentPlayer) return;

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
  }, [gameState?.status, gameState?.currentTurnPlayerId]);

  // Process trick end automatically
  useEffect(() => {
    if (gameState?.status !== 'trick-end') return;

    const timer = setTimeout(() => {
      processTrickEnd();
    }, TRICK_END_PAUSE);

    return () => clearTimeout(timer);
  }, [gameState?.status]);

  // Start new round automatically
  useEffect(() => {
    if (gameState?.status !== 'starting-round') return;
  
    setGameState(prev => {
        if (!prev) return null;
  
        const newRound = prev.round + 1;
        const { players, roundStartPlayerId, playerOrder } = prev;
        
        const lastRoundStartPlayerIndex = playerOrder.indexOf(roundStartPlayerId);
        const newRoundStartPlayerIndex = (lastRoundStartPlayerIndex + 1) % playerOrder.length;
        const newRoundStartPlayerId = playerOrder[newRoundStartPlayerIndex];
        
        let deck = prev.deck;
        if (deck.length < players.length * newRound) {
            deck = shuffleDeck(createDeck());
        }
    
        const { players: playersWithCards, remainingDeck } = dealCards(players, newRound, deck);
        
        const newPlayersState = prev.players.map(originalPlayer => {
          const newPlayerData = playersWithCards.find((p: Player) => p.id === originalPlayer.id);
          return {
            ...originalPlayer,
            tricksWon: 0,
            bid: null,
            hand: newPlayerData ? newPlayerData.hand : []
          };
        });
  
        return {
          ...prev,
          status: 'bidding',
          round: newRound,
          players: newPlayersState, 
          deck: remainingDeck,
          roundStartPlayerId: newRoundStartPlayerId,
          currentTurnPlayerId: newRoundStartPlayerId,
          pastTricks: [],
          currentTrick: { leadSuit: null, cards: [], winnerId: null },
        };
    });
  
  }, [gameState?.status, gameState?.round]);


  const handlePlaceBid = (playerId: string, bid: number) => {
    setGameState(prev => {
        if (!prev) return null;
        const newPlayers = [...prev.players];
        const playerIndex = newPlayers.findIndex(p => p.id === playerId);
        newPlayers[playerIndex].bid = bid;
        return { ...prev, players: newPlayers };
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

    playCard(me.id, card);
  };
  
 const playCard = (playerId: string, card: CardType) => {
    setGameState(prev => {
        if (!prev || prev.status !== 'playing') return prev;

        const playerIndex = prev.players.findIndex(p => p.id === playerId);
        const player = prev.players[playerIndex];
        if (!player) return prev;

        const newHand = player.hand.filter(c => c.id !== card.id);
        const newPlayers = [...prev.players];
        newPlayers[playerIndex] = { ...player, hand: newHand };

        const newTrickCards = [...prev.currentTrick.cards, { playerId: playerId, card }];
        const newLeadSuit = prev.currentTrick.leadSuit || card.suit;
        
        const isTrickComplete = newTrickCards.length === prev.players.length;

        if (isTrickComplete) {
            const winnerId = getTrickWinner(newTrickCards);
            const updatedTrick = { cards: newTrickCards, leadSuit: newLeadSuit, winnerId: winnerId };
            return {
                ...prev,
                players: newPlayers,
                currentTrick: updatedTrick,
                status: 'trick-end',
                currentTurnPlayerId: null,
            };
        } else {
            const { playerOrder } = prev;
            const totalPlayers = playerOrder.length;
            const currentPlayerOrderIndex = playerOrder.indexOf(playerId);
            const nextPlayerIndex = (currentPlayerOrderIndex + 1) % totalPlayers;
            const nextPlayerId = playerOrder[nextPlayerIndex];
            return {
                ...prev,
                players: newPlayers,
                currentTrick: {
                    ...prev.currentTrick,
                    cards: newTrickCards,
                    leadSuit: newLeadSuit,
                },
                currentTurnPlayerId: nextPlayerId,
            };
        }
    });
};

const processTrickEnd = () => {
    setGameState(prev => {
        if (!prev || prev.status !== 'trick-end' || !prev.currentTrick.winnerId) return prev;

        const { currentTrick, players, pastTricks, round } = prev;
        const winnerId = currentTrick.winnerId!;

        const winnerIndex = players.findIndex(p => p.id === winnerId);
        if (winnerIndex === -1) return prev;

        const newPlayers = players.map(p => {
            if(p.id === winnerId) {
                return { ...p, tricksWon: p.tricksWon + 1 };
            }
            return p;
        });
        
        const newPastTricks = [...pastTricks, currentTrick];
        const roundIsOver = newPastTricks.length === round;

        if (roundIsOver) {
            const newScores = { ...prev.scores };
            const newTotalScores = { ...prev.totalScores };
            
            const updatedPlayers = newPlayers.map(p => {
                const roundScore = calculateScore(p.bid!, p.tricksWon);
                if (!newScores[p.id]) newScores[p.id] = [];
                newScores[p.id][prev.round - 1] = roundScore;
                newTotalScores[p.id] = (newTotalScores[p.id] || 0) + roundScore;
                return { ...p, tricksWon: 0, bid: null };
            });

            return {
                ...prev,
                status: 'round-end',
                players: updatedPlayers,
                scores: newScores,
                totalScores: newTotalScores,
                currentTrick: { leadSuit: null, cards: [], winnerId: null },
                pastTricks: [],
                currentTurnPlayerId: null, 
            };
        } else {
            return {
                ...prev,
                status: 'playing',
                players: newPlayers,
                currentTrick: { leadSuit: null, cards: [], winnerId: null },
                pastTricks: newPastTricks,
                currentTurnPlayerId: winnerId,
            };
        }
    });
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

  const nextRound = () => {
    setGameState(prev => {
        if (!prev) return null;
        if (prev.round >= 12) {
            return { ...prev, status: 'game-over' };
        } else {
            return { ...prev, status: 'starting-round' };
        }
    });
  }

  const playAgain = () => {
    setIsLoading(true);
    // This re-triggers the initial useEffect to setup a new game
     const playerName = localStorage.getItem('playerName') || 'Você';

    const humanPlayer: Player = {
      id: 'player1',
      name: playerName,
      hand: [],
      bid: null,
      tricksWon: 0,
      isDisconnected: false,
      isHost: true, // In offline, player is always host,
      isMe: true,
    };
    const bot2: Player = { id: 'bot2', name: 'Velma', hand: [], bid: null, tricksWon: 0, isDisconnected: false, isHost: false, isMe: false };
    const bot3: Player = { id: 'bot3', name: 'John Wick', hand: [], bid: null, tricksWon: 0, isDisconnected: false, isHost: false, isMe: false };
    
    const players = [humanPlayer, bot2, bot3];
    const playerOrder = [humanPlayer.id, bot2.id, bot3.id];

    setGameState({
      id: 'offline-game',
      players,
      playerOrder,
      deck: shuffleDeck(createDeck()),
      round: 0,
      currentTurnPlayerId: 'player1',
      roundStartPlayerId: 'player1',
      status: 'starting-round',
      currentTrick: { leadSuit: null, cards: [], winnerId: null },
      pastTricks: [],
      scores: players.reduce((acc, p) => ({ ...acc, [p.id]: [] }), {}),
      bids: players.reduce((acc, p) => ({ ...acc, [p.id]: [] }), {}),
      totalScores: players.reduce((acc, p) => ({ ...acc, [p.id]: 0 }), {}),
      createdAt: new Date(),
    });
    setIsLoading(false);
  }

  const getPlayerWithMeProp = (players: Player[]): (Player & {isMe: boolean})[] => {
    return players.map(p => ({...p, isMe: p.id === 'player1'}));
  }

  if (isLoading || !gameState) {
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
      <DndContext onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
        <OrientationLock />
        <div className="bg-green-800 min-h-screen">
          {(clientGameState.status === 'playing' || clientGameState.status === 'bidding' || clientGameState.status === 'starting-round' || clientGameState.status === 'round-end' || clientGameState.status === 'trick-end') && me && (
            <GameBoard 
              gameState={clientGameState} 
              onPlayCard={handlePlayCard} 
              onPlaceBid={handlePlaceBid} 
              offlineTimeLeft={biddingTimeLeft}
              activeId={activeId}
              currentUser={offlineUser}
            />
          )}
          {clientGameState.status === 'round-end' && <RoundSummary gameState={clientGameState} onNextRound={nextRound} />}
          {clientGameState.status === 'game-over' && <GameOver gameState={clientGameState} onPlayAgain={playAgain} />}
        </div>
      </DndContext>
  );
}

    
