import { NavLink, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard, Users, FilePlus, Search, Clock, CreditCard,
  BarChart3, ScrollText, Settings, LogOut, Shield
} from 'lucide-react'
import { useAuthStore } from '../../store'

// `roles` limits an item to specific backend roles; omitted = visible to all.
const NAV_GROUPS = [
  {
    title: 'Overview',
    items: [{ to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' }],
  },
  {
    title: 'Registry',
    items: [
      { to: '/citizens', icon: Users, label: 'Citizens' },
      { to: '/issue-new', icon: FilePlus, label: 'Register Citizen', roles: ['SuperAdmin', 'RegistrationOfficer'] },
      { to: '/search', icon: Search, label: 'Search ID' },
    ],
  },
  {
    title: 'Workflow',
    items: [
      { to: '/pending', icon: Clock, label: 'Pending Approval', roles: ['SuperAdmin', 'VerificationOfficer'] },
      { to: '/expired', icon: CreditCard, label: 'Expired Cards' },
    ],
  },
  {
    title: 'Insights',
    items: [
      { to: '/reports', icon: BarChart3, label: 'Reports' },
      { to: '/audit', icon: ScrollText, label: 'Audit Logs', roles: ['SuperAdmin'] },
    ],
  },
  {
    title: 'System',
    items: [{ to: '/settings', icon: Settings, label: 'Settings' }],
  },
]

const ROLE_LABELS: Record<string, string> = {
  SuperAdmin: 'Super Admin',
  RegistrationOfficer: 'Registration Officer',
  VerificationOfficer: 'Verification Officer',
}

// TripNest workspace sidebar item styles (see WorkspaceSidebar in the main app).
const baseItem =
  'flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] no-underline transition-all'
const inactiveItem = 'font-medium text-gray-500 hover:bg-black/5 hover:text-ink'
const activeItem =
  'bg-white font-semibold text-ink shadow-[0_1px_4px_rgba(0,0,0,0.08)] ring-1 ring-black/[0.04]'

export default function Sidebar() {
  const { currentUser, logout } = useAuthStore()
  const navigate = useNavigate()

  const handleLogout = () => { logout(); navigate('/login') }

  return (
    <aside className="w-[260px] min-w-[260px] h-screen sticky top-0 bg-[#f7f7f5] flex flex-col overflow-y-auto px-4 py-6">
      {/* Logo */}
      <div className="mb-8 flex items-center gap-2.5 px-2">
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand text-white">
          <Shield size={18} />
        </span>
        <div className="leading-tight">
          <p className="text-lg font-bold tracking-tight text-ink">
            TripNest <span className="text-brand">ID</span>
          </p>
          <p className="text-[10px] text-muted uppercase tracking-widest mt-0.5">Registration Authority</p>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 flex flex-col">
        {NAV_GROUPS.map((group, gi) => {
          const visible = group.items.filter(
            item => !item.roles || (currentUser && item.roles.includes(currentUser.role)))
          if (visible.length === 0) return null
          return (
            <div key={group.title} className={gi > 0 ? 'mt-4 border-t border-gray-200 pt-4' : ''}>
              <p className="px-3 pb-2 text-[11px] font-semibold text-gray-400 uppercase tracking-wider">
                {group.title}
              </p>
              <div className="flex flex-col gap-0.5">
                {visible.map(({ to, icon: Icon, label }) => (
                  <NavLink
                    key={to}
                    to={to}
                    className={({ isActive }) =>
                      `${baseItem} ${isActive ? activeItem : inactiveItem}`
                    }
                  >
                    <Icon size={16} className="shrink-0" />
                    <span className="flex-1">{label}</span>
                  </NavLink>
                ))}
              </div>
            </div>
          )
        })}
      </nav>

      {/* User + Logout — TripNest footer profile card */}
      <div className="mt-4 flex items-center gap-3 rounded-xl border border-gray-200 bg-white px-3 py-2.5">
        <div className="w-9 h-9 rounded-full bg-brand-50 text-brand flex items-center justify-center text-xs font-bold shrink-0">
          {currentUser?.fullName.split(' ').map(w => w[0]).slice(0, 2).join('')}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[13px] font-semibold text-ink truncate">{currentUser?.fullName}</p>
          <p className="text-[11px] text-muted truncate">{ROLE_LABELS[currentUser?.role || '']}</p>
        </div>
        <button
          onClick={handleLogout}
          title="Logout"
          className="p-2 rounded-lg text-muted hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
        >
          <LogOut size={15} />
        </button>
      </div>
    </aside>
  )
}
