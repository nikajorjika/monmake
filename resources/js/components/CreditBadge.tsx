import { cn } from '@/lib/utils';

type Props = {
    credits: number;
};

export function CreditBadge({ credits }: Props) {
    const isLow = credits < 3;

    return (
        <div
            className={cn(
                'flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors',
                isLow
                    ? 'border-amber-400/30 text-amber-400'
                    : 'border-border text-muted-foreground',
            )}
        >
            <span
                className={cn(
                    'size-1.5 rounded-full',
                    isLow ? 'bg-amber-400' : 'bg-app-accent',
                )}
            />
            {credits} {credits === 1 ? 'credit' : 'credits'}
        </div>
    );
}
