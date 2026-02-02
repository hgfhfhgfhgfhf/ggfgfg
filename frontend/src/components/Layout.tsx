import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import MobileNav from './MobileNav';

export default function Layout() {
  return (
    <div className="min-h-screen bg-black">
      <div className="max-w-7xl mx-auto flex">
        <Sidebar />
        <main className="flex-1 border-l border-r border-white/10 min-h-screen pb-20 md:pb-0">
          <Outlet />
        </main>
        <div className="hidden lg:block w-80 p-4"></div>
      </div>
      <MobileNav />
    </div>
  );
}
