'use client';

import { getGameRules } from '@/lib/game';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';

interface RulesModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function RulesModal({ isOpen, onClose }: RulesModalProps) {
  const rulesText = getGameRules();
  // Split the rules by newlines and filter out empty lines
  const rulesSections = rulesText.split('\n').filter(line => line.trim() !== '');

  const title = rulesSections.shift() || 'Regras do Jogo';
  
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-headline text-2xl">{title}</DialogTitle>
        </DialogHeader>
        <div className="prose prose-sm max-w-none text-foreground">
          {rulesSections.map((line, index) => {
            if (line.trim().startsWith('-')) {
              return <p key={index} className="ml-4">{line.trim()}</p>;
            }
            if (line.trim().startsWith('**') && line.trim().endsWith('**')) {
              return <h3 key={index} className="font-bold mt-4">{line.trim().replace(/\*\*/g, '')}</h3>;
            }
            return <p key={index}>{line.trim()}</p>
          })}
        </div>
        <DialogFooter>
          <Button type="button" onClick={onClose}>
            Entendi
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
