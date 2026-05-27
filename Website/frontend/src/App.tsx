import React, { useEffect, useMemo, useRef, useState } from 'react';

type HistoryEntry = {
  url: string;
  title?: string;
};

function normalizeUrl(input: string) {
  const trimmed = input.trim();
  if (!trimmed) return '';

  // If user types like "example.com" -> add https://
  if (!/^https?:\/\//i.test(trimmed)) return `https://${trimmed}`;
  return trimmed;
}

function getHost(url: string) {
  try {
    const u = new URL(url);
    return u.host;
  } catch {
    return url;
  }
}

export default function App() {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  const [history, setHistory] = useState<HistoryEntry[]>([{ url: 'https://example.com' }]);
  const [index, setIndex] = useState(0);
  const current = history[index];

  const [addressBar, setAddressBar] = useState(current.url);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setAddressBar(current.url);
  }, [current.url]);

  const canGoBack = index > 0;
  const canGoForward = index < history.length - 1;

  const loadUrl = (raw: string, opts?: { pushToHistory?: boolean }) => {
    const push = opts?.pushToHistory ?? true;
    const normalized = normalizeUrl(raw);
    if (!normalized) return;

    setError(null);
    setLoading(true);

    // Update history
    setHistory((prev) => {
      const base = prev.slice(0, index + 1);
      if (!push) {
        // When not pushing, replace current
        const replaced = [...base];
        replaced[index] = { url: normalized };
        return replaced;
      }
      return [...base, { url: normalized }];
    });

    if (push) setIndex((i) => i + 1);

    // Set iframe src
    // Use rAF to ensure loading state updates before navigation
    requestAnimationFrame(() => {
      if (iframeRef.current) iframeRef.current.src = normalized;
    });
  };

  const goBack = () => {
    if (!canGoBack) return;
    setError(null);
    setLoading(true);
    const nextIndex = index - 1;
    setIndex(nextIndex);
    requestAnimationFrame(() => {
      if (iframeRef.current) iframeRef.current.src = history[nextIndex].url;
    });
  };

  const goForward = () => {
    if (!canGoForward) return;
    setError(null);
    setLoading(true);
    const nextIndex = index + 1;
    setIndex(nextIndex);
    requestAnimationFrame(() => {
      if (iframeRef.current) iframeRef.current.src = history[nextIndex].url;
    });
  };

  // Improve UX: when iframe finishes loading, stop spinner.
  const onIframeLoad = () => {
    setLoading(false);
  };

  // Note: cross-origin errors are not directly observable in iframe load.
  // We'll provide a basic guard for obviously invalid URLs.
  const isAddressValid = useMemo(() => {
    try {
      // eslint-disable-next-line no-new
      new URL(normalizeUrl(addressBar));
      return true;
    } catch {
      return false;
    }
  }, [addressBar]);

  const submitAddress = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAddressValid) {
      setError('Invalid URL');
      return;
    }
    loadUrl(addressBar, { pushToHistory: true });
  };

  const refresh = () => {
    if (!current?.url) return;
    setError(null);
    setLoading(true);
    // Force reload by re-setting src
    const src = current.url;
    requestAnimationFrame(() => {
      if (iframeRef.current) iframeRef.current.src = 'about:blank';
    });
    requestAnimationFrame(() => {
      if (iframeRef.current) iframeRef.current.src = src;
    });
  };

  return (
    <div className="browser">
      <header className="browser__titlebar">
        <div className="window-controls" aria-hidden>
          <span className="dot dot--red" />
          <span className="dot dot--yellow" />
          <span className="dot dot--green" />
        </div>
        <div className="browser__meta">
          <div className="brand">
            <span className="brand__icon" />
            <span className="brand__name">ProBrowser</span>
          </div>
        </div>
      </header>

      <nav className="browser__toolbar">
        <div className="toolbar__group">
          <button className="icon-btn" onClick={goBack} disabled={!canGoBack} aria-label="Back">
            ◀
          </button>
          <button className="icon-btn" onClick={goForward} disabled={!canGoForward} aria-label="Forward">
            ▶
          </button>
          <button className="icon-btn" onClick={refresh} aria-label="Refresh">
            ⟳
          </button>
        </div>

        <form className="address" onSubmit={submitAddress}>
          <span className="address__lock" aria-hidden>
            🔒
          </span>
          <input
            className={`address__input ${error ? 'address__input--error' : ''}`}
            value={addressBar}
            onChange={(e) => setAddressBar(e.target.value)}
            spellCheck={false}
            inputMode="url"
            aria-label="Address bar"
          />
          <button className="address__go" type="submit" disabled={!addressBar.trim()} aria-label="Go">
            Go
          </button>
        </form>

        <div className="toolbar__group toolbar__status">
          <div className="status-pill">
            {loading ? (
              <span className="spinner" aria-label="Loading" />
            ) : (
              <span className="status-pill__text">{getHost(current.url)}</span>
            )}
          </div>
        </div>
      </nav>

      <main className="browser__content">
        {error ? (
          <div className="error-banner">{error}</div>
        ) : null}
        <div className="frame">
          <iframe
            ref={iframeRef}
            title="Web content"
            src={current.url}
            onLoad={onIframeLoad}
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-downloads"
          />
        </div>
      </main>
    </div>
  );
}

