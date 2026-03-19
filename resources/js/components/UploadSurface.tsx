import { ImagePlus, RefreshCw, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

const ACCEPTED_TYPES = ['image/jpeg', 'image/png'];
const MAX_BYTES = 10 * 1024 * 1024; // 10 MB

type Props = {
    file: File | null;
    onFileChange: (file: File | null) => void;
    uploading?: boolean;
    disabled?: boolean;
    compact?: boolean;
};

export function UploadSurface({ file, onFileChange, uploading = false, disabled = false, compact = false }: Props) {
    const inputRef = useRef<HTMLInputElement>(null);
    const dragCounter = useRef(0);
    const [isDragging, setIsDragging] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const previewUrl = useMemo(
        () => (file ? URL.createObjectURL(file) : null),
        [file],
    );

    useEffect(() => {
        return () => {
            if (previewUrl) URL.revokeObjectURL(previewUrl);
        };
    }, [previewUrl]);

    function validate(incoming: File): string | null {
        if (!ACCEPTED_TYPES.includes(incoming.type)) {
            return 'Only JPG and PNG images are supported.';
        }
        if (incoming.size > MAX_BYTES) {
            return 'Image must be smaller than 10 MB.';
        }
        return null;
    }

    function handleFiles(files: FileList | null) {
        if (!files || files.length === 0) return;
        const picked = files[0];
        const validationError = validate(picked);
        if (validationError) {
            setError(validationError);
            return;
        }
        setError(null);
        onFileChange(picked);
    }

    function handleDragEnter(e: React.DragEvent) {
        e.preventDefault();
        dragCounter.current++;
        setIsDragging(true);
    }

    function handleDragOver(e: React.DragEvent) {
        e.preventDefault();
    }

    function handleDragLeave(e: React.DragEvent) {
        e.preventDefault();
        dragCounter.current--;
        if (dragCounter.current === 0) setIsDragging(false);
    }

    function handleDrop(e: React.DragEvent) {
        e.preventDefault();
        dragCounter.current = 0;
        setIsDragging(false);
        if (disabled || uploading) return;
        handleFiles(e.dataTransfer.files);
    }

    function handleInputChange(e: React.ChangeEvent<HTMLInputElement>) {
        handleFiles(e.target.files);
        // Reset so the same file can be re-selected
        e.target.value = '';
    }

    function handleClear(e: React.MouseEvent) {
        e.stopPropagation();
        setError(null);
        onFileChange(null);
    }

    const isLocked = disabled || uploading;

    return (
        <div className="flex flex-col gap-3">
            <div
                role="button"
                tabIndex={isLocked ? -1 : 0}
                aria-label="Upload image"
                onClick={() => !isLocked && inputRef.current?.click()}
                onKeyDown={(e) => e.key === 'Enter' && !isLocked && inputRef.current?.click()}
                onDragEnter={handleDragEnter}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={cn(
                    'relative flex w-full cursor-pointer select-none flex-col items-center justify-center overflow-hidden rounded-3xl border-2 transition-all duration-200',
                    compact ? 'min-h-48' : 'min-h-72',
                    // Base idle
                    !file && !isDragging && 'border-dashed border-border/60 bg-card hover:border-border hover:bg-card/80',
                    // Drag over
                    isDragging && 'border-app-accent/60 bg-app-accent/5 shadow-[0_0_40px_-8px_oklch(0.67_0.19_245_/_0.3)]',
                    // Has file
                    file && !isDragging && 'border-border/40 bg-card',
                    // Locked
                    isLocked && 'cursor-default',
                )}
            >
                {/* Hidden file input */}
                <input
                    ref={inputRef}
                    type="file"
                    accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                    className="sr-only"
                    onChange={handleInputChange}
                    disabled={isLocked}
                />

                {file && previewUrl ? (
                    <>
                        {/* Image preview */}
                        <img
                            src={previewUrl}
                            alt="Preview"
                            className="absolute inset-0 size-full object-cover"
                        />

                        {/* Uploading shimmer */}
                        {uploading && (
                            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-background/60 backdrop-blur-sm">
                                <div className="size-8 animate-spin rounded-full border-2 border-border border-t-app-accent" />
                                <p className="text-xs text-muted-foreground">Uploading...</p>
                            </div>
                        )}

                        {/* Controls overlay — shown when not uploading */}
                        {!uploading && (
                            <div className="absolute right-3 top-3 flex items-center gap-1.5">
                                <button
                                    type="button"
                                    onClick={(e) => { e.stopPropagation(); inputRef.current?.click(); }}
                                    className="flex min-h-[44px] items-center gap-1.5 rounded-xl border border-border/60 bg-background/80 px-3 py-2 text-xs text-muted-foreground backdrop-blur-sm transition-colors hover:border-border hover:text-foreground"
                                >
                                    <RefreshCw className="size-3.5" />
                                    Change
                                </button>
                                <button
                                    type="button"
                                    onClick={handleClear}
                                    className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-border/60 bg-background/80 text-muted-foreground backdrop-blur-sm transition-colors hover:border-destructive/50 hover:text-destructive"
                                    aria-label="Remove image"
                                >
                                    <X className="size-3.5" />
                                </button>
                            </div>
                        )}
                    </>
                ) : compact ? (
                    /* Compact idle prompt */
                    <div className="flex flex-col items-center gap-3 px-6 text-center">
                        <div className={cn(
                            'flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition-colors duration-200',
                            isDragging
                                ? 'border-app-accent/50 bg-app-accent/15 text-app-accent'
                                : 'border-app-accent/30 bg-app-accent/10 text-app-accent',
                        )}>
                            <ImagePlus className="size-4" />
                            Browse files
                        </div>
                        <p className="text-xs text-muted-foreground">
                            {isDragging ? 'Drop to upload' : 'Drop your image here'}
                        </p>
                        <p className="text-[0.65rem] text-muted-foreground/50 tracking-wide">
                            JPG, PNG &nbsp;·&nbsp; max 10 MB
                        </p>
                    </div>
                ) : (
                    /* Default idle prompt */
                    <div className="flex flex-col items-center gap-4 px-8 text-center">
                        <div className={cn(
                            'flex items-center justify-center rounded-2xl border p-4 transition-colors duration-200',
                            isDragging
                                ? 'border-app-accent/40 bg-app-accent/10 text-app-accent'
                                : 'border-border/60 bg-accent/40 text-muted-foreground',
                        )}>
                            <ImagePlus className="size-7" />
                        </div>

                        <div className="space-y-1">
                            <p className="text-sm font-medium text-foreground">
                                {isDragging ? 'Drop to upload' : 'Drop your image here'}
                            </p>
                            <p className="text-xs text-muted-foreground">
                                or{' '}
                                <span className="text-app-accent underline-offset-2 hover:underline">
                                    click to browse
                                </span>
                            </p>
                        </div>

                        <p className="text-[0.65rem] text-muted-foreground/60 tracking-wide">
                            JPG, JPEG, PNG &nbsp;·&nbsp; max 10 MB
                        </p>
                    </div>
                )}
            </div>

            {/* Client-side validation error */}
            {error && (
                <p className="text-center text-xs text-destructive-foreground">{error}</p>
            )}
        </div>
    );
}
