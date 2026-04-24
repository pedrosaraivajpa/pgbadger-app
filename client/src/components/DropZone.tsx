import React, { useCallback, useState } from 'react';

interface DropZoneProps {
  onFileSelect: (file: File) => void;
  selectedFile: File | null;
}

export function DropZone({ onFileSelect, selectedFile }: DropZoneProps) {
  const [dragging, setDragging] = useState(false);

  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      setDragging(false);
      const file = e.dataTransfer.files[0];
      if (file) onFileSelect(file);
    },
    [onFileSelect]
  );

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onFileSelect(file);
  };

  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      style={{
        border: `2px dashed ${dragging ? 'var(--primary)' : 'var(--border)'}`,
        borderRadius: 'var(--radius)',
        padding: '40px 24px',
        textAlign: 'center',
        background: dragging ? 'rgba(79,142,247,0.06)' : 'var(--surface2)',
        transition: 'all 0.2s',
        cursor: 'pointer',
      }}
      onClick={() => document.getElementById('file-input')?.click()}
    >
      <input
        id="file-input"
        type="file"
        accept=".log,.csv,.gz,.txt"
        style={{ display: 'none' }}
        onChange={handleChange}
      />

      <div style={{ fontSize: 40, marginBottom: 12 }}>📂</div>

      {selectedFile ? (
        <>
          <p style={{ color: 'var(--success)', fontWeight: 600 }}>
            ✅ {selectedFile.name}
          </p>
          <p style={{ color: 'var(--text-muted)', marginTop: 4, fontSize: 12 }}>
            {(selectedFile.size / 1024 / 1024).toFixed(2)} MB — clique para trocar
          </p>
        </>
      ) : (
        <>
          <p style={{ fontWeight: 600, marginBottom: 4 }}>
            Arraste o arquivo de log aqui
          </p>
          <p style={{ color: 'var(--text-muted)', fontSize: 12 }}>
            ou clique para selecionar — .log, .csv, .gz, .txt (até 500MB)
          </p>
        </>
      )}
    </div>
  );
}
