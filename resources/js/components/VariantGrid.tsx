import { Download } from 'lucide-react';
import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';

type Variant = {
    id: string;
    url: string;
    sort_order: number;
};

type Props = {
    generationId: string;
    variantCount: number;
};

export function VariantGrid({ generationId, variantCount }: Props) {
    const [variants, setVariants] = useState<Variant[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function fetchVariants() {
            try {
                const res = await fetch(`/image/${generationId}/variants`, {
                    headers: { Accept: 'application/json' },
                });
                if (res.ok) {
                    const data = await res.json();
                    setVariants(data.variants ?? []);
                }
            } finally {
                setLoading(false);
            }
        }
        fetchVariants();
    }, [generationId]);

    if (loading) {
        return (
            <div className="grid w-full grid-cols-2 gap-3">
                {Array.from({ length: variantCount }).map((_, i) => (
                    <div
                        key={i}
                        className="aspect-[3/4] animate-pulse rounded-2xl bg-surface-2"
                        style={{ animationDelay: `${i * 75}ms` }}
                    />
                ))}
            </div>
        );
    }

    return (
        <div className="grid w-full grid-cols-2 gap-3">
            {variants.map((variant, i) => (
                <div
                    key={variant.id}
                    className={cn(
                        'group relative overflow-hidden rounded-2xl ring-1 ring-white/5',
                        'animate-in fade-in zoom-in-95 duration-300',
                    )}
                    style={{ animationDelay: `${i * 75}ms` }}
                >
                    <img
                        src={variant.url}
                        alt={`Variant ${i + 1}`}
                        className="w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                        style={{ aspectRatio: '3/4' }}
                    />

                    {/* Hover overlay */}
                    <div className="absolute inset-0 flex items-end justify-center bg-gradient-to-t from-black/70 via-black/20 to-transparent opacity-0 transition-opacity duration-200 group-hover:opacity-100 p-3">
                        <a
                            href={`/image/${generationId}/variant/${variant.id}`}
                            download={`variant-${i + 1}.jpg`}
                            className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-app-accent/90 px-3 py-2 text-xs font-medium text-white shadow-[0_0_20px_-4px_oklch(0.67_0.19_245_/_0.5)] backdrop-blur-sm transition-all hover:bg-app-accent"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <Download className="size-3.5" />
                            Download
                        </a>
                    </div>

                    {/* Mobile: always-visible download hint */}
                    <div className="absolute bottom-2 right-2 flex size-8 items-center justify-center rounded-full bg-black/50 backdrop-blur-sm sm:hidden">
                        <Download className="size-3.5 text-white/80" />
                    </div>
                </div>
            ))}
        </div>
    );
}
