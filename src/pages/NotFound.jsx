import { Link } from 'react-router-dom';
import { useDocumentTitle } from '../context/SiteContext.jsx';
import EmptyState from '../components/EmptyState.jsx';

export default function NotFound() {
  useDocumentTitle('Page not found');
  return (
    <section className="section">
      <div className="container">
        <EmptyState
          title="We could not find that page"
          text="The link may be out of date. The showroom is still open — browse the phones or send us a message."
          actionLabel="Back to the showroom"
          actionTo="/shop"
          secondary={
            <Link className="btn btn-ghost" to="/">
              Go to the home page
            </Link>
          }
        />
      </div>
    </section>
  );
}
