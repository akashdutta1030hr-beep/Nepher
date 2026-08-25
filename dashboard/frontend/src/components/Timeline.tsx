import type { TimelineBlock } from "../lib/types";
import { formatTs } from "../lib/utils";
import { cn } from "../lib/utils";

export function Timeline({ blocks }: { blocks: TimelineBlock[] }) {
  return (
    <div className="space-y-2">
      {blocks.map((block) => (
        <div
          key={block.id}
          className={cn(
            "flex gap-3 rounded-md border p-3 transition-colors",
            block.status === "active" && "border-accent/50 bg-accent/5",
            block.highlight && block.status === "active" && "ring-1 ring-amber-500/40",
            block.status === "past" && "border-surface-border opacity-60",
            block.status === "upcoming" && "border-surface-border",
          )}
        >
          <div className="flex flex-col items-center pt-1">
            <div
              className={cn(
                "h-2.5 w-2.5 rounded-full",
                block.status === "active" && "bg-accent",
                block.status === "past" && "bg-gray-600",
                block.status === "upcoming" && "bg-gray-500",
              )}
            />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium text-gray-100">{block.label}</span>
              <span className="text-xs text-gray-500">{block.status}</span>
            </div>
            {block.description && (
              <p className="mt-1 text-sm text-gray-400">{block.description}</p>
            )}
            <p className="mt-1 font-mono text-xs text-gray-500">
              {formatTs(block.start_time)} → {formatTs(block.end_time)}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}
