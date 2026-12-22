/** До приёма запросов в Node.js переносит оставшиеся фотографии. При ошибке запуск прерывается. */
export async function register() {
    if (process.env.NEXT_RUNTIME === 'nodejs') {
        const { migrateAvatars } = await import('./server/avatars');
        await migrateAvatars();
        if (process.env.POSTFOLD_ENV === 'production') {
            const { startDiagnostics } = await import('./server/health');
            startDiagnostics();
        }
    }
}
