"use client";
import styled from "@emotion/styled";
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
  .cover {
    flex: none;
    width: 132px;
    aspect-ratio: 1.4;
    border-radius: 12px;
  }
  h1 {
    font-size: clamp(20px, 2.2vw, 27px);
    font-weight: 630;
    letter-spacing: -0.025em;
  }
  @media (max-width: 700px) {
    gap: 14px;
    padding-bottom: 24px;
    .cover {
      width: 24%;
      aspect-ratio: 0.85;
    }
  }
`;
