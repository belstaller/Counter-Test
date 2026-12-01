'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import ThemeToggle from '@/components/ThemeToggle';
import { rollDice, sum } from '@/lib/dice';
import styles from './dice.module.css';

const DICE_COUNTS = [1, 2, 3] as const;
const DEFAULT_DICE_COUNT = 2;
const HISTORY_LIMIT = 5;

/** Unicode die faces ⚀–⚅, indexed by face value - 1. */
const DIE_FACES = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];

interface Roll {
  id: number;
  values: number[];
  total: number;
}

export default function DicePage() {
  const [diceCount, setDiceCount] = useState<number>(DEFAULT_DICE_COUNT);
  const [history, setHistory] = useState<Roll[]>([]);
  const nextId = useRef(1);

  const latest = history[0];

  const roll = () => {
    const values = rollDice(diceCount);
    const entry: Roll = { id: nextId.current++, values, total: sum(values) };
    setHistory(prev => [entry, ...prev].slice(0, HISTORY_LIMIT));
  };

  const clearHistory = () => setHistory([]);

  return (
    <main className={styles.main}>
      <div className={styles.container}>
        <div className={styles.header}>
          <Link href="/" className={styles.navLink}>
            Back to counter
          </Link>
          <ThemeToggle />
        </div>
        <h1 className={styles.title}>Dice roller</h1>

        <fieldset className={styles.countPicker}>
          <legend className={styles.legend}>Number of dice</legend>
          <div className={styles.countOptions}>
            {DICE_COUNTS.map(count => (
              <label key={count} className={styles.countOption}>
                <input
                  type="radio"
                  name="dice-count"
                  value={count}
                  checked={diceCount === count}
                  onChange={() => setDiceCount(count)}
                  className={styles.countInput}
                />
                <span className={styles.countLabel}>
                  {count} {count === 1 ? 'die' : 'dice'}
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <button type="button" className={styles.rollButton} onClick={roll}>
          Roll
        </button>

        <section
          className={styles.result}
          aria-live="polite"
          aria-atomic="true"
          data-testid="dice-result"
        >
          {latest ? (
            <>
              <ul className={styles.dice} aria-label="Dice values">
                {latest.values.map((value, index) => (
                  <li
                    key={index}
                    className={styles.die}
                    aria-label={`Die ${index + 1}: ${value}`}
                  >
                    <span className={styles.dieFace} aria-hidden="true">
                      {DIE_FACES[value - 1]}
                    </span>
                    <span className={styles.dieValue} aria-hidden="true">
                      {value}
                    </span>
                  </li>
                ))}
              </ul>
              <p className={styles.total}>
                Total: <strong data-testid="dice-total">{latest.total}</strong>
              </p>
            </>
          ) : (
            <p className={styles.empty}>
              No rolls yet. Press Roll to throw the dice!
            </p>
          )}
        </section>

        <section
          className={styles.history}
          aria-labelledby="dice-history-heading"
        >
          <div className={styles.historyHeader}>
            <h2 id="dice-history-heading" className={styles.historyTitle}>
              Last {HISTORY_LIMIT} rolls
            </h2>
            <button
              type="button"
              className={styles.clearButton}
              onClick={clearHistory}
              disabled={history.length === 0}
            >
              Clear history
            </button>
          </div>
          {history.length === 0 ? (
            <p className={styles.historyEmpty}>History is empty.</p>
          ) : (
            <ol className={styles.historyList} aria-label="Roll history">
              {history.map(entry => (
                <li key={entry.id} className={styles.historyItem}>
                  <span className={styles.historyValues}>
                    {entry.values.join(' + ')}
                  </span>
                  <span className={styles.historyTotal}>= {entry.total}</span>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </main>
  );
}
