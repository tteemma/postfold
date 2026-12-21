import { THUMBNAIL_SIZE } from '../config/const';

/** Вырезает квадрат по центру и возвращает PNG. Освобождает декодированное фото даже при ошибке кодирования. */
export async function thumbnail(file: File) {
    const photo = await createImageBitmap(file);
    try {
        const side = Math.min(photo.width, photo.height);
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = THUMBNAIL_SIZE;
        const context = canvas.getContext('2d');
        if (!context) throw new Error('Canvas unavailable');
        context.drawImage(
            photo,
            (photo.width - side) / 2,
            (photo.height - side) / 2,
            side,
            side,
            0,
            0,
            THUMBNAIL_SIZE,
            THUMBNAIL_SIZE,
        );
        return await new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject())));
    } finally {
        photo.close();
    }
}
