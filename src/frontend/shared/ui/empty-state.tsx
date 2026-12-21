'use client';
import styled from '@emotion/styled';
export const EmptyState = styled.div`
    @media (prefers-reduced-motion: no-preference) {
        animation: pf-enter var(--settle) var(--ease-out);
    }
    display: grid;
    justify-items: center;
    gap: 15px;
    text-align: center;
    margin: 15vh auto;
    p {
        color: var(--muted);
        margin-bottom: 10px;
    }
`;
