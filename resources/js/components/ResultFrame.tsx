import { Download, RotateCcw, Shuffle } from 'lucide-react';
import { VariantGrid } from '@/components/VariantGrid';

type Props = {
    generationId: string;
    variantCount?: number;
    onStartOver: () => void;
    onTryAnother?: () => void;
};

export function ResultFrame({ generationId, variantCount = 1, onStartOver, onTryAnother }: Props) {
    const isMultiVariant = variantCount > 1;
    const resultUrl = `/image/${generationId}/result`;

    return (
        <div className="animate-in fade-in zoom-in-95 duration-300 flex w-full flex-col gap-4">
            {/* Multi-variant grid stays in this panel */}
            {isMultiVariant && (
                <VariantGrid generationId={generationId} variantCount={variantCount} />
            )}

            {/* Actions */}
            <div className="flex flex-col gap-3">
                {!isMultiVariant && (
                    <a
                        href={resultUrl}
                        download="enhanced-image.jpg"
                        className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl bg-app-accent/15 px-5 py-3 text-sm font-medium text-app-accent shadow-[0_0_28px_-6px_oklch(0.67_0.19_245_/_0.4)] transition-all duration-200 hover:bg-app-accent/25 hover:shadow-[0_0_36px_-4px_oklch(0.67_0.19_245_/_0.6)]"
                    >
                        <Download className="size-4" />
                        Download
                    </a>
                )}

                {onTryAnother && (
                    <button
                        type="button"
                        onClick={onTryAnother}
                        className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl border border-border/50 bg-surface-2 px-5 py-3 text-sm text-muted-foreground transition-all duration-200 hover:border-border hover:text-foreground"
                    >
                        <Shuffle className="size-4" />
                        Try another action
                    </button>
                )}

                <button
                    type="button"
                    onClick={onStartOver}
                    className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl border border-border/40 px-5 py-3 text-sm text-muted-foreground/60 transition-all duration-200 hover:border-border/60 hover:text-muted-foreground"
                >
                    <RotateCcw className="size-4" />
                    Upload new image
                </button>
            </div>
        </div>
    );
}
