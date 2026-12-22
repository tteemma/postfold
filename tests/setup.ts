import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';
afterEach(() => {
    cleanup();
    localStorage.clear();
    delete document.documentElement.dataset.theme;
});

import { vi } from 'vitest';
vi.mock('@/server/bookmarks/actions', () => ({ bookmarks: vi.fn() }));
