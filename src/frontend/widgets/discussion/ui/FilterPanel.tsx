import { useTranslations } from 'next-intl';
import type { SubmitEvent } from 'react';
import { X } from 'lucide-react';
import { Button, TextField } from '@/frontend/shared/ui';
import { FIELDS, TOGGLES } from '../config/const';
import { readFilters } from '../model/filters';
import type { FilterPanelProps } from '../model/types';
import * as S from './FilterPanel.styles';

/** Редактирует один фильтр или несколько условий и применяет их только при отправке формы. */
export function FilterPanel({ editor, filters, subscribers, onFilter, close }: FilterPanelProps) {
    const t = useTranslations();
    const multiple = editor === 'multiple';
    const fields = multiple ? FIELDS : FIELDS.filter(([key]) => key === editor);

    function apply(e: SubmitEvent<HTMLFormElement>) {
        e.preventDefault();
        onFilter(readFilters(new FormData(e.currentTarget)));
        close();
    }

    return (
        <S.Panel onSubmit={apply}>
            {fields.map(([key, name, placeholder], index) => (
                <TextField
                    key={key}
                    autoFocus={index === 0}
                    name={key}
                    label={t(name)}
                    defaultValue={filters[key]}
                    placeholder={t(placeholder)}
                    maxLength={2000}
                    required={!multiple}
                />
            ))}
            {subscribers && (editor === 'subscribers' || multiple) && (
                <TextField
                    label={t('Filters.subscribers')}
                    name='subscribers'
                    type='number'
                    min={0}
                    autoFocus={editor === 'subscribers'}
                    required={editor === 'subscribers'}
                    defaultValue={filters.subscribers}
                />
            )}
            {multiple && (
                <>
                    <label>
                        {t('Filters.replies')}
                        <select name='replies' defaultValue={filters.replies ?? ''}>
                            <option value=''>{t('Filters.any')}</option>
                            <option value='with'>{t('Filters.withReplies')}</option>
                            <option value='without'>{t('Filters.withoutReplies')}</option>
                        </select>
                    </label>
                    <div>
                        {TOGGLES.map(([key, name]) => (
                            <label key={key}>
                                <input type='checkbox' name={key} defaultChecked={filters[key]} />
                                {t(name)}
                            </label>
                        ))}
                    </div>
                </>
            )}
            <div>
                <Button type='submit'>{t('Filters.apply')}</Button>
                <Button variant='plain' onClick={close}>
                    <X size={16} /> {t('Common.cancel')}
                </Button>
            </div>
        </S.Panel>
    );
}
