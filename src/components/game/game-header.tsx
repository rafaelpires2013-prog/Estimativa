'use client';
import { GameState } from '@/lib/types';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

interface GameHeaderProps {
    gameState: GameState;
}

export function GameHeader({ gameState }: GameHeaderProps) {
    const { players, round } = gameState;

    if (gameState.status === 'lobby') {
        return null;
    }

    return (
        <header className="absolute top-0 left-0 right-0 p-2 md:p-4 z-20">
            <div className="max-w-4xl mx-auto bg-black/30 backdrop-blur-sm rounded-lg p-2">
                <div className="flex justify-between items-center mb-1">
                    <h1 className="font-headline text-lg md:text-xl font-bold text-white">
                        Rodada {round}
                    </h1>
                </div>
                <Table className="w-full text-white text-xs">
                    <TableHeader>
                        <TableRow className="border-b-white/20">
                            <TableHead className="p-1 h-auto text-white font-bold w-[35%]">Jogador</TableHead>
                            <TableHead className="p-1 h-auto text-white font-bold text-center">Estimativa</TableHead>
                            <TableHead className="p-1 h-auto text-white font-bold text-center">Vazas</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {players.map(player => (
                            <TableRow key={player.id} className="border-none">
                                <TableCell className="p-1 font-medium truncate">{player.name}</TableCell>
                                <TableCell className="p-1 text-center">{player.bid ?? '-'}</TableCell>
                                <TableCell className="p-1 text-center">{player.tricksWon}</TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>
        </header>
    );
}
