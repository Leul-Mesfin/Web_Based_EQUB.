/**
 * Routes of the single-page application. Each portal lives under its own prefix
 * (/admin, /officer, /auditor, /member); every page lists the roles allowed to open it,
 * and the server enforces the same rules on every API call (RBAC).
 */
import { Navigate, Route, Routes } from 'react-router-dom';
import { FeedbackHost } from './components/feedback.jsx';
import { PortalLayout, RequireRole } from './components/Shell.jsx';

import Login from './pages/public/Login.jsx';
import { ForgotPassword, ResetPassword } from './pages/public/PasswordReset.jsx';
import Join from './pages/public/Join.jsx';
import Checkout from './pages/public/Checkout.jsx';

import Dashboard from './pages/staff/Dashboard.jsx';
import Users from './pages/staff/Users.jsx';
import Groups from './pages/staff/Groups.jsx';
import GroupDetail from './pages/staff/GroupDetail.jsx';
import Members from './pages/staff/Members.jsx';
import MemberDetail from './pages/staff/MemberDetail.jsx';
import Register from './pages/staff/Register.jsx';
import Registrations from './pages/staff/Registrations.jsx';
import RecordContribution from './pages/staff/RecordContribution.jsx';
import Contributions from './pages/staff/Contributions.jsx';
import Payments from './pages/staff/Payments.jsx';
import Votes from './pages/staff/Votes.jsx';
import Blacklist from './pages/staff/Blacklist.jsx';
import Reports from './pages/staff/Reports.jsx';
import Audit from './pages/staff/Audit.jsx';
import Settings from './pages/staff/Settings.jsx';

import Lottery from './pages/shared/Lottery.jsx';
import Payouts from './pages/shared/Payouts.jsx';
import Guarantor from './pages/shared/Guarantor.jsx';
import ChangePassword from './pages/shared/ChangePassword.jsx';

import MemberDashboard from './pages/member/MemberDashboard.jsx';
import MemberPay from './pages/member/MemberPay.jsx';
import PaymentStatus from './pages/member/PaymentStatus.jsx';
import MemberHistory from './pages/member/MemberHistory.jsx';
import MemberVotes from './pages/member/MemberVotes.jsx';
import MyContract from './pages/member/MyContract.jsx';

const ADMIN = 'ADMIN';
const OFFICER = 'RECORD_OFFICER';
const AUDITOR = 'AUDITOR';
const MEMBER = 'MEMBER';
const STAFF = [ADMIN, OFFICER, AUDITOR];
const ALL = [...STAFF, MEMBER];

// [path, component, roles allowed]
const PAGES = [
  // Admin (Equb Manager)
  ['/admin/dashboard', Dashboard, STAFF],
  ['/admin/users', Users, [ADMIN]],
  ['/admin/groups', Groups, STAFF],
  ['/admin/groups/:id', GroupDetail, STAFF],
  ['/admin/members', Members, STAFF],
  ['/admin/members/:id', MemberDetail, STAFF],
  ['/admin/register', Register, [OFFICER, ADMIN]],
  ['/admin/registrations', Registrations, [ADMIN, OFFICER]],
  ['/admin/contributions', Contributions, [ADMIN, AUDITOR]],
  ['/admin/lottery', Lottery, ALL],
  ['/admin/votes', Votes, [ADMIN, AUDITOR]],
  ['/admin/payouts', Payouts, ALL],
  ['/admin/blacklist', Blacklist, STAFF],
  ['/admin/reports', Reports, STAFF],
  ['/admin/audit', Audit, [ADMIN, AUDITOR]],
  ['/admin/settings', Settings, [ADMIN]],
  ['/admin/guarantor', Guarantor, [MEMBER, OFFICER, ADMIN]],
  ['/admin/change-password', ChangePassword, ALL],

  // Record Officer
  ['/officer/dashboard', Dashboard, STAFF],
  ['/officer/register', Register, [OFFICER, ADMIN]],
  ['/officer/registrations', Registrations, [ADMIN, OFFICER]],
  ['/officer/record-contribution', RecordContribution, [OFFICER, ADMIN]],
  ['/officer/members', Members, STAFF],
  ['/officer/members/:id', MemberDetail, STAFF],
  ['/officer/groups', Groups, STAFF],
  ['/officer/groups/:id', GroupDetail, STAFF],
  ['/officer/payments', Payments, [OFFICER, ADMIN, AUDITOR]],
  ['/officer/payouts', Payouts, ALL],
  ['/officer/lottery', Lottery, ALL],
  ['/officer/reports', Reports, STAFF],
  ['/officer/guarantor', Guarantor, [MEMBER, OFFICER, ADMIN]],
  ['/officer/change-password', ChangePassword, ALL],

  // Auditor (read-only)
  ['/auditor/dashboard', Dashboard, STAFF],
  ['/auditor/contributions', Contributions, [ADMIN, AUDITOR]],
  ['/auditor/chapa', Payments, [OFFICER, ADMIN, AUDITOR]],
  ['/auditor/payouts', Payouts, ALL],
  ['/auditor/lottery', Lottery, ALL],
  ['/auditor/votes', Votes, [ADMIN, AUDITOR]],
  ['/auditor/members', Members, STAFF],
  ['/auditor/members/:id', MemberDetail, STAFF],
  ['/auditor/groups', Groups, STAFF],
  ['/auditor/groups/:id', GroupDetail, STAFF],
  ['/auditor/blacklist', Blacklist, STAFF],
  ['/auditor/audit', Audit, [ADMIN, AUDITOR]],
  ['/auditor/reports', Reports, STAFF],
  ['/auditor/change-password', ChangePassword, ALL],

  // Member Portal
  ['/member/dashboard', MemberDashboard, [MEMBER]],
  ['/member/pay', MemberPay, [MEMBER]],
  ['/member/payment-status', PaymentStatus, [MEMBER]],
  ['/member/history', MemberHistory, [MEMBER]],
  ['/member/lottery', Lottery, ALL],
  ['/member/votes', MemberVotes, [MEMBER]],
  ['/member/payouts', Payouts, ALL],
  ['/member/guarantor', Guarantor, [MEMBER, OFFICER, ADMIN]],
  ['/member/contract', MyContract, [MEMBER]],
  ['/member/change-password', ChangePassword, ALL],
];

export default function App() {
  return (
    <>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<Login />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/join" element={<Join />} />
        <Route path="/chapa-sandbox/checkout" element={<Checkout />} />
        <Route element={<PortalLayout />}>
          {PAGES.map(([path, Page, roles]) => (
            // key: the same component on two paths (e.g. /admin/payouts, /member/payouts) starts fresh.
            <Route key={path} path={path} element={<RequireRole roles={roles}><Page key={path} /></RequireRole>} />
          ))}
        </Route>
        <Route path="*" element={<NotFound />} />
      </Routes>
      <FeedbackHost />
    </>
  );
}

function NotFound() {
  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-logo">E</div>
        <h1>Page not found</h1>
        <p className="sub">The page you opened does not exist.</p>
        <div className="auth-foot"><a href="/login">Go to sign in</a></div>
      </div>
    </div>
  );
}
