import type { Field } from "../../../packages/protocols";
export function BitInspector({
	bytes,
	field,
	onSelect,
}: {
	bytes: Uint8Array;
	field: Field | undefined;
	onSelect: (offset: number, bit: number) => void;
}) {
	const base = Math.floor((field?.byteOffset ?? 0) / 4) * 4;
	const firstBit = (field?.byteOffset ?? 0) * 8 + (field?.bitOffset ?? 0);
	const lastBit = firstBit + (field?.bitLength ?? (field?.byteLength ?? 0) * 8);
	return (
		<section aria-label="Bit field">
			<h3>32-bit word · offset {base}</h3>
			<div className="bit-word">
				{Array.from({ length: 32 }, (_, i) => {
					const offset = base + Math.floor(i / 8),
						bit = i % 8,
						b = bytes[offset],
						absolute = offset * 8 + bit,
						value = b === undefined ? "–" : (b >> (7 - bit)) & 1;
					return (
						<button
							type="button"
							key={absolute}
							data-offset={bit === 0 ? offset : undefined}
							disabled={b === undefined}
							className={
								field && absolute >= firstBit && absolute < lastBit
									? "active"
									: ""
							}
							aria-label={`Byte ${offset} bit ${bit}, value ${value}`}
							aria-pressed={
								!!field && absolute >= firstBit && absolute < lastBit
							}
							onClick={() => onSelect(offset, bit)}
						>
							{value}
						</button>
					);
				})}
			</div>
		</section>
	);
}
