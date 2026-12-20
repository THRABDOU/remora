import { glossary } from "../../../packages/localization/glossary";
import { useState } from "react";
import { lessonIds, type LessonId } from "../../../samples/normal/lessons";
import { lessons, type Language } from "../../../packages/localization/lessons";
import { translate } from "./localization";
export function LabView({
	language,
	id,
	setId,
	open,
}: {
	language: Language;
	id: LessonId;
	setId: (id: LessonId) => void;
	open: (id: LessonId, inspect: boolean, field?: string) => void;
}) {
	const lesson = lessons[language][id],
		t = (key: string) => translate(language, `lab.${key}`);
	const [answer, setAnswer] = useState<number>(),
		[checked, setChecked] = useState(false);
	const teacher = new URL(location.href);
	teacher.search = "";
	teacher.hash = "";
	teacher.searchParams.set("lesson", id);
	teacher.searchParams.set("lang", language);
	teacher.searchParams.set("packet", String(lesson.packet));
	return (
		<section className="lab">
			<h2>{t("heading")}</h2>
			<p className="muted">{t("synthetic")}</p>
			<label>
				{t("choose")}{" "}
				<select
					value={id}
					onChange={(e) => {
						setId(e.target.value as LessonId);
						setAnswer(undefined);
						setChecked(false);
					}}
				>
					{lessonIds.map((id) => (
						<option key={id} value={id}>
							{lessons[language][id].title}
						</option>
					))}
				</select>
			</label>
			<h3>{lesson.title}</h3>
			<fieldset>
				<legend>{lesson.question}</legend>
				{lesson.options.map((option, i) => (
					<label key={option} className="quiz-option">
						<input
							type="radio"
							name="quiz"
							checked={answer === i}
							onChange={() => {
								setAnswer(i);
								setChecked(false);
							}}
						/>
						{option}
					</label>
				))}
			</fieldset>
			<button
				type="button"
				disabled={answer === undefined}
				onClick={() => setChecked(true)}
			>
				{t("check")}
			</button>
			{checked && (
				<div role="status">
					<p>{answer === lesson.answer ? t("correct") : t("retry")}</p>
					{answer === lesson.answer && <p>{lesson.explanation}</p>}
				</div>
			)}
			<div className="pagination">
				<button type="button" onClick={() => open(id, false)}>
					{t("open")}
				</button>
				<button type="button" onClick={() => open(id, true)}>
					{t("inspect")}
				</button>
				<button type="button" onClick={() => window.print()}>
					{t("print")}
				</button>
			</div>
			<label>
				{t("link")}{" "}
				<input
					dir="ltr"
					readOnly
					value={teacher.href}
					onFocus={(e) => e.target.select()}
				/>
			</label>
			<details>
				<summary>{translate(language, "Glossary / Explanation")}</summary>
				<dl className="lesson-terms">
					{glossary[id].map((term) => (
						<div key={term.field}>
							<dt>
								<button
									type="button"
									onClick={() => open(id, true, term.field)}
								>
									{term[language].label} · {translate(language, "Packet")} #
									{lesson.packet}
								</button>
							</dt>
							<dd>{term[language].description}</dd>
						</div>
					))}
				</dl>
				<p>{lesson.explanation}</p>
			</details>
			<div className="print-explanation">
				<p>{lesson.question}</p>
				<p>
					<strong>{lesson.options[lesson.answer]}</strong>
				</p>
				<p>{lesson.explanation}</p>
				{glossary[id].map((term) => (
					<p key={term.field}>
						<strong>{term[language].label}</strong> {term[language].description}
					</p>
				))}
			</div>
		</section>
	);
}
