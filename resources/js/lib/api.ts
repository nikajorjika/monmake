function getCsrfToken(): string {
    const match = document.cookie.match(/(?:^|; )XSRF-TOKEN=([^;]*)/);
    return match ? decodeURIComponent(match[1]) : '';
}

export class ApiError extends Error {
    constructor(
        public readonly status: number,
        message: string,
    ) {
        super(message);
    }
}

export async function uploadImage(file: File): Promise<{ generation_id: string }> {
    const formData = new FormData();
    formData.append('image', file);

    const response = await fetch('/image', {
        method: 'POST',
        headers: {
            'X-XSRF-TOKEN': getCsrfToken(),
            Accept: 'application/json',
        },
        body: formData,
    });

    const data = await response.json();

    if (!response.ok) {
        const message =
            (data.errors?.image as string[] | undefined)?.[0] ??
            (data.message as string | undefined) ??
            'Upload failed. Please try again.';
        throw new ApiError(response.status, message);
    }

    return data as { generation_id: string };
}

export async function getGenerationStatus(
    generationId: string,
): Promise<{ status: string; processed_path: string | null; variant_count: number }> {
    const response = await fetch(`/image/${generationId}/status`, {
        headers: {
            'X-XSRF-TOKEN': getCsrfToken(),
            Accept: 'application/json',
        },
    });

    if (!response.ok) {
        throw new ApiError(response.status, 'Failed to fetch generation status.');
    }

    return response.json();
}

export async function processGeneration(
    generationId: string,
    toolType: string,
    metadata?: Record<string, string | null>,
): Promise<void> {
    const response = await fetch(`/image/${generationId}/process`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'X-XSRF-TOKEN': getCsrfToken(),
            Accept: 'application/json',
        },
        body: JSON.stringify({ tool_type: toolType, metadata }),
    });

    if (!response.ok) {
        const data = await response.json();
        const message =
            (data.message as string | undefined) ?? 'Failed to start processing. Please try again.';
        throw new ApiError(response.status, message);
    }
}

export async function initiateCheckout(packageId: string): Promise<{ checkout_url: string }> {
    const response = await fetch('/billing/checkout', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'X-XSRF-TOKEN': getCsrfToken(),
            Accept: 'application/json',
        },
        body: JSON.stringify({ package_id: packageId }),
    });

    const data = await response.json();

    if (!response.ok) {
        const message =
            (data.message as string | undefined) ?? 'Failed to start checkout. Please try again.';
        throw new ApiError(response.status, message);
    }

    return data as { checkout_url: string };
}
