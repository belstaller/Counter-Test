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

// ---------------------------------------------------------------------------
// Targets
// ---------------------------------------------------------------------------

const targetsSummary = () => screen.getByTestId('summary-targets').textContent;
const announcement = () =>
  screen.getByTestId('target-announcement').textContent;
const card = (name: string) =>
  screen
    .getAllByRole('listitem')
    .find(li => within(li).queryByRole('heading', { name }))!;
const progressBar = (name: string) =>
  screen.getByRole('progressbar', { name: new RegExp(name) });

async function setTarget(
  user: ReturnType<typeof userEvent.setup>,
  name: string,
  target: string
) {
  const open =
    screen.queryByRole('button', { name: `Set target for ${name}` }) ??
    screen.getByRole('button', { name: `Edit target for ${name}` });
  await user.click(open);
  const input = screen.getByRole('textbox', { name: `Target for ${name}` });
  await user.clear(input);
  if (target) await user.type(input, target);
  await user.click(
    screen.getByRole('button', { name: `Save target for ${name}` })
  );
}

async function clickTimes(
  user: ReturnType<typeof userEvent.setup>,
  label: string,
  times: number
) {
  for (let i = 0; i < times; i++) {
    await user.click(screen.getByRole('button', { name: label }));
  }
}

describe('Counter board – targets', () => {
  it('new counters have no target, progress bar or badge', async () => {
    const { add } = setup();
    await add('Coffee');
    expect(
      screen.getByRole('button', { name: 'Set target for Coffee' })
    ).toBeInTheDocument();
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
    expect(screen.queryByText('Reached')).not.toBeInTheDocument();
    expect(targetsSummary()).toBe('—');
  });

  it('sets a target and shows value / target with a 50% progress bar', async () => {
    const { user, add } = setup();
    await add('Coffee');
    await clickTimes(user, 'Increment Coffee', 5);
    await setTarget(user, 'Coffee', '10');

    expect(within(card('Coffee')).getByText('5 / 10')).toBeInTheDocument();
    const bar = progressBar('Coffee');
    expect(bar).toHaveAccessibleName(expect.stringContaining('Coffee'));
    expect(bar).toHaveAttribute('aria-valuenow', '50');
    expect(bar).toHaveAttribute('aria-valuemin', '0');
    expect(bar).toHaveAttribute('aria-valuemax', '100');
    expect(screen.queryByText('Reached')).not.toBeInTheDocument();
    expect(targetsSummary()).toBe('0 of 1');
  });

  it('edits an existing target, prefilling the editor', async () => {
    const { user, add } = setup();
    await add('Coffee');
    await setTarget(user, 'Coffee', '10');
    await user.click(
      screen.getByRole('button', { name: 'Edit target for Coffee' })
    );
    expect(
      screen.getByRole('textbox', { name: 'Target for Coffee' })
    ).toHaveValue('10');
    await user.click(
      screen.getByRole('button', { name: 'Cancel target for Coffee' })
    );

    await setTarget(user, 'Coffee', '30');
    expect(within(card('Coffee')).getByText('0 / 30')).toBeInTheDocument();
  });

  it.each([
    ['', /enter a target/i],
    ['abc', /must be a number/i],
    ['2.5', /whole number/i],
    ['0', /at least 1/i],
    ['-4', /at least 1/i],
    ['1000001', /at most 1,000,000/i],
  ])('rejects %p inline and keeps the previous target', async (raw, rule) => {
    const { user, add } = setup();
    await add('Coffee');
    await add('Tea');
    await setTarget(user, 'Coffee', '10');

    await setTarget(user, 'Coffee', raw);
    expect(screen.getByRole('alert')).toHaveTextContent(rule);
    expect(
      screen.getByRole('textbox', { name: 'Target for Coffee' })
    ).toHaveAttribute('aria-invalid', 'true');
    await user.click(
      screen.getByRole('button', { name: 'Cancel target for Coffee' })
    );
    expect(within(card('Coffee')).getByText('0 / 10')).toBeInTheDocument();

    // A counter without a target stays without one.
    await setTarget(user, 'Tea', raw);
    expect(screen.getByRole('alert')).toHaveTextContent(rule);
    await user.keyboard('{Escape}');
    expect(
      screen.getByRole('button', { name: 'Set target for Tea' })
    ).toBeInTheDocument();
    expect(screen.getAllByRole('progressbar')).toHaveLength(1);
  });

  it('Cancel and Escape leave the target unchanged', async () => {
    const { user, add } = setup();
    await add('Coffee');
    await setTarget(user, 'Coffee', '10');

    await user.click(
      screen.getByRole('button', { name: 'Edit target for Coffee' })
    );
    const input = screen.getByRole('textbox', { name: 'Target for Coffee' });
    expect(input).toHaveFocus();
    await user.clear(input);
    await user.type(input, '99');
    await user.click(
      screen.getByRole('button', { name: 'Cancel target for Coffee' })
    );
    expect(within(card('Coffee')).getByText('0 / 10')).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: 'Edit target for Coffee' })
    );
    await user.clear(
      screen.getByRole('textbox', { name: 'Target for Coffee' })
    );
    await user.type(
      screen.getByRole('textbox', { name: 'Target for Coffee' }),
      '42{Escape}'
    );
    expect(
      screen.queryByRole('textbox', { name: 'Target for Coffee' })
    ).not.toBeInTheDocument();
    expect(within(card('Coffee')).getByText('0 / 10')).toBeInTheDocument();
  });

  it('shows Reached at the target, announces once and hides it below', async () => {
    const { user, add } = setup();
    await add('Coffee');
    await setTarget(user, 'Coffee', '10');
    await clickTimes(user, 'Increment Coffee', 9);
    expect(screen.queryByText('Reached')).not.toBeInTheDocument();
    expect(announcement()).toBe('');

    await clickTimes(user, 'Increment Coffee', 1);
    expect(within(card('Coffee')).getByText('Reached')).toBeVisible();
    expect(progressBar('Coffee')).toHaveAttribute('aria-valuenow', '100');
    expect(announcement()).toBe('Coffee reached its target of 10');
    expect(targetsSummary()).toBe('1 of 1');

    await clickTimes(user, 'Increment Coffee', 1);
    expect(announcement()).toBe('');
    expect(screen.getByText('Reached')).toBeInTheDocument();

    await clickTimes(user, 'Decrement Coffee', 2);
    expect(screen.queryByText('Reached')).not.toBeInTheDocument();
    expect(targetsSummary()).toBe('0 of 1');
  });

  it('clamps progress: -3 shows 0%, 15 shows 100% and Reached', () => {
    storeBoard({
      version: 1,
      counters: [
        { id: '1', name: 'Low', value: -3, step: 1, target: 10 },
        { id: '2', name: 'High', value: 15, step: 1, target: 10 },
      ],
    });
    setup();
    expect(progressBar('Low')).toHaveAttribute('aria-valuenow', '0');
    expect(within(card('Low')).getByText('-3 / 10')).toBeInTheDocument();
    expect(within(card('Low')).queryByText('Reached')).not.toBeInTheDocument();
    expect(progressBar('High')).toHaveAttribute('aria-valuenow', '100');
    expect(within(card('High')).getByText('Reached')).toBeInTheDocument();
  });

  it('does not announce when loading a board that is already reached', () => {
    storeBoard({
      version: 1,
      counters: [{ id: '1', name: 'Coffee', value: 10, step: 1, target: 10 }],
    });
    setup();
    expect(screen.getByText('Reached')).toBeInTheDocument();
    expect(announcement()).toBe('');
  });

  it('clearing the target removes the bar, text and badge and the summary count', async () => {
    const { user, add } = setup();
    await add('Coffee');
    await add('Tea');
    await setTarget(user, 'Coffee', '1');
    await setTarget(user, 'Tea', '5');
    await clickTimes(user, 'Increment Coffee', 1);
    expect(targetsSummary()).toBe('1 of 2');

    await user.click(
      screen.getByRole('button', { name: 'Clear target for Coffee' })
    );
    expect(within(card('Coffee')).queryByRole('progressbar')).toBeNull();
    expect(within(card('Coffee')).queryByText('1 / 1')).toBeNull();
    expect(within(card('Coffee')).queryByText('Reached')).toBeNull();
    expect(
      screen.getByRole('button', { name: 'Set target for Coffee' })
    ).toBeInTheDocument();
    expect(targetsSummary()).toBe('0 of 1');
  });

  it("summarises 'Targets reached' as X of Y, or — without targets", async () => {
    const { user, add } = setup();
    await add('A');
    await add('B');
    await add('C');
    expect(targetsSummary()).toBe('—');
    await clickTimes(user, 'Increment A', 3);
    await clickTimes(user, 'Increment B', 7);
    await setTarget(user, 'A', '5');
    await setTarget(user, 'B', '5');
    expect(targetsSummary()).toBe('1 of 2');
    expect(screen.getByText('Targets reached')).toBeInTheDocument();
  });

  it('keeps the target through reset, rename and step changes', async () => {
    const { user, add, value } = setup();
    await add('Coffee');
    await setTarget(user, 'Coffee', '10');
    await clickTimes(user, 'Increment Coffee', 4);

    await user.click(screen.getByRole('button', { name: 'Reset Coffee' }));
    expect(value('Coffee')).toBe('0');
    expect(within(card('Coffee')).getByText('0 / 10')).toBeInTheDocument();

    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Step for Coffee' }),
      '5'
    );
    await user.click(screen.getByRole('button', { name: 'Rename Coffee' }));
    const input = screen.getByRole('textbox', { name: 'New name for Coffee' });
    await user.clear(input);
    await user.type(input, 'Tea{Enter}');

    expect(within(card('Tea')).getByText('0 / 10')).toBeInTheDocument();
    await clickTimes(user, 'Increment Tea', 2);
    expect(within(card('Tea')).getByText('10 / 10')).toBeInTheDocument();
    expect(announcement()).toBe('Tea reached its target of 10');
    expect(progressBar('Tea')).toHaveAccessibleName(
      expect.stringContaining('Tea')
    );
  });

  it('restores targets and progress after a reload', async () => {
    const first = setup();
    await first.add('Coffee');
    await first.add('Water');
    await first.add('Tea');
    await setTarget(first.user, 'Coffee', '10');
    await setTarget(first.user, 'Water', '8');
    await clickTimes(first.user, 'Increment Coffee', 5);
    await clickTimes(first.user, 'Increment Water', 8);
    first.unmount();

    setup();
    expect(within(card('Coffee')).getByText('5 / 10')).toBeInTheDocument();
    expect(progressBar('Coffee')).toHaveAttribute('aria-valuenow', '50');
    expect(within(card('Water')).getByText('8 / 8')).toBeInTheDocument();
    expect(within(card('Water')).getByText('Reached')).toBeInTheDocument();
    expect(within(card('Tea')).queryByRole('progressbar')).toBeNull();
    expect(targetsSummary()).toBe('1 of 2');
    expect(announcement()).toBe('');
  });

  it('loads a board saved before targets existed', () => {
    storeBoard({
      version: 1,
      counters: [
        { id: '1', name: 'Coffee', value: 4, step: 5 },
        { id: '2', name: 'Tea', value: -1, step: 1 },
      ],
    });
    const { cards, value } = setup();
    expect(cards().map(h => h.textContent)).toEqual(['Coffee', 'Tea']);
    expect(value('Coffee')).toBe('4');
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
    expect(targetsSummary()).toBe('—');
  });

  it('drops an invalid stored target but keeps the counter', () => {
    storeBoard({
      version: 1,
      counters: [
        { id: '1', name: 'Neg', value: 4, step: 5, target: -1 },
        { id: '2', name: 'Text', value: 2, step: 10, target: 'x' },
      ],
    });
    const { cards, value } = setup();
    expect(cards().map(h => h.textContent)).toEqual(['Neg', 'Text']);
    expect(value('Neg')).toBe('4');
    expect(value('Text')).toBe('2');
    expect(screen.getByRole('combobox', { name: 'Step for Text' })).toHaveValue(
      '10'
    );
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
    expect(targetsSummary()).toBe('—');
  });
});
