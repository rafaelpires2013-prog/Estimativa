
'use client';

import { getGameRules } from '@/lib/game';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';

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
