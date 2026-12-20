import { interfaceText } from "../../../packages/localization/interface";
import { workspaceText } from "../../../packages/localization/workspace";
import i18next from "i18next";
import { labText, type Language } from "../../../packages/localization/lessons";
import { storyText } from "../../../packages/localization/story";
const nav = {
	en: {
		tagline: "Every packet tells a story",
		sample: "Try synthetic TCP sample",
		drop: "or drop a .pcap or .pcapng file here",
		release: "Release to open this capture",
		privacy: "Files stay on this device.",
		Overview: "Overview",
		Flows: "Flows",
		Replay: "Replay",
		Packets: "Packets",
		Topology: "Topology",
		Findings: "Findings",
		Lab: "Lab",
		Terminal: "Terminal",
		Settings: "Settings",
		open: "Open capture",
		clear: "Clear",
		language: "Language",
	},
	fr: {
		tagline: "Chaque paquet raconte une histoire",
		sample: "Essayer un exemple TCP synthétique",
		drop: "ou déposez un fichier .pcap ou .pcapng ici",
		release: "Relâchez pour ouvrir cette capture",
		privacy: "Les fichiers restent sur cet appareil.",
		Overview: "Vue d’ensemble",
		Flows: "Flux",
		Replay: "Relecture",
		Packets: "Paquets",
		Topology: "Topologie",
		Findings: "Constats",
		Lab: "Laboratoire",
		Terminal: "Terminal",
		Settings: "Paramètres",
		open: "Ouvrir une capture",
		clear: "Effacer",
		language: "Langue",
	},
	ar: {
		tagline: "لكل حزمة قصة",
		sample: "جرّب عينة TCP اصطناعية",
		drop: "أو أسقط ملف ‎.pcap أو ‎.pcapng هنا",
		release: "أفلت لفتح الملف",
		privacy: "تبقى الملفات على هذا الجهاز.",
		Overview: "نظرة عامة",
		Flows: "التدفقات",
		Replay: "إعادة العرض",
		Packets: "الحزم",
		Topology: "الطوبولوجيا",
		Findings: "النتائج",
		Lab: "المختبر",
		Terminal: "الطرفية",
		Settings: "الإعدادات",
		open: "فتح تسجيل",
		clear: "مسح",
		language: "اللغة",
	},
};
void i18next.init({
	lng: "en",
	fallbackLng: "en",
	initAsync: false,
	resources: {
		en: {
			translation: {
				...nav.en,
				...storyText.en,
				...Object.fromEntries(
					Object.entries(labText.en).map(([k, v]) => [`lab.${k}`, v]),
				),
			},
		},
		fr: {
			translation: {
				...nav.fr,
				...workspaceText.fr,
				...storyText.fr,
				...Object.fromEntries(
					Object.entries(labText.fr).map(([k, v]) => [`lab.${k}`, v]),
				),
			},
		},
		ar: {
			translation: {
				...nav.ar,
				...workspaceText.ar,
				...storyText.ar,
				...Object.fromEntries(
					Object.entries(labText.ar).map(([k, v]) => [`lab.${k}`, v]),
				),
			},
		},
	},
	keySeparator: false,
	interpolation: { escapeValue: false },
});
export const translate = (
	lang: Language,
	key: string,
	params?: Record<string, string | number>,
) =>
	lang !== "en" && Object.hasOwn(interfaceText, key)
		? (interfaceText[key]?.[lang] ?? key)
		: String(i18next.getFixedT(lang)(key, params ?? {}));
