import ConfidenceBar from '../ui/ConfidenceBar';
import { Leaf, Zap, HardDrive, Brain, ChevronDown, ChevronUp } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import useAuthStore from '../../store/useAuthStore';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000';

export default function ResultCard({ result, imageUrl }) {
  const [showTop5, setShowTop5] = useState(false);
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const isAdmin = user?.role === 'admin';

  if (!result) return null;
  const { predicted_class, confidence, is_unknown, top5, model_info, inference_time_ms } = result;

  return (
    <div className="result-card">
      {/* Tên loài */}
      <div className="result-header">
        <div className="result-icon-wrap">
          <Leaf size={28} />
        </div>
        <div>
          {is_unknown
            ? <h2 className="result-name unknown">Không thuộc bộ dữ liệu</h2>
            : <h2 className="result-name">{predicted_class}</h2>
          }
          {!is_unknown && <p className="text-sm text-muted">Loài cây thuốc được nhận diện</p>}
        </div>
      </div>

      {/* Confidence */}
      <ConfidenceBar value={confidence} />

      {/* Quick actions */}
      {!is_unknown && (
        <div className="result-actions">
          <button className="btn btn-primary btn-sm" onClick={() => navigate(`/knowledge?q=${encodeURIComponent(predicted_class)}`)}>
            <BookIcon /> Tìm hiểu thêm
          </button>
          <button className="btn btn-outline btn-sm" onClick={() => navigate(`/chat?plant=${encodeURIComponent(predicted_class)}`)}>
            <ChatIcon /> Hỏi chatbot
          </button>
        </div>
      )}

      {/* Model info */}
      {isAdmin && model_info && (
        <div className="model-meta">
          <div className="model-meta-item">
            <Zap size={14} />
            <span>{inference_time_ms?.toFixed(1) || model_info.avg_inference_ms}ms</span>
          </div>
          <div className="model-meta-item">
            <HardDrive size={14} />
            <span>{model_info.model_size_mb}MB</span>
          </div>
          <div className="model-meta-item">
            <Brain size={14} />
            <span>Acc: {((model_info.top1_accuracy || 0) * 100).toFixed(1)}%</span>
          </div>
          <span className={`badge ${model_info.is_demo ? 'badge-yellow' : 'badge-green'}`}>
            {model_info.is_demo ? 'Demo' : model_info.model_name}
          </span>
        </div>
      )}

      {isAdmin ? (
        <>
          <hr className="divider" />

          {/* Top-5 predictions */}
          <button className="top5-toggle" onClick={() => setShowTop5(!showTop5)}>
            <span className="font-semibold text-sm">Top 5 dự đoán</span>
            {showTop5 ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>

          {showTop5 && (
            <ol className="top5-list">
              {(top5 || []).map((item, i) => (
                <li key={i} className="top5-item">
                  <span className="top5-rank">#{i + 1}</span>
                  <span className="top5-name">{item.class}</span>
                  <div className="top5-bar-wrap">
                    <div className="top5-bar" style={{ width: `${Math.round(item.score * 100)}%`, background: i === 0 ? 'var(--primary)' : 'var(--border)' }} />
                  </div>
                  <span className="top5-score">{(item.score * 100).toFixed(1)}%</span>
                </li>
              ))}
            </ol>
          )}
        </>
      ) : (
        <div className="admin-lock-card" style={{
          padding: '16px',
          background: '#f8fafc',
          border: '1.5px dashed #cbd5e1',
          borderRadius: '12px',
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          marginTop: '8px'
        }}>
          <span style={{ fontSize: '20px' }}>🔒</span>
          <div style={{ fontSize: '13px', color: '#64748b', lineHeight: 1.4, textAlign: 'left' }}>
            <strong style={{ color: '#334155', display: 'block', marginBottom: '2px' }}>Thông tin học thuật bị khoá</strong>
            Đăng nhập tài khoản Admin để mở khoá thông số chi tiết mô hình AI và danh sách Top 5 dự đoán.
          </div>
        </div>
      )}

      <style>{`
        .result-card { display: flex; flex-direction: column; gap: var(--space-5); }
        .result-header { display: flex; align-items: center; gap: var(--space-4); }
        .result-icon-wrap { width: 56px; height: 56px; background: var(--primary-pale); border-radius: var(--radius-md); display: flex; align-items: center; justify-content: center; color: var(--primary); flex-shrink: 0; }
        .result-name { font-size: 24px; font-weight: 700; color: var(--text); }
        .result-name.unknown { color: var(--text-muted); font-size: 20px; }
        .result-actions { display: flex; gap: var(--space-3); flex-wrap: wrap; }
        .model-meta { display: flex; align-items: center; gap: var(--space-4); flex-wrap: wrap; padding: var(--space-3) var(--space-4); background: var(--surface-2); border-radius: var(--radius-sm); }
        .model-meta-item { display: flex; align-items: center; gap: 4px; font-size: 13px; color: var(--text-muted); }
        .top5-toggle { display: flex; align-items: center; justify-content: space-between; color: var(--text-muted); transition: color var(--transition); }
        .top5-toggle:hover { color: var(--primary); }
        .top5-list { display: flex; flex-direction: column; gap: var(--space-2); }
        .top5-item { display: grid; grid-template-columns: 24px 1fr 80px 50px; align-items: center; gap: var(--space-2); font-size: 14px; }
        .top5-rank { color: var(--text-light); font-size: 12px; }
        .top5-name { font-weight: 500; }
        .top5-bar-wrap { height: 6px; background: var(--surface-2); border-radius: 99px; overflow: hidden; }
        .top5-bar { height: 100%; border-radius: 99px; transition: width 400ms ease; }
        .top5-score { text-align: right; color: var(--text-muted); font-size: 13px; }
      `}</style>
    </div>
  );
}

// Mini icons
const BookIcon = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>;
const ChatIcon = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>;
