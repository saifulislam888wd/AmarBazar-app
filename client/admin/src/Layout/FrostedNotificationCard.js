const FrostedNotificationCard = ({ icon, source, title, message, time, onClick }) => {
  const content = (
    <>
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-white/30 bg-gradient-to-br from-sky-200/80 to-indigo-300/70 text-slate-800 shadow-inner shadow-white/40">
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-start justify-between gap-3">
          <span className="truncate text-sm font-semibold text-white">{title}</span>
          {time && <span className="shrink-0 text-xs text-white/70">{time}</span>}
        </span>
        <span className="mt-1 block text-xs font-medium text-white/70">{source}</span>
        <span className="mt-0.5 block break-words text-sm leading-5 text-white/95">{message}</span>
      </span>
    </>
  );
  const className = 'flex w-full items-center gap-3 rounded-[1.65rem] border border-white/30 bg-white/15 p-3.5 text-left shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_12px_30px_-18px_rgba(0,0,0,0.7)] backdrop-blur-2xl transition hover:border-white/45 hover:bg-white/20';

  if (onClick) {
    return <button type="button" onClick={onClick} className={className}>{content}</button>;
  }

  return <article className={className}>{content}</article>;
};

export default FrostedNotificationCard;
