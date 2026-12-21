import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import { Button } from './Button';

test('only an explicit, enabled submit button sends the form', async () => {
    const user = userEvent.setup();
    const submit = vi.fn();
    render(
        <form
            onSubmit={(event) => {
                event.preventDefault();
                submit();
            }}
        >
            <Button>Other action</Button>
            <Button type='submit' disabled>
                Pending
            </Button>
            <Button type='submit'>Publish</Button>
        </form>,
    );
    await user.click(screen.getByText('Pending'));
    await user.click(screen.getByText('Other action'));
    expect(submit).not.toHaveBeenCalled();
    await user.tab();
    expect(screen.getByText('Publish')).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(submit).toHaveBeenCalledOnce();
});
