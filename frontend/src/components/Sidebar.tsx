import { Link, useLocation } from 'react-router-dom';
import { FiHome, FiSearch, FiMail, FiUser, FiSettings } from 'react-icons/fi';
import { useAuthStore } from '../store/authStore';

export default function Sidebar() {
  const location = useLocation();
  const { user, logout } = useAuthStore();

  const navItems = [
    { path: '/', icon: FiHome, label: 'Home' },
    { path: '/search', icon: FiSearch, label: 'Search' },
    { path: '/messages', icon: FiMail, label: 'Messages' },
    { path: `/profile/${user?.username}`, icon: FiUser, label: 'Profile' },
  ];

  if (user?.isAdmin) {
    navItems.push({ path: '/admin', icon: FiSettings, label: 'Admin' });
  }

  return (
    <div className="hidden md:flex md:flex-col w-64 p-4 sticky top-0 h-screen">
      <div className="flex flex-col space-y-2 flex-1">
        <div className="text-2xl font-bold mb-8 px-4">Social</div>
        
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path;
          
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex items-center space-x-4 px-4 py-3 rounded-full transition-all ${
                isActive
                  ? 'bg-white text-black font-semibold'
                  : 'hover:bg-white/10 text-white'
              }`}
            >
              <Icon size={24} />
              <span className="text-lg">{item.label}</span>
            </Link>
          );
        })}
      </div>

      <button
        onClick={() => logout()}
        className="btn-secondary w-full"
      >
        Logout
      </button>
    </div>
  );
}
