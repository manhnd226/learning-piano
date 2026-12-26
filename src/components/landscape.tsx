// Deterministic contours keep the illustrated scene identical on reload.
export function Landscape() {
	let seed = 19;
	const random = () => {
		seed = (seed * 16807) % 2147483647;
		return seed / 2147483647;
	};
	return (
		<svg
			className="landscape"
			viewBox="0 0 960 900"
			preserveAspectRatio="xMidYMid slice"
			aria-hidden="true"
		>
			<defs>
				<radialGradient id="sky" cx=".58" cy=".49" r=".65">
					<stop stopColor="#eec595" />
					<stop offset=".22" stopColor="#907b73" />
					<stop offset=".47" stopColor="#344353" />
					<stop offset="1" stopColor="#08101c" />
				</radialGradient>
				<linearGradient id="moon" x2=".3" y2="1">
					<stop stopColor="#fff3cf" />
					<stop offset="1" stopColor="#edb679" />
				</linearGradient>
				<linearGradient id="water" x2="0" y2="1">
					<stop stopColor="#938073" />
					<stop offset=".22" stopColor="#334252" />
					<stop offset="1" stopColor="#060c15" />
				</linearGradient>
				<linearGradient id="lid" x2=".2" y2="1">
					<stop stopColor="#685248" />
					<stop offset=".28" stopColor="#241f21" />
					<stop offset="1" stopColor="#070b12" />
				</linearGradient>
				<filter id="paper">
					<feTurbulence
						baseFrequency=".64"
						numOctaves="3"
						stitchTiles="stitch"
					/>
				</filter>
				<g id="piano" fill="#07090e">
					<path d="M294 513L365 465L664 458Q742 458 735 476L724 516L604 543L388 559L294 542Z" />
					<path
						d="M361 465L660 458Q752 456 734 482L400 513L292 506Z"
						fill="#544039"
						stroke="#deb985"
					/>
					<path d="M370 465L676 458L712 471L399 502Z" fill="#151419" />
					<path d="M359 470L410 458L432 491L373 498Z" stroke="#84654c" />
					<path
						d="M365 465L436 342Q468 301 526 299L723 249Q777 237 737 288L661 391L398 495Z"
						fill="url(#lid)"
						stroke="#eac28c"
						strokeWidth="2"
					/>
					<path
						d="M402 495L666 393L743 282"
						stroke="#08090d"
						strokeWidth="7"
						fill="none"
					/>
					<path d="M577 480L632 402" stroke="#130f0e" strokeWidth="7" />
					<path d="M292 503L396 516L396 536L292 520Z" fill="#b39b7e" />
					<path d="M290 522L400 541L400 529L290 513Z" fill="#f4dbb4" />
					{Array.from({ length: 34 }, (_, i) => (
						<path
							key={String(i)}
							d={`M${292 + i * 3.1} ${512 + i * 0.45}l-1 ${i % 7 === 2 || i % 7 === 6 ? 2 : 7}`}
							stroke="#14131a"
							strokeWidth="2"
						/>
					))}
					<path d="M285 521L403 541L403 563L286 544ZM302 541l7 129h8l8-127m55 12 10 152h10l10-159m280-35 8 137h9l7-144M490 539l10 75h12l14-80M474 608h55v8h-55Z" />
					<path
						d="M308 668h10m71 38h12m296-56h11m-234-36h28"
						stroke="#cfaa74"
						strokeWidth="5"
					/>
					<path d="M157 588q0-9 15-9h89q12 0 12 8v15H157zm6 10 5 87h7l5-86m72 0 5 92h7l4-92" />
				</g>
			</defs>
			<rect width="960" height="900" fill="url(#sky)" />
			{Array.from({ length: 310 }, (_, i) => (
				<circle
					key={String(i)}
					cx={random() * 960}
					cy={random() * 430}
					r={random() * 1.4}
					fill="#ffebc1"
					opacity={random()}
				/>
			))}
			<circle cx="549" cy="345" r="166" fill="url(#moon)" />
			<circle
				cx="549"
				cy="345"
				r="184"
				fill="none"
				stroke="#ffedd4"
				opacity=".38"
			/>
			{["#907572", "#675b60", "#374050", "#1c2838", "#101a28"].map(
				(fill, k) => {
					const points = Array.from({ length: 161 }, (_, i) => {
						const x = i * 6;
						const y =
							462 +
							k * 26 -
							Math.abs(x - 520) * (0.28 + 0.07 * Math.sin(k)) +
							Math.sin(i / 9 + k) * 28 +
							Math.sin(i / 3 + k) * 7 +
							random() * 10;
						return `${x},${Math.round(y)}`;
					});
					return (
						<polygon
							key={fill}
							points={`${points.join(" ")} 960,579 0,579`}
							fill={fill}
						/>
					);
				},
			)}
			<rect y="579" width="960" height="321" fill="url(#water)" />
			{Array.from({ length: 440 }, (_, i) => {
				const x = random() * 960;
				return (
					<rect
						key={String(i)}
						x={x}
						y={579 + random() ** 2 * 321}
						width={random() * 85}
						height={random() * 2}
						fill={Math.abs(x - 528) < random() * 180 ? "#ffdaa2" : "#b1c1cd"}
						opacity={random() * 0.47}
					/>
				);
			})}
			<path d="M0 702L243 668L690 637L960 675V900H0Z" fill="#090e17" />
			<use
				href="#piano"
				transform="translate(0 1390) scale(1 -1)"
				opacity=".36"
			/>
			<use href="#piano" />
			<rect width="960" height="900" filter="url(#paper)" opacity=".1" />
		</svg>
	);
}
