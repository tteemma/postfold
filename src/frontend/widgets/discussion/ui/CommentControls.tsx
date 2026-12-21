import { useEffect, useRef, useState, type SubmitEvent } from 'react';
import { ArrowDownWideNarrow, Check, ChevronDown, Funnel, X } from 'lucide-react';
import { commentsUrl } from '@/frontend/shared/lib/routes';
import { NavigationLink, Button, TextField } from '@/frontend/shared/ui';
import { FIELDS, TOGGLES } from '../config/filters';
import { PRESETS, readFilters, selectedLabel } from '../model/filters';
import type { CommentControlsProps, Editor, Filters, Menu } from '../model/types';
import * as S from './CommentControls.styles';

/** Закрывает меню после выбора и возвращает клавиатурный фокус к открывшей его кнопке. */
export function CommentControls({ count, linkTo, sort, filters, subscribers, onSort, onFilter }: CommentControlsProps) {
    const [menu, setMenu] = useState<Menu | null>(null);
    const [editor, setEditor] = useState<Editor | null>(null);
    const bar = useRef<HTMLDivElement>(null);
    const popup = useRef<HTMLDivElement>(null);
    const sortButton = useRef<HTMLButtonElement>(null);
    const filterButton = useRef<HTMLButtonElement>(null);
    const label = selectedLabel(filters);
    const title = (
        <>
            <span key={count}>{count}</span> {count === 1 ? 'comment' : 'comments'}
        </>
    );
    useEffect(() => {
        if (!menu) return;
        popup.current?.scrollIntoView?.({ block: 'nearest' });
        function outside(e: PointerEvent) {
            if (!(e.target instanceof Node) || !bar.current?.contains(e.target)) setMenu(null);
        }
        document.addEventListener('pointerdown', outside);
        return () => document.removeEventListener('pointerdown', outside);
    }, [menu]);

    function close() {
        (menu === 'sort' ? sortButton : filterButton).current?.focus();
        setMenu(null);
        setEditor(null);
    }
    function select(value: Filters) {
        onFilter(value);
        close();
    }
    function edit(value: Editor) {
        setMenu(null);
        setEditor(value);
    }
    function apply(e: SubmitEvent<HTMLFormElement>) {
        e.preventDefault();
        select(readFilters(new FormData(e.currentTarget)));
    }
    return (
        <div
            onKeyDown={(e) => {
                if (e.key === 'Escape' && (menu || editor)) {
                    e.preventDefault();
                    close();
                }
            }}
        >
            <S.Bar
                ref={bar}
                onBlur={(e) => {
                    if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setMenu(null);
                }}
            >
                <h2 aria-live='polite'>
                    {linkTo ? <NavigationLink href={commentsUrl(linkTo)}>{title}</NavigationLink> : title}
                </h2>
                <S.Popup>
                    <S.Trigger
                        variant='plain'
                        ref={sortButton}
                        aria-expanded={menu === 'sort'}
                        onClick={() => setMenu(menu === 'sort' ? null : 'sort')}
                    >
                        <ArrowDownWideNarrow size={20} />
                        {sort === 'top' ? 'Sort by' : 'Newest first'}
                    </S.Trigger>
                    {menu === 'sort' && (
                        <S.Menu ref={popup} role='group' aria-label='Sort comments'>
                            {(['top', 'newest'] as const).map((value) => (
                                <Button
                                    variant='plain'
                                    key={value}
                                    aria-pressed={sort === value}
                                    onClick={() => {
                                        onSort(value);
                                        close();
                                    }}
                                >
                                    <span>
                                        {value === 'top' ? 'Top comments' : 'Newest first'}
                                        <small>
                                            {value === 'top'
                                                ? 'Most likes and replies first'
                                                : 'Most recent comments first'}
                                        </small>
                                    </span>
                                    {value === sort && <Check size={17} />}
                                </Button>
                            ))}
                        </S.Menu>
                    )}
                </S.Popup>
                <S.Popup>
                    <S.Trigger
                        variant='plain'
                        ref={filterButton}
                        data-filter
                        aria-expanded={menu === 'filter'}
                        onClick={() => setMenu(menu === 'filter' ? null : 'filter')}
                    >
                        <Funnel size={16} />
                        <span>{label}</span>
                        <ChevronDown size={16} />
                    </S.Trigger>
                    {menu === 'filter' && (
                        <S.Menu ref={popup} role='group' aria-label='Filter comments'>
                            {PRESETS.map(([name, value]) => (
                                <Button
                                    variant='plain'
                                    key={name}
                                    aria-pressed={name === label}
                                    onClick={() => select(value)}
                                >
                                    {name}
                                    {name === label && <Check size={17} />}
                                </Button>
                            ))}
                            {FIELDS.map(([key, name]) => (
                                <Button
                                    variant='plain'
                                    key={key}
                                    aria-pressed={name === label}
                                    onClick={() => edit(key)}
                                >
                                    {name}…{name === label && <Check size={17} />}
                                </Button>
                            ))}
                            {subscribers && (
                                <Button
                                    variant='plain'
                                    aria-pressed={label === 'Minimum subscribers'}
                                    onClick={() => edit('subscribers')}
                                >
                                    Minimum subscribers…
                                    {label === 'Minimum subscribers' && <Check size={17} />}
                                </Button>
                            )}
                            <Button
                                variant='plain'
                                aria-pressed={Object.keys(filters).length > 1}
                                onClick={() => edit('multiple')}
                            >
                                Multiple filters…
                                {Object.keys(filters).length > 1 && <Check size={17} />}
                            </Button>
                        </S.Menu>
                    )}
                </S.Popup>
            </S.Bar>
            {editor && (
                <S.Panel key={editor} onSubmit={apply}>
                    {FIELDS.map(
                        ([key, name, placeholder]) =>
                            (editor === 'multiple' || editor === key) && (
                                <TextField
                                    key={key}
                                    autoFocus={editor === key || (editor === 'multiple' && key === 'author')}
                                    name={key}
                                    label={name}
                                    defaultValue={filters[key]}
                                    placeholder={placeholder}
                                    maxLength={2000}
                                    required={editor !== 'multiple'}
                                />
                            ),
                    )}
                    {subscribers && (editor === 'subscribers' || editor === 'multiple') && (
                        <TextField
                            label='Minimum subscribers'
                            name='subscribers'
                            type='number'
                            min={0}
                            autoFocus={editor === 'subscribers'}
                            required={editor === 'subscribers'}
                            defaultValue={filters.subscribers}
                        />
                    )}
                    {editor === 'multiple' && (
                        <>
                            <label>
                                Replies
                                <select name='replies' defaultValue={filters.replies ?? ''}>
                                    <option value=''>Any</option>
                                    <option value='with'>With replies</option>
                                    <option value='without'>Without replies</option>
                                </select>
                            </label>
                            <div>
                                {TOGGLES.map(([key, name]) => (
                                    <label key={key}>
                                        <input type='checkbox' name={key} defaultChecked={filters[key]} />
                                        {name}
                                    </label>
                                ))}
                            </div>
                        </>
                    )}
                    <div>
                        <Button type='submit'>Apply</Button>
                        <Button variant='plain' onClick={close}>
                            <X size={16} /> Cancel
                        </Button>
                    </div>
                </S.Panel>
            )}
        </div>
    );
}
