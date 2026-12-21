import Negotiator from 'negotiator';
import { headers } from 'next/headers';
import { getRequestConfig } from 'next-intl/server';
import en from './en.json';
import ru from './ru.json';

declare module 'next-intl' {
    interface AppConfig {
        /** Ключи обоих словарей проверяются по английскому оригиналу. */
        Messages: typeof en;
    }
}

/** Учитывает регион и приоритеты браузера. Без поддерживаемого языка используется английский. */
export default getRequestConfig(async () => {
    const accept = (await headers()).get('accept-language');
    // Сначала учитываем приоритеты, иначе общий код ru может вытеснить более приоритетный ru-RU.
    const locale =
        new Negotiator({ headers: { 'accept-language': accept ?? '' } })
            .languages()
            .map((tag) => tag.split('-')[0].toLowerCase())
            .find((language) => language === 'ru' || language === 'en') ?? 'en';
    const messages: typeof en = locale === 'ru' ? ru : en;
    return { locale, messages };
});
