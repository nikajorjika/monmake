import { cn } from '@/lib/utils';

type BackgroundOption = {
    id: string;
    label: string;
    gradient: string;
};

const BACKGROUND_OPTIONS: BackgroundOption[] = [
    {
        id: 'studio',
        label: 'Studio',
        gradient: 'linear-gradient(135deg, #2a2a2e 0%, #3a3a40 100%)',
    },
    {
        id: 'office',
        label: 'Office',
        gradient: 'linear-gradient(135deg, #1a1a14 0%, #2d2a1e 100%)',
    },
    {
        id: 'outdoor',
        label: 'Outdoor',
        gradient: 'linear-gradient(135deg, #0f1a10 0%, #1a2d1a 100%)',
    },
    {
        id: 'abstract',
        gradient: 'linear-gradient(135deg, oklch(0.2 0.08 245) 0%, oklch(0.28 0.12 280) 100%)',
        label: 'Abstract',
    },
];

type Props = {
    selected: string | null;
    onSelect: (type: string) => void;
    disabled?: boolean;
};

export function BackgroundPicker({ selected, onSelect, disabled = false }: Props) {
    return (
        <div className="animate-in fade-in duration-200 flex flex-col gap-2">
            <p className="text-xs text-muted-foreground">Background style</p>
            <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
                {BACKGROUND_OPTIONS.map((opt) => (
                    <button
                        key={opt.id}
                        type="button"
                        disabled={disabled}
                        onClick={() => !disabled && onSelect(opt.id)}
                        className={cn(
                            'flex flex-shrink-0 flex-col items-center gap-1.5 rounded-xl border p-2 transition-all duration-150',
                            selected === opt.id
                                ? 'border-app-accent/50 bg-app-accent/10 shadow-[0_0_16px_-4px_oklch(0.67_0.19_245_/_0.4)]'
                                : 'border-border/40 bg-surface-2 hover:border-border/70',
                            disabled && 'cursor-default opacity-50',
                        )}
                    >
                        {/* Swatch */}
                        <div
                            className="h-8 w-12 rounded-lg"
                            style={{ background: opt.gradient }}
                        />
                        <span className={cn(
                            'text-[10px] font-medium whitespace-nowrap',
                            selected === opt.id ? 'text-app-accent' : 'text-muted-foreground',
                        )}>
                            {opt.label}
                        </span>
                    </button>
                ))}
            </div>
        </div>
    );
}
