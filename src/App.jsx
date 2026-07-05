import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { useEffect } from 'react';
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import useAuthStore from './store/useAuthStore';
import GeminiChatbot from './components/ui/GeminiChatbot';

// Pages
import Home      from './pages/Home';
import Predict   from './pages/Predict';
import Compare   from './pages/Compare';
import Knowledge from './pages/Knowledge';
import Dashboard from './pages/Dashboard';
import Profile   from './pages/Profile';
import { default as Login, Register } from './pages/Login';
import Chatbot   from './pages/Chatbot';

export default function App() {
  const { init } = useAuthStore();

  // Tự động khôi phục session khi refresh trang
  useEffect(() => { init(); }, []);

  return (
    <BrowserRouter>
      {/* Toast notifications */}
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3000,
          style: {
            fontFamily: 'var(--font)',
            fontSize: '14px',
            borderRadius: '8px',
          },
          success: { iconTheme: { primary: '#2D6A4F', secondary: '#D8F3DC' } },
        }}
      />

      <Navbar />

      <Routes>
        <Route path="/"          element={<Home />} />
        <Route path="/predict"   element={<Predict />} />
        <Route path="/compare"   element={<Compare />} />
        <Route path="/knowledge" element={<Knowledge />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/profile"   element={<Profile />} />
        <Route path="/login"     element={<Login />} />
        <Route path="/register"  element={<Register />} />
        <Route path="/chat"      element={<Chatbot />} />
        {/* 404 */}
        <Route path="*" element={
          <div className="page-wrapper flex items-center justify-center" style={{ textAlign: 'center' }}>
            <div>
              <h1 style={{ fontSize: 96, color: 'var(--primary-pale)', fontWeight: 800 }}>404</h1>
              <h2 style={{ marginBottom: 12 }}>Trang không tìm thấy</h2>
              <a href="/" className="btn btn-primary">Về trang chủ</a>
            </div>
          </div>
        } />
      </Routes>

      <Footer />

      {/* Gemini Chatbot – floating button */}
      <GeminiChatbot />
    </BrowserRouter>
  );
}
