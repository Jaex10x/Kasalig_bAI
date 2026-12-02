import { useEffect, useState } from 'react';
import { LogoMark, Wordmark } from '../brand/Brand';

// Scroll distance (px) after which the bar switches to its compact, frosted look.
const SCROLL_THRESHOLD = 24;

export const Navbar = ({ onNavigate }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('');
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      setScrolled(window.scrollY > SCROLL_THRESHOLD);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  const navLinks = [
    { name: 'How It Works', href: '#how-it-works' },
    { name: 'Explore', href: '#features' },
    { name: 'Features', href: '#features' },
  ];

  const handleLinkClick = (name, href, e) => {
    e.preventDefault();
    setActiveTab(name);
    setMobileMenuOpen(false);
    if (onNavigate) {
      onNavigate(name.toLowerCase());
    }
    const targetElement = document.querySelector(href);
    if (targetElement) {
      targetElement.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <header className={`kasalig-navbar-wrap${scrolled ? ' is-scrolled' : ''}`}>
      {/* Floating Pill Capsule Bar */}
      <nav className="kasalig-navbar-capsule">
        {/* Brand / Logo on Left */}
        <a 
          href="#home" 
          className="kasalig-logo-link" 
          onClick={(e) => handleLinkClick('Home', '#home', e)}
        >
          <LogoMark size={34} />
          <Wordmark className="kasalig-brand-name" />
        </a>

        {/* Right-aligned Navigation Cluster */}
        <div className="kasalig-nav-cluster">
          {/* Nav Links */}
          <div className="kasalig-nav-links">
            {navLinks.map((link) => {
              const isActive = activeTab === link.name;
              return (
                <a
                  key={link.name}
                  href={link.href}
                  className={`kasalig-nav-link ${isActive ? 'active-pill' : ''}`}
                  onClick={(e) => handleLinkClick(link.name, link.href, e)}
                >
                  <span>{link.name}</span>
                </a>
              );
            })}
          </div>

          {/* Actions: Login & Sign up */}
          <div className="kasalig-nav-actions">
            <button 
              type="button" 
              className="kasalig-btn-login"
              onClick={() => onNavigate && onNavigate('login')}
            >
              Login
            </button>
            <button 
              type="button" 
              className="kasalig-btn-login"
              onClick={() => onNavigate && onNavigate('register')}
            >
              Sign up
            </button>
          </div>
        </div>

        {/* Mobile Hamburger Button */}
        <button 
          type="button" 
          className="kasalig-mobile-toggle"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          aria-label="Toggle navigation menu"
        >
          <span className={`bar ${mobileMenuOpen ? 'open' : ''}`}></span>
          <span className={`bar ${mobileMenuOpen ? 'open' : ''}`}></span>
          <span className={`bar ${mobileMenuOpen ? 'open' : ''}`}></span>
        </button>
      </nav>

      {/* Mobile Drawer Dropdown */}
      {mobileMenuOpen && (
        <div className="kasalig-mobile-menu-capsule">
          {navLinks.map((link) => (
            <a
              key={link.name}
              href={link.href}
              className={`kasalig-mobile-nav-link ${activeTab === link.name ? 'active' : ''}`}
              onClick={(e) => handleLinkClick(link.name, link.href, e)}
            >
              <span>{link.name}</span>
            </a>
          ))}
          <div className="kasalig-mobile-actions">
            <button 
              type="button" 
              className="kasalig-btn-login"
              onClick={() => { setMobileMenuOpen(false); onNavigate && onNavigate('login'); }}
            >
              Login
            </button>
            <button 
              type="button" 
              className="kasalig-btn-login"
              onClick={() => { setMobileMenuOpen(false); onNavigate && onNavigate('register'); }}
            >
              Sign up
            </button>
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;
