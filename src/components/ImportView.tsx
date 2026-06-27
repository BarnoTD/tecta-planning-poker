import { useState, useRef, useCallback } from 'react';
import Papa from 'papaparse';
import type { Ticket } from '@/lib/crdt-schema';

interface ParsedTicket {
  title: string;
  description: string;
  labels: string[];
}

interface ImportViewProps {
  onImport: (tickets: Ticket[]) => void;
  onClose: () => void;
}

export default function ImportView({ onImport, onClose }: ImportViewProps): JSX.Element {
  const [dragOver, setDragOver] = useState(false);
  const [preview, setPreview] = useState<ParsedTicket[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const parseFile = useCallback((file: File) => {
    setError(null);
    setFileName(file.name);
    const ext = file.name.split('.').pop()?.toLowerCase();

    if (ext === 'csv') {
      Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        complete(results) {
          if (results.errors.length > 0) {
            setError(`CSV parse error: ${results.errors[0].message}`);
            return;
          }
          const rows = results.data as Array<Record<string, string>>;
          const tickets = rows
            .filter((row) => row.title?.trim())
            .map((row) => ({
              title: row.title.trim(),
              description: (row.description || row.desc || '').trim(),
              labels: (row.labels || row.tags || '').split(/[,;|]/).map((l) => l.trim()).filter(Boolean),
            }));
          if (tickets.length === 0) {
            setError('No tickets found. Ensure CSV has a "title" column.');
            return;
          }
          setPreview(tickets);
        },
      });
    } else if (ext === 'json') {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const data = JSON.parse(e.target?.result as string);
          const arr = Array.isArray(data) ? data : data.tickets || data.issues || [];
          const tickets = arr
            .filter((item: Record<string, unknown>) => item.title || item.name)
            .map((item: Record<string, unknown>) => ({
              title: (item.title || item.name || '').toString().trim(),
              description: (item.description || item.desc || '').toString().trim(),
              labels: Array.isArray(item.labels || item.tags) ? item.labels || item.tags || [] : [],
            }));
          if (tickets.length === 0) {
            setError('No tickets found in JSON.');
            return;
          }
          setPreview(tickets);
        } catch {
          setError('Invalid JSON file.');
        }
      };
      reader.readAsText(file);
    } else {
      setError('Unsupported format. Use .csv or .json.');
    }
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      const file = e.dataTransfer.files[0];
      if (file) parseFile(file);
    },
    [parseFile],
  );

  const handleFileSelect = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) parseFile(file);
    },
    [parseFile],
  );

  const handleImport = useCallback(() => {
    if (!preview) return;
    setImporting(true);
    const tickets: Ticket[] = preview.map((p, i) => ({
      id: `TICKET-${Date.now()}-${i}`,
      title: p.title,
      description: p.description,
      labels: p.labels,
    }));
    onImport(tickets);
    setImporting(false);
    onClose();
  }, [preview, onImport, onClose]);

  const handleReset = useCallback(() => {
    setPreview(null);
    setError(null);
    setFileName(null);
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="bg-poker-crt border border-poker-table-light/30 rounded-xl w-full max-w-lg max-h-[80vh] overflow-y-auto">
        <div className="flex items-center justify-between p-4 border-b border-poker-table-light/20">
          <h2 className="font-pixel text-poker-gold text-xs tracking-wider">IMPORT TICKETS</h2>
          <button
            onClick={onClose}
            className="text-poker-table-light/60 hover:text-poker-table-light font-pixel text-xs"
          >
            ESC
          </button>
        </div>

        <div className="p-4">
          {!preview && !error && (
            <>
              <div
                onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`
                  border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors
                  ${dragOver ? 'border-poker-gold bg-poker-gold/5' : 'border-poker-table-light/30 hover:border-poker-table-light/50'}
                `}
              >
                <div className="text-3xl mb-2 text-poker-table-light/40">📁</div>
                <div className="font-pixel text-poker-table-light text-xs mb-1">
                  Drop CSV or JSON here
                </div>
                <div className="text-poker-table-light/40 text-[10px] font-pixel">
                  or click to browse
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,.json"
                  onChange={handleFileSelect}
                  className="hidden"
                />
              </div>

              <div className="mt-4 bg-poker-table/20 rounded-lg p-3">
                <div className="font-pixel text-poker-table-light text-[10px] mb-2">Expected format:</div>
                <pre className="text-[10px] text-poker-table-light/60 font-mono">
                  CSV: title, description, labels{'\n'}
                  {'JSON: [{"title","description","labels":[]}]'}
                </pre>
              </div>
            </>
          )}

          {error && (
            <div className="text-center">
              <div className="bg-poker-red/10 border border-poker-red/30 rounded-lg p-4 mb-4">
                <div className="text-poker-red font-pixel text-xs">{error}</div>
              </div>
              <button
                onClick={handleReset}
                className="px-4 py-2 rounded-lg border border-poker-table-light/30 text-poker-table-light font-pixel text-xs hover:bg-poker-table-light/10 transition-colors"
              >
                TRY AGAIN
              </button>
            </div>
          )}

          {preview && (
            <div>
              <div className="text-poker-table-light font-pixel text-xs mb-3">
                {preview.length} ticket{preview.length !== 1 ? 's' : ''} found
                {fileName && <span className="text-poker-table-light/50 ml-1">({fileName})</span>}
              </div>

              <div className="max-h-48 overflow-y-auto space-y-2 mb-4">
                {preview.map((t, i) => (
                  <div key={i} className="bg-poker-table/20 border border-poker-table-light/10 rounded-lg p-2">
                    <div className="font-semibold text-white text-xs truncate">{t.title}</div>
                    {t.description && (
                      <div className="text-poker-table-light text-[10px] truncate mt-0.5">{t.description}</div>
                    )}
                    {t.labels.length > 0 && (
                      <div className="flex gap-1 mt-1">
                        {t.labels.map((l) => (
                          <span key={l} className="px-1 py-0.5 rounded bg-poker-gold/10 text-poker-gold text-[8px] font-pixel">{l}</span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <div className="flex gap-2">
                <button
                  onClick={handleReset}
                  className="flex-1 py-2 rounded-lg border border-poker-table-light/30 text-poker-table-light font-pixel text-xs hover:bg-poker-table-light/10 transition-colors"
                >
                  CANCEL
                </button>
                <button
                  onClick={handleImport}
                  disabled={importing}
                  className="flex-1 py-2 rounded-lg bg-poker-gold/20 border border-poker-gold/40 text-poker-gold font-pixel text-xs hover:bg-poker-gold/30 transition-colors disabled:opacity-40"
                >
                  {importing ? 'IMPORTING...' : `IMPORT ${preview.length}`}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
