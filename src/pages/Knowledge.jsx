import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { Search, BookOpen, Loader, Sparkles, AlertTriangle, ArrowRight, CornerDownRight, ChevronRight } from 'lucide-react';
import { knowledgeApi } from '../api/knowledge';
export default function Knowledge() {
  const [searchParams] = useSearchParams();
  const [keyword, setKeyword] = useState('');
  const [searchMode, setSearchMode] = useState('name'); // 'name' hoặc 'symptom'
  const [results, setResults] = useState([]);
  const [selectedPlant, setSelectedPlant] = useState(null);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [status, setStatus] = useState(null);
  
  // Phân trang
  const [skip, setSkip] = useState(0);
  const limit = 10;
  const [hasMore, setHasMore] = useState(true);

  // Tải danh sách cây thuốc ban đầu
  const loadInitialPlants = async () => {
    setLoading(true);
    try {
      const res = await knowledgeApi.getAll(0, limit);
      const data = res.data.data || [];
      setResults(data);
      setSkip(data.length);
      setHasMore(data.length >= limit);
      if (data.length > 0) {
        setSelectedPlant(data[0]);
      }
    } catch {
      toast.error('Không thể kết nối cơ sở dữ liệu cây thuốc');
    } finally {
      setLoading(false);
    }
  };

  // Hàm thực hiện tìm kiếm chính
  const performSearch = async (kw, mode, isNewSearch = true) => {
    const q = kw.trim();
    if (!q) {
      loadInitialPlants();
      return;
    }
    
    if (isNewSearch) {
      setLoading(true);
      setSkip(0);
    } else {
      setLoadingMore(true);
    }

    const currentSkip = isNewSearch ? 0 : skip;

    try {
      const res = await knowledgeApi.search(q, mode, currentSkip, limit);
      const data = res.data.data || [];

      if (isNewSearch) {
        setResults(data);
        setSkip(data.length);
        setHasMore(data.length >= limit);
        setSelectedPlant(data.length > 0 ? data[0] : null);
      } else {
        setResults(prev => [...prev, ...data]);
        setSkip(prev => prev + data.length);
        setHasMore(data.length >= limit);
      }
    } catch {
      toast.error('Lỗi tìm kiếm');
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  // Lắng nghe thay đổi query từ URL khi chuyển từ trang nhận diện sang
  useEffect(() => {
    const q = searchParams.get('q');
    if (q) {
      setKeyword(q);
      setSearchMode('name'); // Mặc định tìm theo tên khi chuyển sang
      performSearch(q, 'name', true);
    } else {
      loadInitialPlants();
    }
  }, [searchParams]);

  useEffect(() => {
    // Lấy trạng thái DB một lần khi mount
    knowledgeApi.getStatus()
      .then(r => setStatus(r.data))
      .catch(() => {});
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    performSearch(keyword, searchMode, true);
  };

  const handleLoadMore = () => {
    if (keyword.trim()) {
      performSearch(keyword, searchMode, false);
    } else {
      // Load more cho danh sách mặc định
      setLoadingMore(true);
      knowledgeApi.getAll(skip, limit)
        .then(res => {
          const data = res.data.data || [];
          setResults(prev => [...prev, ...data]);
          setSkip(prev => prev + data.length);
          setHasMore(data.length >= limit);
        })
        .catch(() => toast.error('Lỗi tải thêm dữ liệu'))
        .finally(() => setLoadingMore(false));
    }
  };

  const handleModeChange = (mode) => {
    setSearchMode(mode);
    performSearch(keyword, mode, true);
  };

  return (
    <div className="page-wrapper knowledge-page">
      <div className="container" style={{ padding: '40px 24px', maxWidth: '1440px', margin: '0 auto' }}>
        
        {/* Header */}
        <div className="knowledge-header">
          <div>
            <div className="kicker-badge">
              <BookOpen size={14} />
              <span>Thư Viện Dược Liệu</span>
            </div>
            <h1>Tra cứu Tri thức Cây thuốc</h1>
            <p className="subtitle">Khám phá và tìm kiếm thông tin chi tiết về hơn 500 loài thảo dược trong cơ sở dữ liệu y học cổ truyền Việt Nam</p>
          </div>
          {status && (
            <div className="db-status-wrap">
              <span className="badge badge-green">
                ● MySQL Connection OK
              </span>
              <span className="badge badge-gray">
                Tổng số: {status.total_plants || 518} loài
              </span>
            </div>
          )}
        </div>

        {/* Search Block */}
        <form onSubmit={handleSearchSubmit} className="search-form-card">
          {/* Mode Switcher */}
          <div className="mode-tabs">
            <button
              type="button"
              className={`mode-btn ${searchMode === 'name' ? 'active' : ''}`}
              onClick={() => handleModeChange('name')}
            >
              <Sparkles size={14} />
              Tìm theo Tên cây thuốc
            </button>
            <button
              type="button"
              className={`mode-btn ${searchMode === 'symptom' ? 'active' : ''}`}
              onClick={() => handleModeChange('symptom')}
            >
              <AlertTriangle size={14} />
              Tìm theo Triệu chứng / Công năng
            </button>
          </div>

          {/* Search Inputs */}
          <div className="search-input-group">
            <div className="input-with-icon">
              <Search className="search-icon" size={20} />
              <input
                className="custom-search-input"
                placeholder={
                  searchMode === 'name'
                    ? 'Nhập tên cây thuốc, tên khác hoặc tên khoa học (Ví dụ: đinh lăng, ngải cứu...)'
                    : 'Nhập triệu chứng bệnh hoặc công dụng (Ví dụ: ho, đau bụng, giải độc, hạ sốt...)'
                }
                value={keyword}
                onChange={e => setKeyword(e.target.value)}
              />
              {keyword && (
                <button
                  type="button"
                  className="clear-btn"
                  onClick={() => {
                    setKeyword('');
                    loadInitialPlants();
                  }}
                >
                  ✕
                </button>
              )}
            </div>
            <button type="submit" className="custom-submit-btn" disabled={loading}>
              {loading ? <Loader size={16} className="spin-icon" /> : 'Tìm kiếm'}
            </button>
          </div>
        </form>

        {/* Results Workspace */}
        {loading && results.length === 0 ? (
          <div className="center-loader">
            <Loader size={48} className="spin-icon" />
            <p>Đang tải dữ liệu từ máy chủ...</p>
          </div>
        ) : (
          <div className="knowledge-layout">
            
            {/* Left side: Plant list */}
            <div className="plant-list-column">
              <div className="list-header">
                <h3>Danh sách loài ({results.length})</h3>
                {keyword && <span className="search-tag">Từ khóa: "{keyword}"</span>}
              </div>

              {results.length === 0 ? (
                <div className="empty-results-box">
                  <BookOpen size={40} className="empty-icon" />
                  <h4>Không tìm thấy loài cây thuốc nào</h4>
                  <p>Hãy thử lại với từ khóa khác hoặc chuyển chế độ tìm kiếm phù hợp</p>
                </div>
              ) : (
                <div className="list-scroll-area">
                  {results.map((plant, index) => {
                    const tenCay = plant.ten_cay || 'Chưa rõ tên';
                    const tenKhoa = plant.ten_khoa_hoc || '';
                    const ho = plant.ho || '';
                    const isSelected = selectedPlant && selectedPlant.id === plant.id;

                    return (
                      <div
                        key={plant.id || index}
                        className={`plant-list-item ${isSelected ? 'active' : ''}`}
                        onClick={() => setSelectedPlant(plant)}
                      >
                        <div className="plant-item-avatar">
                          <BookOpen size={16} />
                        </div>
                        <div className="plant-item-meta">
                          <h4 className="plant-title">{tenCay}</h4>
                          {tenKhoa && <p className="plant-sub">{tenKhoa}</p>}
                          {ho && <span className="plant-family-tag">{ho}</span>}
                        </div>
                        <ChevronRight className="arrow-indicator" size={16} />
                      </div>
                    );
                  })}

                  {/* Load more button */}
                  {hasMore && (
                    <button
                      type="button"
                      className="load-more-btn"
                      onClick={handleLoadMore}
                      disabled={loadingMore}
                    >
                      {loadingMore ? (
                        <>
                          <Loader size={14} className="spin-icon" /> Đang tải...
                        </>
                      ) : (
                        <>
                          Tải thêm cây thuốc <ArrowRight size={14} />
                        </>
                      )}
                    </button>
                  )}
                  
                  {!hasMore && results.length > 0 && (
                    <div className="no-more-data">
                      Đã hiển thị toàn bộ danh sách kết quả.
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Right side: Detail View */}
            <div className="plant-detail-column">
              {selectedPlant ? (
                <div className="plant-detail-card">
                  {/* Hero card header */}
                  <div className="detail-hero">
                    <div className="hero-top">
                      <h2>{selectedPlant.ten_cay}</h2>
                      {selectedPlant.stt && <span className="stt-badge">STT: {selectedPlant.stt}</span>}
                    </div>
                    {selectedPlant.ten_khoa_hoc && (
                      <p className="sci-name">{selectedPlant.ten_khoa_hoc}</p>
                    )}
                    {selectedPlant.ho && (
                      <div className="family-badge-row">
                        <CornerDownRight size={14} />
                        <span>Họ thực vật: <strong>{selectedPlant.ho}</strong></span>
                      </div>
                    )}
                  </div>

                  {/* Detailed sections */}
                  <div className="detail-sections-grid">
                    {selectedPlant.ten_khac && (
                      <div className="detail-section-box">
                        <div className="section-label blue-theme">Tên gọi khác</div>
                        <div className="section-body">{selectedPlant.ten_khac}</div>
                      </div>
                    )}

                    {selectedPlant.bo_phan_dung && (
                      <div className="detail-section-box">
                        <div className="section-label green-theme">Bộ phận dùng</div>
                        <div className="section-body">{selectedPlant.bo_phan_dung}</div>
                      </div>
                    )}

                    {selectedPlant.cong_nang_chu_tri && (
                      <div className="detail-section-box">
                        <div className="section-label red-theme">Công năng – Chủ trị</div>
                        <div className="section-body highlight-text">{selectedPlant.cong_nang_chu_tri}</div>
                      </div>
                    )}

                    {selectedPlant.lieu_luong_cach_dung && (
                      <div className="detail-section-box">
                        <div className="section-label purple-theme">Liều lượng & Cách dùng</div>
                        <div className="section-body">{selectedPlant.lieu_luong_cach_dung}</div>
                      </div>
                    )}

                    {selectedPlant.chu_y && (
                      <div className="detail-section-box alert-theme">
                        <div className="section-label orange-theme">Lưu ý / Kiêng kỵ</div>
                        <div className="section-body alert-text">{selectedPlant.chu_y}</div>
                      </div>
                    )}

                    {selectedPlant.mo_ta_cay && (
                      <div className="detail-section-box">
                        <div className="section-label teal-theme">Mô tả hình thái</div>
                        <div className="section-body">{selectedPlant.mo_ta_cay}</div>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="select-plant-prompt">
                  <BookOpen size={48} style={{ opacity: 0.2, marginBottom: 16 }} />
                  <h3>Chi tiết cây thuốc</h3>
                  <p>Chọn một cây thuốc ở danh sách bên trái để xem đầy đủ thông tin chi tiết về tính năng dược liệu, liều dùng và cách dùng.</p>
                </div>
              )}
            </div>

          </div>
        )}
      </div>

      {/* Premium CSS styles specifically for Knowledge page */}
      <style>{`
        .knowledge-page {
          min-height: calc(100vh - var(--navbar-h, 72px));
          background: #f8fafc;
        }

        .knowledge-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: 28px;
          flex-wrap: wrap;
          gap: 16px;
        }

        .knowledge-header h1 {
          font-size: 32px;
          font-weight: 800;
          color: #0f172a;
          margin: 6px 0 8px;
        }

        .knowledge-header .subtitle {
          color: #64748b;
          font-size: 15px;
          max-width: 700px;
        }

        .kicker-badge {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 6px 12px;
          background: #d8f3dc;
          color: #2d6a4f;
          border-radius: 999px;
          font-size: 12px;
          font-weight: 700;
        }

        .db-status-wrap {
          display: flex;
          gap: 8px;
          align-items: center;
          flex-wrap: wrap;
        }

        .search-form-card {
          background: #ffffff;
          border: 1px solid #e2e8f0;
          border-radius: 16px;
          padding: 20px;
          box-shadow: 0 4px 20px rgba(0, 0, 0, 0.03);
          margin-bottom: 30px;
        }

        .mode-tabs {
          display: flex;
          gap: 12px;
          margin-bottom: 16px;
          border-bottom: 1px solid #e2e8f0;
          padding-bottom: 12px;
          flex-wrap: wrap;
        }

        .mode-btn {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 8px 16px;
          border: 1px solid transparent;
          background: transparent;
          color: #64748b;
          font-size: 14px;
          font-weight: 600;
          border-radius: 8px;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .mode-btn:hover {
          background: #f1f5f9;
          color: #334155;
        }

        .mode-btn.active {
          background: #2d6a4f;
          color: #ffffff;
        }

        .search-input-group {
          display: flex;
          gap: 12px;
        }

        .input-with-icon {
          position: relative;
          flex: 1;
          display: flex;
          align-items: center;
        }

        .search-icon {
          position: absolute;
          left: 14px;
          color: #94a3b8;
          pointer-events: none;
        }

        .custom-search-input {
          width: 100%;
          padding: 12px 14px 12px 46px;
          border: 1.5px solid #cbd5e1;
          border-radius: 10px;
          font-size: 14px;
          outline: none;
          transition: border-color 0.2s;
        }

        .custom-search-input:focus {
          border-color: #2d6a4f;
          box-shadow: 0 0 0 3px rgba(45, 106, 79, 0.12);
        }

        .clear-btn {
          position: absolute;
          right: 14px;
          background: transparent;
          border: none;
          color: #94a3b8;
          font-size: 14px;
          cursor: pointer;
        }

        .clear-btn:hover {
          color: #475569;
        }

        .custom-submit-btn {
          background: #2d6a4f;
          color: white;
          border: none;
          padding: 0 24px;
          font-weight: 600;
          font-size: 14px;
          border-radius: 10px;
          cursor: pointer;
          transition: background 0.2s;
          display: flex;
          align-items: center;
          justify-content: center;
          min-width: 100px;
        }

        .custom-submit-btn:hover {
          background: #1b4332;
        }

        .knowledge-layout {
          display: grid;
          grid-template-columns: 360px 1fr;
          gap: 24px;
          align-items: start;
        }

        .plant-list-column {
          background: white;
          border: 1px solid #e2e8f0;
          border-radius: 16px;
          overflow: hidden;
          box-shadow: 0 4px 20px rgba(0, 0, 0, 0.02);
        }

        .list-header {
          padding: 16px;
          border-bottom: 1px solid #e2e8f0;
          background: #f8fafc;
        }

        .list-header h3 {
          margin: 0;
          font-size: 16px;
          font-weight: 700;
          color: #0f172a;
        }

        .search-tag {
          display: inline-block;
          margin-top: 6px;
          font-size: 12px;
          color: #2d6a4f;
          font-weight: 600;
        }

        .list-scroll-area {
          max-height: 600px;
          overflow-y: auto;
          padding: 12px;
        }

        .plant-list-item {
          display: flex;
          align-items: center;
          padding: 12px;
          border-radius: 10px;
          margin-bottom: 8px;
          cursor: pointer;
          transition: all 0.2s ease;
          border: 1.5px solid transparent;
        }

        .plant-list-item:hover {
          background: #f1f5f9;
        }

        .plant-list-item.active {
          background: #d8f3dc;
          border-color: rgba(45, 106, 79, 0.2);
        }

        .plant-item-avatar {
          width: 36px;
          height: 36px;
          background: rgba(45, 106, 79, 0.1);
          color: #2d6a4f;
          border-radius: 8px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          margin-right: 12px;
        }

        .plant-list-item.active .plant-item-avatar {
          background: #2d6a4f;
          color: white;
        }

        .plant-item-meta {
          flex: 1;
          min-width: 0;
        }

        .plant-title {
          margin: 0 0 3px;
          font-size: 14px;
          font-weight: 700;
          color: #1e293b;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .plant-sub {
          margin: 0 0 6px;
          font-size: 12px;
          color: #64748b;
          font-style: italic;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .plant-family-tag {
          font-size: 10px;
          background: #f1f5f9;
          color: #64748b;
          padding: 2px 6px;
          border-radius: 4px;
          font-weight: 600;
        }

        .plant-list-item.active .plant-family-tag {
          background: rgba(45, 106, 79, 0.15);
          color: #1b4332;
        }

        .arrow-indicator {
          color: #94a3b8;
          margin-left: 8px;
          transition: transform 0.2s;
        }

        .plant-list-item:hover .arrow-indicator {
          transform: translateX(3px);
          color: #2d6a4f;
        }

        .load-more-btn {
          width: 100%;
          padding: 10px;
          background: #f8fafc;
          border: 1.5px dashed #cbd5e1;
          color: #64748b;
          border-radius: 10px;
          font-weight: 600;
          font-size: 13px;
          cursor: pointer;
          margin-top: 8px;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          transition: all 0.2s;
        }

        .load-more-btn:hover {
          background: #f1f5f9;
          border-color: #2d6a4f;
          color: #2d6a4f;
        }

        .no-more-data {
          text-align: center;
          padding: 12px;
          font-size: 12px;
          color: #94a3b8;
        }

        .plant-detail-column {
          position: sticky;
          top: 20px;
        }

        .plant-detail-card {
          background: white;
          border: 1px solid #e2e8f0;
          border-radius: 16px;
          overflow: hidden;
          box-shadow: 0 4px 20px rgba(0, 0, 0, 0.02);
        }

        .detail-hero {
          background: linear-gradient(135deg, #2d6a4f, #40916c);
          padding: 24px;
          color: white;
        }

        .hero-top {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 12px;
        }

        .detail-hero h2 {
          font-size: 26px;
          font-weight: 800;
          margin: 0;
          color: white;
        }

        .stt-badge {
          background: rgba(255, 255, 255, 0.2);
          padding: 4px 10px;
          border-radius: 20px;
          font-size: 12px;
          font-weight: 700;
        }

        .sci-name {
          font-size: 16px;
          font-style: italic;
          color: #d8f3dc;
          margin: 6px 0 12px;
          font-weight: 500;
        }

        .family-badge-row {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          background: white;
          color: #2d6a4f;
          padding: 6px 14px;
          border-radius: 20px;
          font-size: 13px;
          font-weight: 500;
        }

        .detail-sections-grid {
          padding: 24px;
          display: grid;
          grid-template-columns: 1fr;
          gap: 20px;
          max-height: 520px;
          overflow-y: auto;
        }

        .detail-section-box {
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 12px;
          padding: 16px;
        }

        .detail-section-box.alert-theme {
          background: #fffbeb;
          border-color: #fde68a;
        }

        .section-label {
          font-size: 12px;
          font-weight: 800;
          text-transform: uppercase;
          letter-spacing: 0.8px;
          margin-bottom: 6px;
        }

        .section-label.blue-theme { color: #2563eb; }
        .section-label.green-theme { color: #16a34a; }
        .section-label.red-theme { color: #dc2626; }
        .section-label.purple-theme { color: #9333ea; }
        .section-label.orange-theme { color: #d97706; }
        .section-label.teal-theme { color: #0d9488; }

        .section-body {
          font-size: 14px;
          line-height: 1.6;
          color: #334155;
        }

        .highlight-text {
          color: #0f172a;
          font-weight: 500;
        }

        .alert-text {
          color: #92400e;
        }

        .select-plant-prompt {
          height: 380px;
          background: white;
          border: 1px dashed #cbd5e1;
          border-radius: 16px;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 24px;
          text-align: center;
          color: #64748b;
        }

        .select-plant-prompt h3 {
          margin: 0 0 8px;
          color: #334155;
          font-weight: 700;
        }

        .select-plant-prompt p {
          max-width: 320px;
          font-size: 13px;
        }

        .empty-results-box {
          text-align: center;
          padding: 40px 16px;
          color: #64748b;
        }

        .empty-icon {
          opacity: 0.3;
          margin-bottom: 12px;
        }

        .empty-results-box h4 {
          margin: 0 0 6px;
          color: #334155;
        }

        .empty-results-box p {
          font-size: 12px;
          max-width: 200px;
          margin: 0 auto;
        }

        .center-loader {
          text-align: center;
          padding: 80px 24px;
          color: #64748b;
        }

        .center-loader p {
          margin-top: 12px;
          font-size: 14px;
        }

        .spin-icon {
          animation: spin 1s linear infinite;
        }

        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        @media (max-width: 1024px) {
          .knowledge-layout {
            grid-template-columns: 1fr;
          }
          .plant-detail-column {
            position: static;
          }
          .list-scroll-area {
            max-height: 300px;
          }
        }
      `}</style>
    </div>
  );
}
