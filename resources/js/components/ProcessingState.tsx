import { useEffect, useMemo } from 'react';

type Props = {
    file?: File | null;
};

export function ProcessingState({ file }: Props) {
    const previewUrl = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);

    useEffect(() => {
        return () => {
            if (previewUrl) URL.revokeObjectURL(previewUrl);
        };
    }, [previewUrl]);

    return (
        <div className="animate-in fade-in duration-200 flex w-full flex-col items-center gap-10 py-6">
            {/* Animated orb */}
            <div className="relative flex items-center justify-center">
                {/* Outermost slow ping */}
                <div
                    className="absolute size-48 rounded-full bg-app-accent/5"
                    style={{ animation: 'ping 2.4s cubic-bezier(0,0,0.2,1) infinite' }}
                />
                {/* Middle breathing ring */}
                <div
                    className="absolute size-36 rounded-full border border-app-accent/15"
                    style={{ animation: 'pulse 2s ease-in-out infinite' }}
                />
                {/* Inner ring */}
                <div
                    className="absolute size-28 rounded-full border border-app-accent/25"
                    style={{ animation: 'pulse 2s ease-in-out infinite', animationDelay: '0.4s' }}
                />
                {/* Core — image thumbnail or glow disc */}
                <div className="relative size-20 overflow-hidden rounded-full ring-1 ring-app-accent/40 shadow-[0_0_32px_-4px_oklch(0.67_0.19_245_/_0.5)]">
                    {previewUrl ? (
                        <img src={previewUrl} alt="" className="size-full object-cover" />
                    ) : (
                        <div className="size-full bg-app-accent/10" />
                    )}
                    {/* Scanning shimmer */}
                    <div
                        className="absolute inset-0"
                        style={{
                            background:
                                'linear-gradient(105deg, transparent 40%, oklch(0.67 0.19 245 / 0.18) 50%, transparent 60%)',
                            backgroundSize: '200% 100%',
                            animation: 'shimmer 1.8s linear infinite',
                        }}
                    />
                </div>
            </div>

            {/* Text */}
            <div className="flex flex-col items-center gap-1.5">
                <p className="text-sm font-medium tracking-wide text-foreground/80">
                    Processing your result...
                </p>
                <p className="text-xs text-muted-foreground">This usually takes a few seconds</p>
            </div>
        </div>
    );
}
