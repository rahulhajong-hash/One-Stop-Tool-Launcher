import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  GripVertical,
  Monitor,
  Pin,
  Trash2,
} from 'lucide-react';
import {AnimatePresence, motion} from 'motion/react';
import {type DragEvent, useState} from 'react';
import {AgentTool} from '../types/tools';
import {REORDER_SPRING, TACTILE_EASE} from '../utils/motion';
import {extractDomain, getToolIcon} from '../utils/url';

interface ToolCardProps {
  tool: AgentTool;
  positionIndex: number;
  isPinned: boolean;
  isAdmin: boolean;
  launchCount: number;
  isArranging: boolean;
  canMoveEarlier: boolean;
  canMoveLater: boolean;
  isDragging: boolean;
  isDropTarget: boolean;
  isJustMoved: boolean;
  onTogglePin: (id: string) => void;
  onPreview: (tool: AgentTool) => void;
  onDeleteCustom?: (id: string) => void;
  onMove: (direction: 'earlier' | 'later') => void;
  onDragStart: (e: DragEvent<HTMLElement>) => void;
  onDragOver: (e: DragEvent<HTMLElement>) => void;
  onDrop: () => void;
  onDragEnd: () => void;
}

export function ToolCard({
  tool,
  positionIndex,
  isPinned,
  isAdmin,
  launchCount,
  isArranging,
  canMoveEarlier,
  canMoveLater,
  isDragging,
  isDropTarget,
  isJustMoved,
  onTogglePin,
  onPreview,
  onDeleteCustom,
  onMove,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
}: ToolCardProps) {
  const [copied, setCopied] = useState(false);
  const Icon = getToolIcon(tool.iconKey);
  const domain = extractDomain(tool.url);
  const orderLabel = String(positionIndex + 1).padStart(2, '0');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(tool.url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <motion.div
      layout
      transition={{layout: REORDER_SPRING}}
      whileHover={isDragging ? undefined : {y: -2}}
      className="h-full relative min-w-0"
    >
      <AnimatePresence>
        {isJustMoved && !isDragging && (
          <motion.span
            key="landing-ring"
            aria-hidden="true"
            initial={{opacity: 0.9, scale: 0.97}}
            animate={{opacity: 0, scale: 1.025}}
            exit={{opacity: 0}}
            transition={{duration: 0.55, ease: TACTILE_EASE}}
            className="pointer-events-none absolute inset-0 rounded-xl ring-2 ring-blue-600 dark:ring-blue-400 z-10"
          />
        )}
      </AnimatePresence>

      <article
        draggable
        onDragStart={onDragStart}
        onDragOver={onDragOver}
        onDrop={onDrop}
        onDragEnd={onDragEnd}
        className={`group min-w-0 h-full overflow-hidden flex flex-col justify-between rounded-xl p-5 sm:p-6 transition-all duration-200 ${
          isDragging
            ? 'bg-blue-50/70 dark:bg-blue-950/25 border-2 border-dashed border-blue-500/80 dark:border-blue-400/70 scale-[0.975]'
            : isDropTarget
              ? 'bg-white dark:bg-slate-900 border-2 border-blue-600 dark:border-blue-500 shadow-sm'
              : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-xs'
        }`}
      >
        <div
          className={`min-w-0 transition-opacity duration-150 ${
            isDragging ? 'opacity-45' : 'opacity-100'
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0 flex-1">
              <div className="h-10 w-10 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105">
                <Icon className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 min-w-0">
                  <AnimatePresence initial={false}>
                    {isArranging && (
                      <motion.span
                        key="order-index"
                        initial={{opacity: 0, x: -4}}
                        animate={{opacity: 1, x: 0}}
                        exit={{opacity: 0, x: -4}}
                        transition={{duration: 0.16, ease: TACTILE_EASE}}
                        className="font-mono font-semibold tabular-nums text-blue-700 dark:text-blue-400 shrink-0"
                      >
                        {orderLabel} ·
                      </motion.span>
                    )}
                  </AnimatePresence>
                  <span className="shrink-0">{tool.category}</span>
                  <span aria-hidden="true" className="shrink-0">
                    ·
                  </span>
                  <span className="font-mono truncate min-w-0">{domain}</span>
                </div>
                <h2
                  className="mt-0.5 font-display text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100 leading-snug break-words"
                  title={tool.name}
                >
                  {tool.name}
                </h2>
              </div>
            </div>

            <div className="flex items-center gap-0.5 shrink-0">
              <span
                title="Drag card to reorder"
                aria-hidden="true"
                className="h-8 w-7 flex items-center justify-center rounded-md text-slate-400 dark:text-slate-500 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-grab active:cursor-grabbing transition-all duration-150 group-hover:scale-105"
              >
                <GripVertical className="h-4 w-4" />
              </span>

              <button
                type="button"
                onClick={handleCopy}
                title="Copy tool URL"
                aria-label={`Copy URL for ${tool.name}`}
                className="h-8 w-8 flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800 transition-colors focus-visible:outline-2 focus-visible:outline-blue-600"
              >
                {copied ? (
                  <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
              </button>

              <button
                type="button"
                onClick={() => onTogglePin(tool.id)}
                title={isPinned ? 'Unpin tool' : 'Pin tool'}
                aria-label={isPinned ? `Unpin ${tool.name}` : `Pin ${tool.name}`}
                aria-pressed={isPinned}
                className={`h-8 w-8 flex items-center justify-center rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-blue-600 ${
                  isPinned
                    ? 'text-blue-700 bg-blue-50 dark:text-blue-400 dark:bg-blue-950/60'
                    : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Pin className="h-4 w-4" />
              </button>

              {isAdmin && !tool.isDefault && onDeleteCustom && (
                <button
                  type="button"
                  onClick={() => onDeleteCustom(tool.id)}
                  title="Remove custom link"
                  aria-label={`Remove ${tool.name}`}
                  className="h-8 w-8 flex items-center justify-center rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 dark:text-slate-400 dark:hover:text-red-400 dark:hover:bg-red-950/40 transition-colors focus-visible:outline-2 focus-visible:outline-blue-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          <p className="mt-3.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {tool.description}
          </p>

          <div className="mt-4 flex items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400 min-w-0">
            <span className="font-mono truncate min-w-0 flex-1" title={tool.url}>
              {tool.url}
            </span>
            <span className="tabular-nums shrink-0 whitespace-nowrap">
              {launchCount === 0
                ? 'Not opened yet'
                : `${launchCount} ${launchCount === 1 ? 'open' : 'opens'}`}
            </span>
          </div>
        </div>

        <div
          className={`mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2 transition-opacity duration-150 ${
            isDragging ? 'opacity-45' : 'opacity-100'
          }`}
        >
          <AnimatePresence initial={false}>
            {isArranging && (
              <motion.div
                key="arrange-arrows"
                initial={{opacity: 0, scale: 0.85, x: -6}}
                animate={{opacity: 1, scale: 1, x: 0}}
                exit={{opacity: 0, scale: 0.85, x: -6}}
                transition={{duration: 0.18, ease: TACTILE_EASE}}
                className="flex items-center gap-1 shrink-0"
              >
                <motion.button
                  type="button"
                  disabled={!canMoveEarlier}
                  whileTap={canMoveEarlier ? {scale: 0.9} : undefined}
                  onClick={() => onMove('earlier')}
                  aria-label={`Move ${tool.name} earlier`}
                  title="Move earlier"
                  className="h-10 w-9 flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 disabled:pointer-events-none transition-colors"
                >
                  <ChevronLeft className="h-4 w-4" />
                </motion.button>
                <motion.button
                  type="button"
                  disabled={!canMoveLater}
                  whileTap={canMoveLater ? {scale: 0.9} : undefined}
                  onClick={() => onMove('later')}
                  aria-label={`Move ${tool.name} later`}
                  title="Move later"
                  className="h-10 w-9 flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 disabled:pointer-events-none transition-colors"
                >
                  <ChevronRight className="h-4 w-4" />
                </motion.button>
              </motion.div>
            )}
          </AnimatePresence>

          <motion.button
            type="button"
            whileTap={{scale: 0.98}}
            onClick={() => onPreview(tool)}
            className="flex-1 min-w-0 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 rounded-lg transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            <Monitor className="h-4 w-4 shrink-0" />
            <span>Open Here</span>
          </motion.button>
        </div>
      </article>
    </motion.div>
  );
}
