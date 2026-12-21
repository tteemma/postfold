import { useRef } from 'react';
import { gsap, motionQuery, useGSAP } from '@/frontend/shared/motion/gsap';
import type { FeedMotion, View } from '../model/types';

// Первый запуск запоминается между переходами, но только после старта timeline.
let introduced = false;

function positions(container: HTMLElement) {
    const rects = new Map<Element, DOMRect>();
    for (const card of container.children) {
        const rect = card.getBoundingClientRect();
        if (rect.bottom > 0 && rect.top < innerHeight) rects.set(card, rect);
    }
    return rects;
}

/**
 * Различает перестановку по сохранённым координатам и добавление по росту числа карточек.
 * Замеры привязаны к DOM-узлам со стабильными ключами. Ограничиваем сдвиг без растяжения текста.
 */
export function useFeedMotion(view: View, count: number, saved: boolean): FeedMotion {
    const root = useRef<HTMLDivElement>(null);
    const cards = useRef<HTMLDivElement>(null);
    const previous = useRef(count);
    const before = useRef<ReturnType<typeof positions>>(null);

    function capture() {
        if (cards.current && matchMedia(motionQuery).matches) before.current = positions(cards.current);
    }

    useGSAP(
        () => {
            if (saved || introduced || !root.current) return;

            if (!matchMedia(motionQuery).matches || scrollY > 0 || !cards.current) return;
            const select = gsap.utils.selector(root);
            const intro = gsap.timeline({
                onStart: () => {
                    introduced = true;
                },
                defaults: {
                    duration: 0.32,
                    ease: 'power3.out',
                    clearProps: 'transform,opacity',
                },
            });
            const opening = select('[data-card-copy]').slice(0, 3);
            intro
                .from(select('[data-intro]'), {
                    y: 10,
                    opacity: 0.76,
                    stagger: 0.035,
                })
                .from(select('[data-toolbar]'), { y: 7, opacity: 0.8 }, 0.1);
            if (opening.length && cards.current.getBoundingClientRect().top < innerHeight) {
                intro.from(opening, { y: 8, opacity: 0.82, stagger: 0.03 }, 0.14);
            }
        },
        { scope: root },
    );

    useGSAP(
        () => {
            const start = previous.current;
            previous.current = count;
            const first = before.current;
            before.current = null;
            if (!cards.current || (!first && (saved || count <= start)) || !matchMedia(motionQuery).matches) return;
            const preference = matchMedia(motionQuery);
            const timeline = gsap.timeline({
                defaults: {
                    duration: 0.3,
                    ease: 'power3.out',
                    clearProps: 'transform,opacity',
                },
            });
            const container = cards.current;

            if (first) {
                const last = positions(container);
                for (const [card, rect] of last) {
                    const old = first.get(card);
                    const x = old ? gsap.utils.clamp(-52, 52, old.left - rect.left) : 0;
                    const y = old ? gsap.utils.clamp(-64, 64, old.top - rect.top) : 16;
                    if (old && x === 0 && y === 0 && old.width === rect.width) continue;
                    timeline.from(
                        card,
                        {
                            x,
                            y,
                            opacity: old ? 0.85 : 0.62,
                        },
                        0,
                    );
                }
            } else {
                const added = Array.from(container.children).slice(start);
                timeline.from(added, {
                    y: 16,
                    opacity: 0.55,
                    stagger: {
                        amount: Math.min(0.18, added.length * 0.035),
                    },
                });
            }
            const finish = () => timeline.progress(1);
            const cleanup = () => preference.removeEventListener('change', finish);
            timeline.eventCallback('onComplete', cleanup);
            preference.addEventListener('change', finish, { once: true });
            return cleanup;
        },
        { scope: root, dependencies: [view, count], revertOnUpdate: true },
    );

    return { root, cards, capture };
}
