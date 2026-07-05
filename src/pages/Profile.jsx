import { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import { User, Save, LogOut } from 'lucide-react';
import { authApi } from '../api/auth';
import useAuthStore from '../store/useAuthStore';
import { useNavigate } from 'react-router-dom';

export default function Profile() {
  const { user, updateUser, logout } = useAuthStore();
  const navigate = useNavigate();
  const [form, setForm] = useState({ full_name: '', email: '', avatar_url: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) { navigate('/login'); return; }
    setForm({ full_name: user.full_name || '', email: user.email || '', avatar_url: user.avatar_url || '' });
  }, [user]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await authApi.updateMe(form);
      updateUser(res.data);
      toast.success('Cập nhật thành công!');
    } catch {
      toast.error('Cập nhật thất bại');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => { logout(); navigate('/'); toast.success('Đã đăng xuất'); };

  if (!user) return null;
  const initial = user.full_name?.[0] || user.username?.[0] || 'U';

  return (
    <div className="page-wrapper">
      <div className="container-sm" style={{ padding: '40px 24px' }}>
        <h1 style={{ marginBottom: 32 }}>Hồ sơ cá nhân</h1>

        <div style={{ display: 'grid', gridTemplateColumns: '240px 1fr', gap: 24, alignItems: 'start' }}>
          {/* Avatar card */}
          <div className="card" style={{ textAlign: 'center', padding: '32px 24px' }}>
            {form.avatar_url ? (
              <img src={form.avatar_url} alt="Avatar" style={{ width: 96, height: 96, borderRadius: '50%', objectFit: 'cover', margin: '0 auto 16px' }} />
            ) : (
              <div style={{ width: 96, height: 96, borderRadius: '50%', background: 'var(--primary-pale)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px', fontSize: 36, fontWeight: 700, color: 'var(--primary-dark)' }}>
                {initial.toUpperCase()}
              </div>
            )}
            <div style={{ fontWeight: 700, fontSize: 18, marginBottom: 4 }}>{user.full_name || user.username}</div>
            <div className="text-sm text-muted" style={{ marginBottom: 16 }}>@{user.username}</div>
            <div className="text-xs text-muted">Tham gia: {new Date(user.created_at).toLocaleDateString('vi-VN')}</div>

            <hr className="divider" />
            <button className="btn btn-ghost btn-sm" onClick={handleLogout} style={{ width: '100%', color: 'var(--danger)' }}>
              <LogOut size={14} /> Đăng xuất
            </button>
          </div>

          {/* Form */}
          <div className="card">
            <h3 style={{ marginBottom: 24 }}>Chỉnh sửa thông tin</h3>
            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              <div className="form-group">
                <label className="form-label">Tên đăng nhập</label>
                <input className="form-input" value={user.username} disabled style={{ opacity: 0.6 }} />
                <span className="text-xs text-muted">Tên đăng nhập không thể thay đổi</span>
              </div>
              <div className="form-group">
                <label className="form-label">Họ và tên</label>
                <input className="form-input" value={form.full_name} onChange={e => setForm({ ...form, full_name: e.target.value })} placeholder="Nguyễn Văn A" />
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input className="form-input" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">URL ảnh đại diện</label>
                <input className="form-input" value={form.avatar_url} onChange={e => setForm({ ...form, avatar_url: e.target.value })} placeholder="https://example.com/avatar.jpg" />
                {form.avatar_url && (
                  <img src={form.avatar_url} alt="preview" style={{ width: 60, height: 60, borderRadius: '50%', objectFit: 'cover', marginTop: 8 }}
                    onError={e => { e.target.style.display = 'none'; }} />
                )}
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button className="btn btn-primary" type="submit" disabled={saving}>
                  {saving ? <><span className="spinner spinner-sm" /> Đang lưu…</> : <><Save size={16} /> Lưu thay đổi</>}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
