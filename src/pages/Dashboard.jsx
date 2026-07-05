import { useState, useEffect } from 'react';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { userApi } from '../api/knowledge';
import { predictApi } from '../api/predict';
import useAuthStore from '../store/useAuthStore';
import { useNavigate } from 'react-router-dom';
import { History, BarChart2, GitCompare, Trash2 } from 'lucide-react';

const COLORS = ['#2D6A4F', '#52B788', '#95D5B2', '#B7E4C7', '#D8F3DC'];

export default function Dashboard() {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [tab, setTab] = useState('history');
  const [history, setHistory] = useState([]);
  const [models, setModels] = useState([]);
  const [loading, setLoading] = useState(true);

  const isAdmin = user?.role === 'admin';
  const activeTab = isAdmin ? tab : 'history';
  const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000';

  useEffect(() => {
    if (!user) { navigate('/login'); return; }
    Promise.all([
      userApi.getHistory(100).then(r => setHistory(r.data)),
      predictApi.getModels().then(r => setModels(r.data)),
    ]).finally(() => setLoading(false));
  }, [user]);

  // Thống kê phân bố loài
  const classStats = history.reduce((acc, h) => {
    if (h.is_unknown === 'true' || h.is_unknown === true) return acc;
    const cls = h.predicted_class;
    acc[cls] = (acc[cls] || 0) + 1;
    return acc;
  }, {});
  const pieData = Object.entries(classStats).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([name, value]) => ({ name, value }));

  // Phân phối confidence
  const confData = [
    { name: 'Chắc chắn (≥80%)', value: history.filter(h => h.confidence >= 0.8).length },
    { name: 'Có thể (50-80%)', value: history.filter(h => h.confidence >= 0.5 && h.confidence < 0.8).length },
    { name: 'Không rõ (<50%)', value: history.filter(h => h.confidence < 0.5).length },
  ].filter(d => d.value > 0);

  if (loading) return (
    <div className="page-wrapper flex items-center justify-center">
      <span className="spinner spinner-lg" />
    </div>
  );

  return (
    <div className="page-wrapper">
      <div className="container" style={{ padding: '40px 24px' }}>
        <div style={{ marginBottom: 32 }}>
          <h1 style={{ marginBottom: 8 }}>Dashboard</h1>
          <p>Xin chào, <strong>{user?.full_name || user?.username}</strong> 👋</p>
        </div>

        {/* Summary stats */}
        <div className="grid-4" style={{ marginBottom: 32 }}>
          <div className="stat-card">
            <div className="stat-value">{history.length}</div>
            <div className="stat-label">Tổng lần nhận diện</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{history.filter(h => h.confidence >= 0.8).length}</div>
            <div className="stat-label">Nhận diện chắc chắn</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{history.length > 0 ? ((history.reduce((s, h) => s + h.confidence, 0) / history.length) * 100).toFixed(1) : 0}%</div>
            <div className="stat-label">Confidence trung bình</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{Object.keys(classStats).length}</div>
            <div className="stat-label">Số loài đã nhận diện</div>
          </div>
        </div>

        {/* Tabs */}
        {isAdmin && (
          <div className="tabs" style={{ marginBottom: 24 }}>
            <button className={`tab-btn ${tab === 'history' ? 'active' : ''}`} onClick={() => setTab('history')}><History size={14} style={{ display: 'inline', marginRight: 6 }} />Lịch sử</button>
            <button className={`tab-btn ${tab === 'stats' ? 'active' : ''}`} onClick={() => setTab('stats')}><BarChart2 size={14} style={{ display: 'inline', marginRight: 6 }} />Thống kê</button>
            <button className={`tab-btn ${tab === 'models' ? 'active' : ''}`} onClick={() => setTab('models')}><GitCompare size={14} style={{ display: 'inline', marginRight: 6 }} />So sánh Model</button>
          </div>
        )}

        {/* Tab: History */}
        {activeTab === 'history' && (
          <div>
            {history.length === 0 ? (
              <div className="empty-state" style={{ minHeight: 300 }}>
                <History size={48} className="empty-state-icon" />
                <h3>Chưa có lịch sử nhận diện</h3>
                <p className="text-sm">Thử nhận diện ảnh cây thuốc đầu tiên của bạn</p>
              </div>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Ảnh</th>
                      <th>Loài cây</th>
                      <th>Độ tin cậy</th>
                      <th>Mô hình</th>
                      <th>Thời gian (ms)</th>
                      <th>Ngày</th>
                    </tr>
                  </thead>
                  <tbody>
                    {history.map(h => (
                      <tr key={h.id}>
                        <td>
                          <img
                            src={`${API_BASE}${h.image_path}`}
                            alt={h.predicted_class}
                            style={{ width: 48, height: 48, objectFit: 'cover', borderRadius: 8 }}
                            onError={e => { e.target.style.display = 'none'; }}
                          />
                        </td>
                        <td>
                          <span style={{ fontWeight: 600 }}>{h.predicted_class}</span>
                          {(h.is_unknown === 'true' || h.is_unknown === true) && <span className="badge badge-red" style={{ marginLeft: 6 }}>Unknown</span>}
                        </td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <span style={{ fontWeight: 600, color: h.confidence >= 0.8 ? 'var(--success)' : h.confidence >= 0.5 ? 'var(--warning)' : 'var(--danger)' }}>
                              {(h.confidence * 100).toFixed(1)}%
                            </span>
                          </div>
                        </td>
                        <td><span className="badge badge-gray">{h.model_id || '–'}</span></td>
                        <td className="text-sm text-muted">{h.inference_time_ms?.toFixed(1) || '–'}</td>
                        <td className="text-sm text-muted">
                          {new Date(h.created_at).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Tab: Stats */}
        {activeTab === 'stats' && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
            {/* Pie chart */}
            <div className="card">
              <h4 style={{ marginBottom: 16 }}>Phân bố loài nhận diện</h4>
              {pieData.length > 0 ? (
                <ResponsiveContainer width="100%" height={280}>
                  <PieChart>
                    <Pie data={pieData} cx="50%" cy="50%" innerRadius={60} outerRadius={100} dataKey="value" label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                      {pieData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              ) : <p className="text-muted text-sm">Chưa có dữ liệu</p>}
            </div>

            {/* Bar confidence */}
            <div className="card">
              <h4 style={{ marginBottom: 16 }}>Phân phối Độ tin cậy</h4>
              {confData.length > 0 ? (
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={confData}>
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="value" fill="var(--primary)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : <p className="text-muted text-sm">Chưa có dữ liệu</p>}
            </div>

            {/* Top classes table */}
            <div className="card" style={{ gridColumn: '1 / -1' }}>
              <h4 style={{ marginBottom: 16 }}>Top loài được nhận diện nhiều nhất</h4>
              {pieData.length > 0 ? (
                <div className="table-wrap">
                  <table>
                    <thead><tr><th>#</th><th>Loài</th><th>Số lần</th><th>Tỷ lệ</th></tr></thead>
                    <tbody>
                      {pieData.map((d, i) => (
                        <tr key={i}>
                          <td className="text-muted text-sm">#{i + 1}</td>
                          <td style={{ fontWeight: 600 }}>{d.name}</td>
                          <td>{d.value}</td>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              <div style={{ flex: 1, height: 6, background: 'var(--surface-2)', borderRadius: 99, overflow: 'hidden', maxWidth: 100 }}>
                                <div style={{ height: '100%', width: `${(d.value / history.length * 100)}%`, background: 'var(--primary)', borderRadius: 99 }} />
                              </div>
                              <span className="text-sm">{(d.value / history.length * 100).toFixed(0)}%</span>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : <p className="text-muted text-sm">Chưa có dữ liệu</p>}
            </div>
          </div>
        )}

        {/* Tab: Model Benchmark */}
        {activeTab === 'models' && (
          <div>
            <div className="table-wrap" style={{ marginBottom: 24 }}>
              <table>
                <thead>
                  <tr>
                    <th>Mô hình</th>
                    <th>Trạng thái</th>
                    <th>Top-1 Acc</th>
                    <th>Top-5 Acc</th>
                    <th>Kích thước</th>
                    <th>Params</th>
                    <th>FLOPs</th>
                    <th>Avg Inference</th>
                  </tr>
                </thead>
                <tbody>
                  {models.map(m => (
                    <tr key={m.model_id}>
                      <td>
                        <div style={{ fontWeight: 700 }}>{m.model_name}</div>
                        <div className="text-xs text-muted">{m.description}</div>
                        {m.is_default && <span className="badge badge-green" style={{ marginTop: 4 }}>Mặc định</span>}
                      </td>
                      <td>
                        <span className={`badge ${m.is_loaded ? 'badge-green' : m.is_demo ? 'badge-yellow' : 'badge-red'}`}>
                          {m.is_loaded ? '● Loaded' : m.is_demo ? '⚠ Demo' : '✕ Chưa load'}
                        </span>
                      </td>
                      <td style={{ fontWeight: 600, color: 'var(--primary)' }}>{((m.top1_accuracy || 0) * 100).toFixed(1)}%</td>
                      <td>{((m.top5_accuracy || 0) * 100).toFixed(1)}%</td>
                      <td>{m.model_size_mb}MB</td>
                      <td>{m.params_million}M</td>
                      <td>{m.flops_gflops}G</td>
                      <td>{m.avg_inference_ms}ms</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Bar chart comparison */}
            {models.length > 0 && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
                <div className="card">
                  <h4 style={{ marginBottom: 16 }}>Độ chính xác Top-1 (%)</h4>
                  <ResponsiveContainer width="100%" height={200}>
                    <BarChart data={models.map(m => ({ name: m.model_name.replace('MPR-Net ', '').replace(' (Proposed)', ''), acc: parseFloat(((m.top1_accuracy || 0) * 100).toFixed(1)) }))}>
                      <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                      <YAxis domain={[0, 100]} />
                      <Tooltip />
                      <Bar dataKey="acc" fill="var(--primary)" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <div className="card">
                  <h4 style={{ marginBottom: 16 }}>Thời gian Inference (ms)</h4>
                  <ResponsiveContainer width="100%" height={200}>
                    <BarChart data={models.map(m => ({ name: m.model_name.replace('MPR-Net ', '').replace(' (Proposed)', ''), ms: m.avg_inference_ms }))}>
                      <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="ms" fill="var(--accent)" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
