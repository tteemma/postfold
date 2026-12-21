import type { CoverPreview } from '../model/types';

let preview: CoverPreview | undefined;

/** Сбрасывает старую копию даже при недоступном canvas или незагруженной картинке. */
export function rememberPreview(id: number, image: HTMLImageElement | null) {
    preview = undefined;
    if (!image?.naturalWidth) return;
    const canvas = document.createElement('canvas');
    const scale = Math.min(1, 400 / Math.max(image.naturalWidth, image.naturalHeight));
    canvas.width = Math.round(image.naturalWidth * scale);
    canvas.height = Math.round(image.naturalHeight * scale);
    const context = canvas.getContext('2d');
    if (!context) return;
    try {
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        preview = { id, src: canvas.toDataURL('image/jpeg', 0.85) };
    } catch {}
}

/** Не подставляет копию от другого поста при прямой навигации. */
export function previewFor(id: number) {
    return preview?.id === id ? preview.src : undefined;
}
