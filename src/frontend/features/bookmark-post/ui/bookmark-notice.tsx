import styled from '@emotion/styled';
import { Button } from '@/frontend/shared/ui';

export function BookmarkNotice({ message, dismiss }: { message: string; dismiss: () => void }) {
    return (
        <Alert role='alert'>
            {message}
            <Button variant='plain' onClick={dismiss}>
                Dismiss
            </Button>
        </Alert>
    );
}

const Alert = styled.div`
    position: fixed;
    @media (prefers-reduced-motion: no-preference) {
        animation: pf-enter var(--settle) var(--ease-out);
    }
    bottom: 24px;
    left: 50%;
    translate: -50% 0;
    z-index: 1;
    display: flex;
    gap: 16px;
    align-items: center;
    width: max-content;
    max-width: 90%;
    background: var(--ink);
    color: var(--paper);
    padding: 14px 20px;
    border-radius: var(--radius-small);
    button {
        text-decoration: underline;
    }
`;
