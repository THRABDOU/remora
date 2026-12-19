import i18next from "i18next";
import { labText, type Language } from "../../../packages/localization/lessons";
import { storyText } from "../../../packages/localization/story";
const nav = {
	en: {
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
				...storyText.fr,
				...Object.fromEntries(
					Object.entries(labText.fr).map(([k, v]) => [`lab.${k}`, v]),
				),
			},
		},
		ar: {
			translation: {
				...nav.ar,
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
) => String(i18next.getFixedT(lang)(key, params ?? {}));
