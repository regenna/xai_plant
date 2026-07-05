import { useState, useRef, useEffect } from 'react';
import { X, Crop, Move } from 'lucide-react';

export default function ImageCropperModal({ imageUrl, onCropComplete, onClose }) {
  const [imageSize, setImageSize] = useState({ width: 0, height: 0 });
  const [renderedSize, setRenderedSize] = useState({ width: 0, height: 0 });
  const [crop, setCrop] = useState({ x: 50, y: 50, width: 200, height: 200 });
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  
  const imgRef = useRef(null);
  const containerRef = useRef(null);
  
  const dragStart = useRef({ x: 0, y: 0 });
  const cropStart = useRef({ x: 0, y: 0, width: 0, height: 0 });

  // Giới hạn kích thước tối thiểu trong không gian điểm ảnh thực tế của ảnh gốc (ví dụ: 224x224)
  const MIN_ORIGINAL_RESOLUTION = 224;

  useEffect(() => {
    const handleMouseUp = () => {
      setIsDragging(false);
      setIsResizing(false);
    };

    window.addEventListener('mouseup', handleMouseUp);
    window.addEventListener('touchend', handleMouseUp);
    return () => {
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('touchend', handleMouseUp);
    };
  }, []);

  const handleImageLoad = (e) => {
    const img = e.target;
    const naturalWidth = img.naturalWidth;
    const naturalHeight = img.naturalHeight;
    setImageSize({ width: naturalWidth, height: naturalHeight });

    const rect = img.getBoundingClientRect();
    setRenderedSize({ width: rect.width, height: rect.height });

    // Khởi tạo khung cắt nằm ở trung tâm
    const initialWidth = Math.min(rect.width * 0.7, 250);
    const initialHeight = Math.min(rect.height * 0.7, 250);
    setCrop({
      x: (rect.width - initialWidth) / 2,
      y: (rect.height - initialHeight) / 2,
      width: initialWidth,
      height: initialHeight
    });
  };

  // Tính toán giới hạn kích thước tối thiểu trên giao diện hiển thị dựa trên kích thước ảnh gốc
  const getMinRenderedSize = () => {
    if (!imageSize.width || !renderedSize.width) return 50;
    const scaleX = imageSize.width / renderedSize.width;
    return Math.max(50, MIN_ORIGINAL_RESOLUTION / scaleX);
  };

  const handleDragStart = (e) => {
    e.preventDefault();
    const clientX = e.clientX || e.touches?.[0]?.clientX;
    const clientY = e.clientY || e.touches?.[0]?.clientY;

    setIsDragging(true);
    dragStart.current = { x: clientX, y: clientY };
    cropStart.current = { ...crop };
  };

  const handleResizeStart = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const clientX = e.clientX || e.touches?.[0]?.clientX;
    const clientY = e.clientY || e.touches?.[0]?.clientY;

    setIsResizing(true);
    dragStart.current = { x: clientX, y: clientY };
    cropStart.current = { ...crop };
  };

  const handleMouseMove = (e) => {
    if (!isDragging && !isResizing) return;
    
    const clientX = e.clientX || e.touches?.[0]?.clientX;
    const clientY = e.clientY || e.touches?.[0]?.clientY;
    
    const dx = clientX - dragStart.current.x;
    const dy = clientY - dragStart.current.y;

    if (isDragging) {
      let newX = cropStart.current.x + dx;
      let newY = cropStart.current.y + dy;

      // Giới hạn trong vùng ảnh
      newX = Math.max(0, Math.min(newX, renderedSize.width - crop.width));
      newY = Math.max(0, Math.min(newY, renderedSize.height - crop.height));

      setCrop(prev => ({ ...prev, x: newX, y: newY }));
    } else if (isResizing) {
      const minSize = getMinRenderedSize();
      let newWidth = cropStart.current.width + dx;
      let newHeight = cropStart.current.height + dy;

      // Không cho phép vượt quá cạnh phải hoặc cạnh dưới của ảnh hiển thị
      newWidth = Math.max(minSize, Math.min(newWidth, renderedSize.width - cropStart.current.x));
      newHeight = Math.max(minSize, Math.min(newHeight, renderedSize.height - cropStart.current.y));

      setCrop(prev => ({ ...prev, width: newWidth, height: newHeight }));
    }
  };

  const handleApplyCrop = () => {
    const scaleX = imageSize.width / renderedSize.width;
    const scaleY = imageSize.height / renderedSize.height;

    // Tọa độ cắt thực tế trên ảnh gốc
    const realX = crop.x * scaleX;
    const realY = crop.y * scaleY;
    const realW = crop.width * scaleX;
    const realH = crop.height * scaleY;

    // Kiểm tra độ phân giải thực tế trước khi cắt
    if (realW < MIN_ORIGINAL_RESOLUTION || realH < MIN_ORIGINAL_RESOLUTION) {
      alert(`Độ phân giải vùng cắt quá nhỏ (${Math.round(realW)}x${Math.round(realH)}). Yêu cầu tối thiểu là ${MIN_ORIGINAL_RESOLUTION}x${MIN_ORIGINAL_RESOLUTION} để AI hoạt động tốt.`);
      return;
    }

    const canvas = document.createElement('canvas');
    canvas.width = realW;
    canvas.height = realH;
    const ctx = canvas.getContext('2d');

    const image = new Image();
    image.crossOrigin = "anonymous";
    image.src = imageUrl;
    image.onload = () => {
      ctx.drawImage(
        image,
        realX, realY, realW, realH, // vùng nguồn
        0, 0, realW, realH          // vùng đích
      );
      
      canvas.toBlob((blob) => {
        if (blob) {
          const croppedFile = new File([blob], 'cropped_image.jpg', { type: 'image/jpeg' });
          onCropComplete(croppedFile);
        }
      }, 'image/jpeg', 0.9);
    };
  };

  return (
    <div className="cropper-overlay" onMouseMove={handleMouseMove} onTouchMove={handleMouseMove}>
      <div className="cropper-container">
        <div className="cropper-header">
          <h3>Chỉnh sửa / Cắt ảnh</h3>
          <button className="close-btn" onClick={onClose}><X size={20} /></button>
        </div>
        
        <div className="cropper-body" ref={containerRef}>
          <div className="image-wrapper" style={{ position: 'relative', display: 'inline-block' }}>
            <img 
              ref={imgRef}
              src={imageUrl} 
              alt="To crop" 
              onLoad={handleImageLoad}
              style={{ maxWidth: '100%', maxHeight: '60vh', display: 'block', userSelect: 'none', pointerEvents: 'none' }}
            />
            
            {/* Lớp phủ tối che xung quanh khung cắt */}
            {renderedSize.width > 0 && (
              <div 
                className="crop-box"
                style={{
                  position: 'absolute',
                  left: crop.x,
                  top: crop.y,
                  width: crop.width,
                  height: crop.height,
                  border: '2px solid #22c55e', // Green border
                  boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.5)',
                  cursor: 'move'
                }}
                onMouseDown={handleDragStart}
                onTouchStart={handleDragStart}
              >
                {/* Tay cầm điều chỉnh kích thước ở góc dưới bên phải */}
                <div 
                  className="crop-resize-handle"
                  style={{
                    position: 'absolute',
                    right: -6,
                    bottom: -6,
                    width: 14,
                    height: 14,
                    backgroundColor: '#22c55e',
                    border: '2px solid white',
                    borderRadius: '50%',
                    cursor: 'se-resize'
                  }}
                  onMouseDown={handleResizeStart}
                  onTouchStart={handleResizeStart}
                />
              </div>
            )}
          </div>
        </div>

        <div className="cropper-footer">
          <div className="info-text">
            Kích thước vùng cắt hiện tại: {Math.round(crop.width * (imageSize.width / renderedSize.width) || 0)} x {Math.round(crop.height * (imageSize.height / renderedSize.height) || 0)} px
            <br />
            <span style={{ fontSize: '11px', color: '#888' }}>(Yêu cầu tối thiểu: {MIN_ORIGINAL_RESOLUTION}x{MIN_ORIGINAL_RESOLUTION} px)</span>
          </div>
          <div className="actions">
            <button className="btn btn-outline" onClick={onClose}>Hủy</button>
            <button className="btn btn-primary" onClick={handleApplyCrop}>
              <Crop size={16} /> Cắt và áp dụng
            </button>
          </div>
        </div>
      </div>

      <style>{`
        .cropper-overlay {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0,0,0,0.8);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 9999;
          padding: 20px;
        }
        .cropper-container {
          background: #ffffff;
          border-radius: 12px;
          width: 100%;
          max-width: 600px;
          display: flex;
          flex-direction: column;
          box-shadow: 0 10px 25px rgba(0,0,0,0.3);
          overflow: hidden;
        }
        .cropper-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 16px 20px;
          border-bottom: 1px solid #f3f4f6;
        }
        .cropper-header h3 {
          margin: 0;
          color: #1f2937;
        }
        .close-btn {
          background: none;
          border: none;
          cursor: pointer;
          color: #6b7280;
        }
        .cropper-body {
          padding: 20px;
          background: #111;
          display: flex;
          justify-content: center;
          align-items: center;
          overflow: hidden;
        }
        .cropper-footer {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 16px 20px;
          border-top: 1px solid #f3f4f6;
          background: #f9fafb;
          gap: 16px;
        }
        .cropper-footer .info-text {
          font-size: 13px;
          color: #4b5563;
        }
        .cropper-footer .actions {
          display: flex;
          gap: 8px;
        }
      `}</style>
    </div>
  );
}
