import { router } from '@inertiajs/react';
import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowRight, Check, Image as ImageIcon } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { AppShell } from '@/components/AppShell';
import { BackgroundPicker } from '@/components/BackgroundPicker';
import { GenerateButton } from '@/components/GenerateButton';
import { HeroCanvas } from '@/components/HeroCanvas';
import { ProcessingState } from '@/components/ProcessingState';
import { ResultFrame } from '@/components/ResultFrame';
import { ToolSelector, type ToolConfig } from '@/components/ToolSelector';
import { UploadSurface } from '@/components/UploadSurface';
import { ApiError, getGenerationStatus, processGeneration, uploadImage } from '@/lib/api';
import { login, register } from '@/routes';

const MAX_NETWORK_ERRORS = 5;

// ─── Screen state machine ────────────────────────────────────────────────────
type ScreenState = 'idle' | 'uploading' | 'ready' | 'processing' | 'result' | 'error';

// ─── Step indicator ───────────────────────────────────────────────────────────
type StepNumber = 1 | 2 | 3;

function StepIndicator({ currentStep }: { currentStep: StepNumber | 'done' }) {
    const steps: { n: StepNumber; label: string }[] = [
        { n: 1, label: 'Upload' },
        { n: 2, label: 'Choose' },
        { n: 3, label: 'Generate' },
    ];

    return (
        <div className="flex items-center">
            {steps.map(({ n, label }, idx) => {
                const isDone =
                    currentStep === 'done' ||
                    (typeof currentStep === 'number' && currentStep > n);
                const isActive = currentStep !== 'done' && currentStep === n;

                return (
                    <div key={n} className="flex items-center">
                        <div className="flex flex-col items-center gap-1.5">
                            <div
                                className={cn(
                                    'flex size-7 items-center justify-center rounded-full border text-xs font-medium transition-all duration-200',
                                    isDone &&
                                        'border-app-accent/40 bg-app-accent/10 text-app-accent',
                                    isActive &&
                                        'border-app-accent bg-app-accent/15 text-app-accent shadow-[0_0_12px_-2px_oklch(0.67_0.19_245_/_0.4)]',
                                    !isDone &&
                                        !isActive &&
                                        'border-border/40 bg-surface-2 text-muted-foreground/40',
                                )}
                            >
                                {isDone ? <Check className="size-3" /> : n}
                            </div>
                            <span
                                className={cn(
                                    'text-[10px] tracking-wide',
                                    isActive
                                        ? 'text-app-accent'
                                        : isDone
                                          ? 'text-muted-foreground/60'
                                          : 'text-muted-foreground/30',
                                )}
                            >
                                {label}
                            </span>
                        </div>
                        {idx < steps.length - 1 && (
                            <div
                                className={cn(
                                    'mx-3 mb-4 h-px w-8 transition-all duration-200',
                                    isDone ? 'bg-app-accent/30' : 'bg-border/30',
                                )}
                            />
                        )}
                    </div>
                );
            })}
        </div>
    );
}

// ─── Preview panel ────────────────────────────────────────────────────────────
type PreviewPanelProps = {
    originalUrl: string | null;
    resultUrl: string | null;
    screenState: ScreenState;
    onRemove: () => void;
};

function PreviewPanel({ originalUrl, resultUrl, screenState, onRemove }: PreviewPanelProps) {
    const isResultState = screenState === 'result';
    const hasAfterImage = isResultState && !!resultUrl;
    const [showAfter, setShowAfter] = useState(false);

    // Auto-show "After" when entering result state
    useEffect(() => {
        if (hasAfterImage) setShowAfter(true);
        else setShowAfter(false);
    }, [hasAfterImage]);

    if (!originalUrl) {
        return (
            <div
                className="hidden lg:flex h-full min-h-[420px] flex-col items-center justify-center gap-4 rounded-3xl border border-border/30 bg-surface-2/50"
                style={{
                    backgroundImage:
                        'radial-gradient(ellipse at 30% 40%, oklch(0.25 0.04 260 / 0.3) 0%, transparent 70%)',
                }}
            >
                <div className="flex items-center justify-center rounded-2xl border border-border/40 bg-surface-2 p-5">
                    <ImageIcon className="size-8 text-muted-foreground/30" />
                </div>
                <p className="px-6 text-center text-xs text-muted-foreground/40">
                    Upload an image to see a preview
                </p>
            </div>
        );
    }

    const displayUrl = hasAfterImage ? (showAfter ? resultUrl : originalUrl) : originalUrl;

    return (
        <div className="hidden lg:flex h-full min-h-[420px] flex-col overflow-hidden rounded-3xl border border-border/30 bg-surface-2">
            {/* Before/After toggle — only when result has a single image */}
            {hasAfterImage && (
                <div className="flex gap-1 p-3">
                    <button
                        type="button"
                        onClick={() => setShowAfter(false)}
                        className={cn(
                            'rounded-lg px-3 py-1.5 text-xs font-medium transition-all duration-150',
                            !showAfter
                                ? 'border border-border/60 bg-surface-2 text-foreground/80'
                                : 'text-muted-foreground/50 hover:text-muted-foreground',
                        )}
                    >
                        Before
                    </button>
                    <button
                        type="button"
                        onClick={() => setShowAfter(true)}
                        className={cn(
                            'rounded-lg px-3 py-1.5 text-xs font-medium transition-all duration-150',
                            showAfter
                                ? 'border border-app-accent/30 bg-app-accent/10 text-app-accent'
                                : 'text-muted-foreground/50 hover:text-muted-foreground',
                        )}
                    >
                        After
                    </button>
                </div>
            )}

            {/* Image */}
            <div className="relative flex-1">
                <img
                    src={displayUrl!}
                    alt={hasAfterImage && showAfter ? 'Result' : 'Original'}
                    className="absolute inset-0 size-full object-cover transition-opacity duration-200"
                />
                {!isResultState && (
                    <span className="absolute bottom-3 left-3 rounded-md bg-background/70 px-2 py-1 text-[10px] font-medium uppercase tracking-widest text-muted-foreground/70 backdrop-blur-sm">
                        Before
                    </span>
                )}
            </div>

            {/* Remove button — only before result */}
            {!isResultState && (
                <div className="flex items-center justify-end p-3">
                    <button
                        type="button"
                        onClick={onRemove}
                        className="rounded-lg px-3 py-1.5 text-xs text-muted-foreground/50 transition-colors hover:text-muted-foreground"
                    >
                        Remove
                    </button>
                </div>
            )}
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
    const { auth, tools: toolsConfig } = usePage<{
        auth: { user: { credits: number } | null };
        tools: Record<string, { cost: number; variants: number; label: string; description: string }>;
    }>().props;

    const userCredits: number = auth?.user?.credits ?? 0;

    const TOOLS: ToolConfig[] = Object.entries(toolsConfig ?? {}).map(([id, cfg]) => ({
        id,
        label: cfg.label,
        description: cfg.description,
        cost: cfg.cost,
        variants: cfg.variants,
    }));

    const [screenState, setScreenState] = useState<ScreenState>('idle');
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [originalUrl, setOriginalUrl] = useState<string | null>(null);
    const [generationId, setGenerationId] = useState<string | null>(null);
    const [uploadError, setUploadError] = useState<string | null>(null);
    const [selectedTool, setSelectedTool] = useState<string | null>(null);
    const [selectedBackground, setSelectedBackground] = useState<string | null>(null);
    const [processError, setProcessError] = useState<string | null>(null);
    const [variantCount, setVariantCount] = useState<number>(1);
    const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
    const networkErrorCount = useRef(0);

    // Stable object URL for the selected file
    useEffect(() => {
        if (!selectedFile) {
            setOriginalUrl(null);
            return;
        }
        const url = URL.createObjectURL(selectedFile);
        setOriginalUrl(url);
        return () => URL.revokeObjectURL(url);
    }, [selectedFile]);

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
                    setVariantCount(data.variant_count ?? 1);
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
        if (!generationId || !selectedTool) return;
        setProcessError(null);
        setScreenState('processing');

        const metadata: Record<string, string | null> | undefined =
            selectedTool === 'background' && selectedBackground
                ? { background_type: selectedBackground }
                : undefined;

        try {
            await processGeneration(generationId, selectedTool, metadata);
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
            setSelectedTool(null);
            setSelectedBackground(null);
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
                err instanceof ApiError ? err.message : 'Upload failed. Please try again.';
            setUploadError(message);
            setSelectedFile(null);
            setScreenState('idle');
        }
    }

    function handleStartOver() {
        setScreenState('idle');
        setSelectedFile(null);
        setGenerationId(null);
        setSelectedTool(null);
        setSelectedBackground(null);
        setUploadError(null);
        setProcessError(null);
        setVariantCount(1);
    }

    async function handleTryAnother() {
        if (!selectedFile) return handleStartOver();
        setSelectedTool(null);
        setSelectedBackground(null);
        setProcessError(null);
        setVariantCount(1);
        setScreenState('uploading');

        try {
            const { generation_id } = await uploadImage(selectedFile);
            setGenerationId(generation_id);
            setScreenState('ready');
        } catch {
            setProcessError('Upload failed. Please try again.');
            setScreenState('error');
        }
    }

    function handleSelectTool(toolId: string) {
        setSelectedTool(toolId);
        if (toolId !== 'background') {
            setSelectedBackground(null);
        }
    }

    // ─── Processing: keep full-screen ───────────────────────────────────────
    if (screenState === 'processing') {
        return <ProcessingState file={selectedFile} />;
    }

    // ─── Derived state ───────────────────────────────────────────────────────
    const isUploading = screenState === 'uploading';
    const isReady = screenState === 'ready';
    const isResult = screenState === 'result' && generationId !== null;
    const isError = screenState === 'error';
    const toolMeta = TOOLS.find((t) => t.id === selectedTool);
    const cost = toolMeta?.cost ?? 0;
    const hasTool = selectedTool !== null;
    const hasCredits = userCredits >= cost;
    const needsBackground = selectedTool === 'background' && selectedBackground === null;
    const canGenerate = isReady && hasTool && hasCredits && !needsBackground;

    const currentStep: StepNumber | 'done' =
        isResult || isError ? 'done' : isReady && hasTool ? 3 : isReady ? 2 : 1;

    return (
        <div className="animate-in fade-in duration-200 flex w-full flex-col gap-6">
            {/* Step indicator */}
            <StepIndicator currentStep={currentStep} />

            {/* Two-column layout */}
            <div className="grid w-full grid-cols-1 gap-6 lg:grid-cols-2">
                {/* Left: preview panel */}
                <PreviewPanel
                    originalUrl={originalUrl}
                    resultUrl={isResult && variantCount === 1 ? `/image/${generationId}/result` : null}
                    screenState={screenState}
                    onRemove={() => handleFileChange(null)}
                />

                {/* Right: action card */}
                <div className="flex flex-col gap-5 rounded-3xl border border-border/50 bg-surface-2 p-6">
                    {isResult ? (
                        <ResultFrame
                            generationId={generationId!}
                            variantCount={variantCount}
                            onStartOver={handleStartOver}
                            onTryAnother={handleTryAnother}
                        />
                    ) : isError ? (
                        <div className="flex flex-col items-center gap-6 py-4">
                            <div className="flex flex-col items-center gap-2 text-center">
                                <p className="text-sm font-medium text-foreground/70">
                                    Something went wrong.
                                </p>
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
                    ) : isUploading || screenState === 'idle' ? (
                        /* Step 1: Full upload zone */
                        <>
                            <UploadSurface
                                file={selectedFile}
                                onFileChange={handleFileChange}
                                uploading={isUploading}
                            />
                            {uploadError && (
                                <p className="text-center text-xs text-destructive-foreground">
                                    {uploadError}
                                </p>
                            )}
                        </>
                    ) : (
                        /* Step 2 / 3: Tool selection + generate */
                        <>
                            <ToolSelector
                                tools={TOOLS}
                                selected={selectedTool}
                                onSelect={handleSelectTool}
                                disabled={false}
                            />

                            {selectedTool === 'background' && (
                                <BackgroundPicker
                                    selected={selectedBackground}
                                    onSelect={setSelectedBackground}
                                    disabled={false}
                                />
                            )}

                            {processError && (
                                <p className="text-center text-xs text-destructive-foreground">
                                    {processError}
                                </p>
                            )}

                            <div className="flex flex-col gap-2 pt-1">
                                {hasTool && (
                                    <p className="text-center text-xs text-muted-foreground">
                                        {!hasCredits
                                            ? 'Not enough credits'
                                            : needsBackground
                                              ? 'Select a background style above'
                                              : `This will use ${cost} ${cost === 1 ? 'credit' : 'credits'}`}
                                    </p>
                                )}
                                <GenerateButton
                                    disabled={!canGenerate}
                                    loading={false}
                                    onClick={handleGenerate}
                                />
                            </div>
                        </>
                    )}
                </div>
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
            <Head title="AI Image Studio" />
            <AppShell>
                {isAuthenticated ? (
                    <main className="flex min-h-[calc(100vh-4rem)] flex-col items-start px-4 pt-10 pb-16 sm:px-6">
                        <div className="flex w-full max-w-6xl flex-col gap-6 mx-auto">
                            <h2 className="text-lg font-light tracking-wide text-foreground/70">
                                AI Image Studio
                            </h2>
                            <AuthenticatedTool />
                        </div>
                    </main>
                ) : (
                    <HeroCanvas>
                        <GuestCallToAction />
                    </HeroCanvas>
                )}
            </AppShell>
        </>
    );
}
