# **App Name**: Card Estimator

## Core Features:

- Lobby Management: Allow users to create and join private game rooms via a unique link or code.
- Game State Management: Handle game state, including card dealing, trick resolution, and score calculation.
- Real-time Gameplay: Enable real-time card playing, trick taking, and result broadcasting using WebSockets.
- Bidding Phase: Implement the bidding process where players estimate the number of tricks they will win.
- Automated Play: If a player disconnects, the app automatically plays the weakest card on their behalf to prevent stalling.
- Score Tracking: Dynamically track and display scores, ensuring accurate calculation based on estimations and tricks won.
- Rules Compliance: LLM tool ensures that the game is proceeding within the official rules, preventing cheating and unintended gameplay.

## Style Guidelines:

- Primary color: Deep indigo (#3F51B5) to evoke a sense of strategy and focus.
- Background color: Light gray (#EEEEEE) to provide a clean, neutral backdrop.
- Accent color: Soft blue (#5C6BC0) to highlight important actions and information.
- Headline font: 'Playfair', a serif font, for headers and titles, giving an elegant, fashionable feel; use 'PT Sans', a sans-serif font, for body text, as longer text is anticipated.
- Code font: 'Source Code Pro' for any code-related display within the app.
- Clear and distinct card suit icons for accessibility. Also use iconography to clearly explain concepts that may be obscure for new players.
- Clean layout emphasizing card arrangement, trick visibility, and scoreboard clarity.
- Smooth card transitions and subtle animations for important game actions.