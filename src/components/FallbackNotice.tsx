interface FallbackNoticeProps {
  source: "supabase" | "fallback";
  gameLabel: string;
  puzzleDate: string;
  detail?: string;
}

export function FallbackNotice({ source, gameLabel, puzzleDate, detail }: FallbackNoticeProps) {
  if (source === "supabase") return null;

  return (
    <div
      role="status"
      className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#16161A]/20 bg-[#EAE4D7] px-4 py-2.5 text-xs text-[#16161A]"
    >
      <span>
        <strong className="font-semibold">Offline / Fallback Puzzle:</strong>{" "}
        {detail ?? (
          <>
            No Supabase row was found for <span className="font-mono">{gameLabel}</span> on{" "}
            <span className="font-mono">{puzzleDate}</span>. Playing built-in backup data.
          </>
        )}
      </span>
      <span className="rounded-md border border-[#16161A]/20 bg-[#F6F3EC] px-2 py-0.5 font-mono text-[11px]">
        LocalStorage active
      </span>
    </div>
  );
}
