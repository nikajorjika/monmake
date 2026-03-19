import { Link, usePage } from '@inertiajs/react';
import AppLogoIcon from '@/components/app-logo-icon';
import { app } from '@/routes';
import type { AuthLayoutProps } from '@/types';

export default function AuthSimpleLayout({
    children,
    title,
    description,
}: AuthLayoutProps) {
    const { name } = usePage().props;

    return (
        <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background px-4 py-12">
            {/* Ambient radial glow behind panel */}
            <div
                className="pointer-events-none absolute inset-0"
                style={{
                    background:
                        'radial-gradient(ellipse 700px 500px at 50% 50%, oklch(0.67 0.19 245 / 0.06), transparent 70%)',
                }}
            />

            <div className="relative z-10 w-full max-w-sm">
                {/* Panel */}
                <div className="rounded-2xl border border-border/60 bg-card px-8 py-10 shadow-[0_0_60px_-10px_oklch(0.67_0.19_245_/_0.12)]">
                    {/* Logo + Brand */}
                    <div className="mb-8 flex flex-col items-center gap-3">
                        <Link
                            href={app().url}
                            className="flex flex-col items-center gap-3 outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-lg p-1"
                        >
                            <div className="flex items-center justify-center rounded-xl border border-app-accent/20 bg-app-accent/10 p-2.5">
                                <AppLogoIcon className="size-6 fill-current text-app-accent" />
                            </div>
                            <span className="text-[0.65rem] font-semibold uppercase tracking-[0.3em] text-muted-foreground">
                                {name}
                            </span>
                        </Link>

                        <div className="mt-1 space-y-1.5 text-center">
                            <h1 className="text-xl font-light tracking-wide text-foreground">
                                {title}
                            </h1>
                            {description && (
                                <p className="text-sm text-muted-foreground">
                                    {description}
                                </p>
                            )}
                        </div>
                    </div>

                    {children}
                </div>
            </div>
        </div>
    );
}
