import 'server-only';

/** Сбой источника без текста исходного исключения. Статус используется для ответа обработчика. */
export class CoverSourceError extends Error {
    constructor(readonly status: 502 | 504 = 502) {
        super('Cover request failed');
    }
}

/** Отличает таймаут транспорта от прочих ошибок запроса к хранилищу. */
export function requestFailed(error: unknown): never {
    throw new CoverSourceError(error instanceof Error && error.name === 'TimeoutError' ? 504 : 502);
}
