import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowRight } from 'lucide-react';
import { useState } from 'react';
import { ActionPill } from '@/components/ActionPill';
import { AppShell } from '@/components/AppShell';
import { GenerateButton } from '@/components/GenerateButton';
import { HeroCanvas } from '@/components/HeroCanvas';
import { UploadSurface } from '@/components/UploadSurface';
import { ApiError, processGeneration, uploadImage } from '@/lib/api';
import { login, register } from '@/routes';

type ActionType = 'enhance' | 'make_professional';

const ACTIONS: { action: ActionType; label: string; description: string; cost: number }[] = [
    {
        action: 'enhance',
        label: 'Enhance',
        description: 'Sharpen, brighten, and clean up your image',
        cost: 1,
    },
    {
        action: 'make_professional',
        label: 'Make Professional',
        description: 'Transform into a polished, professional portrait',
        cost: 2,
    },
];

// ─── Screen state machine ────────────────────────────────────────────────────
type ScreenState = 'idle' | 'uploading' | 'ready' | 'processing' | 'result' | 'error';

// ─── Guest landing ────────────────────────────────────────────────────────────
function GuestCallToAction() {
    return (
        <div className="flex flex-col items-center gap-5">
            <div className="flex flex-wrap justify-center gap-2">
                {['10 free credits', 'No payment required', 'Instant results'].map((f) => (
                    <span
                        key={f}
                        className="rounded-full border border-border/60 bg-accent/40 px-3 py-1 text-xs text-muted-foreground"
                    >
                        {f}
                    </span>
                ))}
            </div>

            <Link
                href={register().url}
                className="group flex items-center gap-2 rounded-xl border border-app-accent/30 bg-app-accent/10 px-6 py-3 text-sm font-medium text-app-accent shadow-[0_0_24px_-6px_oklch(0.67_0.19_245_/_0.35)] transition-all duration-200 hover:bg-app-accent/20 hover:shadow-[0_0_32px_-4px_oklch(0.67_0.19_245_/_0.5)]"
            >
                Get started free
                <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" />
            </Link>

            <p className="text-xs text-muted-foreground">
                Already have an account?{' '}
                <Link
                    href={login().url}
                    className="text-foreground/70 underline-offset-4 transition-colors hover:text-foreground hover:underline"
                >
                    Sign in
                </Link>
            </p>
        </div>
    );
}

// ─── Authenticated tool ───────────────────────────────────────────────────────
function AuthenticatedTool() {
    const { auth } = usePage().props;
    const userCredits: number = auth?.user?.credits ?? 0;

    const [screenState, setScreenState] = useState<ScreenState>('idle');
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [generationId, setGenerationId] = useState<string | null>(null);
    const [uploadError, setUploadError] = useState<string | null>(null);
    const [selectedAction, setSelectedAction] = useState<ActionType | null>(null);
    const [processError, setProcessError] = useState<string | null>(null);

    async function handleGenerate() {
        if (!generationId || !selectedAction) return;
        setProcessError(null);
        setScreenState('processing');
        try {
            await processGeneration(generationId, selectedAction);
        } catch (err) {
            const message =
                err instanceof ApiError ? err.message : 'Something went wrong. Please try again.';
            setProcessError(message);
            setScreenState('ready');
        }
    }

    async function handleFileChange(file: File | null) {
        if (!file) {
            setSelectedFile(null);
            setGenerationId(null);
            setUploadError(null);
            setSelectedAction(null);
            setScreenState('idle');
            return;
        }

        setSelectedFile(file);
        setUploadError(null);
        setScreenState('uploading');

        try {
            const { generation_id } = await uploadImage(file);
            setGenerationId(generation_id);
            setScreenState('ready');
        } catch (err) {
            const message =
                err instanceof ApiError
                    ? err.message
                    : 'Upload failed. Please try again.';
            setUploadError(message);
            setSelectedFile(null);
            setScreenState('idle');
        }
    }

    return (
        <div className="flex w-full flex-col gap-4">
            <UploadSurface
                file={selectedFile}
                onFileChange={handleFileChange}
                uploading={screenState === 'uploading'}
            />

            {(uploadError ?? processError) && (
                <p className="text-center text-xs text-destructive-foreground">
                    {uploadError ?? processError}
                </p>
            )}

            {screenState === 'ready' && (
                <div className="flex w-full flex-col gap-3">
                    {ACTIONS.map((a) => (
                        <ActionPill
                            key={a.action}
                            {...a}
                            selected={selectedAction === a.action}
                            onSelect={setSelectedAction}
                        />
                    ))}

                    {(() => {
                        const action = ACTIONS.find((a) => a.action === selectedAction);
                        const cost = action?.cost ?? 0;
                        const hasAction = selectedAction !== null;
                        const hasCredits = userCredits >= cost;
                        const canGenerate = hasAction && hasCredits;

                        return (
                            <div className="flex flex-col gap-2 pt-1">
                                {hasAction && (
                                    <p className="text-center text-xs text-muted-foreground">
                                        {hasCredits
                                            ? `This will use ${cost} ${cost === 1 ? 'credit' : 'credits'}`
                                            : 'Not enough credits'}
                                    </p>
                                )}
                                <GenerateButton
                                    disabled={!canGenerate}
                                    loading={false}
                                    onClick={handleGenerate}
                                />
                            </div>
                        );
                    })()}
                </div>
            )}
        </div>
    );
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function App() {
    const { auth } = usePage().props;
    const isAuthenticated = !!auth?.user;

    return (
        <>
            <Head title="AI Image Enhancer" />
            <AppShell>
                <HeroCanvas>
                    {isAuthenticated ? <AuthenticatedTool /> : <GuestCallToAction />}
                </HeroCanvas>
            </AppShell>
        </>
    );
}
