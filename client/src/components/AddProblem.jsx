import { useEffect, useMemo, useRef, useState } from 'react';
import { searchProblems } from '../api.js';
import { useI18n } from '../i18n.js';
import PaidWarningModal from './PaidWarningModal.jsx';

export default function AddProblem({ existing, onAdd }) {
  const { t } = useI18n();
  const [text, setText] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [searchError, setSearchError] = useState('');
  const [paidPending, setPaidPending] = useState(null);
  const boxRef = useRef(null);
  const added = useMemo(() => new Set(existing.map(p => p.lc_number).filter(n => n != null)), [existing]);
  const q = text.trim();

  useEffect(() => {
    if (q.length < 2) {
      setResults([]);
      setLoading(false);
      return;
    }
    const ctrl = new AbortController();
    setLoading(true);
    setSearchError('');
    const timer = setTimeout(async () => {
      try {
        setResults(await searchProblems(q, ctrl.signal));
        setActive(0);
      } catch (err) {
        if (err.name !== 'AbortError') {
          setResults([]);
          setSearchError(err.message);
        }
      } finally {
        if (!ctrl.signal.aborted) setLoading(false);
      }
    }, 400);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [q]);

  useEffect(() => {
    function onDown(e) {
      if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  const showManual = q.length >= 2 && !loading;
  const options = showManual ? [...results, { manual: true, title: q }] : results;

  async function choose(option) {
    if (!option) return;
    if (!option.manual && option.isPaid) {
      setPaidPending(option);
      return;
    }
    await add(option);
  }

  async function confirmPaid() {
    const option = paidPending;
    setPaidPending(null);
    if (option) await add(option);
  }

  async function add(option) {
    const payload = option.manual ? { title: option.title } : { title: option.title, lc_number: option.number, difficulty: option.difficulty, url: option.url };
    const ok = await onAdd(payload);
    if (ok) {
      setText('');
      setResults([]);
      setOpen(false);
    }
  }

  function handleKeyDown(e) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setOpen(true);
      setActive(i => Math.min(i + 1, options.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive(i => Math.max(i - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (!loading) choose(options[active]);
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  }

  return (
    <div className="add-problem" ref={boxRef}>
      <input
        type="search"
        className="add-input"
        placeholder={t('add.placeholder')}
        value={text}
        onChange={e => {
          setText(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={handleKeyDown}
        aria-label={t('add.aria')}
        aria-expanded={open && q.length >= 2}
        aria-controls="add-suggestions"
        autoComplete="off"
      />
      {open && q.length >= 2 && (
        <ul className="suggestions" id="add-suggestions" role="listbox">
          {loading && <li className="suggestion muted">{t('add.searching')}</li>}
          {!loading && searchError && <li className="suggestion hint-error">{searchError}</li>}
          {!loading &&
            options.map((o, i) => {
              const isAdded = !o.manual && added.has(o.number);
              return (
                <li
                  key={o.manual ? 'manual' : o.number}
                  role="option"
                  aria-selected={i === active}
                  className={`suggestion${i === active ? ' active' : ''}${isAdded ? ' is-added' : ''}${o.manual ? ' suggestion-manual' : ''}`}
                  onMouseEnter={() => setActive(i)}
                  onMouseDown={e => e.preventDefault()}
                  onClick={() => choose(o)}
                >
                  {o.manual ? (
                    <span>
                      {t('add.manual')} <strong>{o.title}</strong>
                    </span>
                  ) : (
                    <>
                      <span className="card-num">#{o.number}</span>
                      {o.isPaid && (
                        <span className="premium-lock" title={t('add.premium')} aria-label={t('add.premium')}>
                          🔒
                        </span>
                      )}
                      <span className="suggestion-title">{o.title}</span>
                      {isAdded && <span className="muted small">{t('add.added')}</span>}
                      {o.difficulty && <span className={`diff diff-${o.difficulty.toLowerCase()}`}>{o.difficulty}</span>}
                    </>
                  )}
                </li>
              );
            })}
        </ul>
      )}
      {paidPending && (
        <PaidWarningModal
          problem={paidPending}
          body={t('paid.body')}
          confirmLabel={t('paid.confirm')}
          onConfirm={confirmPaid}
          onCancel={() => setPaidPending(null)}
        />
      )}
    </div>
  );
}
