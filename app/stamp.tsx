export function Stamp({
  name,
  area,
  date,
}: {
  name: string;
  area: string;
  date: string;
}) {
  return (
    <svg
      className="stamp"
      role="img"
      aria-label={[name, area, date].join(" · ")}
      viewBox="0 0 300 300"
    >
      <g stroke="currentColor" strokeWidth="5" fill="none">
        <circle cx="150" cy="150" r="141" />
        <circle
          cx="150"
          cy="150"
          r="131"
          strokeDasharray="3 5"
          strokeWidth="2"
        />
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          transform="translate(100 80)"
          d="M12 34H72V50Q72 74 42 74T12 50ZM73 39C99 30 99 64 72 60M5 81H88M35 9Q46 17 35 25M52 9Q63 17 52 25"
        />
        <path d="M62 190H238" strokeWidth="2" />
      </g>
      <g
        fill="currentColor"
        textAnchor="middle"
        fontFamily="Lato"
        fontWeight="900"
      >
        <text x="150" y="65" fontSize={Math.min(24, 265 / name.length)}>
          {name}
        </text>
        <text x="150" y="217" fontSize={Math.min(21, 270 / area.length)}>
          {area}
        </text>
        <text x="150" y="243" fontSize="18">
          {date}
        </text>
      </g>
    </svg>
  );
}
