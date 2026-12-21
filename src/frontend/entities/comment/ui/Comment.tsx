import type { CommentProps } from '../model/types';
import * as S from './Comment.styles';

/** Отображает текст без HTML-разметки и сохраняет переносы строк автора. */
export function Comment({ comment, hidden, mine, photo, fresh, children }: CommentProps) {
    return (
        <S.Entry hidden={hidden} data-fresh={fresh || undefined}>
            <S.Avatar data-color={mine ? 'mine' : comment.name.charCodeAt(0) % 3} aria-hidden='true'>
                {photo ?? Array.from(comment.name)[0]}
            </S.Avatar>
            <S.Byline>{comment.name}</S.Byline>
            <S.Body>{comment.body}</S.Body>
            {children}
        </S.Entry>
    );
}
