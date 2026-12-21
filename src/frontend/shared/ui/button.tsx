"use client";
import { css } from "@emotion/react";
import styled from "@emotion/styled";
import { NavigationLink } from "./navigation-link";
import type { ComponentProps } from "react";

const action = css`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: fit-content;
  border-radius: 40px;
  min-height: 46px;
  gap: 12px;
  padding: 0 23px;
  font-size: 15px;
  font-weight: 600;
  color: var(--paper);
  background: var(--ink);
  &:hover {
    opacity: 0.85;
  }
  @media (prefers-reduced-motion: no-preference) {
    transition:
      opacity 0.2s,
      transform 0.2s;
    &:active {
      transform: scale(0.95);
    }
  }
`;

export const ButtonLink = styled(NavigationLink)(action);
export const ActionLabel = styled.span(action);
const Control = styled.button<{ variant: "primary" | "icon" | "plain" }>`
  display: flex;
  align-items: center;
  justify-content: center;
  ${({ variant }) => variant === "primary" && action}
  ${({ variant }) =>
    variant === "icon" &&
    css`
      width: 42px;
      height: 42px;
      border-radius: 50%;
      @media (prefers-reduced-motion: no-preference) {
        transition: transform 0.2s;
        &:active {
          transform: scale(0.95);
        }
      }
    `}
`;
export function Button({
  type = "button",
  variant = "primary",
  ...props
}: ComponentProps<"button"> & { variant?: "primary" | "icon" | "plain" }) {
  return <Control type={type} variant={variant} {...props} />;
}
