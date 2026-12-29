// src/components/EventList.jsx
import { formatDateTime } from "@/lib/client";
import { eventInfo } from "@/lib/events";
import { AssetTag } from "@/components/ui";

/** Audit log entries: [{ event_type, description, performed_by, date, asset_code? }] */
export default function EventList({ events, compact = false }) {
  return (
    <ol>
      {events.map((event, i) => {
        const { label, Icon, color } = eventInfo(event.event_type);
        return (
          <li key={event.id ?? i} className="flex gap-4 border-b border-line px-5 py-3.5 last:border-0">
            <Icon size={18} aria-hidden className={`mt-0.5 shrink-0 ${color}`} />
            <div className="min-w-0 flex-1 text-sm">
              {!compact && <p className="font-medium">{label}</p>}
              <p className={compact ? "break-words" : "mt-0.5 break-words text-muted"}>{event.description || label}</p>
              <p className="mt-1 text-xs text-muted">
                <time dateTime={event.date}>{formatDateTime(event.date)}</time>
                {event.performed_by && ` by ${event.performed_by}`}
              </p>
            </div>
            {!compact && event.asset_code && <div className="hidden shrink-0 sm:block"><AssetTag>{event.asset_code}</AssetTag></div>}
          </li>
        );
      })}
    </ol>
  );
}
