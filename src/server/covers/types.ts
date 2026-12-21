/** 404 означает отсутствие объекта, 500 — внутреннюю ошибку, 502 и 504 — сбой источника и таймаут. */
export type CoverFailure = 404 | 500 | 502 | 504;

/** Поток возвращается только после проверки MIME и первых двенадцати байтов WebP. */
export type CoverResult = { status: 200; body: ReadableStream<Uint8Array> } | { status: CoverFailure };

/** Оба адаптера сохраняют отсутствие метаданных или потока для общей проверки в readCover. */
export interface CoverSource {
    /** Поток исходного ответа или пустое значение, если тело отсутствует. */
    body: ReadableStream<Uint8Array> | undefined | null;
    /** Значение Content-Type в исходном виде до проверки MIME. */
    type: string | undefined | null;
}
