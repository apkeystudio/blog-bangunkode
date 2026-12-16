import { useEffect, useState } from 'react';
import type { MenuItem } from '../../lib/menu';

type Props = {
  items: MenuItem[];
};

export default function SiteNav({ items }: Props) {
  const [openUuid, setOpenUuid] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpenUuid(null);
        setMobileOpen(false);
      }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

  if (items.length === 0) return null;

  return (
    <nav className="site-nav" aria-label="Navigasi utama">
      <button
        type="button"
        className="site-nav-toggle"
        aria-expanded={mobileOpen}
        onClick={() => setMobileOpen((value) => !value)}
      >
        Menu {mobileOpen ? '×' : '☰'}
      </button>

      <ul className={`site-nav-list${mobileOpen ? ' is-open' : ''}`}>
        {items.map((item) => {
          const hasChildren = item.children.length > 0;
          const isOpen = openUuid === item.uuid;
          return (
            <li
              key={item.uuid}
              className={`site-nav-item${isOpen ? ' is-open' : ''}`}
              onMouseEnter={() => hasChildren && setOpenUuid(item.uuid)}
              onMouseLeave={() => hasChildren && setOpenUuid((current) => (current === item.uuid ? null : current))}
            >
              {hasChildren ? (
                <>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-haspopup="true"
                    onClick={() => setOpenUuid(isOpen ? null : item.uuid)}
                  >
                    {item.label} <span className="caret" aria-hidden="true">⌄</span>
                  </button>
                  {isOpen && (
                    <div className={`site-nav-panel${item.isMega ? ' is-mega' : ''}`}>
                      {item.isMega ? (
                        <div className="mega-grid">
                          {item.children.map((child) => (
                            <a key={child.uuid} href={child.href} onClick={() => setOpenUuid(null)}>
                              <span className="mega-label">{child.label}</span>
                              {child.description && <span className="mega-desc">{child.description}</span>}
                            </a>
                          ))}
                        </div>
                      ) : (
                        <ul className="dropdown-list">
                          {item.children.map((child) => (
                            <li key={child.uuid}>
                              <a href={child.href} onClick={() => setOpenUuid(null)}>{child.label}</a>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </>
              ) : (
                <a href={item.href} onClick={() => setMobileOpen(false)}>{item.label}</a>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
