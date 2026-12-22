import styled from '@emotion/styled';
export const Form = styled.form`
    display: grid;
    width: min(410px, 92vw);
    margin: clamp(36px, 10vh, 100px) auto;
    padding: clamp(20px, 5vw, 32px);
    gap: 18px;
    border: 1px solid var(--line);
    border-radius: var(--radius);
    h1 {
        font-size: 26px;
        letter-spacing: -0.035em;
    }
    [role='alert'] {
        color: light-dark(#b12c25, #ff978f);
    }
`;
