// Zustand store – quản lý trạng thái xác thực người dùng
import { create } from 'zustand';
import { authApi } from '../api/auth';

const useAuthStore = create((set, get) => ({
  user:  null,
  token: localStorage.getItem('token') || null,
  loading: false,

  // Lấy thông tin user nếu đã có token
  init: async () => {
    const token = localStorage.getItem('token');
    if (!token) return;
    try {
      const res = await authApi.getMe();
      set({ user: res.data, token });
    } catch {
      localStorage.removeItem('token');
      set({ user: null, token: null });
    }
  },

  // Đăng nhập
  login: async (username, password) => {
    set({ loading: true });
    try {
      const res = await authApi.login({ username, password });
      const { access_token, user } = res.data;
      localStorage.setItem('token', access_token);
      set({ user, token: access_token, loading: false });
      return { ok: true };
    } catch (err) {
      set({ loading: false });
      return { ok: false, message: err.response?.data?.detail || 'Đăng nhập thất bại' };
    }
  },

  // Đăng ký
  register: async (data) => {
    set({ loading: true });
    try {
      const res = await authApi.register(data);
      const { access_token, user } = res.data;
      localStorage.setItem('token', access_token);
      set({ user, token: access_token, loading: false });
      return { ok: true };
    } catch (err) {
      set({ loading: false });
      return { ok: false, message: err.response?.data?.detail || 'Đăng ký thất bại' };
    }
  },

  // Đăng xuất
  logout: () => {
    localStorage.removeItem('token');
    set({ user: null, token: null });
  },

  // Cập nhật thông tin
  updateUser: (data) => set({ user: { ...get().user, ...data } }),

  isLoggedIn: () => !!get().token,
}));

export default useAuthStore;
