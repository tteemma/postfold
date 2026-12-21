/**
 * Фотография при сохранении профиля. undefined оставляет текущий ключ,
 * null снимает фотографию, Buffer задаёт новую версию в формате WebP.
 */
export type ProfileImage = Buffer | null | undefined;
