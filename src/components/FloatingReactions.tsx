import type { FloatingReactionItem } from "../hooks/useRoomConnection";

interface FloatingReactionsProps {
  reactions: FloatingReactionItem[];
}

export function FloatingReactions({ reactions }: FloatingReactionsProps) {
  if (reactions.length === 0) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed right-4 bottom-20 z-[70] flex flex-col items-end gap-2 sm:right-6 sm:bottom-24"
    >
      {reactions.map((item) => (
        <div
          key={item.id}
          style={{ marginRight: `${Math.max(0, item.offsetX + 22)}px` }}
          className="reaction-float flex items-center gap-1.5 rounded-full border border-gold-400/35 bg-pine-950/95 px-2.5 py-1 shadow-xl md:bg-pine-950/85 md:backdrop-blur-md"
        >
          <span className="text-xl leading-none">{item.emoji}</span>
          <span className="max-w-24 truncate text-[11px] font-semibold text-snow-50/90">
            {item.senderName}
          </span>
        </div>
      ))}
    </div>
  );
}
