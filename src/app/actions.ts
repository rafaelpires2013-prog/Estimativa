'use server';

import { enforceGameRules } from '@/ai/flows/enforce-game-rules';
import { getGameRules } from '@/lib/game';

interface ValidateMoveInput {
  gameState: string; // JSON string of the game state
  playerMove: string;
}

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
