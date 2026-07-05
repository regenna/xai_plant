import { useEffect, useState } from 'react';
import { toast } from 'react-hot-toast';
import { Eye, ScanLine, Crop } from 'lucide-react';
import DropZone from '../components/predict/DropZone';
import ResultCard from '../components/predict/ResultCard';
import ImageCropperModal from '../components/predict/ImageCropperModal';
import { predictApi } from '../api/predict';
import useAuthStore from '../store/useAuthStore';

export default function Predict() {
  const { user } = useAuthStore();
  const isAdmin = user?.role === 'admin';
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [showCropper, setShowCropper] = useState(false);
  const [models, setModels] = useState([]);
  const [selectedModel, setSelectedModel] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [gradcam, setGradcam] = useState(null);
  const [loadingGradcam, setLoadingGradcam] = useState(false);
  const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000';

  useEffect(() => {
    predictApi.getModels()
      .then((r) => {
        setModels(r.data);
        setSelectedModel(r.data.find((m) => m.is_default)?.model_id || '');
      })
      .catch(() => {});
  }, []);

  const handleFile = (f) => {
    setFile(f);
    setPreview(URL.createObjectURL(f));
    setResult(null);
    setGradcam(null);
  };

  const handleCropComplete = (croppedFile) => {
    setFile(croppedFile);
    setPreview(URL.createObjectURL(croppedFile));
    setResult(null);
    setGradcam(null);
    setShowCropper(false);
    toast.success('Cắt ảnh thành công!');
  };

  const handlePredict = async () => {
    if (!file) return toast.error('Vui long chon anh truoc');
    setLoading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await predictApi.predict(fd, selectedModel || undefined);
      setResult(res.data);
      toast.success('Nhan dien thanh cong!');
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Loi nhan dien, thu lai sau');
    } finally {
      setLoading(false);
    }
  };

  const handleGradcam = async () => {
    if (!file) return;
    setLoadingGradcam(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await predictApi.gradcam(fd, undefined, selectedModel || undefined);
      setGradcam(res.data);
    } catch {
      toast.error('Khong the sinh Grad-CAM');
    } finally {
      setLoadingGradcam(false);
    }
  };

  return (
    <div className="page-wrapper">
      <div className="container" style={{ padding: '40px 24px' }}>
        <div style={{ marginBottom: 32 }}>
          <h1 style={{ marginBottom: 8 }}>Nhan dien Cay thuoc</h1>
          <p>Upload anh cay thuoc de AI nhan dien loai va cung cap thong tin chi tiet</p>
        </div>

        <div className="predict-layout">
          <div className="predict-left">
            <div className="card">
              <h3 style={{ marginBottom: 16 }}>Chon anh</h3>
              <DropZone onFile={handleFile} preview={preview} disabled={loading} />

              {preview && (
                <button
                  type="button"
                  className="btn btn-outline"
                  style={{ marginTop: 12, width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
                  onClick={() => setShowCropper(true)}
                  disabled={loading}
                >
                  <Crop size={16} /> Chỉnh sửa / Cắt ảnh
                </button>
              )}

              {models.length > 0 && (
                <div className="form-group" style={{ marginTop: 20 }}>
                  <label className="form-label">Mo hinh AI</label>
                  <select
                    className="form-input"
                    value={selectedModel}
                    onChange={(e) => setSelectedModel(e.target.value)}
                  >
                    {models.map((m) => (
                      <option key={m.model_id} value={m.model_id}>
                        {m.model_name} {m.is_default ? '(Mac dinh)' : ''} {!m.is_loaded ? ' - Chua load' : ''}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div style={{ display: 'flex', gap: 12, marginTop: 20, flexWrap: 'wrap' }}>
                <button
                  className="btn btn-primary"
                  onClick={handlePredict}
                  disabled={!file || loading}
                  style={{ flex: 1 }}
                >
                  {loading
                    ? <><span className="spinner spinner-sm" /> Dang nhan dien...</>
                    : <><ScanLine size={16} /> Nhan dien</>
                  }
                </button>

                {result && (
                  <button
                    className="btn btn-outline"
                    onClick={handleGradcam}
                    disabled={loadingGradcam}
                  >
                    {loadingGradcam
                      ? <><span className="spinner spinner-sm" /> Dang xu ly...</>
                      : <><Eye size={16} /> Xem Grad-CAM</>
                    }
                  </button>
                )}
              </div>

              {isAdmin && models.length > 0 && selectedModel && (() => {
                const m = models.find((x) => x.model_id === selectedModel);
                if (!m) return null;
                const top1 = m.top1_accuracy != null ? `${(m.top1_accuracy * 100).toFixed(0)}%` : 'N/A';
                const size = m.model_size_mb != null ? `${m.model_size_mb}MB` : 'Size: N/A';
                const time = m.avg_inference_ms != null ? `${m.avg_inference_ms}ms` : 'Time: N/A';
                const params = m.params_million != null ? `${m.params_million}M params` : 'Params: N/A';
                return (
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 12 }}>
                    <span className="badge badge-gray">Top-1: {top1}</span>
                    <span className="badge badge-gray">{size}</span>
                    <span className="badge badge-gray">{time}</span>
                    <span className="badge badge-gray">{params}</span>
                  </div>
                );
              })()}
            </div>

            {gradcam && (
              <div className="card" style={{ marginTop: 16 }}>
                <h4 style={{ marginBottom: 16 }}>Giai thich XAI Grad-CAM</h4>
                <div className="xai-grid">
                  <figure className="xai-figure">
                    <figcaption>Heatmap de len anh goc</figcaption>
                    <img src={`${API_BASE}${gradcam.overlay_url}`} alt="Grad-CAM heatmap overlay on original image" />
                  </figure>
                  {gradcam.bbox_url && (
                    <figure className="xai-figure">
                      <figcaption>Bounding box bao sat vung tap trung</figcaption>
                      <img src={`${API_BASE}${gradcam.bbox_url}`} alt="Bounding box around focused region" />
                    </figure>
                  )}
                </div>
                <p className="text-xs text-muted" style={{ marginTop: 8 }}>
                  Anh bounding box duoc khoanh sat vung co kich hoat manh nhat.
                </p>
              </div>
            )}
          </div>

          <div className="predict-right">
            {result ? (
              <div className="card">
                <h3 style={{ marginBottom: 20 }}>Ket qua nhan dien</h3>
                <ResultCard result={result} />
              </div>
            ) : (
              <div className="card empty-state" style={{ minHeight: 320 }}>
                <ScanLine size={48} className="empty-state-icon" />
                <h3>Ket qua se hien thi o day</h3>
                <p className="text-sm">Chon anh va nhan "Nhan dien" de bat dau</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {showCropper && preview && (
        <ImageCropperModal
          imageUrl={preview}
          onCropComplete={handleCropComplete}
          onClose={() => setShowCropper(false)}
        />
      )}

      <style>{`
        .predict-layout { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; align-items: start; }
        .predict-left, .predict-right { display: flex; flex-direction: column; gap: 0; }
        .xai-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
        .xai-figure { margin: 0; }
        .xai-figure figcaption { margin-bottom: 6px; color: var(--text-muted); font-size: 12px; }
        .xai-figure img { width: 100%; aspect-ratio: 1 / 1; object-fit: contain; border: 1px solid var(--border); border-radius: 8px; background: var(--surface-2); }
        @media (max-width: 900px) { .predict-layout { grid-template-columns: 1fr; } }
        @media (max-width: 640px) { .xai-grid { grid-template-columns: 1fr; } }
      `}</style>
    </div>
  );
}
