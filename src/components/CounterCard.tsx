'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  BoardCounter,
  STEP_OPTIONS,
  Step,
  isStep,
  isTargetReached,
  targetProgress,
} from '@/lib/counterBoard';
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
  /** Returns an error message, or null when the target was saved. */
  onSetTarget: (id: string, target: string) => string | null;
  onClearTarget: (id: string) => void;
}

type Mode = 'view' | 'rename' | 'confirmDelete' | 'target';

const CounterCard: React.FC<CounterCardProps> = ({
  counter,
  onIncrement,
  onDecrement,
  onReset,
  onStepChange,
  onRename,
  onDelete,
  onSetTarget,
  onClearTarget,
}) => {
  const { id, name, value, step, target } = counter;
  const [mode, setMode] = useState<Mode>('view');
  const [draft, setDraft] = useState(name);
  const [error, setError] = useState<string | null>(null);
  const renameInputRef = useRef<HTMLInputElement>(null);
  const confirmButtonRef = useRef<HTMLButtonElement>(null);
  const [targetDraft, setTargetDraft] = useState('');
  const [targetError, setTargetError] = useState<string | null>(null);
  const targetInputRef = useRef<HTMLInputElement>(null);
  const valueId = `counter-${id}-value`;
  const errorId = `counter-${id}-rename-error`;
  const targetErrorId = `counter-${id}-target-error`;
  const progress = targetProgress(counter);
  const reached = isTargetReached(counter);

  useEffect(() => {
    if (mode === 'rename') renameInputRef.current?.focus();
    if (mode === 'confirmDelete') confirmButtonRef.current?.focus();
    if (mode === 'target') targetInputRef.current?.focus();
  }, [mode]);

  const startTargetEdit = () => {
    setTargetDraft(target === undefined ? '' : String(target));
    setTargetError(null);
    setMode('target');
  };

  const cancelTargetEdit = () => {
    setTargetError(null);
    setMode('view');
  };

  const submitTarget = (e: React.FormEvent) => {
    e.preventDefault();
    const err = onSetTarget(id, targetDraft);
    if (err) {
      setTargetError(err);
      return;
    }
    setTargetError(null);
    setMode('view');
  };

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

      {mode === 'target' ? (
        <form
          className={styles.targetForm}
          onSubmit={submitTarget}
          onKeyDown={e => {
            // Escape cancels from the input or either button.
            if (e.key === 'Escape') {
              e.preventDefault();
              cancelTargetEdit();
            }
          }}
          noValidate
        >
          <input
            ref={targetInputRef}
            className={styles.input}
            type="text"
            inputMode="numeric"
            value={targetDraft}
            onChange={e => {
              setTargetDraft(e.target.value);
              setTargetError(null);
            }}
            aria-label={`Target for ${name}`}
            aria-invalid={targetError ? true : undefined}
            aria-describedby={targetError ? targetErrorId : undefined}
          />
          <div className={styles.inlineActions}>
            <button
              type="submit"
              className={`${styles.smallButton} ${styles.primary}`}
              aria-label={`Save target for ${name}`}
            >
              Save
            </button>
            <button
              type="button"
              className={styles.smallButton}
              onClick={cancelTargetEdit}
              aria-label={`Cancel target for ${name}`}
            >
              Cancel
            </button>
          </div>
          {targetError && (
            <p id={targetErrorId} className={styles.error} role="alert">
              {targetError}
            </p>
          )}
        </form>
      ) : target !== undefined && progress !== null ? (
        <div className={styles.target}>
          <div className={styles.targetRow}>
            <span className={styles.targetText}>
              {value} / {target}
            </span>
            {reached && <span className={styles.badge}>Reached</span>}
          </div>
          <div
            className={styles.track}
            role="progressbar"
            aria-label={`${name} progress toward target`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress}
            aria-valuetext={`${progress}% (${value} of ${target})`}
          >
            <div
              className={`${styles.fill} ${reached ? styles.fillReached : ''}`}
              style={{ width: `${progress}%` }}
            />
          </div>
          {mode === 'view' && (
            <div className={styles.inlineActions}>
              <button
                type="button"
                className={styles.smallButton}
                onClick={startTargetEdit}
                aria-label={`Edit target for ${name}`}
              >
                Edit target
              </button>
              <button
                type="button"
                className={styles.smallButton}
                onClick={() => onClearTarget(id)}
                aria-label={`Clear target for ${name}`}
              >
                Clear target
              </button>
            </div>
          )}
        </div>
      ) : (
        mode === 'view' && (
          <div className={styles.inlineActions}>
            <button
              type="button"
              className={styles.smallButton}
              onClick={startTargetEdit}
              aria-label={`Set target for ${name}`}
            >
              Set target
            </button>
          </div>
        )
      )}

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
