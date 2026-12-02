/**
 * Shown instantly while a dashboard page loads its data, so a click in the
 * sidebar responds right away instead of freezing until the server is done.
 * The sidebar (layout) stays in place; only the content area shows this.
 */
export default function DashboardLoading() {
  const block = (w: string, h: number) => (
    <div className="rounded-lg animate-pulse" style={{ width: w, height: h, background: 'var(--bg-hover)' }} />
  )

  return (
    <div className="p-6 md:p-8 space-y-6" aria-busy="true" aria-live="polite">
      <span className="sr-only">Wird geladen…</span>

      <div className="space-y-2">
        {block('220px', 28)}
        {block('320px', 14)}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[0, 1, 2, 3].map(i => (
          <div
            key={i}
            className="rounded-2xl p-5 space-y-3"
            style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border, var(--border-color))' }}
          >
            {block('50%', 12)}
            {block('70%', 24)}
          </div>
        ))}
      </div>

      <div
        className="rounded-2xl p-5 space-y-4"
        style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border, var(--border-color))' }}
      >
        {[0, 1, 2, 3, 4, 5].map(i => (
          <div key={i} className="flex items-center gap-4">
            <div className="w-9 h-9 rounded-full animate-pulse flex-shrink-0" style={{ background: 'var(--bg-hover)' }} />
            <div className="flex-1 space-y-2">
              {block(`${60 - i * 5}%`, 12)}
              {block(`${35 + i * 4}%`, 10)}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
