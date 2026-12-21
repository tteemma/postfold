import 'server-only';

/**
 * Сигнатура может быть разделена между порциями. Сохраняем прочитанные порции целиком,
 * включая байты после заголовка, чтобы затем передать их клиенту ровно один раз.
 */
export async function readWebpPrefix(reader: ReadableStreamDefaultReader<Uint8Array>) {
    const prefix = Buffer.alloc(12);
    const chunks: Uint8Array[] = [];
    let length = 0;
    while (length < prefix.length) {
        const { value, done } = await reader.read();
        if (done) break;
        chunks.push(value);
        const part = value.subarray(0, prefix.length - length);
        prefix.set(part, length);
        length += part.length;
    }
    if (prefix.toString('latin1', 0, 4) !== 'RIFF' || prefix.toString('latin1', 8) !== 'WEBP') return null;
    return chunks;
}

/**
 * Сначала воспроизводит прочитанные порции, затем читает по запросу потребителя.
 * После отправки HTTP-заголовков при сбое можно только прервать поток.
 */
export function relayCover(
    reader: ReadableStreamDefaultReader<Uint8Array>,
    chunks: Uint8Array[],
    onFailure: () => void,
) {
    return new ReadableStream<Uint8Array>({
        start(controller) {
            for (const chunk of chunks) controller.enqueue(chunk);
        },
        async pull(controller) {
            try {
                const { value, done } = await reader.read();
                if (done) controller.close();
                else controller.enqueue(value);
            } catch {
                onFailure();
                controller.error(new Error('Interrupted cover stream'));
            }
        },
        cancel() {
            return reader.cancel();
        },
    });
}
