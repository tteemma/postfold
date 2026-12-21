import { useEffect, useRef } from 'react';
import { INFINITE_ROOT_MARGIN } from '../config/const';

/** Запрашивает одну порцию при приближении к маркеру. После отключения игнорирует отложенные события. */
export function useInfiniteScroll(enabled: boolean, more: () => void) {
    const marker = useRef<HTMLDivElement>(null);
    useEffect(() => {
        if (!enabled || !marker.current) return;
        let active = true;
        const observer = new IntersectionObserver(
            (entries) => {
                if (!active || !entries.some((entry) => entry.isIntersecting)) return;
                stop();
                more();
            },
            { rootMargin: INFINITE_ROOT_MARGIN },
        );
        function stop() {
            active = false;
            observer.disconnect();
        }
        observer.observe(marker.current);
        return stop;
    }, [enabled, more]);

    return marker;
}
