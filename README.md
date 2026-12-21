# Postfold

Адаптивная лента на Next.js 16, App Router, React 19 и TypeScript. Нужен Node.js 24 LTS (24.15+) и доступ к JSONPlaceholder. Секреты и база данных не требуются.

## Запуск

```sh
npm ci
npm run dev
```

Откройте http://localhost:3000. Чтобы собрать и запустить production-версию в Docker, освободите порт 3000 и выполните

```sh
docker build -t postfold .
docker run --rm -p 3000:3000 postfold
```

Образ запускает standalone-сервер от пользователя node. Данные запрашиваются во время работы приложения.

## Архитектура

Корневая папка `app/` связывает Next.js App Router с приложением. Здесь остаются layout, маршруты, обработчики ошибок и локальный шрифт. Слой `pages` находится в `src/frontend`, чтобы Next.js не принял его за Pages Router.

### Фронтенд

Используется [Feature-Sliced Design](https://feature-sliced.design/docs/reference/layers). Модули импортируют нижние слои через публичные точки входа. Внутри модуля можно использовать относительные импорты.

| Слой в `src/frontend` | Назначение |
| --- | --- |
| `app` | Серверная вставка стилей Emotion, переменные тем и базовые стили |
| `pages` | Серверные компоненты ленты, поста и обсуждения. Загружают данные и собирают страницу |
| `widgets` | Шапка, лента с переключением вида, навигация по посту и обсуждение |
| `features` | Закладки, переключение темы и отправка комментария |
| `entities` | Обложка, карточка публикации и отдельный комментарий |
| `shared` | Компоненты интерфейса и функции для адресов страниц |

Карточка принимает действие через `action`. Виджет ленты передаёт ей `BookmarkButton`. Такой же компонент используется в навигации поста и обсуждения. Все кнопки читают одно состояние из `BookmarksProvider`, который подключён в корневом layout. Закладки сохраняются в localStorage под ключом `postfold`. Изменения в другой вкладке приходят через событие storage.

В `shared/ui` есть собственные Button, ButtonLink, TextField, TextArea и EmptyState. Button по умолчанию получает `type="button"`. Для отправки формы явно задаётся `type="submit"`. Ссылки сохраняют поведение браузерной навигации. Emotion оформляет компоненты, а реестр через `useServerInsertedHTML` передаёт их стили вместе с серверным HTML.

### Сервер

В `src/server` два предметных модуля, `posts` и `comments`. В каждом `index.ts` открывает чтение для серверных страниц, `actions.ts` проверяет параметры клиентских вызовов, `repository.ts` знает адреса и формат внешнего API. Общий HTTP-клиент `shared/json-placeholder.ts` задаёт таймаут и проверяет ответы. При сетевом сбое GET повторяется один раз в пределах 10 секунд. POST автоматически не повторяется.

`src/shared/contracts` содержит схемы Zod и выведенные типы данных для обеих сторон. Запросы и репозитории защищены через `server-only`. Браузер вызывает Server Actions для подгрузки и отправки формы.

## Маршруты и данные

- На / сервер загружает первую страницу GET /posts. Show More вызывает Server Action с количеством показанных записей. Параметры _start и _limit позволяют получить 12 постов и проверить наличие следующего. Закладки хранятся в localStorage, фильтр доступен через /?saved=1.
- На /post-1 сервер запрашивает GET /posts/1.
- На /post-1-comments сервер параллельно запрашивает пост и GET /posts/1/comments. Server Action проверяет поля через Zod и отправляет POST /posts/1/comments. При ошибке текст остаётся в форме. После успеха комментарий появляется первым. JSONPlaceholder имитирует запись, поэтому после перезагрузки он исчезнет. Для проверки используйте вымышленные данные.

В `app/[slug]/page.tsx` функция `parsePostSlug` проверяет весь сегмент URL. Допускаются только post-{id} и post-{id}-comments с положительным целым безопасным ID без ведущих нулей. Некорректный адрес и отсутствующий пост возвращают 404. Прямое открытие и навигация через Link используют один обработчик.

## Проверка

```sh
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

Vitest запускает тесты компонентов React через Testing Library в jsdom и серверные тесты в Node.js. Для отдельного запуска используйте `npm test -- --project frontend` или `npm test -- --project server`.

Playwright поднимает Next.js и локальный HTTP-сервер с тестовыми ответами на портах 3215 и 3217. Переменная POSTS_ORIGIN меняет базовый адрес API только на сервере. Для проверки запущенного контейнера с реальным API выполните `BASE_URL=http://127.0.0.1:3000 npm run test:e2e`. Этот режим отправляет тестовый комментарий и пропускает два сценария, зависящих от локального сервера. Один проверяет последнюю страницу и ошибку отправки, другой — повторную загрузку поста после обрыва соединения.

## Оформление

Шрифт Public Sans поставляется с [лицензией SIL OFL](app/font/OFL.txt). Фотографии хранятся локально, используются как иллюстрации и повторяются с интервалом в 21 публикацию. Источники по номерам файлов по [лицензии Unsplash](https://unsplash.com/license)

[1](https://images.unsplash.com/photo-1469474968028-56623f02e42e), [2](https://images.unsplash.com/photo-1518837695005-2083093ee35b), [3](https://images.unsplash.com/photo-1500530855697-b586d89ba3ee), [4](https://images.unsplash.com/photo-1501854140801-50d01698950b), [5](https://images.unsplash.com/photo-1516483638261-f4dbaf036963), [6](https://images.unsplash.com/photo-1470770841072-f978cf4d019e), [7](https://images.unsplash.com/photo-1506905925346-21bda4d32df4), [8](https://images.unsplash.com/photo-1500534314209-a25ddb2bd429), [9](https://images.unsplash.com/photo-1507525428034-b723cf961d3e), [10](https://images.unsplash.com/photo-1473448912268-2022ce9509d8), [11](https://images.unsplash.com/photo-1493246507139-91e8fad9978e), [12](https://images.unsplash.com/photo-1500534623283-312aade485b7), [13](https://images.unsplash.com/photo-1473116763249-2faaef81ccda), [14](https://images.unsplash.com/photo-1464822759023-fed622ff2c3b), [15](https://images.unsplash.com/photo-1510312305653-8ed496efae75), [16](https://images.unsplash.com/photo-1501785888041-af3ef285b470), [17](https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05), [18](https://images.unsplash.com/photo-1519681393784-d120267933ba), [19](https://images.unsplash.com/photo-1470252649378-9c29740c9fa8), [20](https://images.unsplash.com/photo-1472396961693-142e6e269027), [21](https://images.unsplash.com/photo-1472214103451-9374bd1c798e).
