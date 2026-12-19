import type { LessonId } from "../../samples/normal/lessons";
export type Language = "en" | "fr" | "ar";
export interface Lesson {
	title: string;
	question: string;
	options: [string, string, string];
	answer: number;
	explanation: string;
	field: string;
	packet: number;
}
export const lessons: Record<Language, Record<LessonId, Lesson>> = {
	en: {
		tcp: {
			title: "TCP three-way handshake",
			question: "After the initial SYN, which flags does the responder send?",
			options: ["FIN", "SYN + ACK", "RST"],
			answer: 1,
			explanation:
				"The SYN-ACK acknowledges the initial sequence number plus one. Inspect the flags and acknowledgment in packet 2.",
			field: "Flags",
			packet: 2,
		},
		dns: {
			title: "DNS name resolution",
			question: "Which field links the DNS response to its query?",
			options: ["Transaction ID", "TTL", "EtherType"],
			answer: 0,
			explanation:
				"The matching transaction ID, question and reversed endpoints support the query-response association.",
			field: "Transaction ID",
			packet: 2,
		},
		dhcp: {
			title: "DHCP address assignment",
			question: "What message follows an Offer in this exchange?",
			options: ["ACK", "Release", "Request"],
			answer: 2,
			explanation:
				"The client requests an offered address. Packet 3 has DHCP message type 3.",
			field: "Message type",
			packet: 3,
		},
		arp: {
			title: "ARP address resolution",
			question: "What does the ARP reply provide?",
			options: ["TCP window", "MAC address for an IPv4 address", "DNS name"],
			answer: 1,
			explanation:
				"The sender IP and sender MAC describe the observed address mapping in packet 2.",
			field: "Sender MAC",
			packet: 2,
		},
		icmp: {
			title: "ICMP echo",
			question: "How does an echo reply identify its request?",
			options: [
				"TCP sequence number",
				"DHCP transaction ID",
				"Echo identifier and sequence",
			],
			answer: 2,
			explanation:
				"The echo reply carries the same identifier and sequence as the request. Inspect packet 2.",
			field: "Identifier",
			packet: 2,
		},
	},
	fr: {
		tcp: {
			title: "Établissement TCP en trois étapes",
			question:
				"Après le SYN initial, quels drapeaux le répondant envoie-t-il ?",
			options: ["FIN", "SYN + ACK", "RST"],
			answer: 1,
			explanation:
				"Le SYN-ACK accuse réception du numéro de séquence initial plus un. Examinez les drapeaux et l'accusé de réception du paquet 2.",
			field: "Flags",
			packet: 2,
		},
		dns: {
			title: "Résolution de nom DNS",
			question: "Quel champ relie la réponse DNS à sa requête ?",
			options: ["Identifiant de transaction", "TTL", "EtherType"],
			answer: 0,
			explanation:
				"L'identifiant, la question et les points de terminaison inversés permettent de rapprocher la requête et la réponse.",
			field: "Transaction ID",
			packet: 2,
		},
		dhcp: {
			title: "Attribution d'adresse DHCP",
			question: "Quel message suit l'offre dans cet échange ?",
			options: ["ACK", "Release", "Request"],
			answer: 2,
			explanation:
				"Le client demande une adresse proposée. Le paquet 3 contient le type de message DHCP 3.",
			field: "Message type",
			packet: 3,
		},
		arp: {
			title: "Résolution d'adresse ARP",
			question: "Que fournit la réponse ARP ?",
			options: [
				"Fenêtre TCP",
				"Adresse MAC associée à une adresse IPv4",
				"Nom DNS",
			],
			answer: 1,
			explanation:
				"L'IP et la MAC de l'émetteur décrivent l'association observée dans le paquet 2.",
			field: "Sender MAC",
			packet: 2,
		},
		icmp: {
			title: "Écho ICMP",
			question: "Comment la réponse identifie-t-elle sa requête ?",
			options: [
				"Numéro de séquence TCP",
				"Identifiant de transaction DHCP",
				"Identifiant et séquence d'écho",
			],
			answer: 2,
			explanation:
				"La réponse porte le même identifiant et la même séquence que la requête. Examinez le paquet 2.",
			field: "Identifier",
			packet: 2,
		},
	},
	ar: {
		tcp: {
			title: "المصافحة الثلاثية في TCP",
			question: "ما الأعلام التي يرسلها الطرف المجيب بعد SYN الأول؟",
			options: ["FIN", "SYN + ACK", "RST"],
			answer: 1,
			explanation:
				"يؤكد SYN-ACK رقم التسلسل الأول مضافاً إليه واحد. افحص الأعلام ورقم التأكيد في الحزمة الثانية.",
			field: "Flags",
			packet: 2,
		},
		dns: {
			title: "استبانة الأسماء عبر DNS",
			question: "أي حقل يربط استجابة DNS باستعلامها؟",
			options: ["معرّف المعاملة", "TTL", "EtherType"],
			answer: 0,
			explanation:
				"يساعد تطابق المعرّف والسؤال وانعكاس طرفي الاتصال في ربط الاستعلام بالاستجابة.",
			field: "Transaction ID",
			packet: 2,
		},
		dhcp: {
			title: "تخصيص العناوين عبر DHCP",
			question: "ما الرسالة التي تلي العرض في هذا التبادل؟",
			options: ["ACK", "Release", "Request"],
			answer: 2,
			explanation:
				"يطلب العميل عنواناً معروضاً. تحتوي الحزمة الثالثة على نوع رسالة DHCP رقم 3.",
			field: "Message type",
			packet: 3,
		},
		arp: {
			title: "استبانة العنوان عبر ARP",
			question: "ماذا يقدم رد ARP؟",
			options: ["نافذة TCP", "عنوان MAC لعنوان IPv4", "اسم DNS"],
			answer: 1,
			explanation:
				"يبيّن عنوانا IP وMAC للمرسل الربط المرصود في الحزمة الثانية.",
			field: "Sender MAC",
			packet: 2,
		},
		icmp: {
			title: "صدى ICMP",
			question: "كيف يحدد رد الصدى طلبه؟",
			options: ["رقم تسلسل TCP", "معرّف معاملة DHCP", "معرّف الصدى ورقم تسلسله"],
			answer: 2,
			explanation:
				"يحمل الرد المعرّف ورقم التسلسل نفسيهما الموجودين في الطلب. افحص الحزمة الثانية.",
			field: "Identifier",
			packet: 2,
		},
	},
};
export const labText = {
	en: {
		heading: "Learning lab",
		synthetic: "Synthetic captures generated locally",
		choose: "Choose a lesson",
		check: "Check answer",
		correct: "Correct",
		retry: "Try again",
		open: "Open lesson capture",
		link: "Teacher link",
		print: "Print explanation",
		inspect: "Inspect answer packet",
	},
	fr: {
		heading: "Laboratoire pédagogique",
		synthetic: "Captures synthétiques générées localement",
		choose: "Choisir une leçon",
		check: "Vérifier la réponse",
		correct: "Correct",
		retry: "Réessayez",
		open: "Ouvrir la capture",
		link: "Lien enseignant",
		print: "Imprimer l'explication",
		inspect: "Examiner le paquet réponse",
	},
	ar: {
		heading: "مختبر التعلم",
		synthetic: "تسجيلات اصطناعية مولّدة محلياً",
		choose: "اختر درساً",
		check: "تحقق من الإجابة",
		correct: "إجابة صحيحة",
		retry: "حاول مجدداً",
		open: "افتح تسجيل الدرس",
		link: "رابط المعلم",
		print: "اطبع الشرح",
		inspect: "افحص حزمة الإجابة",
	},
} as const;
