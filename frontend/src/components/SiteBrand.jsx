import { Link } from 'react-router-dom';
import dllLogo from './dll logo.jpg';

export function SiteBrand() {
  return (
    <Link className="brand" to="/" aria-label="DLL Home">
      <img className="brand-logo" src={dllLogo} alt="Dalubhasaan ng Lungsod ng Lucena seal" />
      <span>DLL</span>
    </Link>
  );
}
