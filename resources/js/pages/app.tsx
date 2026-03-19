import { router } from '@inertiajs/react';
import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowRight } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { AppShell } from '@/components/AppShell';
import { GenerateButton } from '@/components/GenerateButton';
import { HeroCanvas } from '@/components/HeroCanvas';
import { ProcessingState } from '@/components/ProcessingState';
import { ResultFrame } from '@/components/ResultFrame';
import { UploadSurface } from '@/components/UploadSurface';
import { ApiError, getGenerationStatus, processGeneration, uploadImage } from '@/lib/api';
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

const MAX_NETWORK_ERRORS = 5;

// ─── Screen state machine ────────────────────────────────────────────────────
type ScreenState = 'idle' | 'uploading' | 'ready' | 'processing' | 'result' | 'error';

// ─── Before/After placeholder ─────────────────────────────────────────────────
function BeforeAfterPlaceholder() {
    return (
        <div className="hidden lg:flex h-full min-h-[420px] overflow-hidden rounded-3xl">
            {/* Before half */}
            <div className="relative flex flex-1 flex-col justify-end bg-[#0e0e18] p-5"
                style={{
                    backgroundImage: 'radial-gradient(ellipse at 30% 40%, oklch(0.25 0.04 260 / 0.4) 0%, transparent 70%)',
                }}>
                <div
                    className="absolute inset-0 opacity-[0.03]"
                    style={{
                        backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
                    }}
                />
                <span className="relative text-xs font-medium tracking-widest text-muted-foreground/50 uppercase">
                    Before
                </span>
            </div>

            {/* Divider */}
            <div className="relative flex w-px flex-col items-center justify-center bg-border/30">
                <div className="flex size-7 items-center justify-center rounded-full border border-border/60 bg-[#111118] shadow-md">
                    <ArrowRight className="size-3.5 text-muted-foreground" />
                </div>
            </div>

            {/* After half */}
            <div className="relative flex flex-1 flex-col justify-end p-5"
                style={{
                    background: 'linear-gradient(135deg, #0e0e18 0%, #0f1220 60%, #0e1118 100%)',
                    backgroundImage: `radial-gradient(ellipse at 70% 40%, oklch(0.35 0.12 245 / 0.25) 0%, transparent 65%), url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.03'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
                }}>
                {/* Subtle glow orb */}
                <div className="absolute right-8 top-12 size-32 rounded-full bg-app-accent/10 blur-3xl" />
                <span className="relative text-xs font-medium tracking-widest text-app-accent/60 uppercase">
                    After
                </span>
            </div>
        </div>
    );
}

// ─── Action tab ───────────────────────────────────────────────────────────────
type ActionTabProps = {
    action: ActionType;
    label: string;
    selected: boolean;
    onSelect: (action: ActionType) => void;
    disabled?: boolean;
};

function ActionTab({ action, label, selected, onSelect, disabled = false }: ActionTabProps) {
    return (
        <button
            type="button"
            disabled={disabled}
            onClick={() => !disabled && onSelect(action)}
            className={cn(
                'flex-1 rounded-xl border px-3 py-2 text-sm font-medium transition-all duration-150',
                selected
                    ? 'border-app-accent/40 bg-app-accent/15 text-app-accent'
                    : 'border-transparent text-muted-foreground hover:text-foreground',
                disabled && 'cursor-default opacity-50',
            )}
        >
            {label}
        </button>
    );
}

// ─── Thumbnail placeholder ─────────────────────────────────────────────────────
function ThumbnailPlaceholder({ label, accent = false }: { label: string; accent?: boolean }) {
    return (
        <div className={cn(
            'flex h-10 w-14 flex-shrink-0 items-end justify-start overflow-hidden rounded-lg border p-1',
            accent
                ? 'border-app-accent/30 bg-app-accent/10'
                : 'border-border/50 bg-surface-2',
        )}>
            <span className={cn(
                'text-[0.55rem] font-medium uppercase tracking-wider',
                accent ? 'text-app-accent/70' : 'text-muted-foreground/60',
            )}>
                {label}
            </span>
        </div>
    );
}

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
    const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
    const networkErrorCount = useRef(0);

    // ─── Polling ────────────────────────────────────────────────────────────
    useEffect(() => {
        if (screenState !== 'processing' || !generationId) return;

        networkErrorCount.current = 0;

        function clearPolling() {
            if (intervalRef.current) {
                clearInterval(intervalRef.current);
                intervalRef.current = null;
            }
        }

        async function poll() {
            try {
                const data = await getGenerationStatus(generationId!);
                networkErrorCount.current = 0;

                if (data.status === 'completed') {
                    clearPolling();
                    router.reload({ only: ['auth'] });
                    setScreenState('result');
                } else if (data.status === 'failed') {
                    clearPolling();
                    setProcessError('Something went wrong. Your credits have not been refunded.');
                    setScreenState('error');
                }
            } catch {
                networkErrorCount.current += 1;
                if (networkErrorCount.current >= MAX_NETWORK_ERRORS) {
                    clearPolling();
                    setProcessError('Connection lost. Please check your internet and try again.');
                    setScreenState('error');
                }
            }
        }

        poll();
        intervalRef.current = setInterval(poll, 2000);

        return clearPolling;
    }, [screenState, generationId]);

    // ─── Handlers ───────────────────────────────────────────────────────────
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

    function handleStartOver() {
        setScreenState('idle');
        setSelectedFile(null);
        setGenerationId(null);
        setSelectedAction(null);
        setUploadError(null);
        setProcessError(null);
    }

    // ─── Full-screen transient states ────────────────────────────────────────
    if (screenState === 'processing') {
        return <ProcessingState file={selectedFile} />;
    }

    if (screenState === 'result' && generationId) {
        return <ResultFrame generationId={generationId} onStartOver={handleStartOver} />;
    }

    if (screenState === 'error') {
        return (
            <div className="animate-in fade-in duration-200 flex flex-col items-center gap-6 py-4">
                <div className="flex flex-col items-center gap-2 text-center">
                    <p className="text-sm font-medium text-foreground/70">Something went wrong.</p>
                    <p className="text-xs text-muted-foreground">
                        {processError ?? 'Your credits have not been refunded.'}
                    </p>
                </div>
                <button
                    type="button"
                    onClick={handleStartOver}
                    className="rounded-2xl border border-border/50 bg-surface-2 px-5 py-2.5 text-sm text-muted-foreground transition-all duration-200 hover:border-border hover:text-foreground"
                >
                    Try again
                </button>
            </div>
        );
    }

    // ─── Two-column layout ───────────────────────────────────────────────────
    const isUploading = screenState === 'uploading';
    const isReady = screenState === 'ready';
    const actionMeta = ACTIONS.find((a) => a.action === selectedAction);
    const cost = actionMeta?.cost ?? 0;
    const hasAction = selectedAction !== null;
    const hasCredits = userCredits >= cost;
    const canGenerate = isReady && hasAction && hasCredits;

    return (
        <div className="animate-in fade-in duration-200 grid w-full grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Left — before/after placeholder */}
            <BeforeAfterPlaceholder />

            {/* Right — action card */}
            <div className="flex flex-col gap-5 rounded-3xl border border-border/50 bg-surface-2 p-6">
                {/* Action tabs */}
                <div className="flex gap-2">
                    {ACTIONS.map((a) => (
                        <ActionTab
                            key={a.action}
                            action={a.action}
                            label={a.label}
                            selected={selectedAction === a.action}
                            onSelect={setSelectedAction}
                            disabled={!isReady}
                        />
                    ))}
                </div>

                {/* Thumbnail demo row + description */}
                <div className="flex items-center gap-3">
                    <ThumbnailPlaceholder label="Before" />
                    <ArrowRight className="size-3.5 flex-shrink-0 text-muted-foreground/50" />
                    <ThumbnailPlaceholder label="After" accent />
                    <p className="text-xs text-muted-foreground leading-relaxed">
                        {actionMeta?.description ?? 'Select an action above'}
                    </p>
                </div>

                {/* Upload surface (compact) */}
                <UploadSurface
                    file={selectedFile}
                    onFileChange={handleFileChange}
                    uploading={isUploading}
                    compact
                />

                {/* Errors */}
                {(uploadError ?? processError) && (
                    <p className="text-center text-xs text-destructive-foreground">
                        {uploadError ?? processError}
                    </p>
                )}

                {/* Generate */}
                {isReady && (
                    <div className="flex flex-col gap-2">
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
                )}
            </div>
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
