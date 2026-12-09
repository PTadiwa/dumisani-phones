import { Link } from 'react-router-dom';

export default function EmptyState({ icon, title, text, actionLabel, actionTo, onAction, secondary }) {
  return (
    <div className="empty">
      {icon ? <div className="empty-icon">{icon}</div> : null}
      <h3>{title}</h3>
      {text ? <p>{text}</p> : null}
      {actionTo ? (
        <Link className="btn btn-gold" to={actionTo}>
          {actionLabel}
        </Link>
      ) : onAction ? (
        <button type="button" className="btn btn-gold" onClick={onAction}>
          {actionLabel}
        </button>
      ) : null}
      {secondary ? <div style={{ marginTop: 18 }}>{secondary}</div> : null}
    </div>
  );
}
