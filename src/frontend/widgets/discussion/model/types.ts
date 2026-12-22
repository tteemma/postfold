import type { ReactNode } from 'react';
import type { CommentData } from '@/shared/contracts';
import type { FIELDS, SORT_OPTIONS, TOGGLES } from '../config/const';

/** Рейтинг ветки или порядок публикации с учётом источника. */
export type Sort = (typeof SORT_OPTIONS)[number][0];

/** Редактор одного поля либо форма для одновременного применения условий. */
export type Editor = (typeof FIELDS)[number][0] | 'subscribers' | 'multiple';

/** Ключ активного фильтра, не зависящий от языка интерфейса. */
export type FilterLabel =
    | (typeof FIELDS)[number][1]
    | (typeof TOGGLES)[number][1]
    | 'Filters.all'
    | 'Filters.withReplies'
    | 'Filters.withoutReplies'
    | 'Filters.subscribers'
    | 'Filters.multiple';

/** Все заданные условия применяются одновременно. Пустой объект оставляет все ветки. */
export interface Filters {
    /** Без значения количество ответов не влияет на выбор. */
    replies?: 'with' | 'without';
    /** Ищет вопросительный знак в корне ветки. */
    questions?: boolean;
    /** Проверяет отдельные слова по словарю оскорблений. */
    offensive?: boolean;
    /** Ограничивает выбор корнями текущего пользователя. */
    mine?: boolean;
    /** Фрагмент имени или публичного адреса автора. */
    author?: string;
    /** Обязательная подстрока комментария. */
    phrase?: string;
    /** Запрещённые фразы через запятую. */
    exclude?: string;
    /** Нижняя граница включительно. При нуле тоже нужны данные о подписчиках. */
    subscribers?: number;
}

/** Корневой комментарий с состоянием для текущего зрителя. */
export interface Thread {
    /** Составной ключ источника и ID связывает ответы, лайки и React-узлы. */
    key: string;
    /** Корень ветки с актуальным именем автора, если оно известно. */
    comment: CommentData;
    /** Автор корня совпадает с текущим пользователем. */
    mine: boolean;
    /** Текущий зритель поставил лайк корню в этой вкладке. */
    liked: boolean;
    /** До загрузки известна только собственная реакция. */
    total?: number;
    /** Ответы в порядке публикации, пустой массив у ветки без ответов. */
    replies: CommentData[];
}

/** Данные, доступные одному зрителю для одного поста в памяти вкладки. */
export interface Activity {
    /** Подтверждённые публикации и ответы, общие для всех зрителей. */
    added: CommentData[];
    /** Отсутствующий ключ и false означают отсутствие лайка. */
    liked: Record<string, boolean>;
}

/** Общие публикации поста и независимые наборы лайков. */
export interface PostActivity {
    /** Публичные записи сохраняются при смене аккаунта. */
    added: Activity['added'];
    /** Ключ зрителя равен ID аккаунта или guest для анонимного просмотра. */
    likes: Record<string, Activity['liked']>;
}

/** Активность по ID поста. До первого действия запись может отсутствовать. */
export type ByPost = Partial<Record<number, PostActivity>>;

/** История текущего дерева обсуждений. */
export interface DiscussionStateStore {
    /** Для постов без действий запись отсутствует. */
    byPost: ByPost;
    /** Применяет изменение к последней версии активности выбранного зрителя. */
    update: (postId: number, viewer: string, change: Parameters<ActivityState['update']>[0]) => void;
}

/** Область видимости активности при переходах между страницами. */
export interface DiscussionProviderProps {
    /** Дочерние экраны используют одну историю вкладки. */
    children: ReactNode;
}

/** Доступ к активности в контексте поста и текущего аккаунта. */
export interface ActivityState {
    /** Итоги для загруженного обсуждения. */
    counts: Record<string, number>;
    /** У гостя запись на сервер отсутствует. */
    save?: (key: string, value: boolean) => void;
    /** Публичные добавления и персональные отметки текущего зрителя. */
    activity: Activity;
    /** Изменяет только выбранный пост, сохраняя лайки других зрителей. */
    update: (change: (previous: Activity) => Activity) => void;
}

/** Параметры обсуждения на странице поста или отдельном экране. */
export interface DiscussionProps {
    /** Контекст закладок. Без него открыт общий каталог. */
    saved?: boolean;
    /** Пост, к которому относятся публикации. */
    id: number;
    /** Серверный снимок, включая ответы. Пустой список допускает первую публикацию. */
    comments: readonly CommentData[];
    /** На странице поста счётчик ведёт к отдельному обсуждению. */
    compact?: boolean;
}

/** Параметры панели сортировки и фильтров. */
export interface CommentControlsProps {
    /** Общее число комментариев с ответами до фильтрации. */
    count: number;
    /** Адрес обсуждения для заголовка. Без него заголовок остаётся текстом. */
    linkTo?: string;
    /** Текущий порядок веток. */
    sort: Sort;
    /** Применённые условия для заполнения редактора. */
    filters: Filters;
    /** Разрешает ввод порога, если источник прислал число подписчиков. */
    subscribers: boolean;
    /** Меняет порядок, не сбрасывая условия. */
    onSort: (sort: Sort) => void;
    /** Заменяет условия после подтверждения. */
    onFilter: (filters: Filters) => void;
}

/** Редактор открывается с текущими условиями фильтрации. */
export interface FilterPanelProps extends Pick<CommentControlsProps, 'filters' | 'subscribers' | 'onFilter'> {
    /** Одиночное поле или форма всех условий. */
    editor: Editor;
    /** Закрывает форму и возвращает фокус кнопке фильтров. */
    close: () => void;
}

/** Ветка с локальной формой ответа. */
export interface CommentThreadProps {
    /** Имена участников текущего обсуждения для подсказок при вводе @. */
    participants: string[];
    /** ID поста для публикации ответа. */
    id: number;
    /** Корневой комментарий, отметка зрителя и ответы. */
    thread: Thread;
    /** Последняя запись для анимации появления, если выделение ещё активно. */
    published?: CommentData;
    /** Сбрасывает выделение при ручном переключении ответов. */
    onToggleReplies: () => void;
    /** Фильтр скрывает ветку, сохраняя черновик открытой формы. */
    hidden: boolean;
    /** Переключает личную отметку корня. */
    onLike: (key: string) => void;
    /** Отметки для ответов на этот комментарий. */
    likedReplies: Activity['liked'];
    /** Суммарные отметки ответов по составному ключу. */
    replyCounts: Record<string, number>;
    /** Принимает подтверждённую правку корня или ответа. */
    onEdit: (comment: CommentData) => void;
    /** Добавляет ответ после подтверждения сервером. */
    onReply: (comment: CommentData) => void;
}

/** Подготовленные ветки и действия обсуждения в рамках одного аккаунта. */
export interface DiscussionState {
    /** Реакции текущего зрителя на ответы. */
    likedReplies: Activity['liked'];
    /** Сумма реакций по ключу ответа. */
    replyCounts: Record<string, number>;
    /** Все ветки в порядке отображения, включая скрытые ради сохранения черновиков. */
    threads: Thread[];
    /** Совпавшие ветки из того же массива, без повторного подсчёта ответов. */
    visible: ReadonlySet<Thread>;
    /** Параметры панели, включая общий счётчик и обработчики. */
    controls: CommentControlsProps;
    /** Последняя запись для подсветки после отправки. */
    published?: CommentData;
    /** Заменяет текст без изменения порядка и состояния веток. */
    edit: (comment: CommentData) => void;
    /** Добавляет корень и показывает его первым. */
    publish: (comment: CommentData) => void;
    /** Добавляет ответ и при необходимости сбрасывает фильтр веток без ответов. */
    reply: (comment: CommentData) => void;
    /** Переключает отметку текущего зрителя по ключу ветки. */
    toggleLike: (key: string) => void;
    /** Снимает подсветку при переключении списка ответов. */
    clearPublished: () => void;
    /** Показывает все ветки, сохраняя порядок. */
    clearFilters: () => void;
}
