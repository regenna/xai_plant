import { NavLink, useNavigate } from 'react-router-dom';
import { Leaf, ScanLine, BookOpen, LayoutDashboard, LogIn, LogOut, User, ChevronDown, BrainCircuit, MessageSquare } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import useAuthStore from '../../store/useAuthStore';
import './Navbar.css';

const NAV_LINKS = [
  { to: '/predict',   label: 'Nhận diện', icon: ScanLine },
  { to: '/compare',   label: 'So sánh',   icon: BrainCircuit },
  { to: '/knowledge', label: 'Tra cứu',   icon: BookOpen },
  { to: '/chat',      label: 'Hỏi đáp AI', icon: MessageSquare },
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
];

export default function Navbar() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  const isAdmin = user?.role === 'admin';
  const filteredLinks = NAV_LINKS.filter(link => {
    if (link.to === '/compare') return isAdmin;
    return true;
  });

  // Đóng dropdown khi click ra ngoài
  useEffect(() => {
    const handleClick = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    navigate('/');
  };

  return (
    <nav className="navbar">
      <div className="container navbar-inner">
        {/* Logo */}
        <NavLink to="/" className="navbar-logo">
          <Leaf size={22} />
          <span>Thảo Dược AI</span>
        </NavLink>

        {/* Desktop nav links */}
        <ul className="navbar-links">
          {filteredLinks.map(({ to, label }) => (
            <li key={to}>
              <NavLink to={to} className={({ isActive }) => `navbar-link ${isActive ? 'active' : ''}`}>
                {label}
              </NavLink>
            </li>
          ))}
        </ul>

        {/* Auth section */}
        <div className="navbar-auth">
          {user ? (
            <div className="user-menu" ref={menuRef}>
              <button className="user-menu-trigger" onClick={() => setMenuOpen(!menuOpen)}>
                <div className="user-avatar">{user.full_name?.[0] || user.username?.[0] || 'U'}</div>
                <span className="hide-mobile">{user.full_name || user.username}</span>
                <ChevronDown size={16} />
              </button>
              {menuOpen && (
                <div className="user-dropdown">
                  <NavLink to="/profile" className="dropdown-item" onClick={() => setMenuOpen(false)}>
                    <User size={15} /> Hồ sơ cá nhân
                  </NavLink>
                  <hr className="dropdown-divider" />
                  <button className="dropdown-item danger" onClick={handleLogout}>
                    <LogOut size={15} /> Đăng xuất
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="flex gap-2">
              <NavLink to="/login" className="btn btn-ghost btn-sm">Đăng nhập</NavLink>
              <NavLink to="/register" className="btn btn-primary btn-sm">Đăng ký</NavLink>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Bottom Nav */}
      <div className="mobile-nav">
        {filteredLinks.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} className={({ isActive }) => `mobile-nav-item ${isActive ? 'active' : ''}`}>
            <Icon size={20} />
            <span>{label}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
