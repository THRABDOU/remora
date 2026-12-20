import { expect, test } from "vitest";
import { fieldHelp } from "../../packages/localization/glossary";
import { interfaceText } from "../../packages/localization/interface";
import { reference } from "../../packages/localization/reference";
import { storyText } from "../../packages/localization/story";
import { workspaceText } from "../../packages/localization/workspace";
import { localizeMessage } from "../../apps/web/src/messages";
import { translate } from "../../apps/web/src/localization";

test("translated catalogs are complete and preserve interpolation parameters", () => {
	expect(Object.keys(workspaceText.fr).sort()).toEqual(
		Object.keys(workspaceText.ar).sort(),
	);
	expect(Object.keys(storyText.fr).sort()).toEqual(
		Object.keys(storyText.ar).sort(),
	);
	for (const language of ["fr", "ar"] as const) {
		for (const [key, row] of Object.entries(interfaceText)) {
			expect(row[language].trim(), key).not.toBe("");
			expect(translate(language, key)).toBe(row[language]);
		}
		const params = (text: string) => text.match(/{{\w+}}/g)?.sort() ?? [];
		for (const [key, text] of Object.entries(storyText.en)) {
			expect(storyText[language][key], key).toBeTruthy();
			expect(params(storyText[language][key] ?? ""), key).toEqual(params(text));
		}
	}
});

test("field help distinguishes protocol-specific meanings and numbered options", () => {
	for (const lang of ["en", "fr", "ar"] as const) {
		for (const entry of Object.values(reference)) {
			expect(entry[lang].label).toBeTruthy();
			expect(entry[lang].description.length).toBeGreaterThan(10);
		}
		for (const [a, b, key] of [
			["DNS", "IPv4", "TTL"],
			["TCP", "DNS", "Flags"],
			["ICMP", "TCP", "Sequence"],
			["ARP", "DHCP", "Operation"],
			["ICMP", "ICMPv6", "Type"],
			["TLS", "DNS", "Record type"],
		] as const) {
			const left = fieldHelp(a, key, lang),
				right = fieldHelp(b, key, lang);
			expect(left).toBeDefined();
			expect(right).toBeDefined();
			expect(left?.description).not.toEqual(right?.description);
		}
		expect(fieldHelp("DHCP", "Option 54", lang)?.label).toContain("54");
	}
});

test("dynamic translations keep evidence values and offsets intact", () => {
	expect(localizeMessage("fr", "Byte 73: Truncated packet record")).toBe(
		"Octet 73: Enregistrement de paquet tronqué",
	);
	expect(localizeMessage("ar", "Response example.com · response code 3")).toBe(
		"رد example.com · رمز الرد 3",
	);
	expect(localizeMessage("en", "Query example.com")).toBe("Query example.com");
});
