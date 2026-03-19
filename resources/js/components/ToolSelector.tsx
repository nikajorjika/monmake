import { cn } from '@/lib/utils';

export type ToolConfig = {
    id: string;
    label: string;
    description: string;
    cost: number;
    variants: number;
};

type Props = {
    tools: ToolConfig[];
    selected: string | null;
    onSelect: (toolId: string) => void;
    disabled?: boolean;
};

const TOOL_ICONS: Record<string, string> = {
    enhance: '✦',
    make_professional: '◈',
    headshot: '◎',
    background: '⬡',
    outfit: '◇',
};

export function ToolSelector({ tools, selected, onSelect, disabled = false }: Props) {
    return (
        <div className="grid grid-cols-2 gap-3">
            {tools.map((tool) => {
                const isSelected = selected === tool.id;

                return (
                    <button
                        key={tool.id}
                        type="button"
                        disabled={disabled}
                        onClick={() => !disabled && onSelect(tool.id)}
                        className={cn(
                            'flex flex-col gap-2.5 rounded-2xl border p-4 text-left transition-all duration-150',
                            isSelected
                                ? 'border-app-accent/60 bg-app-accent/5 shadow-[0_0_20px_-6px_oklch(0.67_0.19_245_/_0.35)]'
                                : 'border-border/40 bg-surface-2 hover:border-border/70 hover:text-foreground',
                            disabled && 'cursor-default opacity-50',
                        )}
                    >
                        <div className="flex items-start justify-between gap-2">
                            <span
                                className={cn(
                                    'text-base leading-none',
                                    isSelected ? 'text-app-accent' : 'text-muted-foreground/50',
                                )}
                            >
                                {TOOL_ICONS[tool.id] ?? '◆'}
                            </span>
                            <span
                                className={cn(
                                    'rounded-full px-1.5 py-0.5 text-[10px] font-medium',
                                    isSelected
                                        ? 'bg-app-accent/20 text-app-accent'
                                        : 'bg-background/60 text-muted-foreground/50',
                                )}
                            >
                                {tool.cost}cr
                            </span>
                        </div>
                        <div className="flex flex-col gap-1">
                            <span
                                className={cn(
                                    'text-xs font-medium leading-snug',
                                    isSelected ? 'text-app-accent' : 'text-foreground/80',
                                )}
                            >
                                {tool.label}
                            </span>
                            <span className="line-clamp-2 text-[10px] leading-relaxed text-muted-foreground/50">
                                {tool.description}
                            </span>
                        </div>
                    </button>
                );
            })}
        </div>
    );
}
