import { render } from '../../../../../tests/render';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, test, vi } from 'vitest';
import { ThemeToggle } from './ThemeToggle';

afterEach(() => {
    vi.restoreAllMocks();
    delete document.documentElement.dataset.themeTransition;
});

test('the toggle reflects the restored theme and saves the next choice', async () => {
    const user = userEvent.setup();
    document.documentElement.dataset.theme = 'dark';
    render(<ThemeToggle />);
    const toggle = screen.getByRole('button', { name: 'Dark theme' });
    expect(toggle).toHaveAttribute('aria-pressed', 'true');
    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-pressed', 'false');
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(localStorage.getItem('postfold-theme')).toBe('light');
});

test('changing themes still works when persistence is unavailable', async () => {
    const user = userEvent.setup();
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new DOMException('Storage unavailable');
    });
    render(<ThemeToggle />);
    const toggle = screen.getByRole('button', { name: 'Dark theme' });
    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-pressed', 'true');
    expect(document.documentElement.dataset.theme).toBe('dark');
    await user.click(toggle);
    expect(document.documentElement.dataset.theme).toBe('light');
});

test('the toggle tracks theme changes and clear from other tabs only while mounted', async () => {
    const { unmount } = render(<ThemeToggle />);
    const toggle = screen.getByRole('button');
    localStorage.setItem('postfold-theme', 'dark');
    fireEvent(window, new StorageEvent('storage', { key: 'postfold-theme' }));
    await waitFor(() => expect(toggle).toHaveAttribute('aria-pressed', 'true'));
    localStorage.clear();
    fireEvent(window, new StorageEvent('storage', { key: null }));
    await waitFor(() => expect(toggle).toHaveAttribute('aria-pressed', 'false'));
    unmount();
    localStorage.setItem('postfold-theme', 'dark');
    fireEvent(window, new StorageEvent('storage', { key: 'postfold-theme' }));
    expect(document.documentElement.dataset.theme).toBe('light');
});
