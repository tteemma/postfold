import { FEED_DEPTH_KEY } from '../config/const';

let depth = 0;

/** Самая дальняя позиция в каталоге, открытая в этой вкладке. */
export function feedDepth() {
    try {
        const saved = Number(sessionStorage.getItem(FEED_DEPTH_KEY));
        if (Number.isSafeInteger(saved)) depth = Math.max(depth, saved);
    } catch {
        // При запрете хранилища остаётся память текущей вкладки.
    }
    return depth;
}

/** Не сокращает ленту при переходе к предыдущему посту. */
export function rememberFeedDepth(position: number) {
    if (position <= feedDepth()) return;
    depth = position;
    try {
        sessionStorage.setItem(FEED_DEPTH_KEY, String(depth));
    } catch {}
}
