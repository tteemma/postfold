import 'server-only';
import sharp from 'sharp';

const MAX_PNG_BYTES = 512 * 1024;
const MAX_INPUT_PIXELS = 256 * 256;
const AVATAR_SIZE = 160;

/**
 * Принимает миниатюру PNG после кадрирования в браузере. MIME и имени файла не доверяем.
 * undefined означает отклонённый файл. В этом случае действие не должно сохранять профиль.
 */
export async function prepareThumbnail(file: FormDataEntryValue): Promise<Buffer | undefined> {
    if (!(file instanceof File) || !file.size || file.size > MAX_PNG_BYTES) return;
    try {
        const bytes = Buffer.from(await file.arrayBuffer());
        if (bytes.toString('hex', 0, 8) !== '89504e470d0a1a0a') return;
        return await sharp(bytes, { limitInputPixels: MAX_INPUT_PIXELS })
            .resize(AVATAR_SIZE, AVATAR_SIZE)
            .webp({ quality: 85 })
            .toBuffer();
    } catch {
        return undefined;
    }
}
