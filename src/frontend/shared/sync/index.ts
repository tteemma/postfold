/** Передаём только вид изменившихся данных. Получатель сам запрашивает актуальный снимок. */
type Topic = 'session' | 'bookmarks' | `reactions-${number}`;
let sender: string | undefined;
const channelName = 'postfold-change-v1';

/** Отказ браузера в доступе к каналу не отменяет состоявшуюся серверную запись. */
export function announce(topic: Topic) {
    try {
        const channel = new window.BroadcastChannel(channelName);
        try {
            sender ??= crypto.randomUUID();
            channel.postMessage({ topic, sender });
        } finally {
            channel.close();
        }
    } catch {
        try {
            localStorage.setItem(channelName + topic, crypto.randomUUID());
        } catch {
            /* Снимок будет обновлён при возврате фокуса. */
        }
    }
}

/** Принимает только ожидаемую тему и освобождает оба обработчика при размонтировании. */
export function subscribe(topic: Topic, refresh: () => void) {
    let channel: BroadcastChannel | undefined;
    try {
        channel = new window.BroadcastChannel(channelName);
        channel.onmessage = ({ data }: MessageEvent<unknown>) => {
            if (
                data &&
                typeof data === 'object' &&
                'topic' in data &&
                data.topic === topic &&
                'sender' in data &&
                typeof data.sender === 'string' &&
                data.sender !== sender
            )
                refresh();
        };
    } catch {
        /* Браузер без BroadcastChannel получит событие storage. */
    }
    const storage = (event: StorageEvent) => {
        if (event.key === channelName + topic && event.newValue) refresh();
    };
    window.addEventListener('storage', storage);
    return () => {
        channel?.close();
        window.removeEventListener('storage', storage);
    };
}
