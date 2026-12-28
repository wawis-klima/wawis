// WAWIS 15.62 — menu pod inicjałami administratora: tryb ciemny i wylogowanie. Pracownik nadal wylogowuje się jednym dotknięciem.
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { getBadgeColorClass } from '../../utils/jobHelpers.jsx';

export default function AdminUserMenu({ profile, initials, theme, onToggleTheme, onLogout }) {
  const [position, setPosition] = useState(null);
  const buttonRef = useRef(null);
  const listRef = useRef(null);
  const open = Boolean(position);
  const close = () => setPosition(null);
  useEffect(() => {
    if (!open) return undefined;
    const outside = (event) => { if (!listRef.current?.contains(event.target) && !buttonRef.current?.contains(event.target)) close(); };
    const escape = (event) => { if (event.key === 'Escape') close(); };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    window.addEventListener('scroll', close, { passive: true });
    window.addEventListener('resize', close);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape);
      window.removeEventListener('scroll', close);
      window.removeEventListener('resize', close);
    };
  }, [open]);
  // Lista poza paskiem (portal): pasek przycina to, co z niego wystaje, i leży pod kafelkami statusów.
  const toggle = () => {
    const box = buttonRef.current?.getBoundingClientRect();
    setPosition(open || !box ? null : { top: Math.round(box.bottom + 8), right: Math.max(8, Math.round(window.innerWidth - box.right)) });
  };
  return (
    <>
      <button ref={buttonRef} type="button" className={`wawisUserInitialsBadge ${getBadgeColorClass(profile.full_name)}`} title={`Menu: ${profile.full_name}`}
        aria-label={`Menu użytkownika ${profile.full_name}`} aria-haspopup="menu" aria-expanded={open} data-testid="user-menu" onClick={toggle}>
        {initials}
      </button>
      {open ? createPortal((
        <div ref={listRef} className="wawisUserMenuList" style={position} role="menu" aria-label={profile.full_name}>
          <p className="wawisUserMenuName">{profile.full_name}</p>
          <button type="button" role="menuitemcheckbox" aria-checked={theme === 'dark'} className="wawisUserMenuItem" data-testid="theme-toggle" onClick={onToggleTheme}>
            <span>Tryb ciemny</span><span className={`wawisUserMenuSwitch ${theme === 'dark' ? 'on' : ''}`} aria-hidden="true" />
          </button>
          <button type="button" role="menuitem" className="wawisUserMenuItem" data-testid="user-menu-logout" onClick={() => { close(); onLogout?.(); }}>Wyloguj</button>
        </div>
      ), document.body) : null}
    </>
  );
}
