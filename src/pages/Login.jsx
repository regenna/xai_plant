import { useState } from 'react';
import { useNavigate, NavLink } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { Leaf, Eye, EyeOff } from 'lucide-react';
import useAuthStore from '../store/useAuthStore';

export default function Login() {
  const navigate = useNavigate();
  const { login, loading } = useAuthStore();
  const [form, setForm] = useState({ username: '', password: '' });
  const [showPw, setShowPw] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.username || !form.password) return toast.error('Vui lòng điền đầy đủ thông tin');
    const res = await login(form.username, form.password);
    if (res.ok) { toast.success('Đăng nhập thành công!'); navigate('/dashboard'); }
    else toast.error(res.message);
  };

  return (
    <div className="page-wrapper auth-page">
      <div className="auth-card card">
        <div className="auth-logo"><Leaf size={28} /><span>Thảo Dược AI</span></div>
        <h2 style={{ textAlign: 'center', marginBottom: 8 }}>Đăng nhập</h2>
        <p style={{ textAlign: 'center', marginBottom: 28 }}>Chào mừng trở lại!</p>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div className="form-group">
            <label className="form-label">Tên đăng nhập</label>
            <input className="form-input" type="text" placeholder="username" value={form.username} onChange={e => setForm({ ...form, username: e.target.value })} autoFocus />
          </div>
          <div className="form-group">
            <label className="form-label">Mật khẩu</label>
            <div style={{ position: 'relative' }}>
              <input className="form-input" type={showPw ? 'text' : 'password'} placeholder="••••••••" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} style={{ paddingRight: 44 }} />
              <button type="button" style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} onClick={() => setShowPw(!showPw)}>
                {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>
          <button className="btn btn-primary" style={{ width: '100%', padding: '12px' }} disabled={loading}>
            {loading ? <><span className="spinner spinner-sm" /> Đang đăng nhập…</> : 'Đăng nhập'}
          </button>
        </form>
        <p style={{ textAlign: 'center', marginTop: 20, fontSize: 14, color: 'var(--text-muted)' }}>
          Chưa có tài khoản? <NavLink to="/register" style={{ color: 'var(--primary)', fontWeight: 600 }}>Đăng ký ngay</NavLink>
        </p>
      </div>
      <AuthStyle />
    </div>
  );
}

export function Register() {
  const navigate = useNavigate();
  const { register, loading } = useAuthStore();
  const [form, setForm] = useState({ username: '', email: '', password: '', full_name: '' });
  const [showPw, setShowPw] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.username || !form.email || !form.password) return toast.error('Vui lòng điền đầy đủ thông tin');
    if (form.password.length < 6) return toast.error('Mật khẩu ít nhất 6 ký tự');
    const res = await register(form);
    if (res.ok) { toast.success('Đăng ký thành công!'); navigate('/dashboard'); }
    else toast.error(res.message);
  };

  return (
    <div className="page-wrapper auth-page">
      <div className="auth-card card">
        <div className="auth-logo"><Leaf size={28} /><span>Thảo Dược AI</span></div>
        <h2 style={{ textAlign: 'center', marginBottom: 8 }}>Tạo tài khoản</h2>
        <p style={{ textAlign: 'center', marginBottom: 28 }}>Miễn phí và không giới hạn</p>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div className="form-group">
            <label className="form-label">Họ và tên</label>
            <input className="form-input" type="text" placeholder="Nguyễn Văn A" value={form.full_name} onChange={e => setForm({ ...form, full_name: e.target.value })} autoFocus />
          </div>
          <div className="form-group">
            <label className="form-label">Tên đăng nhập *</label>
            <input className="form-input" type="text" placeholder="username" value={form.username} onChange={e => setForm({ ...form, username: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label">Email *</label>
            <input className="form-input" type="email" placeholder="email@example.com" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label">Mật khẩu * (ít nhất 6 ký tự)</label>
            <div style={{ position: 'relative' }}>
              <input className="form-input" type={showPw ? 'text' : 'password'} placeholder="••••••••" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} style={{ paddingRight: 44 }} />
              <button type="button" style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} onClick={() => setShowPw(!showPw)}>
                {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>
          <button className="btn btn-primary" style={{ width: '100%', padding: '12px' }} disabled={loading}>
            {loading ? <><span className="spinner spinner-sm" /> Đang tạo tài khoản…</> : 'Đăng ký'}
          </button>
        </form>
        <p style={{ textAlign: 'center', marginTop: 20, fontSize: 14, color: 'var(--text-muted)' }}>
          Đã có tài khoản? <NavLink to="/login" style={{ color: 'var(--primary)', fontWeight: 600 }}>Đăng nhập</NavLink>
        </p>
      </div>
      <AuthStyle />
    </div>
  );
}

function AuthStyle() {
  return (
    <style>{`
      .auth-page { display: flex; align-items: center; justify-content: center; min-height: calc(100vh - var(--navbar-h)); background: linear-gradient(135deg, #F0FDF4 0%, #FAFAF7 100%); }
      .auth-card { width: 100%; max-width: 440px; padding: var(--space-10); }
      .auth-logo { display: flex; align-items: center; gap: var(--space-2); font-size: 20px; font-weight: 700; color: var(--primary); justify-content: center; margin-bottom: var(--space-6); }
    `}</style>
  );
}
