'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import ThemeToggle from '@/components/ThemeToggle';
import CounterCard from '@/components/CounterCard';
import {
  BoardCounter,
  MAX_COUNTERS,
  Step,
  createCounterId,
  loadBoard,
  saveBoard,
  summarizeBoard,
  validateName,
} from '@/lib/counterBoard';
import styles from './counters.module.css';

export default function CounterBoardPage() {
  // Start empty on both server and client so the first renders match;
  // the stored board is read after mount (same pattern as ThemeContext).
  const [counters, setCounters] = useState<BoardCounter[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [newName, setNewName] = useState('');
  const [addError, setAddError] = useState<string | null>(null);

  useEffect(() => {
    setCounters(loadBoard());
    setLoaded(true);
  }, []);

  useEffect(() => {
    // Never write before the stored board has been read, or it would be
    // overwritten with the initial empty board.
    if (loaded) saveBoard(counters);
  }, [counters, loaded]);

  const isFull = counters.length >= MAX_COUNTERS;
  const summary = summarizeBoard(counters);

  const updateCounter = (
    id: string,
    change: (c: BoardCounter) => BoardCounter
  ) => {
    setCounters(prev => prev.map(c => (c.id === id ? change(c) : c)));
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (isFull) return;
    const error = validateName(newName, counters);
    if (error) {
      setAddError(error);
      return;
    }
    setCounters(prev => [
      ...prev,
      { id: createCounterId(), name: newName.trim(), value: 0, step: 1 },
    ]);
    setNewName('');
    setAddError(null);
  };

  const handleRename = (id: string, name: string): string | null => {
    const error = validateName(name, counters, id);
    if (error) return error;
    updateCounter(id, c => ({ ...c, name: name.trim() }));
    return null;
  };

  return (
    <main className={styles.main}>
      <div className={styles.container}>
        <div className={styles.header}>
          <Link href="/" className={styles.navLink}>
            ← Back to counter
          </Link>
          <ThemeToggle />
        </div>
        <h1 className={styles.title}>Counter Board</h1>
        <p className={styles.description}>
          Keep several named counters at once. They are saved in this browser.
        </p>

        <form className={styles.addForm} onSubmit={handleAdd} noValidate>
          <label htmlFor="new-counter-name" className={styles.addLabel}>
            Counter name
          </label>
          <div className={styles.addRow}>
            <input
              id="new-counter-name"
              className={styles.input}
              type="text"
              value={newName}
              placeholder="e.g. Coffee"
              disabled={isFull}
              onChange={e => {
                setNewName(e.target.value);
                setAddError(null);
              }}
              aria-invalid={addError ? true : undefined}
              aria-describedby={
                addError ? 'add-error' : isFull ? 'board-full' : undefined
              }
            />
            <button
              type="submit"
              className={styles.addButton}
              disabled={isFull}
            >
              Add counter
            </button>
          </div>
          {addError && (
            <p id="add-error" className={styles.error} role="alert">
              {addError}
            </p>
          )}
          {isFull && (
            <p id="board-full" className={styles.notice} role="status">
              The board is full ({MAX_COUNTERS} counters maximum). Delete a
              counter to add another.
            </p>
          )}
        </form>

        <dl className={styles.summary} aria-label="Board summary">
          <div className={styles.summaryItem}>
            <dt>Counters</dt>
            <dd data-testid="summary-count">{summary.count}</dd>
          </div>
          <div className={styles.summaryItem}>
            <dt>Total</dt>
            <dd data-testid="summary-total">{summary.total}</dd>
          </div>
          <div className={styles.summaryItem}>
            <dt>Highest</dt>
            <dd data-testid="summary-highest" className={styles.highest}>
              {summary.highest
                ? `${summary.highest.name} (${summary.highest.value})`
                : '—'}
            </dd>
          </div>
        </dl>

        {counters.length === 0 ? (
          <p className={styles.empty}>
            No counters yet. Type a name above and press{' '}
            <strong>Add counter</strong> to create your first one.
          </p>
        ) : (
          <ul className={styles.list} aria-label="Counters">
            {counters.map(counter => (
              <CounterCard
                key={counter.id}
                counter={counter}
                onIncrement={id =>
                  updateCounter(id, c => ({ ...c, value: c.value + c.step }))
                }
                onDecrement={id =>
                  updateCounter(id, c => ({ ...c, value: c.value - c.step }))
                }
                onReset={id => updateCounter(id, c => ({ ...c, value: 0 }))}
                onStepChange={(id, step: Step) =>
                  updateCounter(id, c => ({ ...c, step }))
                }
                onRename={handleRename}
                onDelete={id =>
                  setCounters(prev => prev.filter(c => c.id !== id))
                }
              />
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}
