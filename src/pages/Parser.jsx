import { useState, useMemo } from 'react'
import { motion } from 'framer-motion'

/* Simplified parser visualization (NOT a solution — illustrative only) */
function parseTokens(input) {
	// Very simplified: split by pipes, then identify redirections vs args
	const commands = []
	let current = { argv: [], redirections: [] }
	const parts = input.split(/\s+/).filter(Boolean)

	for (let i = 0; i < parts.length; i++) {
		const p = parts[i]
		if (p === '|') {
			commands.push(current)
			current = { argv: [], redirections: [] }
		} else if (p === '<' || p === '>' || p === '>>' || p === '<<') {
			const file = parts[i + 1] || '???'
			current.redirections.push({ type: p, file })
			i++
		} else {
			current.argv.push(p)
		}
	}
	commands.push(current)
	return commands
}

const PRESETS = [
	{ label: 'Commande simple', cmd: 'ls -la /home' },
	{ label: 'Redirections multiples', cmd: 'echo hello > out.txt >> log.txt' },
	{ label: 'Pipeline 2 cmd', cmd: 'cat file.txt | grep error' },
	{ label: 'Pipeline 3 cmd', cmd: 'cat file | grep err | wc -l' },
	{ label: 'Pipeline 4 cmd', cmd: 'cat f | grep a | sort | uniq -c' },
	{ label: 'Redir + pipe', cmd: 'cat < input.txt | grep pattern > output.txt' },
	{ label: 'Heredoc', cmd: '<< EOF cat | wc -l' },
	{ label: 'Quotes mêlées', cmd: 'echo "hello world" \'literal $VAR\' | cat -e' },
]

const REDIR_ICONS = { '<': '📥', '>': '📤', '>>': '📤+', '<<': '📜' }
const REDIR_LABELS = { '<': 'stdin ←', '>': 'stdout →', '>>': 'stdout →→', '<<': 'heredoc' }

export default function Parser() {
	const [input, setInput] = useState('cat < input.txt | grep pattern > output.txt')
	const commands = useMemo(() => parseTokens(input), [input])

	return (
		<div className="space-y-6">
			<div>
				<h1 className="section-title">Parser / Structure de commande</h1>
				<p className="section-subtitle">Comment représenter la ligne tokenisée en structure exploitable</p>
			</div>

			<div className="grid lg:grid-cols-2 gap-4">
				<div className="bento-card">
					<h2 className="font-semibold text-accent-light mb-2">📖 Ce que tu dois savoir</h2>
					<ul className="text-sm text-text-secondary space-y-2">
						<li>• Le parser transforme les tokens en une <strong>structure</strong> (AST minimal ou liste pipeline)</li>
						<li>• Chaque commande a : <code className="text-accent-light">argv[]</code> + <code className="text-accent-light">redirections[]</code></li>
						<li>• Les commandes sont chaînées par des <strong>pipes</strong></li>
						<li>• L'<strong>ordre des redirections</strong> dans la ligne originale est important</li>
						<li>• Une redirection s'attache à la commande courante</li>
						<li>• Le parser valide la syntaxe : pipe sans commande, redir sans fichier, etc.</li>
					</ul>
				</div>
				<div className="bento-card">
					<h2 className="font-semibold text-red-400 mb-2">⚠️ Pièges fréquents</h2>
					<ul className="text-sm text-text-secondary space-y-2">
						<li>• <code className="text-accent-light">{'> a > b cmd'}</code> — les deux redirections s'appliquent, <strong>dans l'ordre</strong></li>
						<li>• <code className="text-accent-light">{'cmd > a > b'}</code> — stdout va dans <code>b</code>, mais <code>a</code> est quand même ouvert (et tronqué !)</li>
						<li>• <code className="text-accent-light">{'| cmd'}</code> ou <code className="text-accent-light">{'cmd |'}</code> → erreur syntaxe</li>
						<li>• Heredoc : le délimiteur est le mot après <code className="text-accent-light">{'<<'}</code></li>
						<li>• Ne pas oublier que les redirections peuvent apparaître n'importe où dans la commande</li>
					</ul>
				</div>
			</div>

			{/* Interactive parser */}
			<div className="bento-card">
				<h2 className="font-semibold mb-3">🔬 Visualisation de structure</h2>

				<div className="flex flex-wrap gap-2 mb-4">
					{PRESETS.map(p => (
						<button key={p.label} onClick={() => setInput(p.cmd)} className="btn-secondary text-xs">
							{p.label}
						</button>
					))}
				</div>

				<input
					value={input}
					onChange={e => setInput(e.target.value)}
					className="input-field mb-4"
					placeholder="Tape une commande..."
				/>

				{/* Command blocks */}
				<div className="flex flex-wrap items-center gap-4">
					{commands.map((cmd, i) => (
						<div key={i} className="flex items-center gap-4">
							<motion.div
								initial={{ opacity: 0, scale: 0.9 }}
								animate={{ opacity: 1, scale: 1 }}
								transition={{ delay: i * 0.1 }}
								className="bento-card min-w-[200px] border-accent/30"
							>
								<div className="text-xs text-accent-light font-semibold mb-2">Commande #{i + 1}</div>

								{/* argv */}
								<div className="mb-3">
									<div className="text-xs text-text-muted mb-1">argv[]</div>
									<div className="flex flex-wrap gap-1">
										{cmd.argv.length > 0 ? cmd.argv.map((a, j) => (
											<span key={j} className="px-2 py-0.5 bg-blue-500/15 text-blue-300 text-xs font-mono rounded border border-blue-500/20">
												[{j}] {a}
											</span>
										)) : (
											<span className="text-xs text-text-muted italic">vide</span>
										)}
									</div>
								</div>

								{/* Redirections */}
								{cmd.redirections.length > 0 && (
									<div>
										<div className="text-xs text-text-muted mb-1">Redirections</div>
										<div className="space-y-1">
											{cmd.redirections.map((r, j) => (
												<div key={j} className="flex items-center gap-2 text-xs">
													<span>{REDIR_ICONS[r.type]}</span>
													<span className="text-yellow-300 font-mono">{r.type}</span>
													<span className="text-text-secondary font-mono">{r.file}</span>
													<span className="text-text-muted">({REDIR_LABELS[r.type]})</span>
												</div>
											))}
										</div>
									</div>
								)}
							</motion.div>

							{i < commands.length - 1 && (
								<motion.div
									animate={{ x: [0, 4, 0] }}
									transition={{ repeat: Infinity, duration: 1.5 }}
									className="flex flex-col items-center"
								>
									<span className="text-accent text-lg">→</span>
									<span className="text-xs text-accent-light">pipe</span>
								</motion.div>
							)}
						</div>
					))}
				</div>
			</div>

			{/* Invariants */}
			<div className="bento-card">
				<h2 className="font-semibold text-green-400 mb-2">✓ Invariants du parser</h2>
				<ul className="text-sm text-text-secondary space-y-1">
					<li>✓ Chaque token WORD finit dans un argv ou comme cible d'une redirection</li>
					<li>✓ Chaque opérateur de redirection est suivi d'un token WORD (le fichier)</li>
					<li>✓ Les commandes entre pipes ont au moins un argv ou une redirection</li>
					<li>✓ L'ordre des redirections dans la structure = l'ordre dans la ligne</li>
					<li>✓ Un heredoc stocke le délimiteur, pas encore le contenu (lu plus tard)</li>
				</ul>
			</div>
		</div>
	)
}
