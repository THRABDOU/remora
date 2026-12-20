// English UI strings are the keys. Keep both translations together.
export const interfaceText: Record<string, Record<"fr" | "ar", string>> = {
	Ready: {
		fr: "Prêt",
		ar: "جاهز",
	},
	Canceled: {
		fr: "Annulé",
		ar: "أُلغي",
	},
	"Local data cleared": {
		fr: "Données locales effacées",
		ar: "مُسحت البيانات المحلية",
	},
	"Capture indexed": {
		fr: "Capture indexée",
		ar: "تمت فهرسة التسجيل",
	},
	"Partial capture": {
		fr: "Capture partielle",
		ar: "تسجيل جزئي",
	},
	"Local only": {
		fr: "Local uniquement",
		ar: "محلي فقط",
	},
	"Indexing capture": {
		fr: "Indexation de la capture",
		ar: "فهرسة التسجيل",
	},
	Indexing: {
		fr: "Indexation",
		ar: "الفهرسة",
	},
	"Decoding packet headers": {
		fr: "Décodage des en-têtes",
		ar: "فك ترويسات الحزم",
	},
	"Capture worker failed": {
		fr: "Échec du traitement de la capture",
		ar: "تعذّرت معالجة التسجيل",
	},
	"Skip to content": {
		fr: "Aller au contenu",
		ar: "انتقل إلى المحتوى",
	},
	"Workspace menu": {
		fr: "Menu de travail",
		ar: "قائمة مساحة العمل",
	},
	"Network Protocol Visualization Engine": {
		fr: "Visualisation des protocoles réseau",
		ar: "عرض بروتوكولات الشبكة",
	},
	"Capture file": {
		fr: "Fichier de capture",
		ar: "ملف التسجيل",
	},
	Evidence: {
		fr: "Preuves",
		ar: "الأدلة",
	},
	"Capture limit 100 MiB · Capture data held in memory only.": {
		fr: "Limite de 100 Mio · Données conservées en mémoire uniquement.",
		ar: "الحد 100 ميبيبايت · تبقى البيانات في الذاكرة فقط.",
	},
	"Directed endpoint pairs from captured frames. No physical links inferred.": {
		fr: "Échanges orientés observés dans les trames. Les liens physiques restent inconnus.",
		ar: "أزواج أطراف مرتبة حسب اتجاه الإطارات الملتقطة. تبقى الوصلات المادية مجهولة.",
	},
	"Edge budget reached. View is partial.": {
		fr: "Limite de liens atteinte. Vue partielle.",
		ar: "بلغ عدد الروابط الحد الأقصى. العرض جزئي.",
	},
	"observed edges": {
		fr: "liens observés",
		ar: "روابط مرصودة",
	},
	to: {
		fr: "vers",
		ar: "إلى",
	},
	Interface: {
		fr: "Interface",
		ar: "واجهة",
	},
	Interfaces: {
		fr: "Interfaces",
		ar: "واجهات",
	},
	"Inspect first packet": {
		fr: "Examiner le premier paquet",
		ar: "افحص أول حزمة",
	},
	"Application observation budget reached.": {
		fr: "Limite d’observations applicatives atteinte.",
		ar: "بلغت ملاحظات التطبيق الحد الأقصى.",
	},
	"Finding budget reached. Analysis is partial.": {
		fr: "Limite de constats atteinte. Analyse partielle.",
		ar: "بلغت النتائج الحد الأقصى. التحليل جزئي.",
	},
	finding: {
		fr: "constat",
		ar: "نتيجة",
	},
	findings: {
		fr: "constats",
		ar: "نتائج",
	},
	Finding: {
		fr: "Constat",
		ar: "نتيجة",
	},
	"Wireshark display filter": {
		fr: "Filtre d’affichage Wireshark",
		ar: "مرشّح عرض Wireshark",
	},
	confidence: {
		fr: "de confiance",
		ar: "الثقة",
	},
	high: {
		fr: "élevée",
		ar: "مرتفعة",
	},
	medium: {
		fr: "moyenne",
		ar: "متوسطة",
	},
	low: {
		fr: "faible",
		ar: "منخفضة",
	},
	info: {
		fr: "information",
		ar: "معلومة",
	},
	warning: {
		fr: "avertissement",
		ar: "تحذير",
	},
	"Possible explanations": {
		fr: "Explications possibles",
		ar: "تفسيرات محتملة",
	},
	"Application observations": {
		fr: "Observations applicatives",
		ar: "ملاحظات التطبيق",
	},
	"Showing first 100 application observations.": {
		fr: "Les 100 premières observations sont affichées.",
		ar: "تُعرض أول 100 ملاحظة للتطبيق.",
	},
	"Filter endpoints": {
		fr: "Filtrer les extrémités",
		ar: "تصفية الأطراف",
	},
	"Sort by capture order": {
		fr: "Trier par ordre de capture",
		ar: "رتّب حسب الالتقاط",
	},
	"Sort by packet count": {
		fr: "Trier par nombre de paquets",
		ar: "رتّب حسب عدد الحزم",
	},
	"Flow observation limit reached. Analysis is partial.": {
		fr: "Limite d’observations de flux atteinte. Analyse partielle.",
		ar: "بلغت ملاحظات التدفق الحد الأقصى. التحليل جزئي.",
	},
	packets: {
		fr: "paquets",
		ar: "حزم",
	},
	packet: {
		fr: "paquet",
		ar: "حزمة",
	},
	flow: {
		fr: "flux",
		ar: "تدفق",
	},
	flows: {
		fr: "flux",
		ar: "تدفقات",
	},
	"TCP flow": {
		fr: "Flux TCP",
		ar: "تدفق TCP",
	},
	"TCP flows": {
		fr: "Flux TCP",
		ar: "تدفقات TCP",
	},
	Epoch: {
		fr: "Session",
		ar: "الجلسة",
	},
	"Duration unknown": {
		fr: "Durée inconnue",
		ar: "المدة مجهولة",
	},
	"Traffic observed": {
		fr: "Trafic observé",
		ar: "رُصدت حركة بيانات",
	},
	"Opening observed": {
		fr: "Ouverture observée",
		ar: "رُصد فتح الاتصال",
	},
	"TCP story": {
		fr: "Conversation TCP",
		ar: "محادثة TCP",
	},
	"Analyzing flow…": {
		fr: "Analyse du flux…",
		ar: "جارٍ تحليل التدفق…",
	},
	"tcp or frame.number == 2": {
		fr: "tcp ou frame.number == 2",
		ar: "tcp أو frame.number == 2",
	},
	"Δ from first": {
		fr: "Δ depuis le début",
		ar: "الفرق من البداية",
	},
	"Inspect packet": {
		fr: "Examiner le paquet",
		ar: "افحص الحزمة",
	},
	Untimed: {
		fr: "Sans horodatage",
		ar: "بلا توقيت",
	},
	Wireframe: {
		fr: "Filaire",
		ar: "شبكي",
	},
	"Pause motion": {
		fr: "Suspendre l’animation",
		ar: "أوقف الحركة مؤقتًا",
	},
	"Resume motion": {
		fr: "Reprendre l’animation",
		ar: "استأنف الحركة",
	},
	"ASCII remora": {
		fr: "Rémora en ASCII",
		ar: "سمكة ريمورا برموز ASCII",
	},
	"Wireframe remora with a dorsal suction disc": {
		fr: "Rémora filaire à disque dorsal",
		ar: "سمكة ريمورا شبكية بقرص شفط ظهري",
	},
	"Partial analysis · Limit reached for": {
		fr: "Analyse partielle · Limite atteinte pour",
		ar: "تحليل جزئي · تم بلوغ الحد في",
	},
	"application observations": {
		fr: "observations applicatives",
		ar: "ملاحظات التطبيق",
	},
	"Counts reflect indexed results.": {
		fr: "Les totaux couvrent les résultats indexés.",
		ar: "تشمل الأعداد النتائج المفهرسة.",
	},
	"Protocol observation replay": {
		fr: "Relecture des échanges",
		ar: "إعادة عرض ملاحظات البروتوكول",
	},
	"Capture-order observations grouped by protocol and observed exchange identifiers. Missing observations may reflect capture coverage.":
		{
			fr: "Observations par ordre de capture, regroupées par protocole et identifiant d’échange. La capture peut être incomplète.",
			ar: "تُرتّب الملاحظات حسب الالتقاط وتُجمع حسب البروتوكول ومعرّف التبادل. قد يكون التسجيل ناقصًا.",
		},
	"Previous exchanges": {
		fr: "Échanges précédents",
		ar: "التبادلات السابقة",
	},
	"Next exchanges": {
		fr: "Échanges suivants",
		ar: "التبادلات التالية",
	},
	"Observed exchange": {
		fr: "Échange observé",
		ar: "التبادل المرصود",
	},
	"Previous observation": {
		fr: "Observation précédente",
		ar: "الملاحظة السابقة",
	},
	"Next observation": {
		fr: "Observation suivante",
		ar: "الملاحظة التالية",
	},
	"Play observations": {
		fr: "Lire les observations",
		ar: "شغّل الملاحظات",
	},
	"Pause observations": {
		fr: "Suspendre la lecture",
		ar: "أوقف العرض مؤقتًا",
	},
	"Protocol observation step": {
		fr: "Étape de l’échange",
		ar: "خطوة الملاحظة",
	},
	"Registered REMORA commands. Type help for available actions. Story exports may contain sensitive addresses and evidence.":
		{
			fr: "Tapez help pour afficher les commandes REMORA. Les exports peuvent contenir des adresses et des preuves sensibles.",
			ar: "اكتب help لعرض أوامر REMORA. قد تتضمن الملفات المصدّرة عناوين وأدلة حساسة.",
		},
	"Choose local capture.": {
		fr: "Choisissez une capture locale.",
		ar: "اختر تسجيلًا محليًا.",
	},
	"ASCII mascot toggled.": {
		fr: "Mode ASCII modifié.",
		ar: "تغيّر وضع ASCII.",
	},
	"Open a capture first.": {
		fr: "Ouvrez une capture d’abord.",
		ar: "افتح تسجيلًا أولًا.",
	},
	"No TCP flows.": {
		fr: "Aucun flux TCP.",
		ar: "لا توجد تدفقات TCP.",
	},
	"Flow opened.": {
		fr: "Flux ouvert.",
		ar: "فُتح التدفق.",
	},
	"Packet opened.": {
		fr: "Paquet ouvert.",
		ar: "فُتحت الحزمة.",
	},
	"Filter applied.": {
		fr: "Filtre appliqué.",
		ar: "طُبّق المرشّح.",
	},
	"Unsupported filter.": {
		fr: "Filtre non pris en charge.",
		ar: "مرشّح غير مدعوم.",
	},
	"No findings from current rules.": {
		fr: "Aucun constat pour ces règles.",
		ar: "لا نتائج للقواعد الحالية.",
	},
	"Local JSON export requested; contains capture addresses/evidence.": {
		fr: "Export JSON local demandé avec adresses et preuves.",
		ar: "طُلب تصدير JSON محلي يتضمّن عناوين وأدلة.",
	},
	"Unknown or unavailable command. Type help.": {
		fr: "Commande inconnue ou indisponible. Tapez help.",
		ar: "الأمر مجهول أو غير متاح. اكتب help.",
	},
	"Replay start requested.": {
		fr: "Lecture demandée.",
		ar: "طُلب بدء العرض.",
	},
	"Replay pause requested.": {
		fr: "Pause demandée.",
		ar: "طُلب إيقاف العرض مؤقتًا.",
	},
	"warned packets": {
		fr: "paquets avec avertissements",
		ar: "حزم بها تحذيرات",
	},
	"Invalid filter": {
		fr: "Filtre incorrect",
		ar: "مرشّح غير صالح",
	},
	"Invalid packet number": {
		fr: "Numéro de paquet incorrect",
		ar: "رقم الحزمة غير صالح",
	},
	"Use all, a supported protocol (e.g. tcp), or frame.number == N": {
		fr: "Utilisez all, un protocole pris en charge (ex. tcp) ou frame.number == N",
		ar: "استخدم all أو بروتوكولًا مدعومًا مثل tcp أو ‎frame.number == N",
	},
	Save: {
		fr: "Enregistrer",
		ar: "احفظ",
	},
	Endpoint: {
		fr: "Extrémité",
		ar: "طرف",
	},
	Client: {
		fr: "Client",
		ar: "العميل",
	},
	Server: {
		fr: "Serveur",
		ar: "الخادم",
	},
	"Story step": {
		fr: "Étape du récit",
		ar: "خطوة المحادثة",
	},
	steps: {
		fr: "étapes",
		ar: "خطوات",
	},
	"Raw advertised window (unscaled) and captured payload bytes for up to 50 steps near the selected packet.":
		{
			fr: "Fenêtre annoncée sans mise à l’échelle et charge capturée sur 50 étapes au plus autour du paquet choisi.",
			ar: "النافذة المعلنة دون تحجيم وحجم الحمولة الملتقطة لما يصل إلى 50 خطوة قرب الحزمة المحددة.",
		},
	"Advertised window (raw bytes)": {
		fr: "Fenêtre annoncée (octets bruts)",
		ar: "النافذة المعلنة (بايتات خام)",
	},
	"Captured payload rate per next observed interval (B/s)": {
		fr: "Débit utile jusqu’à la prochaine observation (o/s)",
		ar: "معدل الحمولة حتى الملاحظة التالية (بايت/ث)",
	},
	"Showing first 100 findings.": {
		fr: "Les 100 premiers constats sont affichés.",
		ar: "تُعرض أول 100 نتيجة.",
	},
	"Matched acknowledgment intervals": {
		fr: "Intervalles d’accusé de réception correspondants",
		ar: "فترات الإقرار المتطابقة",
	},
	"First fifty matched ACK intervals, relative bar heights": {
		fr: "50 premiers intervalles ACK, hauteurs relatives",
		ar: "أول خمسين فترة إقرار، بارتفاعات نسبية",
	},
	"observed payload bytes": {
		fr: "octets de charge observés",
		ar: "بايتات حمولة مرصودة",
	},
	"missing within indexed span": {
		fr: "manquants dans la plage indexée",
		ar: "مفقودة ضمن النطاق المفهرس",
	},
	"conflicting positions": {
		fr: "positions en conflit",
		ar: "مواضع متعارضة",
	},
	"Reassembly limited": {
		fr: "Réassemblage limité",
		ar: "إعادة التجميع محدودة",
	},
	Reassembled: {
		fr: "Réassemblage",
		ar: "إعادة تجميع",
	},
	Message: {
		fr: "Message",
		ar: "رسالة",
	},
	bytes: {
		fr: "octets",
		ar: "بايت",
	},
	scale: {
		fr: "échelle",
		ar: "المقياس",
	},
	"IPv6 extension": {
		fr: "Extension IPv6",
		ar: "امتداد IPv6",
	},
	"Present; inner names unknown": {
		fr: "Présente, noms internes inconnus",
		ar: "موجود، الأسماء الداخلية مجهولة",
	},
	Query: {
		fr: "Requête",
		ar: "استعلام",
	},
	Response: {
		fr: "Réponse",
		ar: "رد",
	},
	"response code": {
		fr: "code de réponse",
		ar: "رمز الرد",
	},
	"DNS response code": {
		fr: "Code de réponse DNS",
		ar: "رمز رد DNS",
	},
	"DHCP message type": {
		fr: "Type de message DHCP",
		ar: "نوع رسالة DHCP",
	},
	"ARP operation": {
		fr: "Opération ARP",
		ar: "عملية ARP",
	},
	"Echo request": {
		fr: "Requête écho",
		ar: "طلب صدى",
	},
	"Echo reply": {
		fr: "Réponse écho",
		ar: "رد صدى",
	},
	"Neighbor solicitation": {
		fr: "Sollicitation de voisin",
		ar: "طلب اكتشاف جار",
	},
	"Neighbor advertisement": {
		fr: "Annonce de voisin",
		ar: "إعلان جار",
	},
	"Different MAC addresses claim": {
		fr: "Plusieurs adresses MAC revendiquent",
		ar: "عناوين MAC مختلفة تدّعي العنوان",
	},
	"Who has": {
		fr: "Qui possède",
		ar: "من يملك",
	},
	"is at": {
		fr: "correspond à",
		ar: "يرتبط بـ",
	},
	"Visible TLS handshake type": {
		fr: "Type de négociation TLS visible",
		ar: "نوع مصافحة TLS الظاهر",
	},
	"Possible visible TLS alert": {
		fr: "Alerte TLS visible possible",
		ar: "تنبيه TLS ظاهر محتمل",
	},
	"DHCP negative acknowledgment observed": {
		fr: "Accusé négatif DHCP observé",
		ar: "رُصد إقرار DHCP سلبي",
	},
	"Matching DNS response not observed": {
		fr: "Aucune réponse DNS correspondante observée",
		ar: "لم يُرصد رد DNS مطابق",
	},
	"Complete DHCP Discover/Offer/Request/ACK sequence not observed": {
		fr: "Séquence DHCP Discover/Offer/Request/ACK incomplète",
		ar: "لم تُرصد سلسلة DHCP Discover/Offer/Request/ACK كاملة",
	},
	"Address conflict": {
		fr: "Conflit d’adresses",
		ar: "تعارض عناوين",
	},
	"Address reassignment": {
		fr: "Réattribution d’adresse",
		ar: "إعادة تعيين العنوان",
	},
	"Proxy ARP or capture overlap": {
		fr: "Proxy ARP ou chevauchement des captures",
		ar: "وكيل ARP أو تداخل التسجيل",
	},
	"Plaintext alert": {
		fr: "Alerte en clair",
		ar: "تنبيه غير مشفّر",
	},
	"Opaque record without verified encryption state": {
		fr: "Bloc opaque, chiffrement non vérifié",
		ar: "سجل غير مقروء وحالة التشفير غير مؤكدة",
	},
	"Capture coverage": {
		fr: "Couverture de la capture",
		ar: "نطاق التسجيل",
	},
	"Unanswered query": {
		fr: "Requête sans réponse",
		ar: "استعلام بلا رد",
	},
	"Incomplete exchange": {
		fr: "Échange incomplet",
		ar: "تبادل غير مكتمل",
	},
	Retransmission: {
		fr: "Retransmission",
		ar: "إعادة إرسال",
	},
	"Duplicate capture": {
		fr: "Capture en double",
		ar: "التقاط مكرر",
	},
	"Duplicate ACK": {
		fr: "ACK dupliqué",
		ar: "إقرار مكرر",
	},
	Overlap: {
		fr: "Chevauchement",
		ar: "تداخل",
	},
	Reordering: {
		fr: "Réordonnancement",
		ar: "تغيّر الترتيب",
	},
	"Delayed acknowledgment": {
		fr: "Accusé de réception différé",
		ar: "إقرار متأخر",
	},
	"Network or endpoint delay": {
		fr: "Délai du réseau ou d’une extrémité",
		ar: "تأخير في الشبكة أو أحد الطرفين",
	},
	"Capture timing": {
		fr: "Horodatage de capture",
		ar: "توقيت الالتقاط",
	},
	"Capture started or ended mid-conversation": {
		fr: "Début ou fin de capture en cours d’échange",
		ar: "بدأ التسجيل أو انتهى أثناء المحادثة",
	},
	"Packet loss or connection failure": {
		fr: "Perte de paquets ou échec de connexion",
		ar: "فقد حزم أو فشل اتصال",
	},
	"Endpoint state is inferred from captured packets. Missing packets may reflect capture loss or capture position.":
		{
			fr: "L’état des extrémités est déduit des paquets capturés. Des paquets peuvent manquer selon le point de capture ou les pertes de capture.",
			ar: "تُستنتج حالة الطرفين من الحزم الملتقطة. قد تغيب حزم بسبب فقد أثناء الالتقاط أو موضع الالتقاط.",
		},
	"Sequence comparisons assume observed ranges are within half the TCP sequence space. New SYNs after established traffic begin a new inferred epoch.":
		{
			fr: "La comparaison suppose des plages dans la moitié de l’espace de séquence TCP. Un nouveau SYN après établissement indique une nouvelle session présumée.",
			ar: "تفترض المقارنة أن النطاقات ضمن نصف مجال تسلسل TCP. بعد إنشاء الاتصال تُعدّ رسالة SYN جديدة بداية جلسة مفترضة.",
		},
	"Flow observation budget reached; story covers only indexed observations.": {
		fr: "Limite atteinte. Le récit ne couvre que les observations indexées.",
		ar: "بُلغ الحد. يقتصر العرض على الملاحظات المفهرسة.",
	},
	"Capture exceeds the 100 MiB input limit": {
		fr: "La capture dépasse la limite de 100 Mio",
		ar: "يتجاوز التسجيل حد 100 ميبيبايت",
	},
	"Truncated or oversized record": {
		fr: "Enregistrement tronqué ou trop grand",
		ar: "سجل مبتور أو كبير جدًا",
	},
	"Short read": {
		fr: "Lecture incomplète",
		ar: "قراءة ناقصة",
	},
	"Further warnings omitted": {
		fr: "Autres avertissements omis",
		ar: "أُخفيت التحذيرات الإضافية",
	},
	"Interface limit reached": {
		fr: "Limite d’interfaces atteinte",
		ar: "بُلغ حد الواجهات",
	},
	"Invalid or oversized captured length": {
		fr: "Longueur capturée incorrecte ou excessive",
		ar: "طول الالتقاط غير صالح أو مفرط",
	},
	"Packet index limit reached": {
		fr: "Limite d’indexation atteinte",
		ar: "بُلغ حد فهرسة الحزم",
	},
	"Unsupported capture format": {
		fr: "Format de capture non pris en charge",
		ar: "تنسيق التسجيل غير مدعوم",
	},
	"Unsupported pcap version": {
		fr: "Version pcap non prise en charge",
		ar: "إصدار pcap غير مدعوم",
	},
	"Invalid pcap snapshot length": {
		fr: "Longueur de capture pcap incorrecte",
		ar: "طول التقاط pcap غير صالح",
	},
	"Missing pcap interface": {
		fr: "Interface pcap absente",
		ar: "واجهة pcap مفقودة",
	},
	"Invalid timestamp fraction": {
		fr: "Fraction d’horodatage incorrecte",
		ar: "كسر الطابع الزمني غير صالح",
	},
	"Truncated packet record": {
		fr: "Enregistrement de paquet tronqué",
		ar: "سجل حزمة مبتور",
	},
	"Invalid section byte order": {
		fr: "Ordre des octets de section incorrect",
		ar: "ترتيب بايتات القسم غير صالح",
	},
	"Missing section header": {
		fr: "En-tête de section absent",
		ar: "ترويسة القسم مفقودة",
	},
	"Invalid block length": {
		fr: "Longueur de bloc incorrecte",
		ar: "طول الكتلة غير صالح",
	},
	"Block length mismatch": {
		fr: "Longueurs de bloc différentes",
		ar: "عدم تطابق طول الكتلة",
	},
	"Unsupported section header": {
		fr: "En-tête de section non pris en charge",
		ar: "ترويسة القسم غير مدعومة",
	},
	"Short interface block": {
		fr: "Bloc d’interface incomplet",
		ar: "كتلة الواجهة ناقصة",
	},
	"Truncated interface option": {
		fr: "Option d’interface tronquée",
		ar: "خيار الواجهة مبتور",
	},
	"Invalid interface option length": {
		fr: "Longueur d’option d’interface incorrecte",
		ar: "طول خيار الواجهة غير صالح",
	},
	"Invalid end option": {
		fr: "Option de fin incorrecte",
		ar: "خيار النهاية غير صالح",
	},
	"Invalid timestamp resolution": {
		fr: "Résolution temporelle incorrecte",
		ar: "دقة التوقيت غير صالحة",
	},
	"Invalid timestamp offset": {
		fr: "Décalage temporel incorrect",
		ar: "إزاحة التوقيت غير صالحة",
	},
	"Short enhanced packet block": {
		fr: "Bloc de paquet amélioré incomplet",
		ar: "كتلة الحزمة المحسّنة ناقصة",
	},
	"Invalid enhanced packet block": {
		fr: "Bloc de paquet amélioré incorrect",
		ar: "كتلة الحزمة المحسّنة غير صالحة",
	},
	"Short simple packet block": {
		fr: "Bloc de paquet simple incomplet",
		ar: "كتلة الحزمة البسيطة ناقصة",
	},
	"Missing simple packet interface": {
		fr: "Interface de paquet simple absente",
		ar: "واجهة الحزمة البسيطة مفقودة",
	},
	"Invalid simple packet block": {
		fr: "Bloc de paquet simple incorrect",
		ar: "كتلة الحزمة البسيطة غير صالحة",
	},
	"Truncated header": {
		fr: "En-tête tronqué",
		ar: "ترويسة مبتورة",
	},
	"Unsupported link type": {
		fr: "Type de liaison non pris en charge",
		ar: "نوع وصلة غير مدعوم",
	},
	"Unsupported EtherType": {
		fr: "EtherType non pris en charge",
		ar: "نوع إيثرنت غير مدعوم",
	},
	"VLAN nesting limit": {
		fr: "Limite d’imbrication VLAN",
		ar: "حد تداخل شبكات VLAN",
	},
	"Unsupported ARP address format": {
		fr: "Format d’adresse ARP non pris en charge",
		ar: "تنسيق عنوان ARP غير مدعوم",
	},
	"Invalid IPv4 header": {
		fr: "En-tête IPv4 incorrect",
		ar: "ترويسة IPv4 غير صالحة",
	},
	"Truncated IPv4 payload": {
		fr: "Charge IPv4 tronquée",
		ar: "حمولة IPv4 مبتورة",
	},
	"IPv4 fragmentation not decoded": {
		fr: "Fragmentation IPv4 non décodée",
		ar: "لم تُفك تجزئة IPv4",
	},
	"Invalid IPv6 version": {
		fr: "Version IPv6 incorrecte",
		ar: "إصدار IPv6 غير صالح",
	},
	"IPv6 zero payload or jumbogram not decoded": {
		fr: "Charge IPv6 vide ou géante non décodée",
		ar: "لم تُفك حمولة IPv6 الفارغة أو العملاقة",
	},
	"Truncated IPv6 payload": {
		fr: "Charge IPv6 tronquée",
		ar: "حمولة IPv6 مبتورة",
	},
	"IPv6 extension limit": {
		fr: "Limite d’extensions IPv6",
		ar: "حد امتدادات IPv6",
	},
	"IPv6 fragmentation not decoded": {
		fr: "Fragmentation IPv6 non décodée",
		ar: "لم تُفك تجزئة IPv6",
	},
	"Invalid TCP data offset": {
		fr: "Décalage des données TCP incorrect",
		ar: "إزاحة بيانات TCP غير صالحة",
	},
	"Truncated TCP option": {
		fr: "Option TCP tronquée",
		ar: "خيار TCP مبتور",
	},
	"Invalid TCP option length": {
		fr: "Longueur d’option TCP incorrecte",
		ar: "طول خيار TCP غير صالح",
	},
	"Invalid UDP length": {
		fr: "Longueur UDP incorrecte",
		ar: "طول UDP غير صالح",
	},
	"Truncated UDP payload": {
		fr: "Charge UDP tronquée",
		ar: "حمولة UDP مبتورة",
	},
	"Truncated application message": {
		fr: "Message applicatif tronqué",
		ar: "رسالة التطبيق مبتورة",
	},
	"DNS record budget reached": {
		fr: "Limite d’enregistrements DNS atteinte",
		ar: "بُلغ حد سجلات DNS",
	},
	"DNS compression pointer cycle": {
		fr: "Boucle de pointeurs DNS",
		ar: "حلقة مؤشرات ضغط DNS",
	},
	"Invalid DNS label": {
		fr: "Étiquette DNS incorrecte",
		ar: "تسمية DNS غير صالحة",
	},
	"DNS name length exceeded": {
		fr: "Nom DNS trop long",
		ar: "اسم DNS طويل جدًا",
	},
	"DNS compression depth exceeded": {
		fr: "Compression DNS trop profonde",
		ar: "تجاوز عمق ضغط DNS الحد",
	},
	"DNS name exceeds record": {
		fr: "Nom DNS au-delà de l’enregistrement",
		ar: "يتجاوز اسم DNS حدود السجل",
	},
	"BOOTP/DHCP cookie absent": {
		fr: "Signature BOOTP/DHCP absente",
		ar: "علامة BOOTP/DHCP مفقودة",
	},
	"Invalid DHCP hardware address length": {
		fr: "Longueur d’adresse matérielle DHCP incorrecte",
		ar: "طول عنوان الجهاز في DHCP غير صالح",
	},
	"DHCP message type absent": {
		fr: "Type de message DHCP absent",
		ar: "نوع رسالة DHCP مفقود",
	},
	"DHCP message disagrees with BOOTP operation or UDP direction": {
		fr: "Message DHCP incompatible avec l’opération BOOTP ou le sens UDP",
		ar: "رسالة DHCP لا تطابق عملية BOOTP أو اتجاه UDP",
	},
	"TLS record spans segments or capture is truncated": {
		fr: "Bloc TLS sur plusieurs segments ou capture tronquée",
		ar: "سجل TLS يمتد عبر مقاطع أو التسجيل مبتور",
	},
	"TLS handshake spans records": {
		fr: "Négociation TLS sur plusieurs blocs",
		ar: "مصافحة TLS تمتد عبر سجلات",
	},
	"Invalid TLS session ID length": {
		fr: "Longueur d’identifiant de session TLS incorrecte",
		ar: "طول معرّف جلسة TLS غير صالح",
	},
	"Invalid TLS cipher list length": {
		fr: "Longueur de liste de suites TLS incorrecte",
		ar: "طول قائمة التشفير في TLS غير صالح",
	},
	"Invalid TLS compression list length": {
		fr: "Longueur de liste de compression TLS incorrecte",
		ar: "طول قائمة الضغط في TLS غير صالح",
	},
	"Invalid TLS extension length": {
		fr: "Longueur d’extension TLS incorrecte",
		ar: "طول امتداد TLS غير صالح",
	},
	"TLS extension budget reached": {
		fr: "Limite d’extensions TLS atteinte",
		ar: "بُلغ حد امتدادات TLS",
	},
	"Stream decoding stopped at a gap, conflict or the 128 KiB prefix limit.": {
		fr: "Décodage arrêté sur une lacune, un conflit ou à la limite de 128 Kio.",
		ar: "توقف فك التدفق عند فجوة أو تعارض أو حد 128 كيبيبايت.",
	},
	"Stream evidence budget reached": {
		fr: "Limite de preuves du flux atteinte",
		ar: "بُلغ حد أدلة التدفق",
	},
	"Stream field exceeded the evidence budget": {
		fr: "Champ du flux au-delà de la limite de preuves",
		ar: "تجاوز حقل التدفق حد الأدلة",
	},
	"Stream start is not established by a matching observed SYN.": {
		fr: "Aucun SYN observé ne confirme le début du flux.",
		ar: "لم تُرصد رسالة SYN مطابقة لتأكيد بداية التدفق.",
	},
	"Incomplete or invalid chunked body or chunk budget reached": {
		fr: "Corps fragmenté incomplet, incorrect ou limite atteinte",
		ar: "محتوى مجزّأ ناقص أو غير صالح أو بُلغ حد الأجزاء",
	},
	"Stream message budget reached": {
		fr: "Limite de messages atteinte",
		ar: "بُلغ حد الرسائل",
	},
	"Incomplete stream record header": {
		fr: "En-tête de bloc incomplet",
		ar: "ترويسة السجل ناقصة",
	},
	"Incomplete stream record": {
		fr: "Bloc incomplet",
		ar: "سجل ناقص",
	},
	"Incomplete or oversized HTTP header": {
		fr: "En-tête HTTP incomplet ou trop grand",
		ar: "ترويسة HTTP ناقصة أو كبيرة جدًا",
	},
	"Invalid or excessive HTTP headers": {
		fr: "En-têtes HTTP incorrects ou trop nombreux",
		ar: "ترويسات HTTP غير صالحة أو كثيرة جدًا",
	},
	"Ambiguous or unsupported HTTP transfer framing": {
		fr: "Délimitation HTTP ambiguë ou non prise en charge",
		ar: "تأطير نقل HTTP غامض أو غير مدعوم",
	},
	"Ambiguous HTTP content length": {
		fr: "Longueur du contenu HTTP ambiguë",
		ar: "طول محتوى HTTP غامض",
	},
	"Incomplete HTTP body": {
		fr: "Corps HTTP incomplet",
		ar: "محتوى HTTP ناقص",
	},
	"Unknown flow ID": {
		fr: "Identifiant de flux inconnu",
		ar: "معرّف التدفق مجهول",
	},
	"Missing payload frame": {
		fr: "Trame de données absente",
		ar: "إطار الحمولة مفقود",
	},
	"Unknown packet ID": {
		fr: "Identifiant de paquet inconnu",
		ar: "معرّف الحزمة مجهول",
	},
	"Unsupported IP protocol": {
		fr: "Protocole IP non pris en charge",
		ar: "بروتوكول IP غير مدعوم",
	},
	"HTTP header observed": {
		fr: "En-tête HTTP observé",
		ar: "رُصدت ترويسة HTTP",
	},
	"Capture processing failed": {
		fr: "Échec du traitement de la capture",
		ar: "تعذّرت معالجة التسجيل",
	},
	"Invalid record": { fr: "Enregistrement incorrect", ar: "سجل غير صالح" },
	"Invalid packet": { fr: "Paquet incorrect", ar: "حزمة غير صالحة" },
	Discover: { fr: "Découverte (Discover)", ar: "اكتشاف (Discover)" },
	Offer: { fr: "Offre (Offer)", ar: "عرض (Offer)" },
	Request: { fr: "Demande (Request)", ar: "طلب (Request)" },
	Decline: { fr: "Refus (Decline)", ar: "رفض (Decline)" },
	Release: { fr: "Libération (Release)", ar: "تحرير (Release)" },
	Inform: { fr: "Information (Inform)", ar: "إبلاغ (Inform)" },
	ACK: { fr: "Accusé de réception (ACK)", ar: "إقرار (ACK)" },
	NAK: { fr: "Accusé négatif (NAK)", ar: "إقرار سلبي (NAK)" },
	"high confidence": { fr: "confiance élevée", ar: "ثقة مرتفعة" },
	"medium confidence": { fr: "confiance moyenne", ar: "ثقة متوسطة" },
	"low confidence": { fr: "confiance faible", ar: "ثقة منخفضة" },
};
