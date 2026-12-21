'use client';

import { useState } from 'react';
import { ActivityContext, createDiscussionStore } from '../model/useActivity';
import type { DiscussionProviderProps } from '../model/types';

/** Сохраняет активность вкладки при навигации между статьёй и её обсуждением. */
export function DiscussionProvider({ children }: DiscussionProviderProps) {
    const [store] = useState(createDiscussionStore);
    return <ActivityContext value={store}>{children}</ActivityContext>;
}
