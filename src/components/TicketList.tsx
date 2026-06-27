import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { Ticket } from '@/lib/crdt-schema';
import ImportView from '@/components/ImportView';

interface TicketListProps {
  tickets: Ticket[];
  currentTicketIndex: number;
  onAddTicket: (title: string, description: string) => void;
  onDeleteTicket: (index: number) => void;
  onReorder: (fromIndex: number, toIndex: number) => void;
  onClearAll: () => void;
  onImport: (tickets: Ticket[]) => void;
  onJumpToTicket: (index: number) => void;
  isOpen: boolean;
  onToggle: () => void;
}

interface SortableTicketProps {
  ticket: Ticket;
  index: number;
  isCurrent: boolean;
  onDelete: () => void;
  onJump: () => void;
}

function SortableTicket({ ticket, index, isCurrent, onDelete, onJump }: SortableTicketProps): JSX.Element {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: ticket.id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`
        flex items-center gap-2 px-3 py-2 rounded-lg border cursor-default group
        ${isDragging ? 'opacity-50 z-10' : ''}
        ${isCurrent
          ? 'border-poker-gold/50 bg-poker-gold/10'
          : 'border-poker-table-light/20 bg-poker-table/20 hover:bg-poker-table/30'
        }
        transition-colors
      `}
    >
      <button
        {...attributes}
        {...listeners}
        className="cursor-grab active:cursor-grabbing text-poker-table-light/30 hover:text-poker-table-light/60 transition-colors"
      >
        <span className="text-sm">⠿</span>
      </button>

      <button onClick={onJump} className="flex-1 min-w-0 text-left">
        <div className="flex items-center gap-1.5">
          <span className="text-poker-table-light/50 text-[10px] font-mono">#{index + 1}</span>
          <span className={`text-xs truncate ${isCurrent ? 'text-poker-gold' : 'text-white'}`}>
            {ticket.title}
          </span>
        </div>
        {ticket.labels.length > 0 && (
          <div className="flex gap-1 mt-0.5">
            {ticket.labels.map((l) => (
              <span key={l} className="px-1 rounded bg-poker-gold/10 text-poker-gold text-[8px] font-pixel">{l}</span>
            ))}
          </div>
        )}
      </button>

      {ticket.storyPoints !== undefined && (
        <span className="text-poker-neon text-xs font-pixel">{ticket.storyPoints}</span>
      )}

      <button
        onClick={onDelete}
        className="opacity-0 group-hover:opacity-100 text-poker-red/50 hover:text-poker-red transition-all text-xs"
      >
        ✕
      </button>
    </div>
  );
}

export default function TicketList({
  tickets,
  currentTicketIndex,
  onAddTicket,
  onDeleteTicket,
  onReorder,
  onClearAll,
  onImport,
  onJumpToTicket,
  isOpen,
  onToggle,
}: TicketListProps): JSX.Element {
  const [showAddForm, setShowAddForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [showImport, setShowImport] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
  );

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      const { active, over } = event;
      if (!over || active.id === over.id) return;

      const oldIndex = tickets.findIndex((t) => t.id === active.id);
      const newIndex = tickets.findIndex((t) => t.id === over.id);
      if (oldIndex !== -1 && newIndex !== -1) {
        onReorder(oldIndex, newIndex);
      }
    },
    [tickets, onReorder],
  );

  const handleAdd = useCallback(() => {
    if (!newTitle.trim()) return;
    onAddTicket(newTitle.trim(), newDescription.trim());
    setNewTitle('');
    setNewDescription('');
    setShowAddForm(false);
  }, [newTitle, newDescription, onAddTicket]);

  return (
    <>
      <motion.div
        animate={{ width: isOpen ? 280 : 0 }}
        className="fixed right-0 top-0 bottom-0 z-40 overflow-hidden"
      >
        <div className="w-[280px] h-full bg-poker-crt border-l border-poker-table-light/20 flex flex-col">
          <div className="flex items-center justify-between p-3 border-b border-poker-table-light/20">
            <div className="font-pixel text-poker-gold text-xs tracking-wider">
              TICKETS ({tickets.length})
            </div>
            <button
              onClick={onToggle}
              className="text-poker-table-light/60 hover:text-poker-table-light font-pixel text-xs"
            >
              ✕
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
              <SortableContext items={tickets.map((t) => t.id)} strategy={verticalListSortingStrategy}>
                <AnimatePresence>
                  {tickets.length === 0 && (
                    <div className="text-center py-8 text-poker-table-light/40 font-pixel text-[10px]">
                      No tickets yet.{'\n'}Import or add one.
                    </div>
                  )}
                  {tickets.map((ticket, i) => (
                    <SortableTicket
                      key={ticket.id}
                      ticket={ticket}
                      index={i}
                      isCurrent={i === currentTicketIndex}
                      onDelete={() => onDeleteTicket(i)}
                      onJump={() => onJumpToTicket(i)}
                    />
                  ))}
                </AnimatePresence>
              </SortableContext>
            </DndContext>
          </div>

          {showAddForm && (
            <div className="p-3 border-t border-poker-table-light/20 space-y-2">
              <input
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Ticket title..."
                className="w-full bg-poker-table/30 border border-poker-table-light/30 rounded-lg px-3 py-2 text-white text-xs placeholder:text-poker-table-light/40 focus:outline-none focus:border-poker-gold"
                autoFocus
                onKeyDown={(e) => { if (e.key === 'Enter') handleAdd(); }}
              />
              <input
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
                placeholder="Description (optional)"
                className="w-full bg-poker-table/30 border border-poker-table-light/30 rounded-lg px-3 py-2 text-white text-xs placeholder:text-poker-table-light/40 focus:outline-none focus:border-poker-gold"
              />
              <div className="flex gap-2">
                <button
                  onClick={() => setShowAddForm(false)}
                  className="flex-1 py-1.5 rounded-lg border border-poker-table-light/30 text-poker-table-light text-[10px] font-pixel hover:bg-poker-table-light/10 transition-colors"
                >
                  CANCEL
                </button>
                <button
                  onClick={handleAdd}
                  disabled={!newTitle.trim()}
                  className="flex-1 py-1.5 rounded-lg bg-poker-gold/20 border border-poker-gold/40 text-poker-gold text-[10px] font-pixel hover:bg-poker-gold/30 transition-colors disabled:opacity-40"
                >
                  ADD
                </button>
              </div>
            </div>
          )}

          <div className="p-3 border-t border-poker-table-light/20 space-y-2">
            <button
              onClick={() => setShowAddForm(!showAddForm)}
              className="w-full py-2 rounded-lg border border-poker-table-light/30 text-poker-table-light text-[10px] font-pixel hover:bg-poker-table-light/10 transition-colors"
            >
              {showAddForm ? 'CANCEL' : '+ ADD TICKET'}
            </button>
            <button
              onClick={() => setShowImport(true)}
              className="w-full py-2 rounded-lg border border-poker-table-light/30 text-poker-table-light text-[10px] font-pixel hover:bg-poker-table-light/10 transition-colors"
            >
              IMPORT CSV/JSON
            </button>
            {tickets.length > 0 && (
              <button
                onClick={() => setShowClearConfirm(true)}
                className="w-full py-2 rounded-lg border border-poker-red/30 text-poker-red/60 text-[10px] font-pixel hover:bg-poker-red/10 transition-colors"
              >
                CLEAR ALL
              </button>
            )}
          </div>
        </div>
      </motion.div>

      {showImport && (
        <ImportView
          onImport={onImport}
          onClose={() => setShowImport(false)}
        />
      )}

      {showClearConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="bg-poker-crt border border-poker-table-light/30 rounded-xl p-6 max-w-sm w-full">
            <div className="font-pixel text-poker-gold text-xs tracking-wider mb-3">CLEAR ALL TICKETS?</div>
            <div className="text-poker-table-light text-xs mb-4">
              This will remove all {tickets.length} tickets. This affects all connected players.
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setShowClearConfirm(false)}
                className="flex-1 py-2 rounded-lg border border-poker-table-light/30 text-poker-table-light font-pixel text-xs hover:bg-poker-table-light/10 transition-colors"
              >
                CANCEL
              </button>
              <button
                onClick={() => { onClearAll(); setShowClearConfirm(false); }}
                className="flex-1 py-2 rounded-lg bg-poker-red/20 border border-poker-red/40 text-poker-red font-pixel text-xs hover:bg-poker-red/30 transition-colors"
              >
                CLEAR ALL
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
