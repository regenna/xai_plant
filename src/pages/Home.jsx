import { NavLink } from 'react-router-dom';
import { ScanLine, MessageSquare, BookOpen, ArrowRight, ShieldCheck, Zap, Users } from 'lucide-react';

const FEATURES = [
  {
    icon: ScanLine,
    title: 'Nhận diện ảnh AI',
    desc: 'Chụp hoặc upload ảnh cây thuốc, AI phân loại chính xác trong vài giây với độ tin cậy cao.',
    to: '/predict',
    cta: 'Thử ngay',
  },
  {
    icon: MessageSquare,
    title: 'Chatbot hỏi đáp',
    desc: 'Hỏi đáp về công dụng, liều dùng, cách chế biến cây thuốc bằng ngôn ngữ tự nhiên.',
    to: '/chat',
    cta: 'Hỏi chatbot',
  },
  {
    icon: BookOpen,
    title: 'Tra cứu tri thức',
    desc: 'Kho tri thức Knowledge Graph với hàng nghìn thông tin về cây thuốc Việt Nam.',
    to: '/knowledge',
    cta: 'Tra cứu',
  },
];

const STATS = [
  { value: '44', label: 'Loài cây thuốc' },
  { value: '2', label: 'Mô hình AI' },
  { value: '94%', label: 'Độ chính xác' },
  { value: '< 50ms', label: 'Tốc độ nhận diện' },
];

const WHY = [
  { icon: ShieldCheck, title: 'Đáng tin cậy', desc: 'Dựa trên ontology y học cổ truyền và mô hình AI được huấn luyện chuyên biệt.' },
  { icon: Zap,         title: 'Nhanh chóng',  desc: 'Kết quả nhận diện trong dưới 50ms, không cần chờ đợi.' },
  { icon: Users,       title: 'Thân thiện',   desc: 'Giao diện đơn giản, ai cũng có thể sử dụng dễ dàng.' },
];

export default function Home() {
  return (
    <div className="page-wrapper">
      {/* ── Hero ── */}
      <section className="hero-section">
        <div className="hero-bg" />
        <div className="container hero-content">
          <div className="hero-badge badge badge-green">🌿 Hệ thống Nhận diện Cây thuốc Việt Nam</div>
          <h1 className="hero-title">
            Nhận diện <span className="hero-highlight">cây thuốc</span><br />
            chỉ bằng một tấm ảnh
          </h1>
          <p className="hero-desc">
            Ứng dụng trí tuệ nhân tạo giúp bạn nhận biết và tra cứu thông tin
            cây thuốc nam nhanh chóng, chính xác, tin cậy.
          </p>
          <div className="hero-ctas">
            <NavLink to="/predict" className="btn btn-primary btn-lg">
              <ScanLine size={20} /> Nhận diện ngay
            </NavLink>
            <NavLink to="/knowledge" className="btn btn-outline btn-lg">
              Tra cứu tri thức <ArrowRight size={18} />
            </NavLink>
          </div>
        </div>
      </section>

      {/* ── Stats ── */}
      <section className="stats-section">
        <div className="container">
          <div className="stats-grid">
            {STATS.map((s) => (
              <div key={s.label} className="stat-item">
                <div className="stat-value">{s.value}</div>
                <div className="stat-label">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Features ── */}
      <section className="section">
        <div className="container">
          <div className="section-header center">
            <h2 className="section-title">Tính năng chính</h2>
            <p className="section-subtitle">
              Bộ công cụ toàn diện hỗ trợ nhận diện, tra cứu và hỏi đáp về cây thuốc
            </p>
          </div>
          <div className="features-grid">
            {FEATURES.map(({ icon: Icon, title, desc, to, cta }) => (
              <div key={title} className="feature-card card card-hover">
                <div className="feature-icon">
                  <Icon size={28} />
                </div>
                <h3 className="feature-title">{title}</h3>
                <p className="feature-desc">{desc}</p>
                <NavLink to={to} className="btn btn-outline btn-sm feature-cta">
                  {cta} <ArrowRight size={14} />
                </NavLink>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Why ── */}
      <section className="section why-section">
        <div className="container">
          <div className="section-header center">
            <h2 className="section-title">Tại sao chọn Thảo Dược AI?</h2>
          </div>
          <div className="grid-3">
            {WHY.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="why-card">
                <div className="why-icon"><Icon size={24} /></div>
                <h4>{title}</h4>
                <p>{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA Banner ── */}
      <section className="section">
        <div className="container">
          <div className="cta-banner">
            <div>
              <h2>Sẵn sàng thử ngay?</h2>
              <p>Không cần đăng ký, không cần cài đặt gì thêm.</p>
            </div>
            <NavLink to="/predict" className="btn btn-accent btn-lg">
              <ScanLine size={20} /> Bắt đầu nhận diện
            </NavLink>
          </div>
        </div>
      </section>

      <style>{`
        /* Hero */
        .hero-section { position: relative; padding: 80px 0 64px; overflow: hidden; min-height: 520px; display: flex; align-items: center; }
        .hero-bg { position: absolute; inset: 0; background: linear-gradient(135deg, #F0FDF4 0%, #ECFDF5 50%, #FAFAF7 100%); z-index: 0; }
        .hero-bg::after { content: ''; position: absolute; right: -100px; top: -100px; width: 600px; height: 600px; background: radial-gradient(circle, rgba(82,183,136,0.15) 0%, transparent 70%); }
        .hero-content { position: relative; z-index: 1; max-width: 680px; }
        .hero-badge { margin-bottom: var(--space-5); font-size: 14px; }
        .hero-title { font-size: clamp(32px, 5vw, 56px); line-height: 1.15; color: var(--text); margin-bottom: var(--space-5); }
        .hero-highlight { color: var(--primary); }
        .hero-desc { font-size: 18px; color: var(--text-muted); margin-bottom: var(--space-8); max-width: 520px; }
        .hero-ctas { display: flex; gap: var(--space-4); flex-wrap: wrap; }

        /* Stats */
        .stats-section { background: var(--primary); padding: var(--space-8) 0; }
        .stats-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: var(--space-6); }
        .stat-item { text-align: center; }
        .stats-section .stat-value { font-size: 36px; font-weight: 800; color: #fff; }
        .stats-section .stat-label { font-size: 14px; color: rgba(255,255,255,0.75); margin-top: 4px; }

        /* Features */
        .features-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: var(--space-6); }
        .feature-card { display: flex; flex-direction: column; gap: var(--space-3); padding: var(--space-8); }
        .feature-icon { width: 56px; height: 56px; background: var(--primary-pale); border-radius: var(--radius-md); display: flex; align-items: center; justify-content: center; color: var(--primary); }
        .feature-title { font-size: 20px; font-weight: 700; color: var(--text); }
        .feature-desc { font-size: 15px; color: var(--text-muted); flex: 1; }
        .feature-cta { align-self: flex-start; margin-top: auto; }

        /* Why */
        .why-section { background: var(--surface-2); }
        .why-card { text-align: center; padding: var(--space-8) var(--space-6); }
        .why-icon { width: 56px; height: 56px; background: var(--primary-pale); border-radius: 50%; display: flex; align-items: center; justify-content: center; color: var(--primary); margin: 0 auto var(--space-4); }
        .why-card h4 { margin-bottom: var(--space-2); }

        /* CTA Banner */
        .cta-banner { background: linear-gradient(135deg, var(--primary) 0%, var(--primary-light) 100%); border-radius: var(--radius-lg); padding: var(--space-10) var(--space-12); display: flex; align-items: center; justify-content: space-between; gap: var(--space-8); }
        .cta-banner h2 { color: #fff; margin-bottom: var(--space-2); }
        .cta-banner p { color: rgba(255,255,255,0.8); }

        @media (max-width: 768px) {
          .stats-grid { grid-template-columns: repeat(2, 1fr); }
          .features-grid { grid-template-columns: 1fr; }
          .cta-banner { flex-direction: column; padding: var(--space-8); }
        }
      `}</style>
    </div>
  );
}
