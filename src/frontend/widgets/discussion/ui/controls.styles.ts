import styled from "@emotion/styled";
import { Button } from "@/frontend/shared/ui";

export const Bar = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 26px 0 18px;
  h2 {
    font-size: 23px;
    letter-spacing: -0.035em;
    margin-right: 12px;
  }
  @media (max-width: 660px) {
    flex-wrap: wrap;
    gap: 6px;
    margin: 20px 0 12px;
    h2 {
      width: 100%;
      margin: 0 0 6px;
    }
  }
`;
export const Popup = styled.div`
  position: relative;
  min-width: 0;
  @media (max-width: 660px) {
    &:last-child {
      flex: 1;
    }
  }
`;
export const Trigger = styled(Button)`
  gap: 8px;
  max-width: 100%;
  padding: 0 12px;
  min-height: 40px;
  font-size: 15px;
  font-weight: 600;
  border-radius: 10px;
  &[data-filter],
  &:hover {
    background: var(--wash);
  }
  &[aria-expanded="true"] {
    box-shadow: inset 0 0 0 1px var(--field-border);
  }
  &[aria-expanded="true"] svg:last-child {
    transform: rotate(180deg);
  }
  span {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  @media (max-width: 660px) {
    font-size: 14px;
    padding: 0 8px;
    gap: 6px;
    &[data-filter] {
      margin-left: auto;
    }
  }
`;
export const Menu = styled.div`
  position: absolute;
  z-index: 3;
  top: calc(100% + 6px);
  left: 0;
  width: min(272px, calc(100vw - 40px));
  max-height: 68dvh;
  scroll-margin-bottom: 14px;
  overflow-y: auto;
  background: var(--paper);
  border: 1px solid var(--line);
  box-shadow: 0 8px 30px #0002;
  border-radius: 14px;
  padding: 6px;
  button {
    justify-content: space-between;
    gap: 8px;
    width: 100%;
    padding: 10px 12px;
    min-height: 42px;
    text-align: left;
    font-size: 15px;
    border-radius: 9px;
    &:hover {
      background: var(--wash);
    }
    &[aria-pressed="true"] {
      background: color-mix(in srgb, var(--accent) 12%, var(--paper));
      font-weight: 600;
    }
    svg {
      color: var(--accent);
    }
    small {
      display: block;
      color: var(--muted);
      font-size: 13px;
      font-weight: 400;
      margin-top: 2px;
    }
  }
  @media (max-width: 840px) {
    [data-filter] + & {
      left: auto;
      right: 0;
    }
  }
`;
export const Panel = styled.form`
  display: grid;
  gap: 14px;
  background: var(--wash);
  border-radius: 14px;
  padding: 16px;
  margin-bottom: 18px;
  label,
  button {
    font-size: 15px;
    font-weight: 550;
  }
  div,
  div label {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
  }
  div {
    gap: 16px;
  }
  select {
    margin-left: 12px;
    padding: 8px;
    color: var(--ink);
    background: var(--paper);
    border: 1px solid var(--field-border);
    border-radius: 8px;
    font: inherit;
  }
  input[type="checkbox"] {
    width: 17px;
    height: 17px;
    margin: 0;
    accent-color: var(--accent);
  }
`;
