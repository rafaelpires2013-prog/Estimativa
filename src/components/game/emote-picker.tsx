
'use client';

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Button } from "@/components/ui/button"
import { Smile } from "lucide-react"
import { Emote } from "@/lib/types";

interface EmotePickerProps {
    onSendEmote: (emote: Emote) => void;
}

const emotes: { id: Emote, emoji: string }[] = [
    { id: 'laugh', emoji: '😂' },
    { id: 'cry', emoji: '😭' },
    { id: 'thinking', emoji: '🤔' },
    { id: 'wink', emoji: '😉' },
];

export function EmotePicker({ onSendEmote }: EmotePickerProps) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" size="icon" className="rounded-full bg-black/20 text-white border-white/50 hover:bg-black/50">
          <Smile className="h-5 w-5" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-1 bg-background/80 backdrop-blur-sm border-white/30">
        <div className="flex gap-1">
            {emotes.map((emote) => (
                <Button
                    key={emote.id}
                    variant="ghost"
                    size="icon"
                    onClick={() => onSendEmote(emote.id)}
                    className="text-2xl hover:bg-white/20"
                >
                    {emote.emoji}
                </Button>
            ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}
