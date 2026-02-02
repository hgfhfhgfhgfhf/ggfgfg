import { Link, useLocation } from 'react-router-dom';
import { FiHome, FiSearch, FiMail, FiUser } from 'react-icons/fi';
import { useAuthStore } from '../store/authStore';

export default function MobileNav() {
  const location = useLocation();
  const { user } = useAuthStore();

  const navItems = [
    { path: '/', icon: FiHome, label: 'Home' },
    { path: '/search', icon: FiSearch, label: 'Search' },
    { path: '/messages', icon: FiMail, label: 'Messages' },
    { path: `/profile/${user?.username}`, icon: FiUser, label: 'Profile' },
  ];

  return (
    <div className="md:hidden fixed bottom-0 left-0 right-0 glass-dark border-t border-white/10 z-50">
      <div className="flex justify-around items-center h-16">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path;
          
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex flex-col items-center justify-center flex-1 h-full transition-all ${
                isActive ? 'text-white' : 'text-gray-400'
              }`}
            >
              <Icon size={24} />
              <span className="text-xs mt-1">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
