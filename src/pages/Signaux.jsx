import { motion } from 'framer-motion'

const SIGNAL_MATRIX = [
	{
		state: 'A — Prompt (readline en attente)',
		desc: 'L\'utilisateur tape au prompt, aucun processus enfant en cours.',
		signals: [
			{ key: 'Ctrl-C', behavior: 'Annule la ligne courante, affiche un nouveau prompt sur une nouvelle ligne. La ligne en cours est perdue.', status: '$? = 130' },
			{ key: 'Ctrl-\\', behavior: 'Ignoré. Rien ne se passe.', status: '—' },
			{ key: 'Ctrl-D', behavior: 'EOF → quitte minishell proprement (comme exit). Affiche "exit".', status: '—' },
		],
		tests: [
			'Taper du texte puis Ctrl-C → nouvelle ligne, prompt vierge',
			'Ctrl-C sur prompt vide → nouveau prompt',
			'Ctrl-\\ → rien (pas de "Quit")',
			'Ctrl-D sur prompt vide → "exit", shell se ferme',
			'Ctrl-D avec du texte → rien (EOF n\'est envoyé que si la ligne est vide)',
		],
	},
	{
		state: 'B — Exécution (enfants en cours)',
		desc: 'Un ou plusieurs processus enfants sont en cours d\'exécution.',
		signals: [
			{ key: 'Ctrl-C', behavior: 'Envoie SIGINT à l\'enfant au premier plan → l\'enfant se termine. Le shell reste vivant et ré-affiche un prompt.', status: '$? = 130' },
			{ key: 'Ctrl-\\', behavior: 'Envoie SIGQUIT à l\'enfant → l\'enfant peut quitter (avec core dump selon la config). Le shell reste vivant.', status: '$? = 131' },
			{ key: 'Ctrl-D', behavior: 'N\'est pas un signal, c\'est un EOF. N\'a pas d\'effet pendant l\'exécution d\'une commande sauf si elle lit stdin.', status: '—' },
		],
		tests: [
			'sleep 100 puis Ctrl-C → sleep interrompu, prompt réapparaît',
			'sleep 100 puis Ctrl-\\ → sleep quitte, prompt réapparaît',
			'cat (attend stdin) puis Ctrl-D → cat se termine normalement',
			'cat puis Ctrl-C → cat interrompu',
			'Vérifier que ^C ou ^\\Quit s\'affiche sur la bonne ligne',
		],
	},
	{
		state: 'C — Heredoc (saisie multi-lignes)',
		desc: 'Le shell lit les lignes du heredoc en attente du délimiteur.',
		signals: [
			{ key: 'Ctrl-C', behavior: 'Abort le heredoc, annule la commande en cours, revient au prompt proprement.', status: '$? = 130' },
			{ key: 'Ctrl-\\', behavior: 'Ignoré pendant la saisie heredoc.', status: '—' },
			{ key: 'Ctrl-D', behavior: 'Ferme stdin → le heredoc se termine (bash affiche un warning). La commande s\'exécute avec ce qui a été saisi.', status: '—' },
		],
		tests: [
			'<< EOF cat → saisir des lignes, puis Ctrl-C → retour au prompt',
			'<< EOF cat → saisir des lignes, puis EOF → exécution de cat',
			'<< EOF cat → Ctrl-D sans avoir tapé EOF → warning possible, exécution partielle',
			'<< DELIM cat → Ctrl-\\ → ignoré',
		],
	},
]

const KEY_COLORS = {
	'Ctrl-C': 'bg-red-500/15 text-red-300 border-red-500/25',
	'Ctrl-\\': 'bg-yellow-500/15 text-yellow-300 border-yellow-500/25',
	'Ctrl-D': 'bg-blue-500/15 text-blue-300 border-blue-500/25',
}

export default function Signaux() {
	return (
		<div className="space-y-6">
			<div>
				<h1 className="section-title">Signaux ⚡</h1>
				<p className="section-subtitle">Matrice complète : 3 états × 3 touches — comportement bash-like</p>
			</div>

			<div className="bento-card">
				<p className="text-sm text-text-secondary">
					<strong className="text-accent-light">ULTRA IMPORTANT :</strong> la gestion des signaux est un des points
					les plus testés en évaluation. Le comportement doit correspondre à bash dans les 3 états ci-dessous.
					À vérifier avec bash pour chaque cas.
				</p>
			</div>

			{/* Full matrix table — responsive */}
			<div className="bento-card overflow-x-auto">
				<h2 className="font-semibold mb-4">📊 Matrice État × Signal</h2>
				<table className="w-full text-sm border-collapse min-w-[600px]">
					<thead>
						<tr>
							<th className="text-left p-3 border-b border-surface-border text-text-muted font-semibold">État</th>
							<th className="text-left p-3 border-b border-surface-border text-red-400 font-semibold">Ctrl-C (SIGINT)</th>
							<th className="text-left p-3 border-b border-surface-border text-yellow-400 font-semibold">Ctrl-\ (SIGQUIT)</th>
							<th className="text-left p-3 border-b border-surface-border text-blue-400 font-semibold">Ctrl-D (EOF)</th>
						</tr>
					</thead>
					<tbody>
						{SIGNAL_MATRIX.map((row, i) => (
							<tr key={i} className="border-b border-surface-border/50 hover:bg-surface-hover/50">
								<td className="p-3 font-semibold text-accent-light align-top">{row.state}</td>
								{row.signals.map((s, j) => (
									<td key={j} className="p-3 text-text-secondary align-top">
										<div className="text-xs">{s.behavior}</div>
										{s.status !== '—' && (
											<div className="mt-1 text-xs font-mono text-accent">{s.status}</div>
										)}
									</td>
								))}
							</tr>
						))}
					</tbody>
				</table>
			</div>

			{/* Detailed per-state */}
			{SIGNAL_MATRIX.map((state, stateIdx) => (
				<motion.div
					key={stateIdx}
					initial={{ opacity: 0, y: 10 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ delay: stateIdx * 0.1 }}
					className="bento-card"
				>
					<h2 className="font-bold text-accent-light mb-1">{state.state}</h2>
					<p className="text-sm text-text-muted mb-4">{state.desc}</p>

					<div className="space-y-2 mb-4">
						{state.signals.map((sig, i) => (
							<div key={i} className={`p-3 rounded-xl border ${KEY_COLORS[sig.key]}`}>
								<div className="flex items-center gap-2 mb-1">
									<kbd className="px-2 py-0.5 bg-surface-card rounded text-xs font-mono font-bold">{sig.key}</kbd>
									{sig.status !== '—' && (
										<span className="text-xs font-mono text-text-muted">{sig.status}</span>
									)}
								</div>
								<p className="text-xs">{sig.behavior}</p>
							</div>
						))}
					</div>

					<div>
						<h3 className="text-xs font-semibold text-green-400 uppercase tracking-wider mb-2">Tests à effectuer</h3>
						<ul className="space-y-1">
							{state.tests.map((t, i) => (
								<li key={i} className="text-xs text-text-secondary flex items-start gap-2">
									<span className="text-green-400 mt-0.5">✓</span>
									<code className="font-mono">{t}</code>
								</li>
							))}
						</ul>
					</div>
				</motion.div>
			))}

			{/* Timeline mini-simulator concept */}
			<div className="bento-card">
				<h2 className="font-semibold mb-2">🕐 Timeline — Aide au debugging</h2>
				<p className="text-sm text-text-muted mb-3">
					Pour déboguer les signaux, trace la timeline : quand le signal arrive, qui le reçoit,
					quel handler est exécuté, et quel est le résultat.
				</p>
				<div className="space-y-2 text-xs font-mono">
					{[
						{ time: 't0', event: 'Prompt affiché (readline)', who: 'Parent' },
						{ time: 't1', event: 'User tape "sleep 100"', who: 'Parent' },
						{ time: 't2', event: 'fork() → enfant exécute sleep', who: 'Parent → Enfant' },
						{ time: 't3', event: 'User tape Ctrl-C → SIGINT', who: 'Tous (foreground group)' },
						{ time: 't4', event: 'Enfant reçoit SIGINT → exit(130)', who: 'Enfant' },
						{ time: 't5', event: 'Parent : waitpid → $? = 130', who: 'Parent' },
						{ time: 't6', event: 'Parent : nouveau prompt', who: 'Parent' },
					].map((step, i) => (
						<motion.div
							key={i}
							initial={{ opacity: 0, x: -10 }}
							animate={{ opacity: 1, x: 0 }}
							transition={{ delay: i * 0.08 }}
							className="flex items-center gap-3 p-2 rounded-lg bg-surface"
						>
							<span className="text-accent min-w-[24px]">{step.time}</span>
							<span className="text-text-secondary flex-1">{step.event}</span>
							<span className="text-text-muted">{step.who}</span>
						</motion.div>
					))}
				</div>
			</div>
		</div>
	)
}
