import { useTranslations } from 'next-intl';
import { FEED_URL } from '@/frontend/shared/config/const';
import { ButtonLink, EmptyState } from '@/frontend/shared/ui';
import { FileQuestion } from 'lucide-react';

/** Единое представление для неверного адреса и отсутствующего поста. */
export default function NotFound() {
    const t = useTranslations();
    return (
        <EmptyState>
            <FileQuestion size={36} />
            <h1>{t('NotFound.title')}</h1>
            <p>{t('NotFound.description')}</p>
            <ButtonLink href={FEED_URL}>{t('Common.browse')}</ButtonLink>
        </EmptyState>
    );
}
