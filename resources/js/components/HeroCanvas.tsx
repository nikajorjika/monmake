import type { ReactNode } from 'react';

type Props = {
    children?: ReactNode;
};

export function HeroCanvas({ children }: Props) {
    return (
        <main className="flex min-h-[calc(100vh-4rem)] flex-col items-center justify-start px-4 pt-16 pb-16 sm:px-6 sm:pt-24 sm:pb-24 md:pt-32 md:pb-32">
            <div className="flex w-full max-w-6xl flex-col items-center">
                <h1 className="animate-in fade-in slide-in-from-bottom-2 duration-500 text-center text-4xl font-light leading-tight tracking-wide text-foreground sm:text-5xl md:text-6xl lg:text-7xl">
                    Transform your image
                    <br className="hidden sm:block" />
                    {' '}with AI
                </h1>

                <p className="animate-in fade-in slide-in-from-bottom-2 duration-500 [animation-delay:80ms] mt-4 max-w-xs text-center text-sm text-muted-foreground sm:mt-5 sm:max-w-sm sm:text-base md:text-lg">
                    Upload an image. Choose an action. Get your result.
                </p>

                {children && (
                    <div className="animate-in fade-in slide-in-from-bottom-3 duration-500 [animation-delay:160ms] mt-10 w-full sm:mt-14">
                        {children}
                    </div>
                )}
            </div>
        </main>
    );
}
