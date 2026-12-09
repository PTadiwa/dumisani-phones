export default function PhoneArt({ name = 'Smartphone', brandLabel = '', storage = '', variant = 'card' }) {
  const initials = brandLabel ? brandLabel.slice(0, 2).toUpperCase() : 'DM';
  return (
    <div className={`phone-art phone-art-${variant}`} aria-hidden="true">
      <div className="phone-art-device">
        <div className="phone-art-notch" />
        <div className="phone-art-screen">
          <span className="phone-art-initials">{initials}</span>
          <span className="phone-art-name">{name}</span>
          {storage ? <span className="phone-art-storage">{storage}</span> : null}
        </div>
      </div>
    </div>
  );
}
