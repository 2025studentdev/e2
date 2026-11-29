import { useEffect, useState } from 'react';
import styles from './_calculator.module.css';

type Operator = '+' | '-' | '×' | '÷';

const MAX_DIGITS = 9;

function compute(a: number, b: number, op: Operator): number {
    switch (op) {
        case '+':
            return a + b;
        case '-':
            return a - b;
        case '×':
            return a * b;
        case '÷':
            return b === 0 ? NaN : a / b;
    }
}

function formatNumber(value: number): string {
    if (!Number.isFinite(value)) return 'Error';
    const rounded = Math.round(value * 1e10) / 1e10;
    if (Object.is(rounded, -0)) return '0';
    const abs = Math.abs(rounded);
    if (abs !== 0 && (abs >= 1e10 || abs < 1e-9)) {
        return rounded.toExponential(4).replace('e+', 'e');
    }
    let text = String(rounded);
    if (text.replace('-', '').replace('.', '').length > 11) {
        text = rounded.toFixed(8).replace(/0+$/, '').replace(/\.$/, '');
    }
    return text;
}

export default function Calculator() {
    const [display, setDisplay] = useState('0');
    const [stored, setStored] = useState<number | null>(null);
    const [operator, setOperator] = useState<Operator | null>(null);
    const [overwrite, setOverwrite] = useState(true);

    const clearLabel = display !== '0' && !overwrite ? 'C' : 'AC';

    function resetAll() {
        setDisplay('0');
        setStored(null);
        setOperator(null);
        setOverwrite(true);
    }

    function inputDigit(digit: string) {
        if (display === 'Error') {
            resetAll();
            setDisplay(digit);
            setOverwrite(false);
            return;
        }
        if (overwrite) {
            setDisplay(digit);
            setOverwrite(false);
            return;
        }
        if (display.replace('-', '').replace('.', '').length >= MAX_DIGITS) return;
        if (display === '0') setDisplay(digit);
        else if (display === '-0') setDisplay('-' + digit);
        else setDisplay(display + digit);
    }

    function inputDot() {
        if (display === 'Error') {
            resetAll();
            setDisplay('0.');
            setOverwrite(false);
            return;
        }
        if (overwrite) {
            setDisplay('0.');
            setOverwrite(false);
            return;
        }
        if (!display.includes('.')) setDisplay(display + '.');
    }

    function toggleSign() {
        if (display === 'Error' || display === '0') return;
        setDisplay(display.startsWith('-') ? display.slice(1) : '-' + display);
    }

    function inputPercent() {
        if (display === 'Error') return;
        setDisplay(formatNumber(parseFloat(display) / 100));
        setOverwrite(true);
    }

    function inputOperator(next: Operator) {
        if (display === 'Error') return;
        const current = parseFloat(display);

        if (stored === null) {
            setStored(current);
        } else if (!overwrite && operator !== null) {
            const result = compute(stored, current, operator);
            if (!Number.isFinite(result)) {
                setDisplay('Error');
                setStored(null);
                setOperator(null);
                setOverwrite(true);
                return;
            }
            setStored(result);
            setDisplay(formatNumber(result));
        }

        setOperator(next);
        setOverwrite(true);
    }

    function handleEquals() {
        if (operator === null || stored === null || display === 'Error') return;
        const result = compute(stored, parseFloat(display), operator);
        setDisplay(Number.isFinite(result) ? formatNumber(result) : 'Error');
        setStored(null);
        setOperator(null);
        setOverwrite(true);
    }

    function handleClear() {
        if (display !== '0' && !overwrite) {
            setDisplay('0');
            setOverwrite(true);
            return;
        }
        resetAll();
    }

    useEffect(() => {
        function onKeyDown(event: KeyboardEvent) {
            if (event.metaKey || event.ctrlKey || event.altKey) return;
            const { key } = event;

            if (/^[0-9]$/.test(key)) {
                event.preventDefault();
                inputDigit(key);
                return;
            }

            switch (key) {
                case '.':
                    event.preventDefault();
                    inputDot();
                    break;
                case '+':
                    event.preventDefault();
                    inputOperator('+');
                    break;
                case '-':
                    event.preventDefault();
                    inputOperator('-');
                    break;
                case '*':
                case 'x':
                case 'X':
                    event.preventDefault();
                    inputOperator('×');
                    break;
                case '/':
                    event.preventDefault();
                    inputOperator('÷');
                    break;
                case 'Enter':
                case '=':
                    event.preventDefault();
                    handleEquals();
                    break;
                case 'Escape':
                case 'c':
                case 'C':
                    event.preventDefault();
                    handleClear();
                    break;
                case '%':
                    event.preventDefault();
                    inputPercent();
                    break;
                default:
                    break;
            }
        }

        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    });

    const fontScale =
        display.length > 9 ? 2.4 : display.length > 7 ? 3.1 : display.length > 5 ? 3.7 : 4.3;

    const isActive = (op: Operator) => operator === op && overwrite;

    return (
        <div className={styles.page}>
            <div className={styles.calculator}>
                <div className={styles.display} role="status" aria-live="polite">
          <span className={styles.displayValue} style={{ fontSize: `${fontScale}rem` }}>
            {display}
          </span>
                </div>

                <div className={styles.pad}>
                    <button type="button" className={`${styles.key} ${styles.keyLight}`} onClick={handleClear}>
                        {clearLabel}
                    </button>
                    <button
                        type="button"
                        className={`${styles.key} ${styles.keyLight}`}
                        onClick={toggleSign}
                        aria-label="正负切换"
                    >
                        +/−
                    </button>
                    <button
                        type="button"
                        className={`${styles.key} ${styles.keyLight}`}
                        onClick={inputPercent}
                        aria-label="百分比"
                    >
                        %
                    </button>
                    <button
                        type="button"
                        className={`${styles.key} ${styles.keyOrange} ${isActive('÷') ? styles.keyActive : ''}`}
                        onClick={() => inputOperator('÷')}
                        aria-label="除"
                    >
                        ÷
                    </button>

                    <button type="button" className={styles.key} onClick={() => inputDigit('7')}>
                        7
                    </button>
                    <button type="button" className={styles.key} onClick={() => inputDigit('8')}>
                        8
                    </button>
                    <button type="button" className={styles.key} onClick={() => inputDigit('9')}>
                        9
                    </button>
                    <button
                        type="button"
                        className={`${styles.key} ${styles.keyOrange} ${isActive('×') ? styles.keyActive : ''}`}
                        onClick={() => inputOperator('×')}
                        aria-label="乘"
                    >
                        ×
                    </button>

                    <button type="button" className={styles.key} onClick={() => inputDigit('4')}>
                        4
                    </button>
                    <button type="button" className={styles.key} onClick={() => inputDigit('5')}>
                        5
                    </button>
                    <button type="button" className={styles.key} onClick={() => inputDigit('6')}>
                        6
                    </button>
                    <button
                        type="button"
                        className={`${styles.key} ${styles.keyOrange} ${isActive('-') ? styles.keyActive : ''}`}
                        onClick={() => inputOperator('-')}
                        aria-label="减"
                    >
                        −
                    </button>

                    <button type="button" className={styles.key} onClick={() => inputDigit('1')}>
                        1
                    </button>
                    <button type="button" className={styles.key} onClick={() => inputDigit('2')}>
                        2
                    </button>
                    <button type="button" className={styles.key} onClick={() => inputDigit('3')}>
                        3
                    </button>
                    <button
                        type="button"
                        className={`${styles.key} ${styles.keyOrange} ${isActive('+') ? styles.keyActive : ''}`}
                        onClick={() => inputOperator('+')}
                        aria-label="加"
                    >
                        +
                    </button>

                    <button
                        type="button"
                        className={`${styles.key} ${styles.keyZero}`}
                        onClick={() => inputDigit('0')}
                    >
                        0
                    </button>
                    <button type="button" className={styles.key} onClick={inputDot} aria-label="小数点">
                        .
                    </button>
                    <button
                        type="button"
                        className={`${styles.key} ${styles.keyOrange}`}
                        onClick={handleEquals}
                        aria-label="等于"
                    >
                        =
                    </button>
                </div>
            </div>
        </div>
    );
}