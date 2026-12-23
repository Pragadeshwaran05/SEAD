export interface ChartLegendEntry {
  label: string;
  color: string;
  count: number;
  percentage?: number;
}

export default function ChartLegend({
  items,
  columns = 1,
}: {
  items: readonly ChartLegendEntry[];
  columns?: 1 | 2;
}) {
  return (
    <ul
      className={`grid w-full gap-x-4 gap-y-2 ${
        columns === 2 ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1"
      }`}
    >
      {items.map((item) => (
        <li
          key={item.label}
          className="flex items-center justify-between gap-2 text-xs"
        >
          <div className="flex min-w-0 items-center gap-2">
            <span
              aria-hidden="true"
              className="h-2.5 w-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: item.color }}
            />
            <span className="truncate font-medium text-[#202B2F]">
              {item.label}
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-1.5 tabular-nums">
            <span className="font-bold text-[#202B2F]">
              {item.count.toLocaleString()}
            </span>
            {typeof item.percentage === "number" && (
              <span className="w-8 text-right text-[#536166]">
                {item.percentage}%
              </span>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
