import { useTranslations } from 'next-intl';
import { LayoutGrid, List } from 'lucide-react';
import { Button } from '@/frontend/shared/ui';
import type { ViewSwitchProps } from '../model/types';
import * as S from './ViewSwitch.styles';

/** Позволяет выбрать раскладку и обозначает активную кнопку через aria-pressed. */
export function ViewSwitch({ view, onChange }: ViewSwitchProps) {
    const t = useTranslations();
    return (
        <S.Switch role='group' aria-label={t('Feed.layout')}>
            <Button
                variant='plain'
                aria-pressed={view === 'grid'}
                aria-label={t('Feed.grid')}
                onClick={() => onChange('grid')}
            >
                <LayoutGrid size={19} />
            </Button>
            <Button
                variant='plain'
                aria-pressed={view === 'list'}
                aria-label={t('Feed.list')}
                onClick={() => onChange('list')}
            >
                <List size={19} />
            </Button>
        </S.Switch>
    );
}
