import type { View } from '../model';
import styled from '@emotion/styled';
import { LayoutGrid, List } from 'lucide-react';
import { Button } from '@/frontend/shared/ui';

const Switch = styled.div`
    display: flex;
    align-items: center;
    gap: 2px;
    padding: 4px;
    background: var(--wash);
    border-radius: 13px;
    button {
        transition:
            color var(--fast),
            background-color var(--fast),
            box-shadow var(--fast);
        width: 41px;
        height: 36px;
        color: var(--muted);
        border-radius: 10px;
    }
    button[aria-pressed='true'] {
        background: var(--paper);
        color: var(--ink);
        box-shadow: var(--shadow-control);
    }
`;

export function ViewSwitch({ view, onChange }: { view: View; onChange: (view: View) => void }) {
    return (
        <Switch role='group' aria-label='Post layout'>
            <Button
                variant='plain'
                aria-pressed={view === 'grid'}
                aria-label='Grid view'
                onClick={() => onChange('grid')}
            >
                <LayoutGrid size={19} />
            </Button>
            <Button
                variant='plain'
                aria-pressed={view === 'list'}
                aria-label='List view'
                onClick={() => onChange('list')}
            >
                <List size={19} />
            </Button>
        </Switch>
    );
}
