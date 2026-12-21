import { act, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { NavigationProvider, PendingNavigation, useDestination } from './PendingNavigation';

afterEach(() => {
    vi.useRealTimers();
});

function Destination() {
    return <output>{useDestination() ?? 'idle'}</output>;
}

test('only the current timer reports a destination and unmount clears it within its tree', () => {
    vi.useFakeTimers();
    const view = (href?: string) => (
        <>
            <NavigationProvider>
                <Destination />
                {href && <PendingNavigation href={href} />}
            </NavigationProvider>
            <NavigationProvider>
                <Destination />
            </NavigationProvider>
        </>
    );
    const { rerender } = render(view('/first'));
    act(() => {
        vi.advanceTimersByTime(100);
    });
    rerender(view('/next'));
    act(() => {
        vi.advanceTimersByTime(119);
    });
    expect(screen.getAllByText('idle')).toHaveLength(2);
    act(() => {
        vi.advanceTimersByTime(1);
    });
    expect(screen.getByText('/next')).toBeVisible();
    expect(screen.getByText('idle')).toBeVisible();
    rerender(view());
    expect(screen.getAllByText('idle')).toHaveLength(2);
});
