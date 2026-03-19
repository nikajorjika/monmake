import { Head, Link } from '@inertiajs/react';
import { CheckCircle } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { app } from '@/routes';

export default function BillingSuccess() {
    return (
        <>
            <Head title="Credits Added" />
            <AppShell>
                <div className="flex flex-1 flex-col items-center justify-center gap-8 py-24">
                    <div className="flex flex-col items-center gap-4 text-center">
                        <div className="flex size-16 items-center justify-center rounded-full border border-emerald-500/30 bg-emerald-500/10 shadow-[0_0_32px_-8px_oklch(0.72_0.17_162_/_0.4)]">
                            <CheckCircle className="size-8 text-emerald-400" />
                        </div>
                        <div className="flex flex-col gap-1">
                            <h1 className="text-2xl font-light tracking-tight text-foreground">
                                Credits added
                            </h1>
                            <p className="text-sm text-muted-foreground">
                                Your balance has been updated. Start creating.
                            </p>
                        </div>
                    </div>

                    <Link
                        href={app().url}
                        className="flex items-center gap-2 rounded-xl border border-app-accent/30 bg-app-accent/10 px-6 py-3 text-sm font-medium text-app-accent shadow-[0_0_24px_-6px_oklch(0.67_0.19_245_/_0.35)] transition-all duration-200 hover:bg-app-accent/20"
                    >
                        Back to studio
                    </Link>
                </div>
            </AppShell>
        </>
    );
}
