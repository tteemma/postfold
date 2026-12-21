import 'server-only';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { databasePath } from '../shared/database';

/** Только для сформированных сервером или проверенных ключей. Файлы находятся рядом с SQLite. */
function localPath(key: string) {
    return join(dirname(databasePath()), key);
}

/** Возвращает исходные байты локальной версии без повторного кодирования. */
export function readLocal(key: string) {
    return readFile(localPath(key));
}

/** Не перезаписывает существующий файл. Новые каталоги и файлы доступны только владельцу. */
export async function writeLocal(key: string, image: Buffer) {
    const path = localPath(key);
    await mkdir(dirname(path), { recursive: true, mode: 0o700 });
    await writeFile(path, image, { mode: 0o600, flag: 'wx' });
}

/** Удаление уже отсутствующей версии считается успешным. */
export function deleteLocal(key: string) {
    return rm(localPath(key), { force: true });
}
