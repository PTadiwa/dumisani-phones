import { useSite } from '../context/SiteContext.jsx';
import { WhatsApp } from './Icons.jsx';

export default function WhatsAppFab() {
  const { settings } = useSite();
  return (
    <a
      className="wa-fab"
      href={settings.whatsappUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Enquire on WhatsApp"
    >
      <WhatsApp size={22} />
      <span>Enquire on WhatsApp</span>
    </a>
  );
}
