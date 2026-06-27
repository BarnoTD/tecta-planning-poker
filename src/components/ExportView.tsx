import { useState, useCallback } from 'react';
import { saveAs } from 'file-saver';
import type { Ticket } from '@/lib/crdt-schema';

interface ExportViewProps {
  tickets: Ticket[];
  onClose: () => void;
}

type ExportFormat = 'jira' | 'linear';

export default function ExportView({ tickets, onClose }: ExportViewProps): JSX.Element {
  const [format, setFormat] = useState<ExportFormat>('jira');
  const [exporting, setExporting] = useState(false);

  const generateCSV = useCallback(
    (fmt: ExportFormat): string => {
      const header = fmt === 'jira'
        ? 'Issue ID,Summary,Story Points,Labels,Description\n'
        : 'ID,Title,Estimate,Labels,Description\n';

      const rows = tickets.map((t) => {
        const estimate = t.storyPoints ?? '';
        const labels = t.labels.join(';');
        const desc = t.description.replace(/"/g, '""');
        const title = t.title.replace(/"/g, '""');
        return `${t.id},"${title}",${estimate},"${labels}","${desc}"`;
      });

      return header + rows.join('\n');
    },
    [tickets],
  );

  const handleExport = useCallback(() => {
    setExporting(true);
    const csv = generateCSV(format);
    const ext = format === 'jira' ? 'jira' : 'linear';
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    saveAs(blob, `tecta-export-${ext}-${Date.now()}.csv`);
    setExporting(false);
  }, [format, generateCSV]);

  const estimatedCount = tickets.filter((t) => t.storyPoints !== undefined).length;
  const unestimatedCount = tickets.length - estimatedCount;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="bg-poker-crt border border-poker-table-light/30 rounded-xl w-full max-w-sm">
        <div className="flex items-center justify-between p-4 border-b border-poker-table-light/20">
          <h2 className="font-pixel text-poker-gold text-xs tracking-wider">EXPORT RESULTS</h2>
          <button onClick={onClose} className="text-poker-table-light/60 hover:text-poker-table-light font-pixel text-xs">✕</button>
        </div>

        <div className="p-4 space-y-4">
          <div className="bg-poker-table/20 rounded-lg p-3 space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-poker-table-light font-pixel text-[10px]">Total tickets</span>
              <span className="text-white font-semibold">{tickets.length}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-poker-table-light font-pixel text-[10px]">Estimated</span>
              <span className="text-poker-neon font-semibold">{estimatedCount}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-poker-table-light font-pixel text-[10px]">Unestimated</span>
              <span className="text-poker-amber font-semibold">{unestimatedCount}</span>
            </div>
          </div>

          <div>
            <div className="font-pixel text-poker-table-light text-[10px] mb-2">FORMAT</div>
            <div className="flex gap-2">
              <button
                onClick={() => setFormat('jira')}
                className={`flex-1 py-2 rounded-lg border text-xs font-pixel transition-colors ${
                  format === 'jira'
                    ? 'bg-poker-gold/20 border-poker-gold/40 text-poker-gold'
                    : 'border-poker-table-light/30 text-poker-table-light hover:bg-poker-table-light/10'
                }`}
              >
                Jira CSV
              </button>
              <button
                onClick={() => setFormat('linear')}
                className={`flex-1 py-2 rounded-lg border text-xs font-pixel transition-colors ${
                  format === 'linear'
                    ? 'bg-poker-gold/20 border-poker-gold/40 text-poker-gold'
                    : 'border-poker-table-light/30 text-poker-table-light hover:bg-poker-table-light/10'
                }`}
              >
                Linear CSV
              </button>
            </div>
          </div>

          <button
            onClick={handleExport}
            disabled={exporting || tickets.length === 0}
            className="w-full py-3 rounded-xl bg-poker-neon/20 border border-poker-neon/40 text-poker-neon font-pixel text-xs hover:bg-poker-neon/30 transition-colors disabled:opacity-40"
          >
            {exporting ? 'EXPORTING...' : `DOWNLOAD ${format.toUpperCase()} CSV`}
          </button>
        </div>
      </div>
    </div>
  );
}
