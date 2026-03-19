import { Download, RotateCcw } from 'lucide-react';

type Props = {
    generationId: string;
    onStartOver: () => void;
};

export function ResultFrame({ generationId, onStartOver }: Props) {
    const resultUrl = `/image/${generationId}/result`;

    return (
        <div className="animate-in fade-in zoom-in-95 duration-300 flex w-full flex-col items-center gap-6">
            {/* Image display */}
            <div className="w-full overflow-hidden rounded-3xl shadow-[0_0_60px_-12px_oklch(0.67_0.19_245_/_0.3)] ring-1 ring-white/5">
                <img
                    src={resultUrl}
                    alt="Your enhanced image"
                    className="w-full object-contain"
                    style={{ maxHeight: '60vh' }}
                />
            </div>

            {/* Actions — row on sm+, stacked on mobile */}
            <div className="flex w-full flex-col gap-3 sm:flex-row">
                <a
                    href={resultUrl}
                    download="enhanced-image.jpg"
                    className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl bg-app-accent/15 px-5 py-3 text-sm font-medium text-app-accent shadow-[0_0_28px_-6px_oklch(0.67_0.19_245_/_0.4)] transition-all duration-200 hover:bg-app-accent/25 hover:shadow-[0_0_36px_-4px_oklch(0.67_0.19_245_/_0.6)] sm:flex-1"
                >
                    <Download className="size-4" />
                    Download
                </a>

                <button
                    type="button"
                    onClick={onStartOver}
                    className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl border border-border/50 bg-surface-2 px-5 py-3 text-sm text-muted-foreground transition-all duration-200 hover:border-border hover:text-foreground sm:w-auto"
                >
                    <RotateCcw className="size-4" />
                    Start over
                </button>
            </div>
        </div>
    );
}
