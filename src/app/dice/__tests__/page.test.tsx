import React from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ThemeProvider } from '@/context/ThemeContext';
import DicePage from '../page';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** The Math.random() value that makes rollDie() return `face`. */
const randomFor = (face: number) => (face - 1) / 6 + 0.01;

/** Make Math.random return the given die faces, in order. */
function mockFaces(...faces: number[]) {
  const spy = jest.spyOn(Math, 'random');
  faces.forEach(face => spy.mockReturnValueOnce(randomFor(face)));
  return spy;
}

function renderPage() {
  const user = userEvent.setup();
  render(
    <ThemeProvider>
      <DicePage />
    </ThemeProvider>
  );
  return {
    user,
    rollButton: screen.getByRole('button', { name: /^roll$/i }),
    clearButton: screen.getByRole('button', { name: /clear history/i }),
    result: screen.getByTestId('dice-result'),
    dieValues: () =>
      within(screen.getByRole('list', { name: /dice values/i }))
        .getAllByRole('listitem')
        .map(item => Number(item.getAttribute('aria-label')?.split(': ')[1])),
    total: () => Number(screen.getByTestId('dice-total').textContent),
    historyItems: () =>
      screen.queryByRole('list', { name: /roll history/i })
        ? within(
            screen.getByRole('list', { name: /roll history/i })
          ).getAllByRole('listitem')
        : [],
  };
}

beforeAll(() => {
  // jsdom does not implement matchMedia, which ThemeProvider reads on mount.
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: jest.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
    })),
  });
});

beforeEach(() => {
  localStorage.clear();
  document.documentElement.removeAttribute('data-theme');
});

afterEach(() => {
  jest.restoreAllMocks();
});

// ---------------------------------------------------------------------------
// Initial state
// ---------------------------------------------------------------------------

describe('Dice page – initial state', () => {
  it('shows the heading, the selector with 2 dice selected, the Roll button and the empty state', () => {
    const { rollButton, result } = renderPage();

    expect(
      screen.getByRole('heading', { level: 1, name: 'Dice roller' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('group', { name: /number of dice/i })
    ).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: '1 die' })).not.toBeChecked();
    expect(screen.getByRole('radio', { name: '2 dice' })).toBeChecked();
    expect(screen.getByRole('radio', { name: '3 dice' })).not.toBeChecked();
    expect(rollButton).toBeInTheDocument();
    expect(result).toHaveTextContent(/no rolls yet/i);
  });

  it('has a link back to the home page and the theme toggle', () => {
    renderPage();

    expect(
      screen.getByRole('link', { name: /back to counter/i })
    ).toHaveAttribute('href', '/');
    expect(
      screen.getByRole('button', { name: /switch to dark mode/i })
    ).toBeInTheDocument();
  });

  it('announces results through an aria-live region', () => {
    const { result } = renderPage();

    expect(result).toHaveAttribute('aria-live', 'polite');
  });

  it('disables Clear history while the history is empty', () => {
    const { clearButton } = renderPage();

    expect(clearButton).toBeDisabled();
  });
});

// ---------------------------------------------------------------------------
// Rolling
// ---------------------------------------------------------------------------

describe('Dice page – rolling', () => {
  it('rolling 3 dice shows the three mocked values and their sum', async () => {
    const { user, rollButton, dieValues, total, result } = renderPage();
    mockFaces(4, 1, 6);

    await user.click(screen.getByRole('radio', { name: '3 dice' }));
    await user.click(rollButton);

    expect(dieValues()).toEqual([4, 1, 6]);
    expect(total()).toBe(11);
    expect(result).not.toHaveTextContent(/no rolls yet/i);
  });

  it('rolls 2 dice by default', async () => {
    const { user, rollButton, dieValues, total } = renderPage();
    mockFaces(2, 5);

    await user.click(rollButton);

    expect(dieValues()).toEqual([2, 5]);
    expect(total()).toBe(7);
  });

  it('every die value over 100 unmocked rolls is an integer from 1 to 6', async () => {
    const { user, rollButton, dieValues } = renderPage();
    await user.click(screen.getByRole('radio', { name: '3 dice' }));

    for (let i = 0; i < 100; i++) {
      await user.click(rollButton);
      for (const value of dieValues()) {
        expect(Number.isInteger(value)).toBe(true);
        expect(value).toBeGreaterThanOrEqual(1);
        expect(value).toBeLessThanOrEqual(6);
      }
    }
  });

  it('can be operated with the keyboard', async () => {
    const { user, rollButton, dieValues } = renderPage();
    mockFaces(3);

    screen.getByRole('radio', { name: '2 dice' }).focus();
    await user.keyboard('{ArrowLeft}');
    expect(screen.getByRole('radio', { name: '1 die' })).toBeChecked();

    rollButton.focus();
    await user.keyboard('{Enter}');

    expect(dieValues()).toEqual([3]);
  });
});

// ---------------------------------------------------------------------------
// History
// ---------------------------------------------------------------------------

describe('Dice page – history', () => {
  it('keeps the last 5 rolls, newest first, after 6 rolls', async () => {
    const { user, rollButton, historyItems } = renderPage();
    // Rolls (2 dice each): [1,1] [1,2] [1,3] [1,4] [1,5] [1,6]
    mockFaces(1, 1, 1, 2, 1, 3, 1, 4, 1, 5, 1, 6);

    for (let i = 0; i < 6; i++) {
      await user.click(rollButton);
    }

    const items = historyItems().map(item => item.textContent);
    expect(items).toEqual([
      '1 + 6= 7',
      '1 + 5= 6',
      '1 + 4= 5',
      '1 + 3= 4',
      '1 + 2= 3',
    ]);
    expect(items).not.toContain('1 + 1= 2');
  });

  it('Clear history empties the list and disables the button', async () => {
    const { user, rollButton, clearButton, historyItems } = renderPage();
    mockFaces(3, 4, 5, 6);

    await user.click(rollButton);
    await user.click(rollButton);
    expect(historyItems()).toHaveLength(2);
    expect(clearButton).toBeEnabled();

    await user.click(clearButton);

    expect(historyItems()).toHaveLength(0);
    expect(clearButton).toBeDisabled();
  });

  it('changing the dice count affects only the next roll', async () => {
    const { user, rollButton, dieValues, historyItems } = renderPage();
    mockFaces(2, 3, 5);

    await user.click(rollButton);
    await user.click(screen.getByRole('radio', { name: '1 die' }));
    await user.click(rollButton);

    expect(dieValues()).toEqual([5]);
    const items = historyItems().map(item => item.textContent);
    expect(items).toEqual(['5= 5', '2 + 3= 5']);
  });
});

// ---------------------------------------------------------------------------
// Theme
// ---------------------------------------------------------------------------

describe('Dice page – theme', () => {
  it('toggles the page between light and dark themes', async () => {
    const { user } = renderPage();
    expect(document.documentElement).toHaveAttribute('data-theme', 'light');

    await user.click(
      screen.getByRole('button', { name: /switch to dark mode/i })
    );
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');

    await user.click(
      screen.getByRole('button', { name: /switch to light mode/i })
    );
    expect(document.documentElement).toHaveAttribute('data-theme', 'light');
  });
});
