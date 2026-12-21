"use client";
import styled from "@emotion/styled";
export const Reader = styled.article`
  max-width: 830px;
  margin: auto;
  overflow-wrap: anywhere;
  h1 {
    font-size: clamp(30px, 3.6vw, 46px);
    letter-spacing: -0.04em;
    line-height: 1.1;
  }
  .cover {
    aspect-ratio: auto;
    height: clamp(164px, 28vh, 236px);
  }
  .cover img {
    object-position: center;
  }
  p {
    font-size: clamp(18px, 1.5vw, 20px);
    line-height: 1.58;
    margin: 22px 0 24px;
    white-space: normal;
  }
  p:first-letter {
    text-transform: uppercase;
  }
  @media (max-width: 700px) {
    .cover {
      height: clamp(136px, 40vw, 190px);
      border-radius: 14px;
    }
    p {
      margin: 18px 0 22px;
    }
  }
`;
export const Byline = styled.div`
  display: flex;
  align-items: center;
  gap: 7px;
  margin: 13px 0 18px;
  color: var(--muted);
  font-size: 15px;
  font-weight: 500;
  span {
    margin: 0 3px;
  }
`;

export const BelowPost = styled.div`
  max-width: 830px;
  margin: 32px auto 0;
  border-top: 1px solid var(--line);
  overflow-wrap: anywhere;
  &:empty {
    display: none;
  }
  > [role="status"] {
    margin-top: 24px;
    color: var(--muted);
  }
`;
