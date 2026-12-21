'use client';
import { useState } from 'react';
import { keyframes } from '@emotion/react';
import styled from '@emotion/styled';
import { Bookmark } from 'lucide-react';
import type { Post } from '@/shared/contracts';
import { Button } from '@/frontend/shared/ui';
import { useBookmarks } from '../model';

const mark = keyframes`
  from { transform: translateY(-3px) scale(.92); }
  60% { transform: translateY(1px) scale(1.06); }
  to { transform: none; }
`;
const unmark = keyframes`
  from { transform: scale(.88); opacity: .6; }
  to { transform: none; opacity: 1; }
`;

const Save = styled(Button)`
    background: #fffffff5;
    color: #1c1d1f;
    box-shadow: 0 1px 6px #18252c15;
    &[aria-pressed='true'] {
        background: var(--ink);
        color: var(--paper);
    }
    &[data-label] {
        min-height: var(--control-size);
        border-radius: 32px;
        font-size: var(--label);
        font-weight: 550;
        gap: 8px;
        padding: 0 17px;
        background: var(--wash);
        color: var(--ink);
        border: 1px solid var(--line);
        box-shadow: none;
    }
    &[data-label][aria-pressed='true'] svg {
        color: var(--accent);
    }
    @media (prefers-reduced-motion: no-preference) {
        &[data-action='save'][aria-pressed='true'] svg {
            animation: ${mark} var(--settle) var(--ease-out);
        }
        &[data-action='remove'][aria-pressed='false'] svg {
            animation: ${unmark} var(--fast) var(--ease-out);
        }
    }
    @media (hover: hover) and (prefers-reduced-motion: no-preference) {
        &:hover {
            transform: translateY(-2px);
        }
    }
`;

type Props = { post: Post; labelled?: boolean; onRemove?: () => void };

export function BookmarkButton({ post, labelled = false, onRemove }: Props) {
    const { posts, ready, toggle } = useBookmarks();
    const [action, setAction] = useState<'save' | 'remove'>();
    const active = posts.some((p) => p.id === post.id);
    return (
        <Save
            variant={labelled ? 'plain' : 'icon'}
            data-action={action}
            data-label={labelled || undefined}
            aria-label={'Save post ' + post.id}
            title={active ? 'Remove from saved' : 'Save post'}
            aria-pressed={active}
            disabled={!ready}
            onAnimationEnd={() => setAction(undefined)}
            onClick={() => {
                if (!toggle(post)) return;
                setAction(active ? 'remove' : 'save');
                if (active) onRemove?.();
            }}
        >
            <Bookmark size={labelled ? 18 : 20} fill={active ? 'currentColor' : 'none'} />
            {labelled && (active ? 'Saved' : 'Save')}
        </Save>
    );
}
