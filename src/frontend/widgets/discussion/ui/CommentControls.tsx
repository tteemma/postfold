import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowDownWideNarrow, Check, ChevronDown, Funnel, X } from 'lucide-react';
import { commentsUrl } from '@/frontend/shared/lib/routes';
import { NavigationLink, Button, TextField } from '@/frontend/shared/ui';
import type { Filters, Sort } from '../model/threads';
import { Bar, Menu, Panel, Popup, Trigger } from './controls.styles';

const toggles = [
    ['questions', 'Contains questions'],
    ['offensive', 'Contains insults'],
    ['mine', 'My comments'],
] as const;
const presets: [string, Filters][] = [
    ['All comments', {}],
    ['With replies', { replies: 'with' }],
    ['Without replies', { replies: 'without' }],
    ...toggles.map(([key, label]): [string, Filters] => [label, { [key]: true }]),
];
const fields = [
    ['author', 'By author', 'Name or email'],
    ['phrase', 'Search by phrase', 'Words in a comment'],
    ['exclude', 'Exclude phrases', 'Separate phrases with commas'],
] as const;

type Editor = (typeof fields)[number][0] | 'subscribers' | 'multiple';
type Props = {
    count: number;
    linkTo?: number;
    sort: Sort;
    filters: Filters;
    subscribers: boolean;
    onSort: (sort: Sort) => void;
    onFilter: (filters: Filters) => void;
};

function selectedLabel(filters: Filters) {
    const keys = Object.keys(filters);
    if (keys.length === 0) return 'All comments';
    if (keys.length > 1) return keys.length + ' filters';
    const key = keys[0] as keyof Filters;
    return (
        presets.find(([, preset]) => preset[key] === filters[key])?.[0] ??
        fields.find(([field]) => field === key)?.[1] ??
        'Minimum subscribers'
    );
}

export function CommentControls({ count, linkTo, sort, filters, subscribers, onSort, onFilter }: Props) {
    const [menu, setMenu] = useState<'sort' | 'filter' | null>(null);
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
            if (!bar.current?.contains(e.target as Node)) setMenu(null);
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
    function apply(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        const result: Filters = {};
        const replies = data.get('replies');
        if (replies === 'with' || replies === 'without') result.replies = replies;
        for (const [flag] of toggles) {
            if (data.has(flag)) result[flag] = true;
        }
        for (const [key] of fields) {
            const text = data.get(key)?.toString().trim();
            if (text) result[key] = text;
        }
        if (data.get('subscribers')) result.subscribers = Number(data.get('subscribers'));
        select(result);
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
            <Bar
                ref={bar}
                onBlur={(e) => {
                    if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setMenu(null);
                }}
            >
                <h2 aria-live='polite'>
                    {linkTo ? <NavigationLink href={commentsUrl(linkTo)}>{title}</NavigationLink> : title}
                </h2>
                <Popup>
                    <Trigger
                        variant='plain'
                        ref={sortButton}
                        aria-expanded={menu === 'sort'}
                        onClick={() => setMenu(menu === 'sort' ? null : 'sort')}
                    >
                        <ArrowDownWideNarrow size={20} />
                        {sort === 'top' ? 'Sort by' : 'Newest first'}
                    </Trigger>
                    {menu === 'sort' && (
                        <Menu ref={popup} role='group' aria-label='Sort comments'>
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
                        </Menu>
                    )}
                </Popup>
                <Popup>
                    <Trigger
                        variant='plain'
                        ref={filterButton}
                        data-filter
                        aria-expanded={menu === 'filter'}
                        onClick={() => setMenu(menu === 'filter' ? null : 'filter')}
                    >
                        <Funnel size={16} />
                        <span>{label}</span>
                        <ChevronDown size={16} />
                    </Trigger>
                    {menu === 'filter' && (
                        <Menu ref={popup} role='group' aria-label='Filter comments'>
                            {presets.map(([name, value]) => (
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
                            {fields.map(([key, name]) => (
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
                        </Menu>
                    )}
                </Popup>
            </Bar>
            {editor && (
                <Panel key={editor} onSubmit={apply}>
                    {fields.map(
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
                                {toggles.map(([key, name]) => (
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
                </Panel>
            )}
        </div>
    );
}
