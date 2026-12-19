export function Organism() {
	return (
		<svg
			className="organism"
			viewBox="0 0 440 180"
			role="img"
			aria-label="REMORA wireframe mascot"
		>
			<title>Remora with dorsal suction disc</title>
			<g
				fill="#ff65000b"
				stroke="var(--accent)"
				strokeWidth="1.6"
				strokeLinejoin="round"
			>
				<path d="M30 88 Q45 69 85 67 L149 73 Q217 81 347 87 L395 56 L385 92 L397 122 L347 98 Q213 112 139 112 L81 111 Q40 107 30 88Z" />
				<path d="M34 87 Q141 94 348 92 M148 74 L188 54 L218 81 M124 109 L168 145 L194 107 M250 108 L281 126 L305 102" />
				<ellipse cx="98" cy="63" rx="57" ry="14" />
				{Array.from({ length: 11 }, (_, i) => {
					const x = 50 + i * 9;
					return <path key={x} d={`M${x} 57 l4 12`} />;
				})}
				<path d="M157 80 L190 106 M189 81 L222 104 M222 83 L250 103 M250 85 L278 101 M278 87 L307 99 M307 88 L331 96" />
				<circle cx="53" cy="87" r="3.2" fill="var(--accent-bright)" />
			</g>
		</svg>
	);
}
