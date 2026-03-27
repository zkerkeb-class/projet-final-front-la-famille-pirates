"use client";

interface HeaderProps {
  attackCount: number;
}

export default function Header({ attackCount }: HeaderProps) {
  return (
    <header className="flex items-center justify-between">
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded-lg bg-cyan-500/20 flex items-center justify-center">
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#00e5ff"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="12" r="10" />
            <line x1="2" y1="12" x2="22" y2="12" />
            <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
          </svg>
        </div>
        <h1 className="text-lg font-bold text-white tracking-tight">
          Cyber<span className="text-cyan-400">Atlas</span>
        </h1>
      </div>

      <div className="flex items-center gap-2 text-xs text-gray-400">
        <span className="inline-block w-2 h-2 rounded-full bg-red-500 animate-pulse" />
        <span>
          <strong className="text-white">{attackCount}</strong> attacks tracked
        </span>
      </div>
    </header>
  );
}
