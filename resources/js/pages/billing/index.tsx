import { Head, usePage } from '@inertiajs/react';
import { Zap } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { ApiError, initiateCheckout } from '@/lib/api';
import { cn } from '@/lib/utils';

type Transaction = {
    id: string;
    amount: number;
    direction: 'credit' | 'debit';
    reason: string;
    created_at: string;
};

type CreditPackage = {
    id: string;
    credits: number;
    price_cents: number;
    label: string;
};

type Props = {
    credits: number;
    transactions: Transaction[];
};

function formatReason(reason: string): string {
    const map: Record<string, string> = {
        enhance: 'Enhance image',
        make_professional: 'Make Professional',
        headshot: 'AI Headshot',
        background: 'Background Changer',
        outfit: 'Outfit Suggestions',
        starter_grant: 'Starter credits',
        credit_purchase: 'Credits purchased',
    };

    return map[reason] ?? reason.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatDate(iso: string): string {
    return new Date(iso).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
    });
}

export default function BillingPage() {
    const { credits, transactions, creditPackages } = usePage<{
        credits: number;
        transactions: Transaction[];
        creditPackages: CreditPackage[];
    }>().props;

    async function handleBuy(packageId: string) {
        try {
            const { checkout_url } = await initiateCheckout(packageId);
            window.location.href = checkout_url;
        } catch (err) {
            const message = err instanceof ApiError ? err.message : 'Checkout failed. Please try again.';
            alert(message);
        }
    }

    return (
        <>
            <Head title="Credits & Billing" />
            <AppShell>
                <div className="mx-auto w-full max-w-2xl px-6 py-12">
                    {/* Balance */}
                    <div className="mb-10 flex flex-col gap-1">
                        <p className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
                            Your balance
                        </p>
                        <div className="flex items-end gap-2">
                            <span className="text-5xl font-light tracking-tight text-foreground">
                                {credits}
                            </span>
                            <span className="mb-1.5 text-lg text-muted-foreground">credits</span>
                        </div>
                    </div>

                    {/* Packages */}
                    <div className="mb-10">
                        <p className="mb-4 text-xs font-medium uppercase tracking-widest text-muted-foreground">
                            Top up
                        </p>
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                            {(creditPackages ?? []).map((pkg) => (
                                <div
                                    key={pkg.id}
                                    className="group flex flex-col gap-4 rounded-2xl border border-border/50 bg-surface-2 p-5 transition-all duration-200 hover:border-app-accent/30 hover:shadow-[0_0_24px_-8px_oklch(0.67_0.19_245_/_0.3)]"
                                >
                                    <div className="flex flex-col gap-0.5">
                                        <span className="text-2xl font-light text-foreground">
                                            {pkg.credits}
                                            <span className="ml-1 text-sm text-muted-foreground">
                                                credits
                                            </span>
                                        </span>
                                        <span className="text-xl font-medium text-foreground">
                                            ${(pkg.price_cents / 100).toFixed(2)}
                                        </span>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => handleBuy(pkg.id)}
                                        className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border border-app-accent/30 bg-app-accent/10 px-4 py-2.5 text-sm font-medium text-app-accent transition-all duration-200 hover:bg-app-accent/20 hover:shadow-[0_0_20px_-4px_oklch(0.67_0.19_245_/_0.4)]"
                                    >
                                        <Zap className="size-3.5" />
                                        Buy
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Transaction history */}
                    {transactions.length > 0 && (
                        <div>
                            <p className="mb-4 text-xs font-medium uppercase tracking-widest text-muted-foreground">
                                Recent activity
                            </p>
                            <div className="flex flex-col divide-y divide-border/30 rounded-2xl border border-border/50 bg-surface-2">
                                {transactions.map((tx) => (
                                    <div
                                        key={tx.id}
                                        className="flex items-center justify-between px-5 py-3.5"
                                    >
                                        <div className="flex flex-col gap-0.5">
                                            <span className="text-sm text-foreground/80">
                                                {formatReason(tx.reason)}
                                            </span>
                                            <span className="text-xs text-muted-foreground">
                                                {formatDate(tx.created_at)}
                                            </span>
                                        </div>
                                        <span
                                            className={cn(
                                                'text-sm font-medium tabular-nums',
                                                tx.direction === 'credit'
                                                    ? 'text-emerald-400'
                                                    : 'text-muted-foreground',
                                            )}
                                        >
                                            {tx.direction === 'credit' ? '+' : '−'}
                                            {tx.amount}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </AppShell>
        </>
    );
}
