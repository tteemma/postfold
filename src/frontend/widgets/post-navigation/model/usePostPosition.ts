import { useLayoutEffect, useRef } from 'react';
import { rememberFeedDepth } from '@/frontend/entities/post';

// При смене сегмента Next монтирует новую статью. Сохраняем высоту стрелок в окне.
let target: { id: number; top: number } | undefined;

/** Удерживает стрелки на прежней высоте. Без позиции статьи глубина ленты не меняется. */
export function usePostPosition(id: number, position?: number) {
    const frame = useRef<HTMLDivElement>(null);
    useLayoutEffect(() => {
        if (position) rememberFeedDepth(position);
        if (frame.current && target?.id === id) {
            window.scrollBy(0, frame.current.getBoundingClientRect().top - target.top);
        }
        target = undefined;
    }, [id, position]);

    function rememberPosition(destination: number) {
        if (frame.current) target = { id: destination, top: frame.current.getBoundingClientRect().top };
    }

    return { frame, rememberPosition };
}
