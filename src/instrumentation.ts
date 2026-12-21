export async function register() {
    if (process.env.NEXT_RUNTIME === 'nodejs') {
        const { migrateAvatars } = await import('./server/avatars');
        await migrateAvatars();
    }
}
