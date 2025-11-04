'use server';

/**
 * @fileOverview This file contains the Genkit flow for enforcing game rules in the Card Estimator application.
 *
 * The flow uses an LLM to validate player moves against the game's official rules, ensuring fair play.
 *
 * - `enforceGameRules`: The main function to validate game moves.
 * - `EnforceGameRulesInput`: The input type for the `enforceGameRules` function.
 * - `EnforceGameRulesOutput`: The output type for the `enforceGameRules` function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const EnforceGameRulesInputSchema = z.object({
  gameRules: z
    .string()
    .describe('The complete rules of the Estimativa card game.'),
  gameState: z.string().describe('The current state of the game.'),
  playerMove: z.string().describe('The move the player is attempting to make.'),
});

export type EnforceGameRulesInput = z.infer<typeof EnforceGameRulesInputSchema>;

const EnforceGameRulesOutputSchema = z.object({
  isValid: z
    .boolean()
    .describe(
      'Whether the player move is valid according to the game rules and current game state.'
    ),
  reason: z
    .string()
    .optional()
    .describe('If the move is invalid, the reason why.'),
});

export type EnforceGameRulesOutput = z.infer<typeof EnforceGameRulesOutputSchema>;

export async function enforceGameRules(input: EnforceGameRulesInput): Promise<EnforceGameRulesOutput> {
  return enforceGameRulesFlow(input);
}

const enforceGameRulesPrompt = ai.definePrompt({
  name: 'enforceGameRulesPrompt',
  input: {schema: EnforceGameRulesInputSchema},
  output: {schema: EnforceGameRulesOutputSchema},
  prompt: `You are an expert in card game rule enforcement.

You are given the rules of the Estimativa card game, the current game state, and a player move.

Determine if the player move is valid according to the rules and the current game state.

Game Rules: {{{gameRules}}}
Game State: {{{gameState}}}
Player Move: {{{playerMove}}}

Respond with a JSON object.  The "isValid" field should be true or false.  If the move is not valid, the "reason" field should contain a human-readable explanation of why the move is invalid.

Example of valid move:
{
  "isValid": true
}

Example of invalid move:
{
  "isValid": false,
  "reason": "The player must follow suit if they have a card of the lead suit."
}

Ensure that the output is a valid JSON.
`,
});

const enforceGameRulesFlow = ai.defineFlow(
  {
    name: 'enforceGameRulesFlow',
    inputSchema: EnforceGameRulesInputSchema,
    outputSchema: EnforceGameRulesOutputSchema,
  },
  async input => {
    const {output} = await enforceGameRulesPrompt(input);
    return output!;
  }
);
