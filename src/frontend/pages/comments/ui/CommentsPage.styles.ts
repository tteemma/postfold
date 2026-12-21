'use client';
import styled from '@emotion/styled';

export const Thread = styled.article`
    max-width: 760px;
    margin: auto;
    overflow-wrap: anywhere;
`;
export const Subject = styled.div`
    display: flex;
    gap: 20px;
    align-items: center;
    padding-bottom: 28px;
    border-bottom: 1px solid var(--line);
    @media (prefers-reduced-motion: no-preference) {
        h1 {
            animation: pf-enter var(--settle) var(--ease-out);
        }
    }
    h1 {
        font-size: clamp(20px, 2.2vw, 27px);
        font-weight: 630;
        letter-spacing: -0.025em;
    }
    @media (max-width: 700px) {
        gap: 14px;
        padding-bottom: 24px;
    }
`;
