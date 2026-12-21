<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Соглашения Postfold

- Соблюдайте [границы FSD и публичные импорты](CONTRIBUTING.md#архитектура). Внутри слайса используйте относительные пути.
- Не описывайте объектные Props inline. Типы живут в `model/types.ts` или `ComponentName.types.ts`, серверные контракты остаются внутри модуля.
- Храните стили Emotion в `ComponentName.styles.ts` и подключайте локальные элементы через `import * as S`. Не переносите серверную страницу на клиент ради стилей.
- Документируйте публичные контракты и поля на русском языке, включая семантику отсутствующих значений.
- При рефакторинге сохраняйте поведение, внешний вид и совместимость данных. Проверяйте изменения тестами с изолированной БД и хранилищем. Не ослабляйте CI, хуки или утверждения тестов. См. [порядок проверок](CONTRIBUTING.md#проверки).
