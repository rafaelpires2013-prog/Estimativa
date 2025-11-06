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
  // Split the rules by lines starting with '-' to create list items
  const rulesSections = rulesText.split('\n').filter(line => line.trim() !== '');

  const title = rulesSections.shift() || 'Regras do Jogo';
  const subTitle = rulesSections.shift() || 'O Jogo de Estimativa:';

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-headline text-2xl">{title}</DialogTitle>
          <DialogDescription>
            {subTitle}
          </DialogDescription>
        </DialogHeader>
        <div className="prose prose-sm max-w-none text-foreground">
          <ul className="space-y-2 mt-4">
            {rulesSections.map((rule, index) => {
              if (rule.trim().startsWith('-')) {
                 return <li key={index}>{rule.trim().substring(1).trim()}</li>;
              }
              return <p key={index} className="font-bold mt-4">{rule}</p>
            })}
          </ul>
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
