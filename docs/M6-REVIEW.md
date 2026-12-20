# REMORA M6 review

**Review status** — Awaiting learner and fluent-reader feedback. This sheet records human observations. Automated checks are documented in PROGRESS.md.

## Open the preview

From the extracted review folder, run `python -m http.server 4173 --bind 127.0.0.1 --directory dist` with Python 3. Open [English](http://127.0.0.1:4173/?lang=en), [Français](http://127.0.0.1:4173/?lang=fr) or [العربية](http://127.0.0.1:4173/?lang=ar). In a source checkout, build first and use `apps/web/dist` as the directory. Stop the preview with Ctrl+C. Use only the five bundled synthetic captures.

## Learners

Open **Lab**, choose a lesson and predict the answer before expanding the glossary. Check the answer, then inspect the answer packet. Explain how the highlighted bytes support the answer. Copy the teacher link into another tab and check whether it opens the same evidence in your language. Try the print preview.

| Lesson | Question after trying it | Learner observation | Change needed |
| --- | --- | --- | --- |
| TCP | What did the second packet acknowledge? | | |
| DNS | Which other details would you check before pairing a reply with a query? | | |
| DHCP | Which message follows the offer, and how can you tell? | | |
| ARP | Which two addresses does the reply associate? | | |
| ICMP | How would you distinguish two echo requests from the same host? | | |

## Relecture en français

Ouvrez le **Laboratoire** et essayez les cinq leçons. Pour chacune, lisez la question, les choix et l’explication à voix haute. Vérifiez les définitions du glossaire, les champs du paquet et l’aperçu avant impression. Repérez les traductions ambiguës ou peu naturelles. Notez le texte exact, le contexte et votre proposition. Conservez les noms de protocoles et les valeurs des paquets.

## مراجعة العربية

افتح **المختبر** وجرّب الدروس الخمسة. اقرأ السؤال والخيارات والشرح في كل درس، ثم راجع تعريفات المسرد وحقول الحزمة ومعاينة الطباعة. تحقّق من اتجاه النص عند مزج العربية بأسماء البروتوكولات والعناوين والأرقام. يجب أن يبقى ترتيب البايتات والبتات من اليسار إلى اليمين. سجّل العبارة التي تحتاج إلى تحسين ومكان ظهورها والصياغة المقترحة.

## Accessibility

Using the keyboard alone, reach the lesson selector, choose an answer, check it, expand the glossary and open a field. Verify focus is visible. At a narrow viewport press Escape to close the evidence drawer. With a screen reader, check that quiz feedback is announced, field descriptions make sense and the selected bytes are identifiable. Record the browser, assistive technology and language.

## Review record

Use one row per review. A reviewer alias is enough. Avoid including private captures, personal identifiers or screenshots of unrelated data.

| Date and revision | Reviewer role and language | Lessons or views checked | Observation and suggested wording | Resolution or follow-up |
| --- | --- | --- | --- | --- |
| | | | | |

Before closing M6, confirm learners tried all five lessons, fluent readers reviewed both French and Arabic, and significant issues have been corrected and retested. Record the evidence in PROGRESS.md.
