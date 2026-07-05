import { useDropzone } from 'react-dropzone';
import { Upload, Image as ImageIcon } from 'lucide-react';

export default function DropZone({ onFile, preview, disabled }) {
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: { 'image/jpeg': [], 'image/png': [], 'image/webp': [] },
    maxSize: 10 * 1024 * 1024, // 10MB
    multiple: false,
    disabled,
    onDropAccepted: (files) => onFile(files[0]),
  });

  return (
    <div {...getRootProps()} className={`dropzone ${isDragActive ? 'active' : ''} ${disabled ? 'disabled' : ''}`}>
      <input {...getInputProps()} />
      {preview ? (
        <div className="dropzone-preview">
          <img src={preview} alt="Preview" className="dropzone-img" />
          <p className="dropzone-change">Nhấn hoặc kéo thả để đổi ảnh</p>
        </div>
      ) : (
        <>
          {isDragActive
            ? <Upload size={48} className="dropzone-icon" />
            : <ImageIcon size={48} className="dropzone-icon" />
          }
          <p className="dropzone-text">
            {isDragActive ? 'Thả ảnh vào đây...' : 'Kéo thả ảnh hoặc nhấn để chọn'}
          </p>
          <p className="dropzone-hint">Hỗ trợ JPG, PNG, WEBP • Tối đa 10MB</p>
        </>
      )}
      <style>{`
        .dropzone.disabled { opacity: 0.5; cursor: not-allowed; pointer-events: none; }
        .dropzone-preview { display: flex; flex-direction: column; align-items: center; gap: 12px; }
        .dropzone-img { max-height: 280px; border-radius: 8px; object-fit: contain; }
        .dropzone-change { font-size: 13px; color: var(--text-muted); }
      `}</style>
    </div>
  );
}
