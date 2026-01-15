
'use client';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';

interface NewRulesModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const rules = `
Regras do Jogo de Estimativa
- O jogo é para 3 ou 4 jogadores.
- O jogo usa dois baralhos de 52 cartas.
- A ordem de força dos naipes é: Ouros (mais forte), Espadas, Copas, Paus (mais fraco).
- A ordem de força das cartas é: Ás (mais forte), K, Q, J, 10, 9, 8, 7, 6, 5, 4, 3, 2 (mais fraco).
Observação: Na força das cartas, primeiro conta o naipe e depois o valor. Assim, por exemplo, 2 de Ouro é mais forte que Ás de Espadas.
Jogabilidade
1. O jogo consiste em 12 rodadas. Na rodada 1, uma carta é distribuída para cada jogador; na rodada 2, duas cartas, e assim por diante.
2. **Estimativas**: No início de cada rodada, os jogadores estimam quantos turnos (vazas) eles ganharão.
3. **Jogando uma Vaza**: O primeiro jogador joga uma carta. Os outros devem seguir o naipe, se possível. Se não tiverem cartas do naipe, podem jogar qualquer carta.
4. **Vencedor da Vaza**:
- A carta mais forte jogada na mesa vence a vaza, seguindo a hierarquia de naipes e ranks.
- Exemplo: Se o naipe mais forte na mesa for Espadas, a carta de Espadas de maior rank vence. Se um 7 de Ouros for jogado e as outras cartas forem de naipes inferiores (Espadas, Copas, Paus), o 7 de Ouros vence.
5. **Pontuação**:
- Se um jogador acerta sua estimativa (ganha o número exato de vazas que estimou), ele marca 10 pontos + o número de sua estimativa.
- Se um jogador erra sua estimativa, sua pontuação é a diferença entre as vazas ganhas e a estimativa (vazas ganhas - estimativa), podendo ser negativo.
Tempo de Estimativa e Apostas Automáticas
- **Rodadas 1-4**: 10 segundos para estimar.
  - Se não estimar nas rodadas 1-2, a aposta será 0.
  - Se não estimar nas rodadas 3-4, a aposta será 1.
- **Rodadas 5-8**: 15 segundos para estimar.
  - Se não estimar nas rodadas 5-6, a aposta será 2.
  - Se não estimar nas rodadas 7-8, a aposta será 3.
- **Rodadas 9-12**: 20 segundos para estimar.
  - Se não estimar, a aposta será 4.
`;

export function NewRulesModal({ isOpen, onClose }: NewRulesModalProps) {
  const rulesSections = rules.split('\n').filter(line => line.trim() !== '');
  const title = rulesSections.shift() || 'Regras do Jogo';

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg flex flex-col h-[80vh]">
        <DialogHeader>
          <DialogTitle className="font-headline text-2xl">{title}</DialogTitle>
        </DialogHeader>
        <div className="flex-grow min-h-0">
          <ScrollArea className="h-full pr-6">
            <div className="prose prose-sm max-w-none text-foreground">
              {rulesSections.map((line, index) => {
                if (line.trim().startsWith('-') || line.trim().startsWith('Observação:')) {
                  return <p key={index} className="ml-4">{line.trim()}</p>;
                }
                if (line.trim().startsWith('**') && line.trim().endsWith('**')) {
                  return <h3 key={index} className="font-bold mt-4">{line.trim().replace(/\*\*/g, '')}</h3>;
                }
                return <p key={index}>{line.trim()}</p>
              })}
            </div>
          </ScrollArea>
        </div>
        <DialogFooter className="pt-4 border-t shrink-0">
          <Button type="button" onClick={onClose}>
            Entendi
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
