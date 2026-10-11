// The sample route that used to sit in the hero. data-map marks what the
// parent's timeline animates; data-d is the start offset in ms.
export function RouteMap() {
  return (
    <svg
      viewBox="0 0 660 460"
      width="100%"
      role="img"
      aria-label="Sample prerequisite map. SWE1010, SWE2020, MTH1109 and MTH2210 are completed. SWE3030 is ready to take. SWE4040, SWE4900 and SWE3050 are locked."
      className="block overflow-visible"
    >
      <g fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="12">
        <path data-map="draw" data-d="200" pathLength={1} d="M60 380 H220 L300 300 H380 L460 220 H540 V100" stroke="#D3D6DB" />
        <path data-map="draw" data-d="260" pathLength={1} d="M60 180 H240 L360 300 H380" stroke="#D3D6DB" />
        <path data-map="draw" data-d="320" pathLength={1} d="M380 300 L460 380 H580" stroke="#D3D6DB" />
        <path data-map="draw" data-d="420" pathLength={1} d="M60 380 H220" stroke="#15171C" />
        <path data-map="draw" data-d="440" pathLength={1} d="M60 180 H170" stroke="#15171C" />
        <path data-map="draw" data-d="620" pathLength={1} d="M220 380 L300 300 H380" stroke="var(--accent)" />
        <path data-map="draw" data-d="640" pathLength={1} d="M170 180 H240 L360 300 H380" stroke="var(--accent)" />
      </g>
      <g>
        <circle data-map="stop" data-d="500" cx="60" cy="380" r="11" fill="#15171C" />
        <circle data-map="stop" data-d="540" cx="220" cy="380" r="11" fill="#15171C" />
        <circle data-map="stop" data-d="500" cx="60" cy="180" r="11" fill="#15171C" />
        <circle data-map="stop" data-d="540" cx="170" cy="180" r="11" fill="#15171C" />
        {/* fill-opacity, not opacity: the pop tween animates opacity to 1. */}
        <circle data-map="stop" data-d="900" cx="380" cy="300" r="28" fill="var(--accent)" fillOpacity="0.14" />
        <circle data-map="stop" data-d="860" cx="380" cy="300" r="15" fill="#FFFFFF" stroke="var(--accent)" strokeWidth="5" />
        <circle data-map="stop" data-d="700" cx="540" cy="220" r="10" fill="#FFFFFF" stroke="#A9AEB6" strokeWidth="4" />
        <circle data-map="stop" data-d="740" cx="540" cy="100" r="10" fill="#FFFFFF" stroke="#A9AEB6" strokeWidth="4" />
        <circle data-map="stop" data-d="720" cx="580" cy="380" r="10" fill="#FFFFFF" stroke="#A9AEB6" strokeWidth="4" />
      </g>
      <g data-map="rise" data-d="760" className="mono" fontSize="14" fontWeight="600" fill="#15171C">
        <text x="60" y="420" textAnchor="middle">SWE1010</text>
        <text x="220" y="420" textAnchor="middle">SWE2020</text>
        <text x="60" y="152" textAnchor="middle">MTH1109</text>
        <text x="170" y="152" textAnchor="middle">MTH2210</text>
        <text x="408" y="296" fill="var(--accent)" fontSize="16">SWE3030</text>
        <text
          x="408"
          y="318"
          fill="var(--accent)"
          fontWeight="500"
          fontSize="13"
          style={{ fontFamily: "var(--font-body), sans-serif" }}
        >
          Ready to take
        </text>
        <text x="560" y="226" fill="#6B707A">SWE4040</text>
        <text x="560" y="106" fill="#6B707A">SWE4900</text>
        <text x="580" y="420" textAnchor="middle" fill="#6B707A">SWE3050</text>
      </g>
    </svg>
  );
}
