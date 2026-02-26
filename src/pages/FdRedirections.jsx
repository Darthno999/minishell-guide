import { useState } from 'react'
import { motion } from 'framer-motion'

const SCENARIOS = [
	{
		label: 'echo hi | wc',
		cmd: 'echo hi | wc',
		steps: [
			{ desc: 'Pipe créé : pipe_fd[0] (lecture), pipe_fd[1] (écriture)', fds: { echo: { stdin: 'terminal', stdout: 'pipe[1]', stderr: 'terminal' }, wc: { stdin: 'pipe[0]', stdout: 'terminal', stderr: 'terminal' } } },
			{ desc: 'Fork enfant 1 (echo) : stdout redirigé vers pipe[1]', fds: { echo: { stdin: 'terminal', stdout: '→ pipe[1]', stderr: 'terminal' }, wc: { stdin: '← pipe[0]', stdout: 'terminal', stderr: 'terminal' } } },
			{ desc: 'Fork enfant 2 (wc) : stdin redirigé depuis pipe[0]', fds: { echo: { stdin: 'terminal', stdout: '→ pipe[1]', stderr: 'terminal' }, wc: { stdin: '← pipe[0]', stdout: 'terminal', stderr: 'terminal' } } },
			{ desc: 'Parent ferme les deux bouts du pipe, attend les enfants', fds: { echo: { stdin: '—', stdout: '→ pipe → fermé', stderr: '—' }, wc: { stdin: '← pipe → fermé', stdout: 'terminal', stderr: '—' } } },
		],
	},
	{
		label: 'cat < in | grep x > out',
		cmd: 'cat < in | grep x > out',
		steps: [
			{ desc: 'Pipe créé entre cat et grep', fds: { cat: { stdin: 'fichier "in"', stdout: 'pipe[1]', stderr: 'terminal' }, grep: { stdin: 'pipe[0]', stdout: 'fichier "out"', stderr: 'terminal' } } },
			{ desc: 'cat : stdin redirigé depuis "in", stdout vers pipe', fds: { cat: { stdin: '← fichier "in"', stdout: '→ pipe[1]', stderr: 'terminal' }, grep: { stdin: '← pipe[0]', stdout: '→ fichier "out"', stderr: 'terminal' } } },
			{ desc: 'grep : stdin depuis pipe, stdout vers "out"', fds: { cat: { stdin: '← "in"', stdout: '→ pipe', stderr: 'terminal' }, grep: { stdin: '← pipe', stdout: '→ "out" (troncature)', stderr: 'terminal' } } },
			{ desc: 'Tous les FD de pipe fermés, fichiers fermés', fds: { cat: { stdin: 'fermé', stdout: 'fermé', stderr: '—' }, grep: { stdin: 'fermé', stdout: 'fermé', stderr: '—' } } },
		],
	},
	{
		label: 'cmd >> out (append)',
		cmd: 'echo hello >> log.txt',
		steps: [
			{ desc: 'Ouverture de "log.txt" en mode APPEND (O_APPEND)', fds: { echo: { stdin: 'terminal', stdout: 'fichier "log.txt" (append)', stderr: 'terminal' } } },
			{ desc: 'echo écrit à la FIN du fichier, pas au début', fds: { echo: { stdin: 'terminal', stdout: '→→ "log.txt" (append)', stderr: 'terminal' } } },
			{ desc: 'FD fermé après exécution', fds: { echo: { stdin: '—', stdout: 'fermé', stderr: '—' } } },
		],
	},
	{
		label: 'heredoc (<< EOF)',
		cmd: '<< EOF cat',
		steps: [
			{ desc: 'Lecteur heredoc activé : lire lignes jusqu\'à "EOF"', fds: { cat: { stdin: 'heredoc buffer', stdout: 'terminal', stderr: 'terminal' } } },
			{ desc: 'Utilisateur saisit des lignes, terminé par"EOF" seul sur une ligne', fds: { cat: { stdin: '← contenu heredoc', stdout: 'terminal', stderr: 'terminal' } } },
			{ desc: 'Le contenu heredoc est passé comme stdin à cat', fds: { cat: { stdin: '← heredoc', stdout: 'terminal', stderr: 'terminal' } } },
		],
	},
]

const FD_COLORS = {
	stdin: { label: 'stdin (fd 0)', color: 'text-green-400 border-green-500/30 bg-green-500/10' },
	stdout: { label: 'stdout (fd 1)', color: 'text-blue-400 border-blue-500/30 bg-blue-500/10' },
	stderr: { label: 'stderr (fd 2)', color: 'text-red-400 border-red-500/30 bg-red-500/10' },
}

export default function FdRedirections() {
	const [scenarioIdx, setScenarioIdx] = useState(0)
	const [stepIdx, setStepIdx] = useState(0)
	const scenario = SCENARIOS[scenarioIdx]
	const step = scenario.steps[stepIdx]

	return (
		<div className="space-y-6">
			<div>
				<h1 className="section-title">File Descriptors, Redirections, Pipes</h1>
				<p className="section-subtitle">Simulateur de routage FD — comprendre le flux de données</p>
			</div>

			<div className="grid lg:grid-cols-2 gap-4">
				<div className="bento-card">
					<h2 className="font-semibold text-accent-light mb-2">📖 Ce que tu dois savoir</h2>
					<ul className="text-sm text-text-secondary space-y-2">
						<li>• <code className="text-accent-light">&lt;</code> — redirige stdin depuis un fichier</li>
						<li>• <code className="text-accent-light">&gt;</code> — redirige stdout vers un fichier (tronque)</li>
						<li>• <code className="text-accent-light">&gt;&gt;</code> — redirige stdout vers un fichier (append)</li>
						<li>• <code className="text-accent-light">&lt;&lt;</code> — heredoc : lit stdin jusqu'au délimiteur</li>
						<li>• <code className="text-accent-light">|</code> — pipe : stdout cmd1 → stdin cmd2</li>
						<li>• Chaque processus a 3 FD par défaut : stdin (0), stdout (1), stderr (2)</li>
					</ul>
				</div>
				<div className="bento-card">
					<h2 className="font-semibold text-red-400 mb-2">⚠️ Règles cruciales</h2>
					<ul className="text-sm text-text-secondary space-y-2">
						<li>• <strong>Fermer les FD</strong> : tout FD ouvert doit être fermé → sinon blocage/hang</li>
						<li>• Le parent doit <strong>fermer les bouts du pipe</strong> qu'il a créés</li>
						<li>• L'enfant doit <strong>fermer le bout qu'il n'utilise pas</strong></li>
						<li>• Ordre des redirections : <code>&gt; a &gt; b</code> → <code>a</code> est ouvert puis fermé, <code>b</code> est la vraie sortie</li>
						<li>• <code>dup2()</code> duplique un FD vers un autre (conceptuellement)</li>
						<li>• Un pipe non fermé en lecture → le read ne terminera jamais (hang)</li>
					</ul>
				</div>
			</div>

			{/* Simulator */}
			<div className="bento-card">
				<h2 className="font-semibold mb-3">🔬 Simulateur FD Routing</h2>

				<div className="flex flex-wrap gap-2 mb-4">
					{SCENARIOS.map((s, i) => (
						<button
							key={i}
							onClick={() => { setScenarioIdx(i); setStepIdx(0) }}
							className={`btn-secondary text-xs ${i === scenarioIdx ? 'border-accent text-accent-light' : ''}`}
						>
							{s.label}
						</button>
					))}
				</div>

				<div className="bg-surface rounded-xl p-4 mb-4">
					<code className="text-accent-light font-mono">{scenario.cmd}</code>
				</div>

				{/* Step controls */}
				<div className="flex items-center gap-3 mb-4">
					<button
						onClick={() => setStepIdx(Math.max(0, stepIdx - 1))}
						disabled={stepIdx === 0}
						className="btn-secondary text-xs"
					>
						← Précédent
					</button>
					<div className="flex gap-1">
						{scenario.steps.map((_, i) => (
							<button
								key={i}
								onClick={() => setStepIdx(i)}
								className={`w-8 h-8 rounded-lg text-xs font-bold transition-all ${i === stepIdx ? 'accent-gradient text-white' :
										i < stepIdx ? 'bg-accent/20 text-accent-light' : 'bg-surface text-text-muted'
									}`}
							>
								{i + 1}
							</button>
						))}
					</div>
					<button
						onClick={() => setStepIdx(Math.min(scenario.steps.length - 1, stepIdx + 1))}
						disabled={stepIdx >= scenario.steps.length - 1}
						className="btn-secondary text-xs"
					>
						Suivant →
					</button>
				</div>

				{/* Step description */}
				<motion.div
					key={`${scenarioIdx}-${stepIdx}`}
					initial={{ opacity: 0 }}
					animate={{ opacity: 1 }}
					className="p-3 rounded-xl bg-accent/5 border border-accent/20 mb-4 text-sm text-text-secondary"
				>
					<span className="text-accent-light font-semibold">Étape {stepIdx + 1} :</span> {step.desc}
				</motion.div>

				{/* FD blocks */}
				<div className="flex flex-wrap gap-6">
					{Object.entries(step.fds).map(([cmdName, fds]) => (
						<motion.div
							key={cmdName}
							initial={{ opacity: 0, scale: 0.95 }}
							animate={{ opacity: 1, scale: 1 }}
							className="bento-card min-w-[220px] flex-1"
						>
							<div className="font-bold text-text-primary mb-3 text-sm">{cmdName}</div>
							<div className="space-y-2">
								{Object.entries(fds).map(([fdName, target]) => (
									<div key={fdName} className={`p-2 rounded-lg border text-xs ${FD_COLORS[fdName]?.color || ''}`}>
										<div className="font-semibold">{FD_COLORS[fdName]?.label || fdName}</div>
										<div className="font-mono mt-0.5">{target}</div>
									</div>
								))}
							</div>
						</motion.div>
					))}
				</div>
			</div>

			{/* Tests */}
			<div className="bento-card">
				<h2 className="font-semibold mb-2">✅ Tests minimaux FD</h2>
				<div className="grid md:grid-cols-2 gap-2 text-sm">
					{[
						['echo a | cat | cat | cat', 'Pipeline long : vérifie pas de hang'],
						['cat | cat | ls', 'Mélange : ls écrit, cat attend stdin'],
						['> out echo hello', 'Redir avant la cmd : doit fonctionner'],
						['>> append echo line', 'Append : fichier grossit à chaque exec'],
						['< nonexistent cat', 'Fichier absent → erreur, pas de crash'],
						['<< EOF cat\\nhello\\nEOF', 'Heredoc : contenu transmis comme stdin'],
					].map(([cmd, desc]) => (
						<div key={cmd} className="p-2 rounded-lg bg-surface">
							<code className="text-accent-light font-mono text-xs">{cmd}</code>
							<div className="text-text-muted text-xs mt-0.5">{desc}</div>
						</div>
					))}
				</div>
			</div>
		</div>
	)
}
