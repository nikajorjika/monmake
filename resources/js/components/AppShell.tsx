import { Link, router, usePage } from '@inertiajs/react';
import { LogOut } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import AppLogoIcon from '@/components/app-logo-icon';
import { CreditBadge } from '@/components/CreditBadge';
import { app, login, logout, register } from '@/routes';
import { index as billingIndex } from '@/routes/billing';

type Props = {
    children: ReactNode;
};

export function AppShell({ children }: Props) {
    const { auth, name } = usePage().props;
    const isAuthenticated = !!auth?.user;
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!dropdownOpen) return;
        function handleClickOutside(e: MouseEvent) {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
                setDropdownOpen(false);
            }
        }
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [dropdownOpen]);

    const userEmail: string = (auth as any)?.user?.email ?? '';
    const initial = userEmail.charAt(0).toUpperCase() || '?';

    return (
        <div className="flex min-h-screen flex-col bg-background animate-in fade-in duration-300">
            <header className="sticky top-0 z-50 flex h-16 items-center justify-between border-b border-border/50 bg-background/80 px-6 backdrop-blur-sm md:px-8">
                {/* Logo */}
                <Link
                    href={app().url}
                    className="flex items-center gap-2.5 outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md"
                >
                    <AppLogoIcon className="size-5 fill-current text-app-accent" />
                    <span className="text-sm font-semibold uppercase tracking-[0.2em] text-foreground">
                        {name as string}
                    </span>
                </Link>

                {/* Right side */}
                {isAuthenticated ? (
                    <div className="flex items-center gap-3">
                        <Link href={billingIndex().url}>
                            <CreditBadge credits={(auth as any).user.credits} />
                        </Link>

                        {/* Avatar dropdown */}
                        <div className="relative" ref={dropdownRef}>
                            <button
                                type="button"
                                onClick={() => setDropdownOpen((prev) => !prev)}
                                className="flex size-8 items-center justify-center rounded-full border border-border/50 bg-surface-2 text-xs font-medium text-muted-foreground transition-colors hover:border-border hover:text-foreground"
                                aria-label="User menu"
                                aria-expanded={dropdownOpen}
                            >
                                {initial}
                            </button>

                            {dropdownOpen && (
                                <div className="absolute right-0 top-10 z-50 min-w-[180px] overflow-hidden rounded-xl border border-border/60 bg-surface-2 shadow-xl animate-in fade-in zoom-in-95 duration-150">
                                    <div className="px-3 py-2.5">
                                        <p className="truncate text-xs text-muted-foreground">
                                            {userEmail}
                                        </p>
                                    </div>
                                    <div className="h-px bg-border/50" />
                                    <button
                                        type="button"
                                        onClick={() => router.post(logout().url)}
                                        className="flex w-full items-center gap-2 px-3 py-2.5 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                                    >
                                        <LogOut className="size-3.5" />
                                        Sign out
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                ) : (
                    <div className="flex items-center gap-3">
                        <Link
                            href={login().url}
                            className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                        >
                            Sign in
                        </Link>
                        <Link
                            href={register().url}
                            className="rounded-md border border-app-accent/40 bg-app-accent/10 px-3.5 py-1.5 text-sm font-medium text-app-accent transition-colors hover:bg-app-accent/20"
                        >
                            Get started
                        </Link>
                    </div>
                )}
            </header>

            {children}
        </div>
    );
}
