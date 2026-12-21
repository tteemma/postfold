/** Максимальный размер исходного фото профиля в байтах. */
export const MAX_PHOTO_BYTES = 10 * 1024 * 1024;

/** Форматы исходного фото для выбора файла и проверки перед обработкой. */
export const PHOTO_TYPES: readonly string[] = ['image/jpeg', 'image/png', 'image/webp'];

/** Сторона квадратной миниатюры профиля в пикселях. */
export const THUMBNAIL_SIZE = 256;
