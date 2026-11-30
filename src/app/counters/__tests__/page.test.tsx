import React from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import CounterBoardPage from '../page';
import { BOARD_STORAGE_KEY, MAX_COUNTERS } from '@/lib/counterBoard';

// Stub out the ThemeContext so the page renders without a real provider.
jest.mock('@/context/ThemeContext', () => ({
  useTheme: () => ({ theme: 'light', toggleTheme: jest.fn() }),
  ThemeProvider: ({ children }: { children: React.ReactNode }) => (
    <>{children}</>
  ),
}));

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function setup() {
  const user = userEvent.setup();
  const utils = render(<CounterBoardPage />);
  const nameInput = () => screen.getByLabelText('Counter name');
  const addButton = () => screen.getByRole('button', { name: 'Add counter' });

  const add = async (name: string) => {
    await user.clear(nameInput());
    if (name) await user.type(nameInput(), name);
    await user.click(addButton());
  };

  const value = (name: string) =>
    screen.getByRole('status', { name: `${name} value` }).textContent;

  const cards = () =>
    screen
      .queryAllByRole('listitem')
      .map(li => within(li).getByRole('heading'));

  return { user, add, value, cards, nameInput, addButton, ...utils };
}

const summary = () => ({
  count: screen.getByTestId('summary-count').textContent,
  total: screen.getByTestId('summary-total').textContent,
  highest: screen.getByTestId('summary-highest').textContent,
});

function storeBoard(data: unknown) {
  localStorage.setItem(
    BOARD_STORAGE_KEY,
    typeof data === 'string' ? data : JSON.stringify(data)
  );
}

beforeEach(() => {
  localStorage.clear();
});

// ---------------------------------------------------------------------------
// Layout & empty state
// ---------------------------------------------------------------------------

describe('Counter board – layout', () => {
  it('shows the title, a link home and the theme toggle', () => {
    setup();
    expect(
      screen.getByRole('heading', { level: 1, name: 'Counter Board' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /back to counter/i })
    ).toHaveAttribute('href', '/');
    expect(
      screen.getByRole('button', { name: /switch to dark mode/i })
    ).toBeInTheDocument();
  });

  it('shows the empty state and a neutral summary with no counters', () => {
    setup();
    expect(screen.getByText(/no counters yet/i)).toBeInTheDocument();
    expect(summary()).toEqual({ count: '0', total: '0', highest: '—' });
  });
});

// ---------------------------------------------------------------------------
// Adding & validation
// ---------------------------------------------------------------------------

describe('Counter board – add', () => {
  it('creates a counter at 0 with step 1', async () => {
    const { add, value, cards } = setup();
    await add('Coffee');

    expect(cards().map(h => h.textContent)).toEqual(['Coffee']);
    expect(value('Coffee')).toBe('0');
    expect(
      screen.getByRole('combobox', { name: 'Step for Coffee' })
    ).toHaveValue('1');
    expect(screen.queryByText(/no counters yet/i)).not.toBeInTheDocument();
  });

  it('trims names and clears the input after adding', async () => {
    const { add, cards, nameInput } = setup();
    await add('   Water  ');
    expect(cards().map(h => h.textContent)).toEqual(['Water']);
    expect(nameInput()).toHaveValue('');
  });

  it('rejects a case-insensitive duplicate name', async () => {
    const { add, cards } = setup();
    await add('Coffee');
    await add('  coffee ');

    expect(screen.getByRole('alert')).toHaveTextContent(/already exists/i);
    expect(cards()).toHaveLength(1);
  });

  it('rejects an empty name', async () => {
    const { add } = setup();
    await add('');
    expect(screen.getByRole('alert')).toHaveTextContent(/enter a name/i);
    expect(screen.queryAllByRole('listitem')).toHaveLength(0);
  });

  it('rejects a 41-character name', async () => {
    const { add } = setup();
    await add('x'.repeat(41));
    expect(screen.getByRole('alert')).toHaveTextContent(/at most 40/i);
    expect(screen.queryAllByRole('listitem')).toHaveLength(0);
  });

  it(`disables the form once ${MAX_COUNTERS} counters exist`, async () => {
    storeBoard({
      version: 1,
      counters: Array.from({ length: MAX_COUNTERS - 1 }, (_, i) => ({
        id: `id-${i}`,
        name: `C${i}`,
        value: 0,
        step: 1,
      })),
    });
    const { add, nameInput, addButton } = setup();
    expect(addButton()).toBeEnabled();

    await add('Last');

    expect(screen.queryAllByRole('listitem')).toHaveLength(MAX_COUNTERS);
    expect(nameInput()).toBeDisabled();
    expect(addButton()).toBeDisabled();
    expect(screen.getByText(/board is full/i)).toBeInTheDocument();
  });
});

// ---------------------------------------------------------------------------
// Value controls
// ---------------------------------------------------------------------------

describe('Counter board – increment, decrement, step and reset', () => {
  it('moves by the selected step and resets without changing the step', async () => {
    const { user, add, value } = setup();
    await add('Coffee');

    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Step for Coffee' }),
      '5'
    );
    expect(value('Coffee')).toBe('0');

    const inc = screen.getByRole('button', { name: 'Increment Coffee' });
    const dec = screen.getByRole('button', { name: 'Decrement Coffee' });
    await user.click(inc);
    await user.click(inc);
    expect(value('Coffee')).toBe('10');

    await user.click(dec);
    await user.click(dec);
    await user.click(dec);
    expect(value('Coffee')).toBe('-5');

    await user.click(screen.getByRole('button', { name: 'Reset Coffee' }));
    expect(value('Coffee')).toBe('0');
    expect(
      screen.getByRole('combobox', { name: 'Step for Coffee' })
    ).toHaveValue('5');
  });

  it('only changes the counter that was clicked', async () => {
    const { user, add, value } = setup();
    await add('A');
    await add('B');
    await user.click(screen.getByRole('button', { name: 'Increment B' }));
    expect(value('A')).toBe('0');
    expect(value('B')).toBe('1');
  });
});

// ---------------------------------------------------------------------------
// Summary
// ---------------------------------------------------------------------------

describe('Counter board – summary', () => {
  it('shows count, total and highest', async () => {
    const { user, add } = setup();
    await add('A');
    await add('B');
    for (let i = 0; i < 3; i++) {
      await user.click(screen.getByRole('button', { name: 'Increment A' }));
    }
    for (let i = 0; i < 7; i++) {
      await user.click(screen.getByRole('button', { name: 'Increment B' }));
    }
    expect(summary()).toEqual({ count: '2', total: '10', highest: 'B (7)' });
  });
});

// ---------------------------------------------------------------------------
// Rename
// ---------------------------------------------------------------------------

describe('Counter board – rename', () => {
  it('renames a counter and updates the summary', async () => {
    const { user, add, cards } = setup();
    await add('Coffee');

    await user.click(screen.getByRole('button', { name: 'Rename Coffee' }));
    const input = screen.getByRole('textbox', { name: 'New name for Coffee' });
    expect(input).toHaveFocus();
    await user.clear(input);
    await user.type(input, 'Tea');
    await user.click(
      screen.getByRole('button', { name: 'Save name for Coffee' })
    );

    expect(cards().map(h => h.textContent)).toEqual(['Tea']);
    expect(summary().highest).toBe('Tea (0)');
    expect(
      screen.getByRole('button', { name: 'Increment Tea' })
    ).toBeInTheDocument();
  });

  it("allows saving a counter's own name in a different case", async () => {
    const { user, add, cards } = setup();
    await add('Coffee');
    await user.click(screen.getByRole('button', { name: 'Rename Coffee' }));
    const input = screen.getByRole('textbox', { name: 'New name for Coffee' });
    await user.clear(input);
    await user.type(input, 'COFFEE{Enter}');
    expect(cards().map(h => h.textContent)).toEqual(['COFFEE']);
  });

  it('rejects renaming to the name of another counter', async () => {
    const { user, add, cards } = setup();
    await add('Coffee');
    await add('Tea');

    await user.click(screen.getByRole('button', { name: 'Rename Coffee' }));
    const input = screen.getByRole('textbox', { name: 'New name for Coffee' });
    await user.clear(input);
    await user.type(input, 'tea{Enter}');

    expect(screen.getByRole('alert')).toHaveTextContent(/already exists/i);
    expect(input).toHaveValue('tea');

    await user.keyboard('{Escape}');
    expect(cards().map(h => h.textContent)).toEqual(['Coffee', 'Tea']);
  });

  it('applies the empty and length rules', async () => {
    const { user, add } = setup();
    await add('Coffee');
    await user.click(screen.getByRole('button', { name: 'Rename Coffee' }));
    const input = screen.getByRole('textbox', { name: 'New name for Coffee' });

    await user.clear(input);
    await user.type(input, '{Enter}');
    expect(screen.getByRole('alert')).toHaveTextContent(/enter a name/i);

    await user.type(input, 'y'.repeat(41) + '{Enter}');
    expect(screen.getByRole('alert')).toHaveTextContent(/at most 40/i);
  });

  it('Cancel restores the previous name', async () => {
    const { user, add, cards } = setup();
    await add('Coffee');
    await user.click(screen.getByRole('button', { name: 'Rename Coffee' }));
    const input = screen.getByRole('textbox', { name: 'New name for Coffee' });
    await user.clear(input);
    await user.type(input, 'Tea');
    await user.click(
      screen.getByRole('button', { name: 'Cancel renaming Coffee' })
    );

    expect(cards().map(h => h.textContent)).toEqual(['Coffee']);
  });

  it('Escape restores the previous name', async () => {
    const { user, add, cards } = setup();
    await add('Coffee');
    await user.click(screen.getByRole('button', { name: 'Rename Coffee' }));
    const input = screen.getByRole('textbox', { name: 'New name for Coffee' });
    await user.clear(input);
    await user.type(input, 'Tea{Escape}');

    expect(
      screen.queryByRole('textbox', { name: /new name/i })
    ).not.toBeInTheDocument();
    expect(cards().map(h => h.textContent)).toEqual(['Coffee']);
  });
});

// ---------------------------------------------------------------------------
// Delete
// ---------------------------------------------------------------------------

describe('Counter board – delete', () => {
  it('requires confirmation and removes only that counter', async () => {
    const { user, add, cards } = setup();
    await add('A');
    await add('B');
    await add('C');

    await user.click(screen.getByRole('button', { name: 'Delete B' }));
    expect(cards()).toHaveLength(3);

    await user.click(screen.getByRole('button', { name: 'Confirm delete B' }));
    expect(cards().map(h => h.textContent)).toEqual(['A', 'C']);
  });

  it('cancelling the confirmation keeps the counter', async () => {
    const { user, add, cards } = setup();
    await add('A');

    await user.click(screen.getByRole('button', { name: 'Delete A' }));
    await user.click(screen.getByRole('button', { name: 'Cancel delete A' }));

    expect(cards().map(h => h.textContent)).toEqual(['A']);
    expect(
      screen.getByRole('button', { name: 'Delete A' })
    ).toBeInTheDocument();
  });

  it('shows the empty state again after deleting the last counter', async () => {
    const { user, add } = setup();
    await add('A');
    await user.click(screen.getByRole('button', { name: 'Delete A' }));
    await user.click(screen.getByRole('button', { name: 'Confirm delete A' }));
    expect(screen.getByText(/no counters yet/i)).toBeInTheDocument();
    expect(summary().highest).toBe('—');
  });
});

// ---------------------------------------------------------------------------
// Persistence
// ---------------------------------------------------------------------------

describe('Counter board – persistence', () => {
  it('restores counters, values, steps and order after a reload', async () => {
    const first = setup();
    await first.add('Zebra');
    await first.add('Apple');
    await first.user.selectOptions(
      screen.getByRole('combobox', { name: 'Step for Zebra' }),
      '10'
    );
    await first.user.click(
      screen.getByRole('button', { name: 'Increment Zebra' })
    );
    await first.user.click(
      screen.getByRole('button', { name: 'Decrement Apple' })
    );
    first.unmount();

    const second = setup();
    expect(second.cards().map(h => h.textContent)).toEqual(['Zebra', 'Apple']);
    expect(second.value('Zebra')).toBe('10');
    expect(second.value('Apple')).toBe('-1');
    expect(
      screen.getByRole('combobox', { name: 'Step for Zebra' })
    ).toHaveValue('10');
    expect(
      screen.getByRole('combobox', { name: 'Step for Apple' })
    ).toHaveValue('1');
  });

  it('loads an empty board from invalid JSON without errors', () => {
    storeBoard('{oops');
    setup();
    expect(screen.getByText(/no counters yet/i)).toBeInTheDocument();
  });

  it('keeps only the valid entries of a malformed board', () => {
    storeBoard({
      version: 1,
      counters: [
        { id: '1', name: 'Good', value: 4, step: 5 },
        { id: '2', name: 'Bad', value: 'NaN', step: 1 },
      ],
    });
    const { cards, value } = setup();
    expect(cards().map(h => h.textContent)).toEqual(['Good']);
    expect(value('Good')).toBe('4');
  });

  it('overwrites corrupt data with a valid board after a change', async () => {
    storeBoard('{oops');
    const { add } = setup();
    await add('Fresh');
    const stored = JSON.parse(localStorage.getItem(BOARD_STORAGE_KEY)!);
    expect(stored.counters).toEqual([
      expect.objectContaining({ name: 'Fresh', value: 0, step: 1 }),
    ]);
  });
});
