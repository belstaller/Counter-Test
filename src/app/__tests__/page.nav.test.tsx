import React from 'react';
import { render, screen } from '@testing-library/react';
import Home from '../page';

// Stub out the ThemeContext so the page renders without a real provider.
jest.mock('@/context/ThemeContext', () => ({
  useTheme: () => ({ theme: 'light', toggleTheme: jest.fn() }),
  ThemeProvider: ({ children }: { children: React.ReactNode }) => (
    <>{children}</>
  ),
}));

describe('Home page – header navigation', () => {
  it('links to the counter board', () => {
    render(<Home />);
    expect(screen.getByRole('link', { name: 'Counter board' })).toHaveAttribute(
      'href',
      '/counters'
    );
  });

  it('keeps the link to the landing page', () => {
    render(<Home />);
    expect(
      screen.getByRole('link', { name: 'About this project' })
    ).toHaveAttribute('href', '/landing');
  });
});
