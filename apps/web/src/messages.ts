import type { Language } from "../../../packages/localization/lessons";
import { translate } from "./localization";

// Translate only known analyzer output. Packet data and raw HTTP text are never translation keys.
export function localizeMessage(lang: Language, message: string) {
	if (lang === "en") return message;
	const t = (key: string) => translate(lang, key);
	const fr = lang === "fr";
	const byte = /^Byte (\d+): (.*)$/.exec(message);
	if (byte) return `${t("Byte")} ${byte[1]}: ${t(byte[2] ?? "")}`;
	const progress = /^Indexing · (\d+) packets$/.exec(message);
	if (progress) return `${t("Indexing")} · ${progress[1]} ${t("packets")}`;
	const match = /^(Query|Response) (.*?)(?: · response code (\d+))?$/.exec(
		message,
	);
	if (match)
		return `${t(match[1] ?? "")} ${match[2]}${match[3] ? " · " + t("response code") + " " + match[3] : ""}`;
	const prefix =
		/^(Different MAC addresses claim|Who has|DNS response code|ARP operation|DHCP message type|Visible TLS handshake type|Possible visible TLS alert|Unsupported link type|Unsupported EtherType|Unsupported IP protocol) (.+)$/.exec(
			message,
		);
	if (prefix) return `${t(prefix[1] ?? "")} ${prefix[2]}`;
	if (message.includes(" is at "))
		return message.replace(" is at ", ` ${t("is at")} `);
	if (message.includes(" · type "))
		return message.replace(" · type ", fr ? " · type " : " · نوع ");
	const icmp = /^(ICMPv?6?) error\/control type (\d+) observed$/.exec(message);
	if (icmp)
		return fr
			? `Message de contrôle ou d’erreur ${icmp[1]} de type ${icmp[2]} observé`
			: `رُصدت رسالة تحكم أو خطأ ${icmp[1]} من النوع ${icmp[2]}`;
	const skipped = /^Skipped unsupported block type (\d+) at (\d+)$/.exec(
		message,
	);
	if (skipped)
		return fr
			? `Bloc non pris en charge de type ${skipped[1]} ignoré à ${skipped[2]}`
			: `تجاوزنا كتلة غير مدعومة من النوع ${skipped[1]} عند ${skipped[2]}`;
	const dns =
		/^A matched DNS response for (.*) contained (\S+), followed by/.exec(
			message,
		);
	if (dns)
		return fr
			? `La réponse DNS pour ${dns[1]} contenait ${dns[2]}. Un SYN du demandeur a suivi. Le lien reste hypothétique.`
			: `تضمّن رد DNS على ${dns[1]} العنوان ${dns[2]}. تلاه SYN من صاحب الطلب. الارتباط محتمل والسبب غير معروف.`;
	const hello = /^Visible ClientHello name (.*) matches the earlier DNS/.exec(
		message,
	);
	if (hello)
		return fr
			? `Le nom visible ${hello[1]} du ClientHello correspond au nom DNS et aux extrémités TCP observées. Le lien est déduit des paquets.`
			: `يطابق الاسم الظاهر ${hello[1]} في ClientHello اسم DNS وطرفي TCP المرصودين. الارتباط مستنتج من الحزم.`;
	return t(message);
}

export function displayFieldValue(
	language: Language,
	name: string,
	value: string,
) {
	if (language === "en") return value;
	if (name === "Encrypted ClientHello extension")
		return translate(language, "Present; inner names unknown");
	if (
		(name === "Captured TCP payload" || name.startsWith("Option ")) &&
		/^\d+ bytes$/.test(value)
	)
		return value.slice(0, -5) + translate(language, "bytes");
	return value;
}
