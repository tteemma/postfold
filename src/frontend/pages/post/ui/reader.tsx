"use client";
import styled from "@emotion/styled";
export const Reader = styled.article`
  max-width: 830px;
  margin: auto;
  overflow-wrap: anywhere;
  h1 {
    font-size: clamp(32px, 4vw, 54px);
    letter-spacing: -0.045em;
    line-height: 1.07;
    margin-bottom: 30px;
  }
  .cover {
    aspect-ratio: 2.1;
  }
  p {
    font-size: clamp(19px, 1.7vw, 22px);
    line-height: 1.65;
    margin: 32px 0;
    white-space: pre-line;
  }
  p:first-letter {
    text-transform: uppercase;
  }
  @media (max-width: 700px) {
    .cover {
      aspect-ratio: 1.5;
    }
    p {
      margin: 24px 0;
    }
  }
`;
