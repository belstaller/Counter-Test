'use client';

import React, { useEffect, useRef, useState } from 'react';
import { BoardCounter, STEP_OPTIONS, Step, isStep } from '@/lib/counterBoard';
import styles from './CounterCard.module.css';

interface CounterCardProps {
  counter: BoardCounter;
  onIncrement: (id: string) => void;
  onDecrement: (id: string) => void;
  onReset: (id: string) => void;
  onStepChange: (id: string, step: Step) => void;
  /** Returns an error message, or null when the rename was applied. */
  onRename: (id: string, name: string) => string | null;
  onDelete: (id: string) => void;
}

type Mode = 'view' | 'rename' | 'confirmDelete';

const CounterCard: React.FC<CounterCardProps> = ({
  counter,
  onIncrement,
  onDecrement,
  onReset,
  onStepChange,
  onRename,
  onDelete,
}) => {
  const { id, name, value, step } = counter;
  const [mode, setMode] = useState<Mode>('view');
  const [draft, setDraft] = useState(name);
  const [error, setError] = useState<string | null>(null);
  const renameInputRef = useRef<HTMLInputElement>(null);
  const confirmButtonRef = useRef<HTMLButtonElement>(null);
  const valueId = `counter-${id}-value`;
  const errorId = `counter-${id}-rename-error`;

  useEffect(() => {
    if (mode === 'rename') renameInputRef.current?.focus();
    if (mode === 'confirmDelete') confirmButtonRef.current?.focus();
  }, [mode]);

  const startRename = () => {
    setDraft(name);
    setError(null);
    setMode('rename');
  };

  const cancelRename = () => {
    setDraft(name);
    setError(null);
    setMode('view');
  };

  const submitRename = (e: React.FormEvent) => {
    e.preventDefault();
    const err = onRename(id, draft);
    if (err) {
      setError(err);
      return;
    }
    setError(null);
    setMode('view');
  };

  return (
    <li className={styles.card}>
      <div className={styles.top}>
        {mode === 'rename' ? (
          <form
            className={styles.renameForm}
            onSubmit={submitRename}
            noValidate
          >
            <input
              ref={renameInputRef}
              className={styles.input}
              type="text"
              value={draft}
              onChange={e => {
                setDraft(e.target.value);
                setError(null);
              }}
              onKeyDown={e => {
                if (e.key === 'Escape') {
                  e.preventDefault();
                  cancelRename();
                }
              }}
              aria-label={`New name for ${name}`}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? errorId : undefined}
            />
            <div className={styles.inlineActions}>
              <button
                type="submit"
                className={`${styles.smallButton} ${styles.primary}`}
                aria-label={`Save name for ${name}`}
              >
                Save
              </button>
              <button
                type="button"
                className={styles.smallButton}
                onClick={cancelRename}
                aria-label={`Cancel renaming ${name}`}
              >
                Cancel
              </button>
            </div>
            {error && (
              <p id={errorId} className={styles.error} role="alert">
                {error}
              </p>
            )}
          </form>
        ) : (
          <>
            <h2 className={styles.name}>{name}</h2>
            {mode === 'view' && (
              <div className={styles.inlineActions}>
                <button
                  type="button"
                  className={styles.smallButton}
                  onClick={startRename}
                  aria-label={`Rename ${name}`}
                >
                  Rename
                </button>
                <button
                  type="button"
                  className={styles.smallButton}
                  onClick={() => setMode('confirmDelete')}
                  aria-label={`Delete ${name}`}
                >
                  Delete
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {mode === 'confirmDelete' && (
        <div
          className={styles.confirm}
          role="group"
          aria-label={`Confirm deleting ${name}`}
        >
          <span className={styles.confirmText}>Delete “{name}”?</span>
          <div className={styles.inlineActions}>
            <button
              ref={confirmButtonRef}
              type="button"
              className={`${styles.smallButton} ${styles.danger}`}
              onClick={() => onDelete(id)}
              aria-label={`Confirm delete ${name}`}
            >
              Yes, delete
            </button>
            <button
              type="button"
              className={styles.smallButton}
              onClick={() => setMode('view')}
              aria-label={`Cancel delete ${name}`}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      <div
        id={valueId}
        className={styles.display}
        aria-live="polite"
        aria-atomic="true"
        aria-label={`${name} value`}
        role="status"
      >
        <span className={styles.value}>{value}</span>
      </div>

      <div className={styles.controls}>
        <button
          type="button"
          className={`${styles.button} ${styles.decrement}`}
          onClick={() => onDecrement(id)}
          aria-label={`Decrement ${name}`}
        >
          −{step}
        </button>
        <button
          type="button"
          className={`${styles.button} ${styles.reset}`}
          onClick={() => onReset(id)}
          aria-label={`Reset ${name}`}
        >
          Reset
        </button>
        <button
          type="button"
          className={`${styles.button} ${styles.increment}`}
          onClick={() => onIncrement(id)}
          aria-label={`Increment ${name}`}
        >
          +{step}
        </button>
      </div>

      <label className={styles.stepLabel}>
        <span aria-hidden="true">Step</span>
        <select
          className={styles.select}
          value={step}
          onChange={e => {
            const next = Number(e.target.value);
            if (isStep(next)) onStepChange(id, next);
          }}
          aria-label={`Step for ${name}`}
        >
          {STEP_OPTIONS.map(option => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      </label>
    </li>
  );
};

export default CounterCard;
