"use client";

import { useDraggable } from "@dnd-kit/core";
import type { CSSProperties, ReactNode } from "react";

export function DraggableShelfItem({
  id,
  kind,
  selected,
  onClick,
  children,
}: {
  id: string;
  kind: "tool" | "material";
  selected: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id,
    data: { kind },
  });
  const style: CSSProperties = {
    transform: transform ? `translate3d(${transform.x}px, ${transform.y}px, 0)` : undefined,
    opacity: isDragging ? 0.55 : 1,
    touchAction: "none",
  };

  return (
    <button
      ref={setNodeRef}
      type="button"
      style={style}
      onClick={onClick}
      {...listeners}
      {...attributes}
      className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
        selected
          ? "border-sky-400 bg-sky-400/20 text-sky-100"
          : "border-slate-600 bg-slate-800/90 text-slate-300 hover:border-slate-400"
      }`}
    >
      {children}
    </button>
  );
}
