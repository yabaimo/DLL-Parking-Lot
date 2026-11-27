export function LoadingState({ label = 'Loading parking data…' }) { return <div className="inline-state">{label}</div>; }
export function ErrorNotice({ children }) { return children ? <div className="error-notice" role="status">{children}</div> : null; }
