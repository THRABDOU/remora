import { useState } from "react";
export function Terminal({ run }: { run: (command: string) => string }) {
	const [command, setCommand] = useState(""),
		[history, setHistory] = useState<string[]>([]);
	return (
		<>
			<h2>Terminal</h2>
			<p>
				Registered REMORA commands. Type help for available actions. Story
				exports may contain sensitive addresses and evidence.
			</p>
			<pre className="terminal-log" aria-live="polite">
				{history.join("\n\n")}
			</pre>
			<form
				onSubmit={(e) => {
					e.preventDefault();
					if (!command.trim()) return;
					if (command.trim() === "clear") setHistory([]);
					else {
						const result = run(command);
						setHistory((h) => [...h.slice(-99), `> ${command}\n${result}`]);
					}
					setCommand("");
				}}
			>
				<label>
					Command{" "}
					<input
						autoComplete="off"
						value={command}
						onChange={(e) => setCommand(e.target.value)}
						maxLength={300}
					/>
				</label>
				<button type="submit">Run</button>
			</form>
		</>
	);
}
