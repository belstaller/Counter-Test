import React from 'react';
import styles from './Counter.module.css';

interface CounterProps {
  count: number;
  onIncrement: () => void;
  onDecrement: () => void;
  onReset: () => void;
  onDouble: () => void;
}

const Counter: React.FC<CounterProps> = ({
  count,
  onIncrement,
  onDecrement,
  onReset,
  onDouble,
}) => {
  return (
    <div className={styles.counter}>
      <div className={styles.display} aria-live="polite" aria-atomic="true">
        <span className={styles.displayLabel}>Current Count</span>
        <span className={styles.count}>{count}</span>
      </div>
      <div className={styles.controls}>
        <button
          className={`${styles.button} ${styles.decrement}`}
          onClick={onDecrement}
          aria-label="Decrement counter"
        >
          <span className={styles.buttonIcon}>−</span>
          <span className={styles.buttonLabel}>Decrement</span>
        </button>
        <button
          className={`${styles.button} ${styles.reset}`}
          onClick={onReset}
          aria-label="Reset counter"
        >
          Reset
        </button>
        <button
          className={`${styles.button} ${styles.increment}`}
          onClick={onIncrement}
          aria-label="Increment counter"
        >
          <span className={styles.buttonIcon}>+</span>
          <span className={styles.buttonLabel}>Increment</span>
        </button>
        <button
          className={`${styles.button} ${styles.double}`}
          onClick={onDouble}
          aria-label="Double counter"
        >
          <span className={styles.buttonIcon}>×2</span>
          <span className={styles.buttonLabel}>Double</span>
        </button>
      </div>
    </div>
  );
};

export default Counter;
