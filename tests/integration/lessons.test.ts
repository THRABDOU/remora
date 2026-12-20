import { fieldHelp, glossary } from "../../packages/localization/glossary";
import { expect, test } from "vitest";
import { lessonCapture, lessonIds } from "../../samples/normal/lessons";
import { indexCapture, memorySource } from "../../packages/capture";
import { decode } from "../../packages/protocols";
import { lessons } from "../../packages/localization/lessons";
test.each(lessonIds)(
	"lesson %s answer resolves to real packet evidence",
	async (id) => {
		const raw = lessonCapture(id),
			index = await indexCapture(memorySource(raw));
		expect(index.partial).toBe(false);
		const lesson = lessons.en[id],
			f = index.frames[lesson.packet - 1];
		if (!f) throw Error("Missing lesson packet");
		const d = decode(
			raw.subarray(f.fileOffset, f.fileOffset + f.capturedLength),
			f.linkType,
		);
		expect(d.warnings).toEqual([]);
		for (const layer of d.layers)
			for (const f of layer.fields)
				for (const lang of ["en", "fr", "ar"] as const)
					expect(
						fieldHelp(layer.name, f.name, lang),
						layer.name + " " + f.name,
					).toBeDefined();
		const field = d.layers
			.flatMap((l) => l.fields)
			.find((f) => f.name === lesson.field);
		expect(field).toBeDefined();
		const layer = d.layers.find((l) => l.name === id.toUpperCase());
		expect(glossary[id].map((t) => t.field)).toContain(lesson.field);
		for (const term of glossary[id]) {
			const target = layer?.fields.find((f) => f.name === term.field);
			expect(target?.byteLength, term.field).toBeGreaterThan(0);
			for (const lang of ["en", "fr", "ar"] as const) {
				const help = fieldHelp(id.toUpperCase(), term.field, lang);
				expect(help?.description.length).toBeGreaterThan(10);
				expect(help?.label).toBeTruthy();
			}
		}
		expect(lessons.fr[id].answer).toBe(lesson.answer);
		expect(lessons.ar[id].packet).toBe(lesson.packet);
	},
);
