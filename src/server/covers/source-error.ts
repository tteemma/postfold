import 'server-only';

export class CoverSourceError extends Error {
    constructor(readonly status: 502 | 504 = 502) {
        super('Cover request failed');
    }
}

export function requestFailed(error: unknown): never {
    throw new CoverSourceError(error instanceof Error && error.name === 'TimeoutError' ? 504 : 502);
}
