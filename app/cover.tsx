// Four depth planes, with a deterministic silhouette per post.
const palettes = [
  ["#ffdba8", "#fff4cd", "#f89b72", "#dc6351", "#993749", "#512344"],
  ["#a9e0ed", "#fffbdc", "#70c4cb", "#349ca9", "#146479", "#113953"],
  ["#e2d4ff", "#fff2db", "#b6a0e0", "#9174c4", "#5d4994", "#312b58"],
  ["#ffdeca", "#fff8db", "#ffa59c", "#ed777f", "#ad446b", "#5c3059"],
  ["#dae9bc", "#fffbdb", "#a9cb97", "#64a18a", "#32746a", "#173f4b"],
  ["#ffd99a", "#fff6cf", "#f0af59", "#d48142", "#9e4c35", "#582c34"],
];
export default function Cover({ id }: { id: number }) {
  const [sky, sun, ...hills] = palettes[(id - 1) % palettes.length];
  const x = 80 + ((id * 179) % 240);
  const forest = id % 3 === 2;
  function height(t: number, i: number) {
    const phase = id * 7 + i * 4;
    return (
      83 +
      i * 29 +
      Math.sin(t / 68 + phase) * 24 +
      Math.cos(t / 32 + phase) * 9 +
      (forest ? Math.sin(t / 11 + i) * 5 : 0) +
      (i === 3 ? Math.cos(t / 66) * 14 : 0)
    );
  }
  return (
    <svg
      className="cover"
      viewBox="0 0 400 180"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <rect width="400" height="180" fill={sky} />
      <circle cx={x} cy={68} r={44} fill={sun} />
      {hills.map((fill, i) => (
        <g fill={fill} key={fill}>
          <polygon
            points={
              "0,200 " +
              Array.from(
                { length: 101 },
                (_, n) => n * 4 + "," + height(n * 4, i).toFixed(2),
              ).join(" ") +
              " 400,200"
            }
          />
          {(forest || id % 3 === 0) &&
            i >= 2 &&
            Array.from({ length: 81 }, (_, n) => {
              const h =
                (forest ? 32 : 18) *
                (0.55 + Math.sin(n * 83 + id) * 0.35) *
                (i - 1);
              return (
                <path
                  key={n}
                  transform={
                    "translate(" +
                    n * 5 +
                    " " +
                    (height(n * 5, i) + 3).toFixed(2) +
                    ") scale(" +
                    (h / 40).toFixed(4) +
                    ")"
                  }
                  d="M0 -40L-5 -23H-3L-8 -11H-5L-10 0H10L5 -11H8L3 -23H5Z"
                />
              );
            })}
        </g>
      ))}
      <g
        transform={"translate(" + (x > 200 ? 93 : 280) + " 36)"}
        stroke={hills[3]}
        fill="none"
        strokeWidth="1.6"
        strokeLinecap="round"
      >
        <path d="M0 0q5 0 8 5q2 -6 9 -7M24 -10q4 0 6 3q1 -4 6 -5M28 8q3 0 5 3q2 -4 5 -4" />
      </g>
    </svg>
  );
}
