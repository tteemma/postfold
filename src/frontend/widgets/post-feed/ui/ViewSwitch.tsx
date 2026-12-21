import { LayoutGrid, List } from 'lucide-react';
import { Button } from '@/frontend/shared/ui';
import type { ViewSwitchProps } from '../model/types';
import * as S from './ViewSwitch.styles';

/** Позволяет выбрать раскладку и обозначает активную кнопку через aria-pressed. */
export function ViewSwitch({ view, onChange }: ViewSwitchProps) {
    return (
        <S.Switch role='group' aria-label='Post layout'>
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
        </S.Switch>
    );
}
