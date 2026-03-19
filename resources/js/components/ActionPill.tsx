import { cn } from '@/lib/utils';

type ActionType = 'enhance' | 'make_professional';

type Props = {
    action: ActionType;
    label: string;
    description: string;
    cost: number;
    selected: boolean;
    onSelect: (action: ActionType) => void;
};

export function ActionPill({ action, label, description, cost, selected, onSelect }: Props) {
    return (
        <button
            type="button"
            onClick={() => onSelect(action)}
            className={cn(
                'group relative flex min-h-[44px] w-full flex-col gap-1 rounded-2xl border px-5 py-4 text-left transition-all duration-200',
                selected
                    ? 'border-app-accent/60 bg-app-accent/10 shadow-[0_0_24px_-6px_oklch(0.67_0.19_245_/_0.4)]'
                    : 'border-border/50 bg-surface-2 hover:border-app-accent/30 hover:shadow-[0_0_16px_-8px_oklch(0.67_0.19_245_/_0.25)]',
            )}
            aria-pressed={selected}
        >
            <div className="flex items-center justify-between gap-3">
                <span
                    className={cn(
                        'text-sm font-medium transition-colors duration-200',
                        selected ? 'text-app-accent' : 'text-foreground/80 group-hover:text-foreground',
                    )}
                >
                    {label}
                </span>
                <span
                    className={cn(
                        'shrink-0 rounded-full border px-2.5 py-0.5 text-xs transition-colors duration-200',
                        selected
                            ? 'border-app-accent/40 bg-app-accent/15 text-app-accent'
                            : 'border-border/60 text-muted-foreground',
                    )}
                >
                    {cost} {cost === 1 ? 'credit' : 'credits'}
                </span>
            </div>
            <p
                className={cn(
                    'text-xs transition-colors duration-200',
                    selected ? 'text-app-accent/70' : 'text-muted-foreground',
                )}
            >
                {description}
            </p>
        </button>
    );
}
