import { useState, useMemo } from 'react'
import { motion } from 'framer-motion'

function expand(input, env = { USER: 'nolhan', HOME: '/home/nolhan', PATH: '/usr/bin:/bin', SHELL: '/bin/bash', '?': '0' }) {
	const explanations = []
	let result = ''
	let i = 0
	let inSingle = false, inDouble = false

	while (i < input.length) {
		if (input[i] === "'" && !inDouble) {
			inSingle = !inSingle
			if (inSingle) explanations.push({ pos: i, text: "Ouverture quote simple → tout est littéral", type: 'info' })
			else explanations.push({ pos: i, text: "Fermeture quote simple", type: 'info' })
			result += input[i]; i++
		} else if (input[i] === '"' && !inSingle) {
			inDouble = !inDouble
			if (inDouble) explanations.push({ pos: i, text: "Ouverture quote double → expansion $ active", type: 'info' })
			else explanations.push({ pos: i, text: "Fermeture quote double", type: 'info' })
			result += input[i]; i++
		} else if (input[i] === '$' && !inSingle) {
			i++
			if (i >= input.length || input[i] === ' ' || input[i] === '"' || input[i] === "'") {
				result += '$'
				explanations.push({ pos: i - 1, text: "$ seul → littéral", type: 'warn' })
				continue
			}
			if (input[i] === '?') {
				const val = env['?'] || '0'
				result += val
				explanations.push({ pos: i - 1, text: `$? → "${val}" (dernier exit status)`, type: 'expand' })
				i++
			} else {
				let varName = ''
				while (i < input.length && /[A-Za-z0-9_]/.test(input[i])) { varName += input[i]; i++ }
				const val = env[varName] || ''
				result += val
				if (env[varName] !== undefined) {
					explanations.push({ pos: i - varName.length - 1, text: `$${varName} → "${val}"`, type: 'expand' })
				} else {
					explanations.push({ pos: i - varName.length - 1, text: `$${varName} → "" (variable indéfinie)`, type: 'warn' })
				}
			}
		} else if (input[i] === '$' && inSingle) {
			result += input[i]; i++
			explanations.push({ pos: i - 1, text: "$ dans simple quotes → littéral (pas d'expansion)", type: 'blocked' })
		} else {
			result += input[i]; i++
		}
	}
	// Remove quotes from display result
	const cleaned = result.replace(/['"]/g, '')
	return { result: cleaned, rawResult: result, explanations }
}

const PRESETS = [
	{ label: 'Variable simple', cmd: 'echo $USER' },
	{ label: 'Double quotes', cmd: 'echo "Bonjour $USER"' },
	{ label: 'Simple quotes', cmd: "echo '$USER'" },
	{ label: 'Mélange', cmd: `echo "Home: $HOME" '$USER'` },
	{ label: 'Exit status', cmd: 'echo $?' },
	{ label: 'Variable indéfinie', cmd: 'echo $UNDEFINED_VAR' },
	{ label: 'Complexe', cmd: `echo "$USER est dans" '$HOME' "status: $?"` },
]

const TYPE_STYLES = {
	expand: 'text-green-400 bg-green-500/10 border-green-500/20',
	warn: 'text-yellow-400 bg-yellow-500/10 border-yellow-500/20',
	info: 'text-blue-400 bg-blue-500/10 border-blue-500/20',
	blocked: 'text-red-400 bg-red-500/10 border-red-500/20',
}

export default function Expander() {
	const [input, setInput] = useState('echo "Bonjour $USER" \'$HOME\' $?')
	const [showExplain, setShowExplain] = useState(true)
	const [envVars, setEnvVars] = useState({ USER: 'nolhan', HOME: '/home/nolhan', PATH: '/usr/bin:/bin', '?': '0' })

	const { result, explanations } = useMemo(() => expand(input, envVars), [input, envVars])

	return (
		<div className="space-y-6">
			<div>
				<h1 className="section-title">Expander (Quotes + Variables)</h1>
				<p className="section-subtitle">Résolution des variables d'environnement et règles de quoting</p>
			</div>

			<div className="grid lg:grid-cols-2 gap-4">
				<div className="bento-card">
					<h2 className="font-semibold text-accent-light mb-2">📖 Ce que tu dois savoir</h2>
					<ul className="text-sm text-text-secondary space-y-2">
						<li>• <code className="text-accent-light">$VAR</code> → remplacé par la valeur de la variable d'environnement</li>
						<li>• <code className="text-accent-light">$?</code> → exit status de la dernière commande exécutée</li>
						<li>• <strong>Quotes simples</strong> (<code>'...'</code>) : AUCUNE expansion, tout est littéral</li>
						<li>• <strong>Quotes doubles</strong> (<code>"..."</code>) : expansion de <code>$</code> autorisée</li>
						<li>• Variable indéfinie → remplacée par chaîne vide (pas d'erreur)</li>
						<li>• L'expansion se fait <strong>après</strong> le parsing, sur les tokens déjà découpés</li>
					</ul>
				</div>
				<div className="bento-card">
					<h2 className="font-semibold text-red-400 mb-2">⚠️ Pièges fréquents</h2>
					<ul className="text-sm text-text-secondary space-y-2">
						<li>• <code className="text-accent-light">echo '$USER'</code> → affiche littéralement <code>$USER</code></li>
						<li>• <code className="text-accent-light">echo "$USER"</code> → affiche la valeur de USER</li>
						<li>• <code className="text-accent-light">$</code> seul (pas suivi d'un nom) → littéral</li>
						<li>• <code className="text-accent-light">$?</code> doit être mis à jour après CHAQUE commande</li>
						<li>• L'expansion se produit avant l'exécution, pas pendant</li>
					</ul>
					<div className="mt-3 p-3 rounded-lg bg-surface border border-surface-border">
						<h3 className="text-xs font-semibold text-accent-light mb-1">📜 Heredoc et expansion (bonus)</h3>
						<p className="text-xs text-text-muted">
							Dans bash, un délimiteur heredoc quoté (<code>&lt;&lt; 'EOF'</code>) désactive les expansions
							dans le contenu du heredoc. Si ton sujet ne l'exige pas, c'est optionnel.
							À vérifier dans ton <code>minishell.pdf</code>.
						</p>
					</div>
				</div>
			</div>

			{/* Interactive expander */}
			<div className="bento-card">
				<h2 className="font-semibold mb-3">🔬 Simulateur d'expansion</h2>

				<div className="flex flex-wrap gap-2 mb-4">
					{PRESETS.map(p => (
						<button key={p.label} onClick={() => setInput(p.cmd)} className="btn-secondary text-xs">{p.label}</button>
					))}
				</div>

				<input
					value={input}
					onChange={e => setInput(e.target.value)}
					className="input-field mb-4"
					placeholder="Tape une commande avec des variables..."
				/>

				{/* Environment editor */}
				<div className="mb-4 p-3 rounded-xl bg-surface border border-surface-border">
					<div className="text-xs text-text-muted mb-2">Variables d'environnement (modifiables) :</div>
					<div className="flex flex-wrap gap-2">
						{Object.entries(envVars).map(([k, v]) => (
							<div key={k} className="flex items-center gap-1">
								<span className="text-xs font-mono text-accent-light">${k}=</span>
								<input
									value={v}
									onChange={e => setEnvVars({ ...envVars, [k]: e.target.value })}
									className="bg-surface-card border border-surface-border rounded px-2 py-0.5 text-xs font-mono text-text-primary w-24"
								/>
							</div>
						))}
					</div>
				</div>

				{/* Before / After */}
				<div className="grid md:grid-cols-2 gap-4 mb-4">
					<div className="p-4 rounded-xl bg-surface border border-surface-border">
						<div className="text-xs text-text-muted mb-2 font-semibold">AVANT expansion</div>
						<code className="text-sm font-mono text-text-primary break-all">{input}</code>
					</div>
					<motion.div
						key={result}
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						className="p-4 rounded-xl bg-green-500/5 border border-green-500/20"
					>
						<div className="text-xs text-green-400 mb-2 font-semibold">APRÈS expansion</div>
						<code className="text-sm font-mono text-green-300 break-all">{result}</code>
					</motion.div>
				</div>

				{/* Explanations */}
				<div className="flex items-center gap-2 mb-3">
					<button
						onClick={() => setShowExplain(!showExplain)}
						className={`btn-secondary text-xs ${showExplain ? 'border-accent text-accent-light' : ''}`}
					>
						{showExplain ? '📖 Mode Explain ON' : '📖 Mode Explain OFF'}
					</button>
				</div>

				{showExplain && explanations.length > 0 && (
					<div className="space-y-2">
						{explanations.map((e, i) => (
							<motion.div
								key={i}
								initial={{ opacity: 0, x: -8 }}
								animate={{ opacity: 1, x: 0 }}
								transition={{ delay: i * 0.05 }}
								className={`p-2 rounded-lg border text-xs font-mono ${TYPE_STYLES[e.type]}`}
							>
								{e.text}
							</motion.div>
						))}
					</div>
				)}
			</div>
		</div>
	)
}
