import { Link, router, usePage } from '@inertiajs/react';
import { LogOut } from 'lucide-react';
import type { ReactNode } from 'react';
import AppLogoIcon from '@/components/app-logo-icon';
import { CreditBadge } from '@/components/CreditBadge';
import { app, login, logout, register } from '@/routes';

type Props = {
    children: ReactNode;
};

export function AppShell({ children }: Props) {
    const { auth, name } = usePage().props;
    const isAuthenticated = !!auth?.user;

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
                        {name}
                    </span>
                </Link>

                {/* Right side */}
                {isAuthenticated ? (
                    <div className="flex items-center gap-3">
                        <CreditBadge credits={auth.user.credits} />
                        <button
                            onClick={() => router.post(logout().url)}
                            className="flex items-center gap-1.5 rounded-md px-2 py-1.5 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                            aria-label="Sign out"
                        >
                            <LogOut className="size-3.5" />
                            <span className="hidden sm:inline">Sign out</span>
                        </button>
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
