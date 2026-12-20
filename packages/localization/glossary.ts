import { reference } from "./reference";
import type { LessonId } from "../../samples/normal/lessons";
import type { Language } from "./lessons";
type Term = { field: string } & Record<
	Language,
	{ label: string; description: string }
>;
export const glossary: Record<LessonId, Term[]> = {
	tcp: [
		{
			field: "Flags",
			en: {
				label: "Flags",
				description:
					"SYN starts synchronization. ACK marks the acknowledgment number as valid.",
			},
			fr: {
				label: "Drapeaux",
				description:
					"SYN lance la synchronisation. ACK indique que le numéro d’accusé de réception est valide.",
			},
			ar: {
				label: "الأعلام",
				description: "يبدأ SYN المزامنة، ويشير ACK إلى أن رقم الإقرار صالح.",
			},
		},
		{
			field: "Sequence",
			en: {
				label: "Sequence",
				description:
					"Locates the segment in the byte stream. A SYN consumes one sequence number.",
			},
			fr: {
				label: "Numéro de séquence",
				description:
					"Situe le segment dans le flux d’octets. SYN occupe un numéro de séquence.",
			},
			ar: {
				label: "رقم التسلسل",
				description:
					"يحدد موضع المقطع في تدفق البايتات. يستهلك SYN رقم تسلسل واحدًا.",
			},
		},
		{
			field: "Acknowledgment",
			en: {
				label: "Acknowledgment",
				description:
					"With ACK set, this is the next sequence number expected from the peer.",
			},
			fr: {
				label: "Accusé de réception",
				description:
					"Si ACK est actif, ce numéro indique la prochaine séquence attendue du pair.",
			},
			ar: {
				label: "رقم الإقرار",
				description:
					"عند ضبط ACK، هذا هو رقم التسلسل التالي المتوقع من الطرف الآخر.",
			},
		},
	],
	dns: [
		{
			field: "Transaction ID",
			en: {
				label: "Transaction ID",
				description:
					"The response repeats the query ID. Check the question and endpoints too.",
			},
			fr: {
				label: "Identifiant de transaction",
				description:
					"La réponse reprend l’identifiant de la requête. Vérifiez aussi la question et les deux extrémités.",
			},
			ar: {
				label: "معرّف المعاملة",
				description:
					"يكرر الرد معرّف الاستعلام. تحقّق أيضًا من السؤال وطرفي الاتصال.",
			},
		},
		{
			field: "Question name",
			en: {
				label: "Question name",
				description: "The domain name the client asked about.",
			},
			fr: {
				label: "Nom demandé",
				description: "Le nom de domaine demandé par le client.",
			},
			ar: {
				label: "الاسم المطلوب",
				description: "اسم النطاق الذي يستعلم عنه العميل.",
			},
		},
		{
			field: "Question type",
			en: {
				label: "Question type",
				description:
					"The requested record type. Type 1 asks for an IPv4 address.",
			},
			fr: {
				label: "Type demandé",
				description:
					"Le type d’enregistrement demandé. Le type 1 correspond à une adresse IPv4.",
			},
			ar: {
				label: "نوع السجل المطلوب",
				description: "نوع السجل المطلوب. يطلب النوع 1 عنوان IPv4.",
			},
		},
	],
	dhcp: [
		{
			field: "Message type",
			en: {
				label: "Message type",
				description:
					"Option 53 identifies the DHCP message. A value of 3 means Request.",
			},
			fr: {
				label: "Type de message",
				description:
					"L’option 53 indique le message DHCP. La valeur 3 désigne une demande (Request).",
			},
			ar: {
				label: "نوع الرسالة",
				description:
					"يحدد الخيار 53 رسالة DHCP. تشير القيمة 3 إلى طلب (Request).",
			},
		},
		{
			field: "Transaction ID",
			en: {
				label: "Transaction ID",
				description:
					"The client chooses this number to match replies to its DHCP exchange.",
			},
			fr: {
				label: "Identifiant de transaction",
				description:
					"Le client choisit ce numéro pour rattacher les réponses à son échange DHCP.",
			},
			ar: {
				label: "معرّف المعاملة",
				description: "يختار العميل هذا الرقم لربط الردود بتبادل رسائل DHCP.",
			},
		},
		{
			field: "Client hardware address",
			en: {
				label: "Client hardware address",
				description: "On Ethernet this field carries the client’s MAC address.",
			},
			fr: {
				label: "Adresse matérielle du client",
				description: "Sur Ethernet, ce champ contient l’adresse MAC du client.",
			},
			ar: {
				label: "عنوان جهاز العميل",
				description: "في شبكة إيثرنت، يحمل هذا الحقل عنوان MAC الخاص بالعميل.",
			},
		},
	],
	arp: [
		{
			field: "Sender MAC",
			en: {
				label: "Sender MAC",
				description:
					"The hardware address the sender reports for its own IP address.",
			},
			fr: {
				label: "Adresse MAC de l’émetteur",
				description:
					"L’adresse matérielle que l’émetteur associe à sa propre adresse IP.",
			},
			ar: {
				label: "عنوان MAC للمرسل",
				description: "عنوان الجهاز الذي يربطه المرسل بعنوان IP الخاص به.",
			},
		},
		{
			field: "Sender IP",
			en: {
				label: "Sender IP",
				description:
					"Read this address together with Sender MAC to see the reported mapping.",
			},
			fr: {
				label: "Adresse IP de l’émetteur",
				description:
					"Lisez cette adresse avec l’adresse MAC de l’émetteur pour connaître la correspondance annoncée.",
			},
			ar: {
				label: "عنوان IP للمرسل",
				description:
					"اقرأ هذا العنوان مع عنوان MAC للمرسل لمعرفة الربط المُعلن.",
			},
		},
		{
			field: "Operation",
			en: {
				label: "Operation",
				description: "Operation 1 is a request and operation 2 is a reply.",
			},
			fr: {
				label: "Opération",
				description:
					"La valeur 1 indique une requête et la valeur 2 une réponse.",
			},
			ar: {
				label: "العملية",
				description: "تشير القيمة 1 إلى طلب والقيمة 2 إلى رد.",
			},
		},
	],
	icmp: [
		{
			field: "Identifier",
			en: {
				label: "Identifier",
				description:
					"Echo replies copy this value from the request. Compare the sequence number as well.",
			},
			fr: {
				label: "Identifiant",
				description:
					"La réponse écho reprend cet identifiant de la requête. Comparez aussi le numéro de séquence.",
			},
			ar: {
				label: "المعرّف",
				description:
					"ينسخ رد الصدى هذا المعرّف من الطلب. قارِن رقم التسلسل أيضًا.",
			},
		},
		{
			field: "Sequence",
			en: {
				label: "Sequence",
				description:
					"Distinguishes echo requests that share an identifier. The reply repeats it.",
			},
			fr: {
				label: "Numéro de séquence",
				description:
					"Distingue les requêtes écho de même identifiant. La réponse reprend ce numéro.",
			},
			ar: {
				label: "رقم التسلسل",
				description:
					"يميّز طلبات الصدى التي تشترك في المعرّف نفسه. يكرر الرد هذا الرقم.",
			},
		},
		{
			field: "Type",
			en: {
				label: "Type",
				description:
					"In ICMP for IPv4, type 8 is an echo request and type 0 is its reply.",
			},
			fr: {
				label: "Type",
				description:
					"En ICMP pour IPv4, le type 8 indique une requête écho et le type 0 sa réponse.",
			},
			ar: {
				label: "النوع",
				description:
					"في ICMP عبر IPv4، يشير النوع 8 إلى طلب صدى والنوع 0 إلى الرد عليه.",
			},
		},
	],
};
export function fieldHelp(layer: string, field: string, language: Language) {
	const id = layer.toLowerCase();
	const lesson = Object.hasOwn(glossary, id)
		? glossary[id as LessonId].find((term) => term.field === field)
		: undefined;
	if (lesson) return lesson[language];
	const option = /^Option (\d+)$/.exec(field);
	const key = option ? "Option" : field;
	const entry = reference[layer + "." + key] ?? reference[key];
	const result = entry?.[language];
	return option && result
		? { ...result, label: result.label + " " + option[1] }
		: result;
}
const terms = Object.values(glossary).flat();
export function fieldLabel(field: string, language: Language, layer = "") {
	if (language === "en") return field;
	return (
		fieldHelp(layer, field, language)?.label ??
		terms.find((term) => term.field === field)?.[language].label ??
		field
	);
}
