'use server';

import { enforceGameRules } from '@/ai/flows/enforce-game-rules';
import { getGameRules } from '@/lib/game';
import { headers } from 'next/headers';
import { initializeApp, getApp, getApps } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { GameState } from '@/lib/types';
import { createDeck, shuffleDeck } from '@/lib/game';

interface ValidateMoveInput {
  gameState: string;
  playerMove: string;
}

// Helper to initialize Firebase Admin SDK.
const getFirebaseAdmin = () => {
  if (!getApps().length) {
    initializeApp({
      projectId: process.env.FIREBASE_PROJECT_ID,
    });
  }
  return { auth: getAuth(), firestore: getFirestore() };
};

export async function validateMove(input: ValidateMoveInput) {
  try {
    const gameRules = getGameRules();
    
    // For a real implementation, you'd want to be more specific about what state is sent.
    // Sending the whole state might exceed token limits in a complex game.
    // For this demo, it's acceptable.
    const result = await enforceGameRules({
      gameRules,
      gameState: input.gameState,
      playerMove: input.playerMove,
    });
    
    return result;
  } catch (error) {
    console.error("Error validating move with AI:", error);
    // As a fallback, if AI fails, we allow the move to not block the game.
    // A more robust solution might have server-side validation as a backup.
    return {
      isValid: true,
      reason: 'AI validation failed, move allowed by default.',
    };
  }
}

export async function createOnlineGame(): Promise<{ success: boolean; gameId?: string; error?: string }> {
  try {
    const { auth, firestore } = getFirebaseAdmin();
    
    // Get the user's token from the request headers
    const authorization = headers().get('Authorization');
    if (!authorization?.startsWith('Bearer ')) {
      return { success: false, error: 'Usuário não autenticado.' };
    }
    const idToken = authorization.split('Bearer ')[1];
    const decodedToken = await auth.verifyIdToken(idToken);
    const userId = decodedToken.uid;
    
    if (!userId) {
       return { success: false, error: 'Falha na verificação da autenticação.' };
    }

    const newGameId = Math.random().toString(36).substring(2, 9);
    
    const initialGameState: Partial<GameState> = {
      id: newGameId,
      players: [],
      playerOrder: [],
      deck: shuffleDeck(createDeck()),
      round: 0,
      currentTurnPlayerId: null,
      roundStartPlayerId: '', // Will be set when first player joins
      status: 'lobby',
      currentTrick: { leadSuit: null, cards: [], winnerId: null },
      pastTricks: [],
      scores: {},
      bids: {},
      totalScores: {},
      createdAt: FieldValue.serverTimestamp(),
    };

    const gameRef = firestore.collection('gameRooms').doc(newGameId);
    await gameRef.set(initialGameState);
    
    return { success: true, gameId: newGameId };

  } catch (error) {
    console.error("Error creating game in server action:", error);
    if (error instanceof Error) {
        return { success: false, error: error.message || 'Não foi possível criar a sala no servidor.' };
    }
    return { success: false, error: 'Não foi possível criar a sala no servidor.' };
  }
}