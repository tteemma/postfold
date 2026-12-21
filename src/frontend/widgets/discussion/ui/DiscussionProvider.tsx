'use client';

import { useState } from 'react';
import { ActivityContext } from '../model/useActivity';
import type { ByPost, DiscussionProviderProps } from '../model/types';

/** Сохраняет активность вкладки при навигации между статьёй и её обсуждением. */
export function DiscussionProvider({ children }: DiscussionProviderProps) {
    const state = useState<ByPost>({});
    return <ActivityContext.Provider value={state}>{children}</ActivityContext.Provider>;
}
