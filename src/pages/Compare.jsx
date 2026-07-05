import { useMemo, useRef, useState, useCallback, useEffect } from 'react';
import {
  BadgeCheck,
  BrainCircuit,
  CheckCircle2,
  Cpu,
  Eye,
  EyeOff,
  Gauge,
  Image as ImageIcon,
  Layers3,
  RotateCcw,
  SlidersHorizontal,
  Timer,
  Upload,
  Zap,
  Info,
  Lock,
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { predictApi } from '../api/predict';
import useAuthStore from '../store/useAuthStore';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const ACCENT_COLORS = ['#2d6a4f', '#40916c', '#52b788', '#74c69d', '#95d5b2'];

export default function Compare() {
  const { user } = useAuthStore();
  const isAdmin = user?.role === 'admin';

  if (!isAdmin) {
    return (
      <div className="compare-dashboard" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 'calc(100vh - 72px)' }}>
        <div className="card" style={{ maxWidth: 480, padding: '40px 24px', margin: '0 auto', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: 16, background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 16, boxShadow: '0 4px 20px rgba(0, 0, 0, 0.05)' }}>
          <div style={{ width: 64, height: 64, borderRadius: '50%', background: '#FEE2E2', color: '#EF4444', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Lock size={32} />
          </div>
          <h2 style={{ color: '#111827', fontWeight: 800, fontSize: 22 }}>Khu vực hạn chế truy cập</h2>
          <p style={{ color: '#64748b', fontSize: 14, lineHeight: 1.5, margin: 0 }}>
            Tính năng so sánh hiệu năng các mô hình AI chuyên sâu chỉ dành riêng cho tài khoản Quản trị viên (Admin). Vui lòng đăng nhập với tài khoản Admin để sử dụng.
          </p>
          <a href="/" className="btn btn-primary" style={{ marginTop: 12, padding: '10px 24px', textDecoration: 'none' }}>Về trang chủ</a>
        </div>
      </div>
    );
  }

  const [opacity, setOpacity] = useState(0.6);
  const [syncZoom, setSyncZoom] = useState(true);
  const [visibleModels, setVisibleModels] = useState([]);
  const [views, setViews] = useState({});
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [apiModels, setApiModels] = useState([]);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const dragRef = useRef(null);
  const fileRef = useRef(null);

  // Load danh sach model tu API khi mount
  useEffect(() => {
    predictApi.getModels().then((r) => {
      const ms = r.data || [];
      setApiModels(ms);
      // Mặc định chọn tất cả mô hình để so sánh
      setVisibleModels(ms.map((m) => m.model_id));
      setViews(Object.fromEntries(ms.map((m) => [m.model_id, { scale: 1, x: 0, y: 0 }])));
    }).catch(() => {});
  }, []);

  // Xay dung MODELS tu ket qua API
  const MODELS = useMemo(() => {
    if (results.length > 0) {
      return results.map((r, i) => ({
        id: r.model_info?.model_id,
        name: r.model_info?.model_name || r.model_info?.model_id,
        architecture: r.model_info?.architecture || '',
        badge: r.is_best ? 'Độ chính xác cao nhất' : null,
        best: !!r.is_best,
        className: r.predicted_class || '–',
        confidence: r.confidence || 0,
        accuracy: r.model_info?.top1_accuracy || 0,
        inferenceMs: r.inference_time_ms || 0,
        sizeMb: r.model_info?.model_size_mb || 0,
        paramsM: r.model_info?.params_million || 0,
        flopsG: r.model_info?.flops_gflops || 0,
        gradcamUrl: r.gradcam_url ? `${API_BASE}${r.gradcam_url}` : null,
        accent: ACCENT_COLORS[i % ACCENT_COLORS.length],
        heatmap: null,
      }));
    }
    // Fallback: hien thi tu danh sach model co san
    return apiModels.map((m, i) => ({
      id: m.model_id,
      name: m.model_name,
      architecture: m.architecture || '',
      badge: m.is_default ? 'Mặc định' : null,
      best: !!m.is_default,
      className: '–',
      confidence: 0,
      accuracy: m.top1_accuracy || 0,
      inferenceMs: m.avg_inference_ms || 0,
      sizeMb: m.model_size_mb || 0,
      paramsM: m.params_million || 0,
      flopsG: 0,
      gradcamUrl: null,
      accent: ACCENT_COLORS[i % ACCENT_COLORS.length],
      heatmap: null,
    }));
  }, [results, apiModels]);

  const activeModels = useMemo(
    () => MODELS.filter((m) => visibleModels.includes(m.id)),
    [visibleModels, MODELS]
  );

  const fastestMs = activeModels.length ? Math.min(...activeModels.map((m) => m.inferenceMs).filter(Boolean)) : 0;
  const highestConfidence = activeModels.length ? Math.max(...activeModels.map((m) => m.confidence)) : 0;

  const handleFile = useCallback((f) => {
    setFile(f);
    setPreviewUrl(URL.createObjectURL(f));
    setResults([]);
  }, []);

  const handleCompare = async () => {
    if (!file) return toast.error('Vui lòng chọn ảnh trước!');
    if (visibleModels.length === 0) return toast.error('Vui lòng chọn ít nhất 1 mô hình!');
    setLoading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await predictApi.compare(fd, visibleModels);
      const data = res.data.comparison || [];
      // Xác định model tốt nhất theo confidence
      const bestIdx = data.reduce((bi, r, i) => r.confidence > (data[bi]?.confidence || 0) ? i : bi, 0);
      data.forEach((r, i) => { r.is_best = i === bestIdx; });
      setResults(data);
      toast.success(`So sánh thành công ${data.length} mô hình!`);
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Lỗi so sánh, vui lòng thử lại');
    } finally {
      setLoading(false);
    }
  };

  const updateView = (modelId, updater) => {
    const current = views[modelId] || { scale: 1, x: 0, y: 0 };
    const nextView = updater(current);
    if (syncZoom) {
      setViews(Object.fromEntries(MODELS.map((m) => [m.id, nextView])));
    } else {
      setViews((prev) => ({ ...prev, [modelId]: nextView }));
    }
  };

  const resetView = () => setViews(Object.fromEntries(MODELS.map((m) => [m.id, { scale: 1, x: 0, y: 0 }])));

  const toggleModel = (id) => setVisibleModels((prev) =>
    prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
  );

  const onWheel = (event, modelId) => {
    event.preventDefault();
    const delta = event.deltaY > 0 ? -0.12 : 0.12;
    updateView(modelId, (v) => ({ ...v, scale: clamp(+(v.scale + delta).toFixed(2), 1, 4) }));
  };

  const onPointerDown = (event, modelId) => {
    const v = views[modelId] || { scale: 1, x: 0, y: 0 };
    if (v.scale <= 1) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = { modelId, startX: event.clientX, startY: event.clientY, baseX: v.x, baseY: v.y };
  };

  const onPointerMove = (event) => {
    const d = dragRef.current;
    if (!d) return;
    updateView(d.modelId, (v) => ({ ...v, x: d.baseX + event.clientX - d.startX, y: d.baseY + event.clientY - d.startY }));
  };

  const onPointerUp = () => { dragRef.current = null; };

  return (
    <div className="page-wrapper compare-dashboard">
      <div className="compare-shell">
        
        {/* Header gần gũi, tone xanh lá giống app */}
        <header className="compare-header">
          <div className="compare-header-left">
            <div className="compare-kicker">
              <BrainCircuit size={14} />
              <span>Phòng Thí Nghiệm AI</span>
            </div>
            <h1>So Sánh Hiệu Năng Mô Hình AI</h1>
            <p>Tải ảnh lá hoặc hoa của cây thuốc lên để chạy song song nhiều mô hình nhận diện cùng lúc. Xem chi tiết độ chính xác, vùng chú ý (Grad-CAM) và tốc độ xử lý của từng mô hình.</p>
          </div>
          
          {/* Hộp tải ảnh thân thiện */}
          <div className="upload-compare-card">
            {previewUrl ? (
              <div className="compare-preview-wrap" onClick={() => fileRef.current?.click()}>
                <img src={previewUrl} alt="preview" />
                <div className="change-img-overlay">Đổi ảnh</div>
              </div>
            ) : (
              <div className="compare-upload-placeholder" onClick={() => fileRef.current?.click()}>
                <Upload size={28} />
                <span>Chọn ảnh cây thuốc</span>
              </div>
            )}
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              style={{ display: 'none' }}
              onChange={(e) => e.target.files[0] && handleFile(e.target.files[0])}
            />
            <div className="upload-action-box">
              <span className="box-title">Đầu vào nhận diện</span>
              {file ? (
                <strong className="file-name-text">{file.name}</strong>
              ) : (
                <strong className="prompt-text">Chưa chọn hình ảnh</strong>
              )}
              <button
                onClick={handleCompare}
                disabled={!file || loading}
                className="btn-compare-run"
              >
                {loading ? (
                  <>
                    <span className="spin-loader" /> Đang nhận diện...
                  </>
                ) : (
                  <>
                    <Eye size={16} /> So sánh ngay
                  </>
                )}
              </button>
            </div>
          </div>
        </header>

        {/* Bảng điều khiển công cụ */}
        <section className="compare-controls">
          <div className="control-group">
            <label className="toggle-label">
              <input
                type="checkbox"
                checked={syncZoom}
                onChange={(event) => setSyncZoom(event.target.checked)}
              />
              <span className="toggle-slider" />
              <span className="toggle-text">Đồng bộ Phóng to (Sync Zoom)</span>
            </label>
          </div>

          <div className="opacity-slider-box">
            <SlidersHorizontal size={16} className="green-icon" />
            <span className="slider-label">Độ mờ Grad-CAM:</span>
            <input
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={opacity}
              onChange={(event) => setOpacity(Number(event.target.value))}
            />
            <strong className="opacity-percent">{Math.round(opacity * 100)}%</strong>
          </div>

          <div className="model-checkbox-group">
            <span className="group-label">Chọn mô hình:</span>
            {MODELS.map((m) => (
              <label key={m.id} className="checkbox-item">
                <input
                  type="checkbox"
                  checked={visibleModels.includes(m.id)}
                  onChange={() => toggleModel(m.id)}
                />
                <span className="checkbox-custom-label">{m.name}</span>
              </label>
            ))}
          </div>

          <button className="btn-reset-view" onClick={resetView}>
            <RotateCcw size={14} /> Khôi phục góc nhìn
          </button>
        </section>

        {/* Khu vực kết quả hiển thị Side-by-Side */}
        <section
          className="comparison-grid"
          style={{ gridTemplateColumns: `repeat(${activeModels.length || 1}, minmax(280px, 1fr))` }}
        >
          {activeModels.length === 0 && !loading && (
            <div className="empty-compare-box">
              <Upload size={48} className="empty-icon" />
              <h3>Chưa có dữ liệu so sánh</h3>
              <p>Chọn một hình ảnh và nhấn nút <strong>"So sánh ngay"</strong> để xem kết quả đánh giá chi tiết.</p>
            </div>
          )}
          
          {activeModels.map((model) => (
            <ModelColumn
              key={model.id}
              model={model}
              view={views[model.id] || { scale: 1, x: 0, y: 0 }}
              opacity={opacity}
              previewUrl={previewUrl}
              isFastest={model.inferenceMs > 0 && model.inferenceMs === fastestMs}
              isHighestConfidence={model.confidence > 0 && model.confidence === highestConfidence}
              hasResult={results.length > 0}
              onWheel={(event) => onWheel(event, model.id)}
              onPointerDown={(event) => onPointerDown(event, model.id)}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
            />
          ))}
        </section>
        
        {/* Hướng dẫn giải thích các chỉ số */}
        <section className="metrics-explanation-card">
          <div className="card-header">
            <Info size={16} />
            <h4>Giải thích các chỉ số đánh giá mô hình</h4>
          </div>
          <div className="explanation-grid">
            <div className="exp-item">
              <strong>Thời gian phản hồi (ms):</strong>
              <p>Thời gian cần thiết để mô hình AI phân tích ảnh và đưa ra kết quả. Càng nhỏ mô hình chạy càng nhanh.</p>
            </div>
            <div className="exp-item">
              <strong>Độ tin cậy (%):</strong>
              <p>Mức độ tự tin của mô hình về độ chính xác của kết quả chẩn đoán.</p>
            </div>
            <div className="exp-item">
              <strong>Dung lượng (MB):</strong>
              <p>Kích thước bộ nhớ của mô hình. Mô hình nhẹ sẽ phù hợp chạy trên thiết bị di động (Offline).</p>
            </div>
            <div className="exp-item">
              <strong>Tham số (M):</strong>
              <p>Số lượng tham số học máy (triệu). Càng nhiều tham số mô hình thường càng thông minh nhưng sẽ nặng hơn.</p>
            </div>
          </div>
        </section>

      </div>

      <style>{`
        .compare-dashboard {
          background-color: #f4f7f5;
          color: #334155;
          padding: 32px 24px;
          padding-top: calc(var(--navbar-h, 64px) + 32px);
        }

        .compare-shell {
          max-width: 1440px;
          margin: 0 auto;
        }

        .compare-header {
          display: grid;
          grid-template-columns: minmax(0, 1fr) 420px;
          gap: 32px;
          align-items: center;
          margin-bottom: 28px;
        }

        .compare-kicker {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 6px 12px;
          background: #d8f3dc;
          color: #2d6a4f;
          border-radius: 999px;
          font-size: 12px;
          font-weight: 700;
          margin-bottom: 12px;
        }

        .compare-header h1 {
          font-size: 32px;
          font-weight: 800;
          color: #1b4332;
          margin: 0 0 12px 0;
          line-height: 1.2;
        }

        .compare-header p {
          color: #64748b;
          font-size: 15px;
          line-height: 1.6;
          margin: 0;
        }

        /* Hộp tải ảnh */
        .upload-compare-card {
          background: white;
          border: 1px solid #e2e8f0;
          border-radius: 16px;
          padding: 16px;
          display: grid;
          grid-template-columns: 120px 1fr;
          gap: 16px;
          align-items: center;
          box-shadow: 0 4px 20px rgba(0, 0, 0, 0.03);
        }

        .compare-preview-wrap {
          position: relative;
          height: 110px;
          border-radius: 12px;
          overflow: hidden;
          border: 1px solid #cbd5e1;
          cursor: pointer;
        }

        .compare-preview-wrap img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .change-img-overlay {
          position: absolute;
          bottom: 0;
          left: 0;
          right: 0;
          background: rgba(0, 0, 0, 0.6);
          color: white;
          font-size: 10px;
          text-align: center;
          padding: 4px 0;
          font-weight: 600;
        }

        .compare-upload-placeholder {
          height: 110px;
          border: 2px dashed #cbd5e1;
          border-radius: 12px;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          color: #2d6a4f;
          cursor: pointer;
          transition: all 0.2s;
          background: #f8fafc;
        }

        .compare-upload-placeholder:hover {
          border-color: #2d6a4f;
          background: #f4f9f4;
        }

        .compare-upload-placeholder span {
          font-size: 11px;
          font-weight: 700;
          margin-top: 6px;
        }

        .upload-action-box {
          display: flex;
          flex-direction: column;
        }

        .upload-action-box .box-title {
          font-size: 11px;
          font-weight: 800;
          text-transform: uppercase;
          color: #2d6a4f;
          letter-spacing: 0.5px;
        }

        .upload-action-box strong {
          font-size: 14px;
          color: #334155;
          margin: 6px 0 12px;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          max-width: 230px;
        }

        .upload-action-box strong.prompt-text {
          color: #94a3b8;
          font-weight: 500;
        }

        .btn-compare-run {
          background: #2d6a4f;
          color: white;
          border: none;
          padding: 10px 16px;
          border-radius: 10px;
          font-weight: 700;
          font-size: 13px;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          transition: background 0.2s;
        }

        .btn-compare-run:hover {
          background: #1b4332;
        }

        .btn-compare-run:disabled {
          background: #cbd5e1;
          color: #94a3b8;
          cursor: not-allowed;
        }

        /* Thanh công cụ điều khiển */
        .compare-controls {
          background: white;
          border: 1px solid #e2e8f0;
          border-radius: 16px;
          padding: 16px 20px;
          display: flex;
          align-items: center;
          gap: 24px;
          flex-wrap: wrap;
          margin-bottom: 24px;
          box-shadow: 0 4px 20px rgba(0, 0, 0, 0.02);
        }

        .toggle-label {
          display: inline-flex;
          align-items: center;
          gap: 10px;
          cursor: pointer;
        }

        .toggle-label input {
          display: none;
        }

        .toggle-slider {
          position: relative;
          width: 44px;
          height: 24px;
          background: #cbd5e1;
          border-radius: 99px;
          transition: background 0.2s;
        }

        .toggle-slider::after {
          content: '';
          position: absolute;
          width: 18px;
          height: 18px;
          border-radius: 50%;
          background: white;
          top: 3px;
          left: 3px;
          transition: transform 0.2s;
        }

        .toggle-label input:checked + .toggle-slider {
          background: #2d6a4f;
        }

        .toggle-label input:checked + .toggle-slider::after {
          transform: translateX(20px);
        }

        .toggle-text {
          font-size: 13px;
          font-weight: 600;
          color: #475569;
        }

        .opacity-slider-box {
          display: flex;
          align-items: center;
          gap: 10px;
          flex: 1;
          min-width: 260px;
        }

        .green-icon {
          color: #2d6a4f;
        }

        .slider-label {
          font-size: 13px;
          font-weight: 600;
          color: #475569;
          white-space: nowrap;
        }

        .opacity-slider-box input[type="range"] {
          flex: 1;
          accent-color: #2d6a4f;
          height: 6px;
          background: #cbd5e1;
          border-radius: 4px;
          outline: none;
        }

        .opacity-percent {
          font-size: 13px;
          font-weight: 700;
          color: #2d6a4f;
          min-width: 38px;
          text-align: right;
        }

        .model-checkbox-group {
          display: flex;
          align-items: center;
          gap: 12px;
          flex-wrap: wrap;
        }

        .model-checkbox-group .group-label {
          font-size: 13px;
          font-weight: 700;
          color: #475569;
        }

        .checkbox-item {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          cursor: pointer;
          font-size: 13px;
          font-weight: 600;
          background: #f1f5f9;
          padding: 6px 12px;
          border-radius: 20px;
          color: #475569;
          transition: all 0.2s;
        }

        .checkbox-item input {
          accent-color: #2d6a4f;
        }

        .checkbox-item:has(input:checked) {
          background: rgba(45, 106, 79, 0.1);
          color: #2d6a4f;
        }

        .btn-reset-view {
          background: #f8fafc;
          border: 1.5px solid #cbd5e1;
          color: #64748b;
          padding: 8px 14px;
          border-radius: 20px;
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
          display: flex;
          align-items: center;
          gap: 6px;
          transition: all 0.2s;
        }

        .btn-reset-view:hover {
          border-color: #2d6a4f;
          color: #2d6a4f;
          background: #f4f9f4;
        }

        /* Khối hiển thị so sánh */
        .comparison-grid {
          display: grid;
          gap: 20px;
          margin-bottom: 24px;
        }

        .model-banner {
          text-align: center;
          padding: 8px;
          font-size: 11px;
          font-weight: 800;
          letter-spacing: 0.5px;
          text-transform: uppercase;
        }
        .model-banner.proposed {
          background: #d8f3dc;
          color: #1b4332;
        }
        .model-banner.compare {
          background: #f1f5f9;
          color: #64748b;
        }

        .model-card {
          background: white;
          border: 1.5px solid #e2e8f0;
          border-radius: 20px;
          overflow: hidden;
          box-shadow: 0 4px 20px rgba(0, 0, 0, 0.02);
          position: relative;
          transition: border-color 0.2s, box-shadow 0.2s;
        }

        .model-card.best {
          border-color: #2d6a4f;
          box-shadow: 0 4px 24px rgba(45, 106, 79, 0.12);
        }

        .model-head {
          padding: 16px 20px;
          border-bottom: 1px solid #e2e8f0;
          min-height: 80px;
          display: flex;
          flex-direction: column;
          justify-content: center;
        }

        .model-head h2 {
          margin: 0;
          font-size: 17px;
          font-weight: 800;
          color: #1e293b;
          line-height: 1.3;
        }

        .model-architecture {
          font-size: 12px;
          color: #64748b;
          margin-top: 4px;
          font-weight: 500;
        }

        .empty-image-placeholder {
          position: absolute;
          inset: 0;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 8px;
          color: #94a3b8;
          background: #f8fafc;
        }

        .placeholder-icon {
          opacity: 0.4;
        }

        .empty-image-placeholder span {
          font-size: 13px;
          font-weight: 500;
        }

        .confidence-placeholder {
          margin-top: 12px;
        }

        .best-badge {
          background: linear-gradient(135deg, #2d6a4f, #52b788);
          color: white;
          font-size: 11px;
          font-weight: 700;
          padding: 4px 10px;
          border-radius: 20px;
          display: flex;
          align-items: center;
          gap: 4px;
          box-shadow: 0 2px 8px rgba(45, 106, 79, 0.2);
        }

        .xai-panel {
          padding: 16px;
        }

        .xai-frame {
          position: relative;
          aspect-ratio: 1.1 / 1;
          border-radius: 12px;
          overflow: hidden;
          background: #f8fafc;
          border: 1px solid #cbd5e1;
          cursor: grab;
          touch-action: none;
        }

        .xai-frame:active {
          cursor: grabbing;
        }

        .xai-stack {
          position: absolute;
          inset: 0;
          transform-origin: center;
          will-change: transform;
        }

        .xai-stack img {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          object-fit: cover;
          pointer-events: none;
          user-select: none;
        }

        .leaf-base {
          z-index: 1;
        }

        .feature-grid {
          position: absolute;
          inset: 0;
          z-index: 3;
          opacity: 0.15;
          background-image:
            linear-gradient(rgba(45, 106, 79, 0.16) 1px, transparent 1px),
            linear-gradient(90deg, rgba(45, 106, 79, 0.16) 1px, transparent 1px);
          background-size: 20% 20%;
          pointer-events: none;
        }

        .zoom-chip {
          position: absolute;
          right: 12px;
          bottom: 12px;
          z-index: 4;
          background: rgba(15, 23, 42, 0.75);
          color: white;
          font-size: 11px;
          font-weight: 700;
          padding: 4px 10px;
          border-radius: 20px;
          backdrop-filter: blur(8px);
        }

        .prediction-section {
          padding: 16px;
          border-bottom: 1px solid #e2e8f0;
          min-height: 125px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
        }

        .prediction-row {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 12px;
          margin-bottom: 12px;
        }

        .prediction-label {
          font-size: 11px;
          font-weight: 800;
          text-transform: uppercase;
          color: #64748b;
          letter-spacing: 0.5px;
        }

        .prediction-name {
          font-size: 16px;
          font-weight: 800;
          color: #2d6a4f;
          margin-top: 4px;
        }

        .status-pill {
          font-size: 11px;
          font-weight: 700;
          padding: 4px 8px;
          border-radius: 20px;
          display: flex;
          align-items: center;
          gap: 4px;
        }

        .status-pill.correct {
          background: #d8f3dc;
          color: #1b4332;
        }

        .status-pill.incorrect {
          background: #f1f5f9;
          color: #64748b;
        }

        .confidence-head {
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-size: 12px;
          font-weight: 700;
          color: #475569;
          margin-bottom: 6px;
        }

        .confidence-track {
          height: 8px;
          background: #e2e8f0;
          border-radius: 10px;
          overflow: hidden;
        }

        .confidence-fill {
          height: 100%;
          border-radius: 10px;
          background: linear-gradient(90deg, #52b788, #2d6a4f);
          box-shadow: 0 0 8px rgba(45, 106, 79, 0.2);
        }

        .metrics-list {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 10px;
          padding: 16px;
          background: #f8fafc;
        }

        .metric-card {
          background: white;
          border: 1px solid #e2e8f0;
          border-radius: 12px;
          padding: 10px;
          display: flex;
          flex-direction: column;
        }

        .metric-card.highlight {
          border-color: rgba(45, 106, 79, 0.4);
          background: #f4f9f4;
        }

        .metric-card span {
          font-size: 11px;
          color: #64748b;
          font-weight: 600;
          display: flex;
          align-items: center;
          gap: 4px;
          margin-bottom: 6px;
        }

        .metric-card strong {
          font-size: 18px;
          font-weight: 800;
          color: #1e293b;
        }

        .metric-card.highlight strong {
          color: #2d6a4f;
        }

        .metric-card small {
          font-size: 9px;
          color: #2d6a4f;
          font-weight: 700;
          margin-top: 4px;
        }

        /* Hộp giải thích chỉ số */
        .metrics-explanation-card {
          background: white;
          border: 1px solid #e2e8f0;
          border-radius: 16px;
          padding: 20px;
          box-shadow: 0 4px 20px rgba(0, 0, 0, 0.02);
        }

        .metrics-explanation-card .card-header {
          display: flex;
          align-items: center;
          gap: 8px;
          color: #2d6a4f;
          border-bottom: 1px solid #e2e8f0;
          padding-bottom: 12px;
          margin-bottom: 16px;
        }

        .metrics-explanation-card .card-header h4 {
          margin: 0;
          font-size: 15px;
          font-weight: 700;
        }

        .explanation-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 20px;
        }

        .exp-item strong {
          font-size: 13px;
          color: #334155;
          display: block;
          margin-bottom: 4px;
        }

        .exp-item p {
          margin: 0;
          font-size: 12px;
          color: #64748b;
          line-height: 1.5;
        }

        .empty-compare-box {
          grid-column: 1 / -1;
          text-align: center;
          padding: 60px 24px;
          color: #64748b;
          background: white;
          border: 2px dashed #cbd5e1;
          border-radius: 20px;
        }

        .empty-icon {
          color: #cbd5e1;
          margin-bottom: 16px;
        }

        .empty-compare-box h3 {
          margin: 0 0 6px 0;
          color: #334155;
        }

        .spin-loader {
          width: 14px;
          height: 14px;
          border: 2px solid white;
          border-top-color: transparent;
          border-radius: 50%;
          animation: spin 0.8s linear infinite;
          display: inline-block;
        }

        @keyframes spin {
          to { transform: rotate(360deg); }
        }

        @media (max-width: 1024px) {
          .compare-header {
            grid-template-columns: 1fr;
          }
          .upload-compare-card {
            max-width: 480px;
          }
          .explanation-grid {
            grid-template-columns: repeat(2, 1fr);
          }
        }

        @media (max-width: 640px) {
          .compare-dashboard {
            padding: 16px;
          }
          .compare-controls {
            flex-direction: column;
            align-items: stretch;
            gap: 16px;
          }
          .opacity-slider-box {
            min-width: 100%;
          }
          .upload-compare-card {
            grid-template-columns: 1fr;
            max-width: 100%;
          }
          .explanation-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

    </div>
  );
}

function ModelColumn({
  model,
  view,
  opacity,
  previewUrl,
  isFastest,
  isHighestConfidence,
  hasResult,
  onWheel,
  onPointerDown,
  onPointerMove,
  onPointerUp,
}) {
  const [showGradcam, setShowGradcam] = useState(false);

  return (
    <article className={`model-card ${model.best ? 'best' : ''}`}>
      {/* Banner trên cùng đồng đều */}
      <div className={`model-banner ${model.best ? 'proposed' : 'compare'}`}>
        {model.best ? '🌟 MÔ HÌNH ĐỀ XUẤT' : 'MÔ HÌNH SO SÁNH'}
      </div>
      
      {/* Header với chiều cao tối thiểu đồng nhất */}
      <div className="model-head">
        <h2>{model.name}</h2>
        <p className="model-architecture">
          {model.architecture || (model.id === 'swin_cbam' ? 'Swin-Tiny Transformer' : model.id === 'mprnet' ? 'MPR-Net Architecture' : 'EdgeNeXt Mobile')}
        </p>
      </div>

      {/* Vùng ảnh XAI */}
      <div className="xai-panel">
        <div
          className="xai-frame"
          onWheel={onWheel}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          <div
            className="xai-stack"
            style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})` }}
          >
            {model.gradcamUrl && showGradcam ? (
              <img
                className="leaf-base"
                src={model.gradcamUrl}
                alt={`${model.name} Grad-CAM`}
                style={{ opacity: 0.3 + opacity * 0.7 }}
              />
            ) : previewUrl ? (
              <img className="leaf-base" src={previewUrl} alt={`${model.name} preview`} />
            ) : (
              <div className="empty-image-placeholder">
                <ImageIcon size={32} className="placeholder-icon" />
                <span>Đang chờ hình ảnh...</span>
              </div>
            )}
            <div className="feature-grid" />
          </div>
          <div className="zoom-chip">Tỷ lệ: {Math.round(view.scale * 100)}%</div>
        </div>
      </div>

      {/* Nút toggle Grad-CAM riêng cho mô hình */}
      <div style={{ padding: '0 16px 10px 16px' }}>
        <button
          type="button"
          disabled={!hasResult || !model.gradcamUrl}
          className={`btn-toggle-gradcam ${showGradcam ? 'active' : ''}`}
          onClick={() => setShowGradcam(!showGradcam)}
          style={{
            padding: '8px 12px',
            borderRadius: '10px',
            border: showGradcam ? '1.5px solid #2d6a4f' : '1.5px solid #cbd5e1',
            background: showGradcam ? 'rgba(45, 106, 79, 0.1)' : 'white',
            color: showGradcam ? '#2d6a4f' : !hasResult ? '#cbd5e1' : '#64748b',
            fontSize: '13px',
            fontWeight: 700,
            cursor: !hasResult ? 'not-allowed' : 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            width: '100%',
            justifyContent: 'center',
            transition: 'all 0.2s',
            opacity: !hasResult ? 0.6 : 1
          }}
        >
          {showGradcam ? <EyeOff size={14} /> : <Eye size={14} />}
          {showGradcam ? 'Ẩn phân tích Grad-CAM' : 'Xem phân tích Grad-CAM'}
        </button>
      </div>

      {/* Thông tin dự đoán */}
      <section className="prediction-section">
        <div className="prediction-row">
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="prediction-label">Loài cây nhận diện</div>
            <div className="prediction-name">
              {hasResult ? model.className : <span style={{ color: '#94a3b8', fontWeight: 500 }}>Chưa có kết quả</span>}
            </div>
          </div>
          {hasResult && (
            <div className={`status-pill ${model.confidence >= 0.7 ? 'correct' : 'incorrect'}`}>
              {model.confidence >= 0.7 ? <CheckCircle2 size={12} /> : <ImageIcon size={12} />}
              {model.confidence >= 0.7 ? 'Độ tin cậy cao' : 'Độ tin cậy thấp'}
            </div>
          )}
        </div>
        
        {hasResult ? (
          <>
            <div className="confidence-head">
              <span>Độ tin cậy dự đoán</span>
              <strong>{formatPercent(model.confidence)}</strong>
            </div>
            <div className="confidence-track">
              <div className="confidence-fill" style={{ width: `${model.confidence * 100}%` }} />
            </div>
          </>
        ) : (
          <div className="confidence-placeholder">
            <div className="confidence-head" style={{ opacity: 0.5 }}>
              <span>Độ tin cậy dự đoán</span>
              <strong>0.0%</strong>
            </div>
            <div className="confidence-track" style={{ opacity: 0.3 }}>
              <div className="confidence-fill" style={{ width: '0%' }} />
            </div>
          </div>
        )}
      </section>

      {/* Danh sách thông số chi tiết */}
      <section className="metrics-list">
        <MetricCard
          icon={Timer}
          label="Thời gian xử lý"
          value={hasResult ? model.inferenceMs : 0}
          unit=" ms"
          highlight={hasResult && isFastest}
          hint="Nhanh nhất"
        />
        <MetricCard
          icon={Gauge}
          label="Độ chính xác (Top-1)"
          value={model.accuracy * 100}
          unit="%"
          highlight={model.best}
          hint="Tốt nhất"
        />
        <MetricCard icon={Layers3} label="Dung lượng" value={model.sizeMb} unit=" MB" />
        <MetricCard icon={Cpu} label="Tham số" value={model.paramsM} unit=" M" />
      </section>

    </article>
  );
}

function MetricCard({ icon: Icon, label, value, unit, highlight, hint }) {
  return (
    <div className={`metric-card ${highlight ? 'highlight' : ''}`}>
      <span><Icon size={12} /> {label}</span>
      <strong>{value > 0 ? `${value.toFixed(1)}${unit}` : `–`}</strong>
      {highlight && <small>{hint}</small>}
    </div>
  );
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function formatPercent(value) {
  return `${(value * 100).toFixed(1)}%`;
}
