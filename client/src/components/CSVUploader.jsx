

import { useState, useRef, useCallback } from 'react';
import Papa from 'papaparse';
import { Upload, FileSpreadsheet, X, Check, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';

export default function CSVUploader({ onUpload, dashboardId }) {
  const [dragActive, setDragActive] = useState(false);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [name, setName] = useState('');
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef(null);

  const handleFile = useCallback((selectedFile) => {
    if (!selectedFile) return;

    if (!selectedFile.name.endsWith('.csv')) {
      toast.error('Please upload a CSV file.');
      return;
    }

    if (selectedFile.size > 10 * 1024 * 1024) {
      toast.error('File too large. Max 10MB.');
      return;
    }

    setFile(selectedFile);
    setName(selectedFile.name.replace('.csv', ''));

    Papa.parse(selectedFile, {
      header: true,
      skipEmptyLines: true,
      preview: 10,
      complete: (results) => {
        setPreview({
          columns: results.meta.fields,
          rows: results.data,
          totalRows: null,
        });
      },
      error: (err) => {
        toast.error('Failed to parse CSV: ' + err.message);
        setFile(null);
      },
    });
  }, []);

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleUpload = async () => {
    if (!file) return;

    setUploading(true);
    try {
      await onUpload(file, name, dashboardId);
      toast.success('Dataset uploaded successfully!');
      resetState();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const resetState = () => {
    setFile(null);
    setPreview(null);
    setName('');
    if (inputRef.current) inputRef.current.value = '';
  };

  return (
    <div className="space-y-4">
      {}
      {!file ? (
        <div
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          onClick={() => inputRef.current?.click()}
          className={`
            relative border-2 border-dashed rounded-xl p-8 text-center cursor-pointer
            transition-all duration-300
            ${dragActive
              ? 'border-brand-500 bg-brand-500/10 scale-[1.02]'
              : 'border-white/20 hover:border-brand-500/50 hover:bg-white/5'
            }
          `}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".csv"
            onChange={(e) => handleFile(e.target.files[0])}
            className="hidden"
            id="csv-file-input"
          />
          <Upload className={`w-10 h-10 mx-auto mb-3 ${dragActive ? 'text-brand-400' : 'text-gray-500'}`} />
          <p className="text-gray-300 font-medium">
            {dragActive ? 'Drop your CSV file here' : 'Drag & drop a CSV file here'}
          </p>
          <p className="text-sm text-gray-500 mt-1">or click to browse • Max 10MB</p>
        </div>
      ) : (
        
        <div className="glass-card p-5 animate-scale-in">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <FileSpreadsheet className="w-8 h-8 text-emerald-400" />
              <div>
                <p className="font-medium text-white">{file.name}</p>
                <p className="text-xs text-gray-500">
                  {(file.size / 1024).toFixed(1)} KB
                  {preview && ` • ${preview.columns.length} columns`}
                </p>
              </div>
            </div>
            <button onClick={resetState} className="p-1.5 text-gray-500 hover:text-white hover:bg-white/10 rounded-lg">
              <X className="w-4 h-4" />
            </button>
          </div>

          {}
          <div className="mb-4">
            <label htmlFor="dataset-name" className="input-label">Dataset Name</label>
            <input
              id="dataset-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="input-field"
              placeholder="e.g., Sales Data Q1"
            />
          </div>

          {}
          {preview && (
            <div className="mb-4">
              <p className="text-xs text-gray-500 mb-2 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5" />
                Preview (first {preview.rows.length} rows)
              </p>
              <div className="overflow-x-auto rounded-lg border border-white/10">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-white/5">
                      {preview.columns.map((col) => (
                        <th key={col} className="px-3 py-2 text-left text-xs font-medium text-gray-400 whitespace-nowrap">
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {preview.rows.map((row, i) => (
                      <tr key={i} className="border-t border-white/5 hover:bg-white/5">
                        {preview.columns.map((col) => (
                          <td key={col} className="px-3 py-1.5 text-gray-300 whitespace-nowrap max-w-[200px] truncate">
                            {row[col]?.toString() ?? ''}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {}
          <button
            onClick={handleUpload}
            disabled={uploading || !name.trim()}
            className="btn-primary w-full flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {uploading ? (
              <>
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Uploading...
              </>
            ) : (
              <>
                <Check className="w-4 h-4" /> Upload Dataset
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
