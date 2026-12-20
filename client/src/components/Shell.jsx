/**
 * Portal shell: role-specific sidebar navigation, top bar, notifications and session
 * handling for the four portals (Admin, Record Officer, Member, Auditor).
 */
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Link, Navigate, Outlet, useLocation } from 'react-router-dom';
import { api, homeFor, logout, session, trackActivity } from '../lib/api.js';
import { fmt } from '../lib/format.js';
import { Icon, I } from './icons.jsx';
import { Loading, ThemeToggle } from './ui.jsx';

// [key, label, path, icon, extra paths that also highlight this item]
const NAV = {
  ADMIN: {
    title: 'Ekub Admin',
    items: [
      ['dashboard', 'Dashboard', '/admin/dashboard', I.dashboard],
      ['section', 'Operations'],
      ['users', 'Manage Users', '/admin/users', I.users],
      ['groups', 'Ekub Groups', '/admin/groups', I.groups],
      ['members', 'Members', '/admin/members', I.member, ['/admin/register', '/admin/guarantor']],
      ['registrations', 'Self-Registration', '/admin/registrations', I.qr],
      ['contributions', 'Contributions', '/admin/contributions', I.money, ['/admin/record-contribution']],
      ['lottery', 'Lottery Draws', '/admin/lottery', I.lottery],
      ['votes', 'Group Votes', '/admin/votes', I.vote],
      ['payouts', 'Payout Queue', '/admin/payouts', I.payout],
      ['blacklist', 'Blacklist', '/admin/blacklist', I.ban],
      ['section', 'Oversight'],
      ['reports', 'Reports', '/admin/reports', I.report],
      ['audit', 'Audit Log', '/admin/audit', I.log],
      ['settings', 'Settings', '/admin/settings', I.settings],
      ['password', 'Change Password', '/admin/change-password', I.key],
    ],
  },
  RECORD_OFFICER: {
    title: 'Officer Panel',
    items: [
      ['dashboard', 'Dashboard', '/officer/dashboard', I.dashboard],
      ['section', 'Daily work'],
      ['register', 'Register Member', '/officer/register', I.register],
      ['registrations', 'Self-Registration', '/officer/registrations', I.qr],
      ['record', 'Record Contribution', '/officer/record-contribution', I.money],
      ['members', 'Member List', '/officer/members', I.member, ['/officer/guarantor']],
      ['groups', 'Ekub Groups', '/officer/groups', I.groups],
      ['payments', 'Chapa Payments', '/officer/payments', I.card],
      ['payouts', 'Cash Payouts', '/officer/payouts', I.payout],
      ['lottery', 'Lottery Draw', '/officer/lottery', I.lottery],
      ['reports', 'Reports', '/officer/reports', I.report],
      ['password', 'Change Password', '/officer/change-password', I.key],
    ],
  },
  AUDITOR: {
    title: 'Audit Portal',
    items: [
      ['dashboard', 'Dashboard', '/auditor/dashboard', I.dashboard],
      ['section', 'Financial records'],
      ['contributions', 'Contributions', '/auditor/contributions', I.money],
      ['chapa', 'Chapa Transactions', '/auditor/chapa', I.card],
      ['payouts', 'Payouts', '/auditor/payouts', I.payout],
      ['lottery', 'Lottery Verification', '/auditor/lottery', I.shield],
      ['votes', 'Group Votes', '/auditor/votes', I.vote],
      ['section', 'Registry'],
      ['members', 'Members', '/auditor/members', I.member],
      ['groups', 'Ekub Groups', '/auditor/groups', I.groups],
      ['blacklist', 'Blacklist', '/auditor/blacklist', I.ban],
      ['section', 'Governance'],
      ['audit', 'Audit Log', '/auditor/audit', I.log],
      ['reports', 'Reports', '/auditor/reports', I.report],
      ['password', 'Change Password', '/auditor/change-password', I.key],
    ],
  },
  MEMBER: {
    title: 'My Ekub',
    items: [
      ['dashboard', 'Dashboard', '/member/dashboard', I.dashboard],
      ['pay', 'Pay Contribution', '/member/pay', I.card, ['/member/payment-status']],
      ['history', 'My History', '/member/history', I.history],
      ['lottery', 'Lottery Results', '/member/lottery', I.lottery],
      ['votes', 'Group Votes', '/member/votes', I.vote],
      ['payouts', 'My Payouts', '/member/payouts', I.payout],
      ['guarantor', 'Guarantor', '/member/guarantor', I.link],
      ['contract', 'My Contract', '/member/contract', I.contract],
      ['password', 'Change Password', '/member/change-password', I.key],
    ],
  },
};

export const ROLE_LABEL = { ADMIN: 'Admin (Equb Manager)', RECORD_OFFICER: 'Record Officer', AUDITOR: 'Auditor', MEMBER: 'Member' };

const UserContext = createContext(null);

/** The signed-in user ({ id, username, fullName, role, memberId, ... }) inside the portals. */
export function useUser() {
  return useContext(UserContext);
}

/** Route guard: only the listed roles may open the page; others go to their own dashboard. */
export function RequireRole({ roles, children }) {
  const user = useUser();
  if (roles && !roles.includes(user.role)) return <Navigate to={homeFor(user.role)} replace />;
  return children;
}

function Notifications({ onRead }) {
  const [items, setItems] = useState(null);
  const [error, setError] = useState(null);
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const list = await api('/auth/notifications');
        if (!alive) return;
        setItems(list);
        if (list.some((n) => !n.read_at)) { await api('/auth/notifications/read', { method: 'POST' }); onRead(); }
      } catch (e) { if (alive) setError(e.message); }
    })();
    return () => { alive = false; };
  }, [onRead]);
  return (
    <div className="panel" role="dialog" aria-label="Notifications">
      <div className="card-head"><h3>Notifications</h3></div>
      <div className="panel-list">
        {error ? <div className="empty">{error}</div>
          : !items ? <Loading />
            : !items.length ? <div className="empty">No notifications yet.</div>
              : items.map((n) => (
                <div key={n.notification_id || `${n.created_at}-${n.title}`} className={`notif${n.read_at ? '' : ' unread'}`}>
                  <strong>{n.title}</strong><p>{n.body}</p><time>{fmt.datetime(n.created_at)}</time>
                </div>
              ))}
      </div>
    </div>
  );
}

function isActive(item, pathname) {
  const [, , href, , also = []] = item;
  return pathname === href || pathname.startsWith(`${href}/`) || also.includes(pathname);
}

/** Layout route for all signed-in pages: checks the session, loads the user and renders the frame. */
export function PortalLayout() {
  const { pathname } = useLocation();
  const [user, setUser] = useState(null);
  const [panel, setPanel] = useState(false);
  const [unread, setUnread] = useState(false);
  const hasToken = Boolean(session.token);
  const markRead = useCallback(() => setUnread(false), []);

  useEffect(() => {
    if (!hasToken) return undefined;
    const stop = trackActivity();
    api('/auth/me').then((u) => { setUser(u); setUnread(u.unreadNotifications > 0); }).catch(() => { /* api() redirects on 401 */ });
    return stop;
  }, [hasToken]);

  // Close the mobile menu and the notification panel on navigation.
  useEffect(() => { document.body.classList.remove('nav-open'); setPanel(false); window.scrollTo(0, 0); }, [pathname]);

  if (!hasToken) return <Navigate to="/login" replace />;
  if (!user) return <Loading />;

  const nav = NAV[user.role];
  return (
    <UserContext.Provider value={user}>
      <div className="layout">
        <aside className="sidebar">
          <div className="brand">
            <div className="brand-mark">E</div>
            <div className="brand-text"><strong>{nav.title}</strong><span>Addis Digital Ekub</span></div>
          </div>
          <nav className="nav" aria-label="Main navigation">
            {nav.items.map((item, i) => {
              if (item[0] === 'section') return <div key={`s${i}`} className="nav-section">{item[1]}</div>;
              const active = isActive(item, pathname);
              return (
                <Link key={item[0]} to={item[2]} className={active ? 'active' : ''} aria-current={active ? 'page' : undefined}>
                  <Icon paths={item[3]} /><span>{item[1]}</span>
                </Link>
              );
            })}
            <a href="#" onClick={(e) => { e.preventDefault(); logout(); }}><Icon paths={I.logout} /><span>Logout</span></a>
          </nav>
          <div className="sidebar-foot">Logged in as <strong>{user.username}</strong></div>
        </aside>
        <div className="backdrop-mobile" onClick={() => document.body.classList.remove('nav-open')} />
        <div className="main">
          <header className="topbar">
            <button className="icon-btn menu-btn" aria-label="Open menu" type="button" onClick={() => document.body.classList.toggle('nav-open')}><Icon paths={I.menu} /></button>
            <div className="crumb">{ROLE_LABEL[user.role]}</div>
            <div className="spacer" />
            <ThemeToggle />
            <button className="icon-btn" aria-label="Notifications" type="button" onClick={() => setPanel(!panel)}>
              <Icon paths={I.bell} />{unread ? <span className="dot" /> : null}
            </button>
            <div className="user-chip">
              <div className="avatar">{fmt.initials(user.fullName || user.username)}</div>
              <div className="who"><strong>{user.fullName || user.username}</strong><span>{ROLE_LABEL[user.role]}</span></div>
            </div>
            {panel ? <Notifications onRead={markRead} /> : null}
          </header>
          <main className="content" id="main"><Outlet /></main>
        </div>
      </div>
    </UserContext.Provider>
  );
}
