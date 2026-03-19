import type { ReactNode } from 'react';

type Props = {
    children?: ReactNode;
};

export function HeroCanvas({ children }: Props) {
    return (
        <main className="flex min-h-[calc(100vh-4rem)] flex-col items-center justify-start px-6 pt-24 md:pt-32">
            <div className="flex w-full max-w-3xl flex-col items-center">
                <h1 className="text-center text-5xl font-light leading-tight tracking-wide text-foreground md:text-6xl lg:text-7xl">
                    Transform your image
                    <br className="hidden md:block" />
                    {' '}with AI
                </h1>

                <p className="mt-5 max-w-sm text-center text-base text-muted-foreground md:text-lg">
                    Upload an image. Choose an action. Get your result.
                </p>

                {children && (
                    <div className="mt-14 w-full">
                        {children}
                    </div>
                )}
            </div>
        </main>
    );
}
