export default function Home() {
  return (
    <main className="m-auto grid w-full max-w-6xl items-center gap-8 px-8 py-12 md:grid-cols-2">
      <div>
        <p className="font-mono text-sm tracking-widest uppercase">2026 / In progress</p>
        <h1 className="mt-4 text-[clamp(3rem,12vw,7.5rem)] leading-none font-semibold tracking-[-0.075em]">
          Portfolio
        </h1>
      </div>
      <svg aria-hidden="true" viewBox="0 0 480 480" className="w-full text-[#2345ed] dark:text-[#91afff]">
        {Array.from({ length: 36 }, (_, i) => (
          <rect
            key={i}
            x="-134"
            y="-134"
            width="268"
            height="268"
            rx="32"
            stroke="currentColor"
            strokeWidth="2"
            fill="var(--background)"
            transform={`translate(240 ${324 - i * 4.8}) rotate(${i * 3 - 10}) scale(${1 - i * 0.012})`}
          />
        ))}
      </svg>
    </main>
  );
}
