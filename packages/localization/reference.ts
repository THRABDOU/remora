import type { Language } from "./lessons";
export const reference: Record<
	string,
	Record<Language, { label: string; description: string }>
> = {
	Destination: {
		en: {
			label: "Destination",
			description: "Hardware address receiving the frame.",
		},
		fr: {
			label: "Destination",
			description: "Adresse matérielle destinataire de la trame.",
		},
		ar: {
			label: "الوجهة",
			description: "عنوان الجهاز الذي يستقبل الإطار.",
		},
	},
	Source: {
		en: {
			label: "Source",
			description: "Hardware address sending the frame.",
		},
		fr: {
			label: "Source",
			description: "Adresse matérielle qui émet la trame.",
		},
		ar: {
			label: "المصدر",
			description: "عنوان الجهاز الذي يرسل الإطار.",
		},
	},
	EtherType: {
		en: {
			label: "EtherType",
			description: "Identifies the protocol carried by the frame.",
		},
		fr: {
			label: "EtherType",
			description: "Indique le protocole transporté par la trame.",
		},
		ar: {
			label: "نوع إيثرنت",
			description: "يحدد البروتوكول المحمول داخل الإطار.",
		},
	},
	"VLAN ID": {
		en: {
			label: "VLAN ID",
			description: "Identifies a virtual LAN on this link.",
		},
		fr: {
			label: "Identifiant VLAN",
			description: "Identifie un réseau virtuel sur ce lien.",
		},
		ar: {
			label: "معرّف VLAN",
			description: "يحدد الشبكة المحلية الافتراضية على هذه الوصلة.",
		},
	},
	"Target MAC": {
		en: {
			label: "Target MAC",
			description:
				"Hardware address of the target, often unknown in a request.",
		},
		fr: {
			label: "Adresse MAC cible",
			description:
				"Adresse matérielle de la cible, souvent inconnue dans la requête.",
		},
		ar: {
			label: "عنوان MAC الهدف",
			description: "عنوان جهاز الهدف، وغالبًا ما يكون مجهولًا في الطلب.",
		},
	},
	"Target IP": {
		en: {
			label: "Target IP",
			description: "IP address being looked up or addressed.",
		},
		fr: {
			label: "Adresse IP cible",
			description: "Adresse IP recherchée ou visée.",
		},
		ar: {
			label: "عنوان IP الهدف",
			description: "عنوان IP المطلوب أو المقصود.",
		},
	},
	Version: {
		en: {
			label: "Version",
			description: "Identifies the IP version used by the packet.",
		},
		fr: {
			label: "Version",
			description: "Indique la version IP du paquet.",
		},
		ar: {
			label: "الإصدار",
			description: "يحدد إصدار IP للحزمة.",
		},
	},
	"Header length": {
		en: {
			label: "Header length",
			description: "Locates the start of the IP payload.",
		},
		fr: {
			label: "Longueur d’en-tête",
			description: "Indique où commence la charge utile IP.",
		},
		ar: {
			label: "طول الترويسة",
			description: "يحدد بداية حمولة IP.",
		},
	},
	"Total length": {
		en: {
			label: "Total length",
			description: "Declared IPv4 size including its header.",
		},
		fr: {
			label: "Longueur totale",
			description: "Taille IPv4 déclarée, en-tête compris.",
		},
		ar: {
			label: "الطول الإجمالي",
			description: "حجم حزمة IPv4 المعلن مع الترويسة.",
		},
	},
	Identification: {
		en: {
			label: "Identification",
			description: "Helps match fragments of a datagram.",
		},
		fr: {
			label: "Identification",
			description: "Aide à regrouper les fragments d’un datagramme.",
		},
		ar: {
			label: "معرّف التجزئة",
			description: "يساعد على تجميع أجزاء الرزمة.",
		},
	},
	"Fragment flags/offset": {
		en: {
			label: "Fragment flags/offset",
			description: "Shows fragmentation controls and fragment position.",
		},
		fr: {
			label: "Drapeaux et décalage",
			description:
				"Précise les règles de fragmentation et la position du fragment.",
		},
		ar: {
			label: "أعلام التجزئة والإزاحة",
			description: "يبيّن ضوابط التجزئة وموضع الجزء.",
		},
	},
	TTL: {
		en: {
			label: "TTL",
			description: "Remaining hop budget. Routers decrement it.",
		},
		fr: {
			label: "Durée de vie",
			description: "Nombre de sauts restants. Chaque routeur le réduit.",
		},
		ar: {
			label: "مدة البقاء",
			description: "عدد القفزات المتبقية، وينقصه كل موجّه.",
		},
	},
	Protocol: {
		en: {
			label: "Protocol",
			description: "Identifies the protocol inside IPv4.",
		},
		fr: {
			label: "Protocole",
			description: "Indique le protocole transporté par IPv4.",
		},
		ar: {
			label: "البروتوكول",
			description: "يحدد البروتوكول داخل IPv4.",
		},
	},
	Checksum: {
		en: {
			label: "Checksum",
			description:
				"Recorded error-detection value. Its presence does not prove validity.",
		},
		fr: {
			label: "Somme de contrôle",
			description:
				"Valeur de détection des erreurs. Sa présence ne garantit pas sa validité.",
		},
		ar: {
			label: "المجموع الاختباري",
			description: "قيمة لكشف الأخطاء. وجودها لا يضمن صحتها.",
		},
	},
	"Source IP": {
		en: {
			label: "Source IP",
			description: "Sender address in the IP header.",
		},
		fr: {
			label: "Adresse IP source",
			description: "Adresse de l’émetteur dans l’en-tête IP.",
		},
		ar: {
			label: "عنوان IP المصدر",
			description: "عنوان المرسل في ترويسة IP.",
		},
	},
	"Destination IP": {
		en: {
			label: "Destination IP",
			description: "Recipient address in the IP header.",
		},
		fr: {
			label: "Adresse IP de destination",
			description: "Adresse du destinataire dans l’en-tête IP.",
		},
		ar: {
			label: "عنوان IP الوجهة",
			description: "عنوان المستقبِل في ترويسة IP.",
		},
	},
	Options: {
		en: {
			label: "Options",
			description: "Extra parameters following the fixed header.",
		},
		fr: {
			label: "Options",
			description: "Paramètres ajoutés après l’en-tête fixe.",
		},
		ar: {
			label: "الخيارات",
			description: "معاملات إضافية بعد الترويسة الثابتة.",
		},
	},
	"Payload length": {
		en: {
			label: "Payload length",
			description: "Bytes after the fixed IPv6 header, including extensions.",
		},
		fr: {
			label: "Longueur de charge utile",
			description: "Octets après l’en-tête IPv6 fixe, extensions comprises.",
		},
		ar: {
			label: "طول الحمولة",
			description: "عدد البايتات بعد ترويسة IPv6 الثابتة بما فيها الامتدادات.",
		},
	},
	"Next header": {
		en: {
			label: "Next header",
			description: "Identifies the next extension or transport protocol.",
		},
		fr: {
			label: "En-tête suivant",
			description: "Désigne l’extension ou le protocole de transport suivant.",
		},
		ar: {
			label: "الترويسة التالية",
			description: "يحدد الامتداد التالي أو بروتوكول النقل.",
		},
	},
	"Hop limit": {
		en: {
			label: "Hop limit",
			description: "Remaining IPv6 hops before discard.",
		},
		fr: {
			label: "Limite de sauts",
			description: "Sauts IPv6 restants avant suppression.",
		},
		ar: {
			label: "حد القفزات",
			description: "عدد القفزات المتبقية قبل إسقاط حزمة IPv6.",
		},
	},
	"Extension bytes": {
		en: {
			label: "Extension bytes",
			description: "Size of this IPv6 extension header.",
		},
		fr: {
			label: "Taille de l’extension",
			description: "Taille de cet en-tête d’extension IPv6.",
		},
		ar: {
			label: "حجم الامتداد",
			description: "حجم ترويسة امتداد IPv6 هذه.",
		},
	},
	"Source port": {
		en: {
			label: "Source port",
			description: "Transport port used by the sender.",
		},
		fr: {
			label: "Port source",
			description: "Port de transport utilisé par l’émetteur.",
		},
		ar: {
			label: "منفذ المصدر",
			description: "منفذ النقل الذي يستخدمه المرسل.",
		},
	},
	"Destination port": {
		en: {
			label: "Destination port",
			description: "Transport port targeted at the receiver.",
		},
		fr: {
			label: "Port de destination",
			description: "Port visé chez le destinataire.",
		},
		ar: {
			label: "منفذ الوجهة",
			description: "منفذ النقل المقصود لدى المستقبِل.",
		},
	},
	"Data offset": {
		en: {
			label: "Data offset",
			description: "Marks the end of the TCP header including options.",
		},
		fr: {
			label: "Décalage des données",
			description: "Indique la fin de l’en-tête TCP, options comprises.",
		},
		ar: {
			label: "إزاحة البيانات",
			description: "يحدد نهاية ترويسة TCP مع الخيارات.",
		},
	},
	Window: {
		en: {
			label: "Window",
			description: "Raw receive window before any negotiated scaling.",
		},
		fr: {
			label: "Fenêtre",
			description: "Fenêtre de réception brute avant mise à l’échelle.",
		},
		ar: {
			label: "النافذة",
			description: "نافذة الاستقبال قبل تطبيق معامل القياس.",
		},
	},
	"Urgent pointer": {
		en: {
			label: "Urgent pointer",
			description: "When URG is set, locates the end of urgent data.",
		},
		fr: {
			label: "Pointeur urgent",
			description: "Si URG est actif, indique la fin des données urgentes.",
		},
		ar: {
			label: "مؤشر البيانات العاجلة",
			description: "يحدد نهاية البيانات العاجلة عند ضبط URG.",
		},
	},
	"End of options": {
		en: {
			label: "End of options",
			description: "Marks the end of the TCP option list.",
		},
		fr: {
			label: "Fin des options",
			description: "Marque la fin de la liste des options TCP.",
		},
		ar: {
			label: "نهاية الخيارات",
			description: "يشير إلى نهاية قائمة خيارات TCP.",
		},
	},
	NOP: {
		en: {
			label: "NOP",
			description: "One padding byte used to align options.",
		},
		fr: {
			label: "Sans opération",
			description: "Octet de remplissage pour aligner les options.",
		},
		ar: {
			label: "بلا عملية",
			description: "بايت حشو لمحاذاة الخيارات.",
		},
	},
	Option: {
		en: {
			label: "Option",
			description:
				"Numbered parameter. Its meaning depends on the protocol and option number.",
		},
		fr: {
			label: "Option",
			description:
				"Paramètre numéroté dont le sens dépend du protocole et du numéro.",
		},
		ar: {
			label: "خيار",
			description: "معامل مرقّم يعتمد معناه على البروتوكول ورقم الخيار.",
		},
	},
	"Captured TCP payload": {
		en: {
			label: "Captured TCP payload",
			description: "Segment data present in the capture after the TCP header.",
		},
		fr: {
			label: "Charge TCP capturée",
			description: "Données capturées après l’en-tête TCP.",
		},
		ar: {
			label: "حمولة TCP الملتقطة",
			description: "البيانات الملتقطة بعد ترويسة TCP.",
		},
	},
	Length: {
		en: {
			label: "Length",
			description: "UDP datagram size including the eight-byte header.",
		},
		fr: {
			label: "Longueur",
			description: "Taille du datagramme UDP, en-tête de huit octets compris.",
		},
		ar: {
			label: "الطول",
			description: "حجم رزمة UDP مع الترويسة ذات الثمانية بايتات.",
		},
	},
	Code: {
		en: {
			label: "Code",
			description: "Refines the meaning of the ICMP message type.",
		},
		fr: {
			label: "Code",
			description: "Précise le sens du type de message ICMP.",
		},
		ar: {
			label: "الرمز",
			description: "يوضح معنى نوع رسالة ICMP.",
		},
	},
	"Target IPv6": {
		en: {
			label: "Target IPv6",
			description:
				"Address being resolved or advertised by neighbor discovery.",
		},
		fr: {
			label: "Adresse IPv6 cible",
			description:
				"Adresse recherchée ou annoncée par la découverte de voisins.",
		},
		ar: {
			label: "عنوان IPv6 الهدف",
			description: "العنوان المطلوب أو المعلن في اكتشاف الجيران.",
		},
	},
	"ICMPv6.Type": {
		en: {
			label: "Type",
			description:
				"Identifies the ICMPv6 message, such as a neighbor solicitation.",
		},
		fr: {
			label: "Type",
			description:
				"Identifie le message ICMPv6, par exemple une sollicitation de voisin.",
		},
		ar: {
			label: "النوع",
			description: "يحدد رسالة ICMPv6 مثل طلب اكتشاف جار.",
		},
	},
	"ICMPv6.Identifier": {
		en: {
			label: "Identifier",
			description:
				"Pairs echo replies with requests together with the sequence number.",
		},
		fr: {
			label: "Identifiant",
			description:
				"Associe les réponses écho aux requêtes avec le numéro de séquence.",
		},
		ar: {
			label: "المعرّف",
			description: "يربط رد الصدى بالطلب مع رقم التسلسل.",
		},
	},
	"ICMPv6.Sequence": {
		en: {
			label: "Sequence",
			description: "Distinguishes echo probes with the same identifier.",
		},
		fr: {
			label: "Numéro de séquence",
			description: "Distingue les requêtes écho de même identifiant.",
		},
		ar: {
			label: "رقم التسلسل",
			description: "يميّز طلبات الصدى ذات المعرّف نفسه.",
		},
	},
	"DHCP.Operation": {
		en: {
			label: "Operation",
			description: "BOOTP uses 1 for requests and 2 for replies.",
		},
		fr: {
			label: "Opération",
			description: "BOOTP utilise 1 pour une requête et 2 pour une réponse.",
		},
		ar: {
			label: "العملية",
			description: "يستخدم BOOTP القيمة 1 للطلب و2 للرد.",
		},
	},
	"Client IP": {
		en: {
			label: "Client IP",
			description: "Client address already in use, or zero if unspecified.",
		},
		fr: {
			label: "IP du client",
			description:
				"Adresse déjà utilisée par le client, ou zéro si non précisée.",
		},
		ar: {
			label: "عنوان IP للعميل",
			description: "عنوان العميل المستخدم حاليًا أو صفر إذا لم يُحدّد.",
		},
	},
	"Your IP": {
		en: {
			label: "Your IP",
			description: "Address the server offers or assigns to the client.",
		},
		fr: {
			label: "IP proposée",
			description: "Adresse proposée ou attribuée au client par le serveur.",
		},
		ar: {
			label: "عنوان IP المقترح",
			description: "العنوان الذي يقترحه الخادم للعميل أو يخصصه له.",
		},
	},
	Response: {
		en: {
			label: "Response",
			description: "Distinguishes a DNS reply from a query.",
		},
		fr: {
			label: "Réponse",
			description: "Distingue une réponse DNS d’une requête.",
		},
		ar: {
			label: "الرد",
			description: "يميّز رد DNS عن الاستعلام.",
		},
	},
	"DNS.Flags": {
		en: {
			label: "Flags",
			description: "Bits describing the query, response and resolver behavior.",
		},
		fr: {
			label: "Drapeaux",
			description:
				"Bits décrivant la requête, la réponse et le comportement du résolveur.",
		},
		ar: {
			label: "الأعلام",
			description: "بتات تصف الاستعلام والرد وسلوك محلّل الأسماء.",
		},
	},
	"Response code": {
		en: {
			label: "Response code",
			description: "DNS outcome. Code 3 indicates a nonexistent name.",
		},
		fr: {
			label: "Code de réponse",
			description: "Résultat DNS. Le code 3 indique un nom inexistant.",
		},
		ar: {
			label: "رمز الرد",
			description: "نتيجة DNS. الرمز 3 يعني أن الاسم غير موجود.",
		},
	},
	Questions: {
		en: {
			label: "Questions",
			description: "Number of questions in the DNS message.",
		},
		fr: {
			label: "Questions",
			description: "Nombre de questions du message DNS.",
		},
		ar: {
			label: "الأسئلة",
			description: "عدد الأسئلة في رسالة DNS.",
		},
	},
	Answers: {
		en: {
			label: "Answers",
			description: "Number of records in the answer section.",
		},
		fr: {
			label: "Réponses",
			description: "Nombre d’enregistrements dans la section de réponse.",
		},
		ar: {
			label: "الإجابات",
			description: "عدد السجلات في قسم الإجابات.",
		},
	},
	"Authority records": {
		en: {
			label: "Authority records",
			description: "Count of records in the authority section.",
		},
		fr: {
			label: "Enregistrements d’autorité",
			description: "Nombre d’enregistrements dans la section d’autorité.",
		},
		ar: {
			label: "سجلات السلطة",
			description: "عدد السجلات في قسم السلطة.",
		},
	},
	"Additional records": {
		en: {
			label: "Additional records",
			description: "Count of supplementary records.",
		},
		fr: {
			label: "Enregistrements supplémentaires",
			description: "Nombre d’enregistrements complémentaires.",
		},
		ar: {
			label: "السجلات الإضافية",
			description: "عدد السجلات التكميلية.",
		},
	},
	"Compression target": {
		en: {
			label: "Compression target",
			description: "Bytes reused by a DNS name pointer.",
		},
		fr: {
			label: "Cible de compression",
			description: "Octets réutilisés par un pointeur de nom DNS.",
		},
		ar: {
			label: "هدف الضغط",
			description: "بايتات يعيد مؤشر اسم DNS استخدامها.",
		},
	},
	"Question class": {
		en: {
			label: "Question class",
			description: "Namespace being queried. Class 1 means Internet.",
		},
		fr: {
			label: "Classe demandée",
			description: "Espace de noms demandé. La classe 1 désigne Internet.",
		},
		ar: {
			label: "الفئة المطلوبة",
			description: "نطاق الأسماء المطلوب. الفئة 1 تعني الإنترنت.",
		},
	},
	"Record name": {
		en: {
			label: "Record name",
			description: "Domain name the record describes.",
		},
		fr: {
			label: "Nom de l’enregistrement",
			description: "Nom de domaine décrit par cet enregistrement.",
		},
		ar: {
			label: "اسم السجل",
			description: "اسم النطاق الذي يصفه السجل.",
		},
	},
	"Record type": {
		en: {
			label: "Record type",
			description: "Determines how to interpret the record data.",
		},
		fr: {
			label: "Type d’enregistrement",
			description: "Détermine comment lire les données de l’enregistrement.",
		},
		ar: {
			label: "نوع السجل",
			description: "يحدد كيفية تفسير بيانات السجل.",
		},
	},
	"Record class": {
		en: {
			label: "Record class",
			description: "Namespace of the resource record.",
		},
		fr: {
			label: "Classe de l’enregistrement",
			description: "Espace de noms de l’enregistrement.",
		},
		ar: {
			label: "فئة السجل",
			description: "نطاق الأسماء الخاص بالسجل.",
		},
	},
	"DNS.TTL": {
		en: {
			label: "TTL",
			description: "Seconds a resolver may cache this record.",
		},
		fr: {
			label: "Durée de mise en cache",
			description: "Durée de conservation en cache en secondes.",
		},
		ar: {
			label: "مدة التخزين المؤقت",
			description: "مدة تخزين السجل مؤقتًا بالثواني.",
		},
	},
	"Data length": {
		en: {
			label: "Data length",
			description: "Size of the record data in bytes.",
		},
		fr: {
			label: "Longueur des données",
			description: "Taille des données de l’enregistrement en octets.",
		},
		ar: {
			label: "طول البيانات",
			description: "حجم بيانات السجل بالبايت.",
		},
	},
	"IPv4 answer": {
		en: {
			label: "IPv4 answer",
			description: "IPv4 address in an A record.",
		},
		fr: {
			label: "Réponse IPv4",
			description: "Adresse IPv4 d’un enregistrement A.",
		},
		ar: {
			label: "إجابة IPv4",
			description: "عنوان IPv4 في سجل A.",
		},
	},
	"IPv6 answer": {
		en: {
			label: "IPv6 answer",
			description: "IPv6 address in an AAAA record.",
		},
		fr: {
			label: "Réponse IPv6",
			description: "Adresse IPv6 d’un enregistrement AAAA.",
		},
		ar: {
			label: "إجابة IPv6",
			description: "عنوان IPv6 في سجل AAAA.",
		},
	},
	"Name data": {
		en: {
			label: "Name data",
			description: "Domain name carried as record data.",
		},
		fr: {
			label: "Nom associé",
			description: "Nom de domaine contenu dans les données.",
		},
		ar: {
			label: "الاسم المرتبط",
			description: "اسم النطاق في بيانات السجل.",
		},
	},
	"Record data": {
		en: {
			label: "Record data",
			description: "Value encoded for this record type.",
		},
		fr: {
			label: "Données de l’enregistrement",
			description: "Valeur encodée pour ce type d’enregistrement.",
		},
		ar: {
			label: "بيانات السجل",
			description: "القيمة المرمزة لهذا النوع من السجلات.",
		},
	},
	"TLS.Record type": {
		en: {
			label: "Record type",
			description: "Indicates handshake, alert or application data.",
		},
		fr: {
			label: "Type de bloc TLS",
			description:
				"Indique une négociation, une alerte ou des données applicatives.",
		},
		ar: {
			label: "نوع سجل TLS",
			description: "يشير إلى المصافحة أو التنبيه أو بيانات التطبيق.",
		},
	},
	"Record legacy version": {
		en: {
			label: "Record legacy version",
			description:
				"Compatibility value that may differ from the negotiated TLS version.",
		},
		fr: {
			label: "Version de compatibilité",
			description:
				"Valeur de compatibilité parfois différente de la version TLS négociée.",
		},
		ar: {
			label: "إصدار التوافق",
			description: "قيمة توافق قد تختلف عن إصدار TLS المتفق عليه.",
		},
	},
	"Record length": {
		en: {
			label: "Record length",
			description: "Bytes following the five-byte TLS record header.",
		},
		fr: {
			label: "Longueur du bloc",
			description: "Octets après les cinq octets d’en-tête TLS.",
		},
		ar: {
			label: "طول السجل",
			description: "عدد البايتات بعد ترويسة TLS ذات الخمسة بايتات.",
		},
	},
	"Visible alert level": {
		en: {
			label: "Visible alert level",
			description: "Apparent severity if this alert is in clear text.",
		},
		fr: {
			label: "Niveau d’alerte visible",
			description: "Gravité apparente si cette alerte est en clair.",
		},
		ar: {
			label: "مستوى التنبيه الظاهر",
			description: "درجة الخطورة الظاهرة إذا كان التنبيه غير مشفّر.",
		},
	},
	"Visible alert description": {
		en: {
			label: "Visible alert description",
			description: "Possible reason code in a cleartext alert.",
		},
		fr: {
			label: "Description d’alerte visible",
			description: "Code de motif possible pour une alerte en clair.",
		},
		ar: {
			label: "وصف التنبيه الظاهر",
			description: "رمز السبب المحتمل لتنبيه غير مشفّر.",
		},
	},
	"Handshake type": {
		en: {
			label: "Handshake type",
			description: "Identifies the handshake message, such as ClientHello.",
		},
		fr: {
			label: "Type de négociation",
			description:
				"Identifie le message de négociation, par exemple ClientHello.",
		},
		ar: {
			label: "نوع المصافحة",
			description: "يحدد رسالة المصافحة مثل ClientHello.",
		},
	},
	"Handshake length": {
		en: {
			label: "Handshake length",
			description: "Declared handshake body size.",
		},
		fr: {
			label: "Longueur du message",
			description: "Taille déclarée du corps du message de négociation.",
		},
		ar: {
			label: "طول رسالة المصافحة",
			description: "حجم محتوى رسالة المصافحة المعلن.",
		},
	},
	"Hello legacy version": {
		en: {
			label: "Hello legacy version",
			description: "Legacy version field in the TLS hello message.",
		},
		fr: {
			label: "Version de compatibilité Hello",
			description: "Champ de version historique du message Hello.",
		},
		ar: {
			label: "إصدار توافق Hello",
			description: "حقل الإصدار القديم في رسالة Hello.",
		},
	},
	"Cipher suite": {
		en: {
			label: "Cipher suite",
			description: "Suite identifier sent by the server.",
		},
		fr: {
			label: "Suite cryptographique",
			description: "Identifiant de la suite envoyé par le serveur.",
		},
		ar: {
			label: "حزمة التشفير",
			description: "معرّف الحزمة الذي يرسله الخادم.",
		},
	},
	"Visible server name": {
		en: {
			label: "Visible server name",
			description: "Server name visible in the client hello.",
		},
		fr: {
			label: "Nom de serveur visible",
			description: "Nom de serveur visible dans le message ClientHello.",
		},
		ar: {
			label: "اسم الخادم الظاهر",
			description: "اسم الخادم الظاهر في ClientHello.",
		},
	},
	"Supported versions bytes": {
		en: {
			label: "Supported versions bytes",
			description: "Encoded TLS version extension.",
		},
		fr: {
			label: "Versions prises en charge",
			description: "Extension encodant les versions TLS.",
		},
		ar: {
			label: "الإصدارات المدعومة",
			description: "امتداد يرمّز إصدارات TLS.",
		},
	},
	"ALPN bytes": {
		en: {
			label: "ALPN bytes",
			description: "Encoded application protocol negotiation.",
		},
		fr: {
			label: "Données ALPN",
			description: "Données de négociation du protocole applicatif.",
		},
		ar: {
			label: "بيانات ALPN",
			description: "بيانات التفاوض على بروتوكول التطبيق.",
		},
	},
	"Encrypted ClientHello extension": {
		en: {
			label: "Encrypted ClientHello extension",
			description: "Visible extension. Inner names remain unknown.",
		},
		fr: {
			label: "Extension ClientHello chiffrée",
			description: "Extension visible. Les noms internes restent inconnus.",
		},
		ar: {
			label: "امتداد ClientHello المشفّر",
			description: "الامتداد ظاهر وتبقى الأسماء الداخلية مجهولة.",
		},
	},
	"Start line": {
		en: {
			label: "Start line",
			description: "Request method and target, or response status.",
		},
		fr: {
			label: "Ligne initiale",
			description: "Méthode et cible de la requête ou état de la réponse.",
		},
		ar: {
			label: "السطر الأول",
			description: "طريقة الطلب وهدفه أو حالة الرد.",
		},
	},
	Header: {
		en: {
			label: "Header",
			description: "A named HTTP field carrying message metadata.",
		},
		fr: {
			label: "En-tête",
			description: "Champ HTTP nommé décrivant le message.",
		},
		ar: {
			label: "الترويسة",
			description: "حقل HTTP يصف الرسالة.",
		},
	},
	"IPv6 extension.Type": {
		en: {
			label: "Type",
			description: "Identifies the IPv6 extension header.",
		},
		fr: {
			label: "Type",
			description: "Identifie l’en-tête d’extension IPv6.",
		},
		ar: {
			label: "النوع",
			description: "يحدد ترويسة امتداد IPv6.",
		},
	},
};
