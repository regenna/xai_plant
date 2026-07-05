import { Leaf, Mail, ExternalLink } from 'lucide-react';
import { NavLink, useLocation } from 'react-router-dom';

export default function Footer() {
  const location = useLocation();
  if (location.pathname === '/chat') return null;

  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          {/* Brand */}
          <div className="footer-brand">
            <div className="footer-logo">
              <Leaf size={20} />
              <span>Thảo Dược AI</span>
            </div>
            <p>Hệ thống nhận diện và cung cấp thông tin cây thuốc Việt Nam sử dụng trí tuệ nhân tạo.</p>
          </div>

          {/* Links */}
          <div>
            <h5 className="footer-heading">Tính năng</h5>
            <ul className="footer-links">
              <li><NavLink to="/predict">Nhận diện ảnh</NavLink></li>
              <li><NavLink to="/compare">So sánh mô hình</NavLink></li>
              <li><NavLink to="/chat">Chatbot AI</NavLink></li>
              <li><NavLink to="/knowledge">Tra cứu tri thức</NavLink></li>
            </ul>
          </div>

          <div>
            <h5 className="footer-heading">Tài khoản</h5>
            <ul className="footer-links">
              <li><NavLink to="/login">Đăng nhập</NavLink></li>
              <li><NavLink to="/register">Đăng ký</NavLink></li>
              <li><NavLink to="/dashboard">Dashboard</NavLink></li>
              <li><NavLink to="/profile">Hồ sơ</NavLink></li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© 2026 Thảo Dược AI – Đồ án tốt nghiệp</span>
          <div className="footer-socials">
            <a href="mailto:contact@example.com" aria-label="Email"><Mail size={18} /></a>
            <a href="https://github.com" target="_blank" rel="noreferrer" aria-label="GitHub"><ExternalLink size={18} /></a>
          </div>
        </div>
      </div>
      <style>{`
        .footer { background: var(--primary-dark); color: #B7E4C7; padding: var(--space-12) 0 var(--space-6); margin-top: auto; }
        .footer-grid { display: grid; grid-template-columns: 2fr 1fr 1fr; gap: var(--space-10); margin-bottom: var(--space-10); }
        .footer-logo { display: flex; align-items: center; gap: var(--space-2); color: #fff; font-size: 18px; font-weight: 700; margin-bottom: var(--space-3); }
        .footer-brand p { font-size: 14px; line-height: 1.6; opacity: 0.7; }
        .footer-heading { font-size: 14px; font-weight: 700; color: #fff; margin-bottom: var(--space-3); text-transform: uppercase; letter-spacing: 0.5px; }
        .footer-links { display: flex; flex-direction: column; gap: var(--space-2); }
        .footer-links a { font-size: 14px; opacity: 0.7; transition: opacity var(--transition); }
        .footer-links a:hover { opacity: 1; }
        .footer-bottom { border-top: 1px solid rgba(255,255,255,0.1); padding-top: var(--space-5); display: flex; justify-content: space-between; align-items: center; font-size: 13px; opacity: 0.6; }
        .footer-socials { display: flex; gap: var(--space-4); }
        .footer-socials a { opacity: 0.7; transition: opacity var(--transition); }
        .footer-socials a:hover { opacity: 1; }
        @media (max-width: 768px) { .footer-grid { grid-template-columns: 1fr; gap: var(--space-6); } }
      `}</style>
    </footer>
  );
}
