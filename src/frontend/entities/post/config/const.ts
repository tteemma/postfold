/** Подсказки браузеру о ширине обложки в разных макетах. */
export const COVER_SIZES = {
    reader: '(min-width: 904px) 830px, 94vw',
    featured: '(min-width: 1300px) 1200px, 94vw',
    list: '(max-width: 960px) 25vw, (min-width: 1300px) 250px, 20vw',
    grid: '(max-width: 640px) 94vw, (max-width: 960px) 45vw, (min-width: 1300px) 384px, 31vw',
    discussion: '(max-width: 700px) 23vw, 132px',
};

/** Ключ глубины ленты в sessionStorage. Если записи нет, используется значение из памяти вкладки. */
export const FEED_DEPTH_KEY = 'postfold-feed-depth';
