import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

type Props = {
    disabled: boolean;
    loading: boolean;
    onClick: () => void;
};

export function GenerateButton({ disabled, loading, onClick }: Props) {
    return (
        <button
            type="button"
            onClick={onClick}
            disabled={disabled || loading}
            className={cn(
                'relative min-h-[44px] w-full rounded-2xl px-6 py-3 text-sm font-medium transition-all duration-200',
                disabled || loading
                    ? 'cursor-not-allowed bg-surface-2 text-muted-foreground/40'
                    : 'bg-app-accent/15 text-app-accent shadow-[0_0_28px_-6px_oklch(0.67_0.19_245_/_0.5)] hover:bg-app-accent/25 hover:shadow-[0_0_36px_-4px_oklch(0.67_0.19_245_/_0.65)]',
            )}
        >
            {loading ? (
                <span className="flex items-center justify-center gap-2">
                    <Loader2 className="size-4 animate-spin" />
                    Processing...
                </span>
            ) : (
                'Generate'
            )}
        </button>
    );
}
