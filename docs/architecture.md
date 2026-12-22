# Устройство Postfold

## Границы приложения

```mermaid
flowchart LR
  B[Браузер] --> P[HTTPS-прокси оператора]
  P --> N[App Router]
  N --> R[Server Components]
  N --> A[Server Actions и HTTP]
  R --> F[FSD и провайдеры Zustand]
  R --> M[Серверные модули]
  A --> M
  M -->|Подтверждение включено| SMTP[SMTP через TLS или локальный Mailpit]
  M --> D[(SQLite)]
  M --> J[JSONPlaceholder]
  M --> S[Файлы или S3]
```

Один процесс обслуживает интерфейс и сценарии записи. Клиент передаёт намерение через действия. Сервер проверяет сессию и входные данные. Видимость кнопки не даёт прав. Слои FSD идут от pages через widgets, features и entities к shared. Проверки импортов и циклов находятся в frontend/architecture.test.ts.

```mermaid
flowchart TD
  proxy --> auth
  health --> auth
  comments --> avatars
  bookmarks --> auth
  comments --> auth
  auth --> avatars
  comments --> attempts
  auth --> attempts
  attempts --> database
  avatars --> database
  auth --> database
  comments --> database
  health --> database
  database --> migrations
  comments --> jsonPlaceholder
  posts --> jsonPlaceholder
  covers --> s3
  avatars --> s3
```

Это зависимости модулей внутри монолита. Для SQLite достаточно подготовленных запросов в модулях и общей точки открытия. Drizzle потребовал бы описывать и сверять старые варианты схемы при том же числе запросов. PostgreSQL стоит рассматривать при конкуренции писателей или необходимости нескольких узлов. Сначала измерить длительность блокировок и отрепетировать перенос идентификаторов и сессий.

## Чтение и хранение

```mermaid
flowchart LR
  URL --> Page[Серверная страница]
  Page --> Repository[Репозиторий постов]
  Repository --> GET[Общий GET и Zod]
  GET --> Feed[Первая порция]
  Feed --> Client[Хук ленты]
  Client --> Action[Действие следующей порции]
  Action --> Repository
  Client --> Tab[Глубина вкладки]
```

Посты и исходные комментарии принадлежат внешнему API по контракту проекта. Явный 404 статьи имеет приоритет перед каталогом. При сбое чтения статьи сервер может взять её из каталога. Обсуждение объединяет ответ API с локальными записями. При сбое показывает возможность повторить запрос, чтобы неполный набор не выглядел полным. Настройки и лайки описаны в [карте состояния](state.md).

## Авторизация и срок сессии

```mermaid
sequenceDiagram
  participant B as Браузер
  participant A as authenticate
  participant D as SQLite
  B->>A: Форма
  A->>A: Zod, конфигурация, ограничение параллелизма
  A->>D: Попытка и чтение аккаунта
  A->>A: scrypt
  opt Регистрация с подтверждением почты
    A->>D: Сохранение заявки на 15 минут
    A-->>B: Инструкция проверить почту
    B->>A: Одноразовая ссылка и пароль
  end
  alt Успех
    A->>D: Отзыв прежней пары и создание сессии
    A-->>B: Две HttpOnly cookie
  else Отказ
    A-->>B: Локализованная ошибка
  end
```

```mermaid
stateDiagram-v2
  [*] --> Guest
  Guest --> Active: Вход
  Active --> Refresh: Access истёк через 15 минут
  Refresh --> Active: Однократный обмен до общего срока
  Refresh --> Guest: Истекли 7 суток или отзыв
  Active --> Guest: Выход
```

Сервер проверяет подпись и отпечаток в БД. Смена ключа делает старые JWT непригодными. После рестарта требуются тот же секрет и том. Подробности в [описании сессий](auth.md).

## Публикация

```mermaid
sequenceDiagram
  participant B as Форма
  participant A as publish
  participant J as JSONPlaceholder
  participant D as SQLite
  B->>A: Пост, текст, ID формы, возможный корень
  A->>A: Валидация и сверка сессии
  A->>D: Квота на аккаунт
  A->>A: Проверка корня в этом посте
  A->>J: Один POST с публичными полями
  J-->>A: Подтверждение
  A->>D: INSERT с локальным ID
  A-->>B: Сохранённый комментарий
```

Сбой POST оставляет черновик. Внешнее подтверждение и локальная запись не образуют общей транзакции. Если ответ потерян после записи, перед повтором стоит перечитать ветку. Идемпотентность при ручной повторной отправке не гарантируется.

## Фотографии

```mermaid
flowchart TD
  PNG --> Sharp[Проверка и перекодирование WebP]
  Sharp --> Store[Новый ключ на диске или в S3]
  Store --> Commit{Запись ссылки в SQLite}
  Commit -->|Ошибка| Undo[Удаление нового объекта]
  Commit -->|Успех| Cleanup[Удаление прежнего объекта]
  Read[GET аватара] --> Check[Сверка ключа с профилем]
  Check --> Store
  Cover[GET обложки] --> Source[Список Unsplash или S3]
```

Правила восстановления, совместимости и ER-диаграмма приведены в [описании БД](database.md). Объекты и SQLite восстанавливаются из согласованных снимков.
