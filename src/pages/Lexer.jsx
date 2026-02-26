import { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

/* ── Mini tokenizer (pedagogical, NOT a minishell solution) ── */
function tokenize(input) {
	const tokens = []
	let i = 0
	while (i < input.length) {
		// Skip whitespace
		if (input[i] === ' ' || input[i] === '\t') { i++; continue }
		// Operators
		if (input[i] === '|') { tokens.push({ type: 'PIPE', value: '|', start: i, end: i }); i++; continue }
		if (input[i] === '<') {
			if (input[i + 1] === '<') { tokens.push({ type: 'HEREDOC', value: '<<', start: i, end: i + 1 }); i += 2 }
			else { tokens.push({ type: 'REDIR_IN', value: '<', start: i, end: i }); i++ }
			continue
		}
		if (input[i] === '>') {
			if (input[i + 1] === '>') { tokens.push({ type: 'APPEND', value: '>>', start: i, end: i + 1 }); i += 2 }
			else { tokens.push({ type: 'REDIR_OUT', value: '>', start: i, end: i }); i++ }
			continue
		}
		// Word (with quotes)
		let word = ''
		const start = i
		while (i < input.length && input[i] !== ' ' && input[i] !== '\t' &&
			input[i] !== '|' && input[i] !== '<' && input[i] !== '>') {
			if (input[i] === "'" || input[i] === '"') {
				const q = input[i]; word += input[i]; i++
				while (i < input.length && input[i] !== q) { word += input[i]; i++ }
				if (i < input.length) { word += input[i]; i++ }
				else { tokens.push({ type: 'ERROR', value: word, start, end: i - 1, error: `Quote ${q} non fermée` }); continue }
			} else { word += input[i]; i++ }
		}
		if (word) tokens.push({ type: 'WORD', value: word, start, end: i - 1 })
	}
	return tokens
}

const PRESETS = [
	{ label: 'Simple', cmd: 'echo hello world' },
	{ label: 'Pipe', cmd: 'cat file.txt | grep error | wc -l' },
	{ label: 'Redirections', cmd: 'echo hello > out.txt' },
	{ label: 'Heredoc', cmd: '<< EOF cat | wc' },
	{ label: 'Quotes', cmd: "echo \"hello $USER\" 'not $expanded'" },
	{ label: 'Quote non fermée', cmd: "echo \"hello" },
	{ label: 'Complexe', cmd: "echo \"$HOME\" | cat -e > output.txt" },
]

const TOKEN_COLORS = {
	WORD: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
	PIPE: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
	REDIR_IN: 'bg-green-500/20 text-green-300 border-green-500/30',
	REDIR_OUT: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30',
	APPEND: 'bg-orange-500/20 text-orange-300 border-orange-500/30',
	HEREDOC: 'bg-pink-500/20 text-pink-300 border-pink-500/30',
	ERROR: 'bg-red-500/20 text-red-300 border-red-500/30',
}

export default function Lexer() {
	const [input, setInput] = useState('echo "hello $USER" | wc -l')
	const [stepMode, setStepMode] = useState(false)
	const [currentStep, setCurrentStep] = useState(0)

	const tokens = useMemo(() => tokenize(input), [input])

	return (
		<div className="space-y-6">
			<div>
				<h1 className="section-title">Lexer / Tokenisation</h1>
				<p className="section-subtitle">Découpe une ligne en tokens : mots et opérateurs</p>
			</div>

			{/* Theory */}
			<div className="grid lg:grid-cols-2 gap-4">
				<div className="bento-card">
					<h2 className="font-semibold text-accent-light mb-2">📖 Ce que tu dois savoir</h2>
					<ul className="text-sm text-text-secondary space-y-2">
						<li>• Un <strong>token</strong> est la plus petite unité significative : un mot ou un opérateur</li>
						<li>• Tokens minimaux : <code className="text-accent-light">WORD</code>, <code className="text-accent-light">|</code>, <code className="text-accent-light">&lt;</code>, <code className="text-accent-light">&gt;</code>, <code className="text-accent-light">&gt;&gt;</code>, <code className="text-accent-light">&lt;&lt;</code></li>
						<li>• Les espaces/tabs séparent les tokens mais ne sont pas des tokens</li>
						<li>• Les <strong>quotes</strong> empêchent la séparation : <code className="text-accent-light">"hello world"</code> = 1 token</li>
						<li>• Les quotes simples protègent TOUT (pas d'expansion)</li>
						<li>• Les quotes doubles permettent l'expansion de <code className="text-accent-light">$</code></li>
					</ul>
				</div>
				<div className="bento-card">
					<h2 className="font-semibold text-red-400 mb-2">⚠️ Pièges fréquents</h2>
					<ul className="text-sm text-text-secondary space-y-2">
						<li>• Quote non fermée → erreur syntaxique, ne pas exécuter</li>
						<li>• <code className="text-accent-light">|</code> en début/fin de ligne → erreur</li>
						<li>• <code className="text-accent-light">&gt;</code> ou <code className="text-accent-light">&lt;</code> sans mot suivant → erreur</li>
						<li>• <code className="text-accent-light">echo"hello"</code> → un seul token <code className="text-accent-light">echohello</code> (pas d'espace = pas de séparation)</li>
						<li>• Quotes collées : <code className="text-accent-light">"a"'b'c</code> → un seul token <code className="text-accent-light">abc</code></li>
						<li>• Ne pas confondre le rôle du lexer et du parser : le lexer ne valide pas la grammaire</li>
					</ul>
				</div>
			</div>

			{/* Interactive tokenizer */}
			<div className="bento-card">
				<h2 className="font-semibold mb-3">🔬 Simulateur de tokenisation</h2>

				{/* Presets */}
				<div className="flex flex-wrap gap-2 mb-4">
					{PRESETS.map(p => (
						<button
							key={p.label}
							onClick={() => { setInput(p.cmd); setCurrentStep(0) }}
							className="btn-secondary text-xs"
						>
							{p.label}
						</button>
					))}
				</div>

				{/* Input */}
				<div className="flex gap-2 mb-4">
					<input
						value={input}
						onChange={e => { setInput(e.target.value); setCurrentStep(0) }}
						className="input-field flex-1"
						placeholder="Tape une commande shell ici..."
					/>
					<button
						onClick={() => setStepMode(!stepMode)}
						className={`btn-secondary text-xs whitespace-nowrap ${stepMode ? 'border-accent text-accent-light' : ''}`}
					>
						{stepMode ? '⏸ Pas à pas' : '▶ Pas à pas'}
					</button>
				</div>

				{/* Highlighted input */}
				<div className="bg-surface rounded-xl p-4 mb-4 font-mono text-sm overflow-x-auto">
					<div className="flex flex-wrap">
						{input.split('').map((ch, i) => {
							const token = tokens.find(t => i >= t.start && i <= t.end)
							const isHighlighted = stepMode && token && tokens.indexOf(token) === currentStep
							return (
								<span
									key={i}
									className={`${token ? 'border-b-2 ' + (TOKEN_COLORS[token.type]?.split(' ')[1] || '') : 'text-text-muted'}
                    ${isHighlighted ? 'bg-accent/30 rounded' : ''} px-px`}
								>
									{ch === ' ' ? '\u00A0' : ch}
								</span>
							)
						})}
					</div>
				</div>

				{/* Step controls */}
				{stepMode && (
					<div className="flex items-center gap-3 mb-4">
						<button
							onClick={() => setCurrentStep(Math.max(0, currentStep - 1))}
							className="btn-secondary text-xs"
							disabled={currentStep === 0}
						>
							← Précédent
						</button>
						<span className="text-sm text-text-muted">
							Token {currentStep + 1} / {tokens.length}
						</span>
						<button
							onClick={() => setCurrentStep(Math.min(tokens.length - 1, currentStep + 1))}
							className="btn-secondary text-xs"
							disabled={currentStep >= tokens.length - 1}
						>
							Suivant →
						</button>
					</div>
				)}

				{/* Token list */}
				<div className="space-y-2">
					<AnimatePresence>
						{tokens.map((t, i) => (
							<motion.div
								key={`${i}-${t.value}`}
								initial={{ opacity: 0, x: -10 }}
								animate={{
									opacity: stepMode ? (i <= currentStep ? 1 : 0.3) : 1,
									x: 0,
									scale: stepMode && i === currentStep ? 1.02 : 1,
								}}
								className={`flex items-center gap-3 p-3 rounded-xl border ${TOKEN_COLORS[t.type] || ''} ${stepMode && i === currentStep ? 'ring-1 ring-accent' : ''
									}`}
							>
								<span className="text-xs font-mono font-bold min-w-[80px]">{t.type}</span>
								<code className="font-mono text-sm flex-1">{t.value}</code>
								<span className="text-xs text-text-muted">pos {t.start}–{t.end}</span>
								{t.error && <span className="text-xs text-red-400">⚠ {t.error}</span>}
							</motion.div>
						))}
					</AnimatePresence>
				</div>
			</div>

			{/* Tests minimaux */}
			<div className="bento-card">
				<h2 className="font-semibold mb-2">✅ Tests minimaux</h2>
				<div className="grid md:grid-cols-2 gap-2 text-sm">
					{[
						['echo hello', '→ 2 tokens WORD'],
						['|', '→ erreur syntaxe (pipe seul)'],
						['>>', '→ token APPEND, erreur si rien après'],
						['"unclosed', '→ erreur quote non fermée'],
						["'a'\"b\"c", '→ 1 token WORD (abc)'],
						['   echo   ', '→ 1 token (espaces ignorés)'],
					].map(([cmd, result]) => (
						<div key={cmd} className="flex gap-2 p-2 rounded-lg bg-surface">
							<code className="text-accent-light font-mono">{cmd}</code>
							<span className="text-text-muted">{result}</span>
						</div>
					))}
				</div>
			</div>
		</div>
	)
}
