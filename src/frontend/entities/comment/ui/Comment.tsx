import { useTranslations } from 'next-intl';
import type { CommentProps } from '../model/types';
import * as S from './Comment.styles';

/** Отображает текст без HTML-разметки и сохраняет переносы строк автора. */
export function Comment({ comment, menu, editor, hidden, mine, photo, fresh, children }: CommentProps) {
    const t = useTranslations();
    return (
        <S.Entry hidden={hidden} data-fresh={fresh || undefined}>
            {!editor && (
                <S.Avatar data-color={mine ? 'mine' : comment.name.charCodeAt(0) % 3} aria-hidden='true'>
                    {photo ?? Array.from(comment.name)[0]}
                </S.Avatar>
            )}
            {!editor && (
                <S.Byline>
                    {comment.name}
                    {!!comment.revision && <small> ({t('Comments.edited')})</small>}
                    {menu}
                </S.Byline>
            )}
            {editor ?? (
                <S.Body>
                    {comment.body
                        .split(/(?<!\S)(@\S+)/gu)
                        .map((part, index) => (index % 2 ? <S.Mention key={index}>{part}</S.Mention> : part))}
                </S.Body>
            )}
            {children}
        </S.Entry>
    );
}
