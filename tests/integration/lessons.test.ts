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
		const field = d.layers
			.flatMap((l) => l.fields)
			.find((f) => f.name === lesson.field);
		expect(field).toBeDefined();
		expect(lessons.fr[id].answer).toBe(lesson.answer);
		expect(lessons.ar[id].packet).toBe(lesson.packet);
	},
);
