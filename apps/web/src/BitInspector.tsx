import type { Language } from "../../../packages/localization/lessons";
import { translate } from "./localization";
import type { Field } from "../../../packages/protocols";
export function BitInspector({
	language,
	bytes,
	field,
	onSelect,
}: {
	language: Language;
	bytes: Uint8Array;
	field: Field | undefined;
	onSelect: (offset: number, bit: number) => void;
}) {
	const base = Math.floor((field?.byteOffset ?? 0) / 4) * 4;
	const firstBit = (field?.byteOffset ?? 0) * 8 + (field?.bitOffset ?? 0);
	const lastBit = firstBit + (field?.bitLength ?? (field?.byteLength ?? 0) * 8);
	return (
		<section aria-label={translate(language, "Bit field")}>
			<h3>
				{translate(language, "32-bit word · offset")} {base}
			</h3>
			<div className="bit-word" dir="ltr">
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
							aria-label={`${translate(language, "Byte")} ${offset} ${translate(language, "bit")} ${bit}, ${translate(language, "value")} ${value}`}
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
