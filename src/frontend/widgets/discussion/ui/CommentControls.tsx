import { useTranslations } from 'next-intl';
import { useRef, useState, type SyntheticEvent } from 'react';
import * as Dropdown from '@radix-ui/react-dropdown-menu';
import { ArrowDownWideNarrow, Check, ChevronDown, Funnel } from 'lucide-react';
import { commentsUrl } from '@/frontend/shared/lib/routes';
import { NavigationLink, Button } from '@/frontend/shared/ui';
import { SORT_OPTIONS } from '../config/const';
import { filterOptions, selectedLabel } from '../model/filters';
import type { CommentControlsProps, Editor, Sort } from '../model/types';
import { FilterPanel } from './FilterPanel';
import * as S from './CommentControls.styles';

// Прокрутка на pointerdown подставляет пункт меню под завершающий клик на сенсорном экране.
function reveal({ currentTarget }: SyntheticEvent<HTMLButtonElement>) {
    requestAnimationFrame(() => {
        const id = currentTarget.getAttribute('aria-controls');
        if (id) document.getElementById(id)?.scrollIntoView?.({ block: 'nearest' });
    });
}

/** Закрывает меню после выбора и возвращает клавиатурный фокус к открывшей его кнопке. */
export function CommentControls({ count, linkTo, sort, filters, subscribers, onSort, onFilter }: CommentControlsProps) {
    const t = useTranslations();
    const [editor, setEditor] = useState<Editor | null>(null);
    const filterButton = useRef<HTMLButtonElement>(null);
    const options = filterOptions(subscribers);
    const selected = selectedLabel(filters);
    const label =
        selected === 'Filters.multiple' ? t('Filters.count', { count: Object.keys(filters).length }) : t(selected);
    const title = (
        <>
            <span key={count}>{count}</span> {t('Comments.unit', { count })}
        </>
    );

    function selectSort(value: Sort) {
        onSort(value);
        setEditor(null);
    }

    function selectFilter(option: (typeof options)[number]) {
        if ('editor' in option) {
            setEditor(option.editor);
            return;
        }
        onFilter(option.filters);
        setEditor(null);
    }

    function close() {
        filterButton.current?.focus();
        setEditor(null);
    }

    return (
        <div
            onKeyDown={(e) => {
                if (editor && e.key === 'Escape' && !e.defaultPrevented) {
                    e.preventDefault();
                    close();
                }
            }}
        >
            <S.Bar>
                <h2 aria-live='polite'>
                    {linkTo ? <NavigationLink href={commentsUrl(linkTo)}>{title}</NavigationLink> : title}
                </h2>
                <S.Popup>
                    <Dropdown.Root modal={false}>
                        <Dropdown.Trigger asChild onClick={reveal} onKeyDown={reveal}>
                            <S.Trigger variant='plain'>
                                <ArrowDownWideNarrow size={20} />
                                {sort === 'top' ? t('Comments.sort') : t('Comments.newest')}
                            </S.Trigger>
                        </Dropdown.Trigger>
                        <S.Menu aria-label={t('Comments.sortMenu')}>
                            <Dropdown.RadioGroup value={sort}>
                                {SORT_OPTIONS.map(([value, name, hint]) => (
                                    <Dropdown.RadioItem
                                        asChild
                                        key={value}
                                        value={value}
                                        onSelect={() => selectSort(value)}
                                    >
                                        <Button variant='plain'>
                                            <span>
                                                {t(name)}
                                                <small>{t(hint)}</small>
                                            </span>
                                            {value === sort && <Check size={17} />}
                                        </Button>
                                    </Dropdown.RadioItem>
                                ))}
                            </Dropdown.RadioGroup>
                        </S.Menu>
                    </Dropdown.Root>
                </S.Popup>
                <S.Popup>
                    <Dropdown.Root modal={false}>
                        <Dropdown.Trigger asChild onClick={reveal} onKeyDown={reveal}>
                            <S.Trigger variant='plain' ref={filterButton} data-filter>
                                <Funnel size={16} />
                                <span>{label}</span>
                                <ChevronDown size={16} />
                            </S.Trigger>
                        </Dropdown.Trigger>
                        <S.Menu aria-label={t('Filters.menu')}>
                            <Dropdown.RadioGroup value={selected}>
                                {options.map((option) => (
                                    <Dropdown.RadioItem
                                        asChild
                                        key={option.name}
                                        value={option.name}
                                        onSelect={() => selectFilter(option)}
                                    >
                                        <Button variant='plain'>
                                            {t(option.name)}
                                            {'editor' in option && '…'}
                                            <Dropdown.ItemIndicator asChild>
                                                <Check size={17} />
                                            </Dropdown.ItemIndicator>
                                        </Button>
                                    </Dropdown.RadioItem>
                                ))}
                            </Dropdown.RadioGroup>
                        </S.Menu>
                    </Dropdown.Root>
                </S.Popup>
            </S.Bar>
            {editor && (
                <FilterPanel
                    key={editor}
                    editor={editor}
                    filters={filters}
                    subscribers={subscribers}
                    onFilter={onFilter}
                    close={close}
                />
            )}
        </div>
    );
}
