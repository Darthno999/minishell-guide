import { useState } from 'react'
import { motion } from 'framer-motion'

const SCENARIOS = [
	{
		label: 'Commande simple',
		cmd: 'ls -la',
		processes: [
			{ name: 'minishell (parent)', action: 'fork() → attend le fils', waits: [1] },
			{ name: 'ls -la (fils)', action: 'exec("ls", ["-la"]) → exit', waits: [] },
		],
		exitStatus: '0 (si succès)',
		desc: 'Le shell fork, l\'enfant exec, le parent wait.',
	},
	{
		label: 'Pipeline 2 cmd',
		cmd: 'cat file | grep err',
		processes: [
			{ name: 'minishell (parent)', action: 'Crée pipe, fork 2 enfants, attend tous', waits: [1, 2] },
			{ name: 'cat file (fils 1)', action: 'stdout → pipe[1], exec cat', waits: [] },
			{ name: 'grep err (fils 2)', action: 'stdin ← pipe[0], exec grep', waits: [] },
		],
		exitStatus: 'exit status de la DERNIÈRE commande du pipe',
		desc: 'Un pipe est créé. Chaque commande dans un fork séparé.',
	},
	{
		label: 'Pipeline 3 cmd',
		cmd: 'cat f | grep a | wc -l',
		processes: [
			{ name: 'minishell (parent)', action: '2 pipes, 3 forks, wait all', waits: [1, 2, 3] },
			{ name: 'cat f (fils 1)', action: 'stdout → pipe1[1]', waits: [] },
			{ name: 'grep a (fils 2)', action: 'stdin ← pipe1[0], stdout → pipe2[1]', waits: [] },
			{ name: 'wc -l (fils 3)', action: 'stdin ← pipe2[0]', waits: [] },
		],
		exitStatus: 'exit status de wc -l',
		desc: '2 pipes, 3 processus enfants. Le parent attend TOUS les enfants.',
	},
	{
		label: 'Builtin (echo)',
		cmd: 'echo hello',
		processes: [
			{ name: 'minishell (parent)', action: 'Exécute echo directement, PAS de fork', waits: [] },
		],
		exitStatus: '0',
		desc: 'Les builtins s\'exécutent dans le processus parent (sauf dans un pipe).',
	},
	{
		label: 'Cmd introuvable',
		cmd: 'nonexistent_cmd',
		processes: [
			{ name: 'minishell (parent)', action: 'fork → wait', waits: [1] },
			{ name: 'enfant', action: 'exec échoue → exit(127)', waits: [] },
		],
		exitStatus: '127 (command not found)',
		desc: 'exec() échoue si l\'exécutable n\'est pas trouvé dans PATH.',
	},
]

const PROCESS_COLORS = [
	'border-accent bg-accent/10',
	'border-blue-500 bg-blue-500/10',
	'border-green-500 bg-green-500/10',
	'border-yellow-500 bg-yellow-500/10',
]

export default function Executor() {
	const [scenario, setScenario] = useState(0)
	const s = SCENARIOS[scenario]

	return (
		<div className="space-y-6">
			<div>
				<h1 className="section-title">Executor (Exécution)</h1>
				<p className="section-subtitle">fork / exec / wait — builtins vs externes, gestion du PATH</p>
			</div>

			<div className="grid lg:grid-cols-2 gap-4">
				<div className="bento-card">
					<h2 className="font-semibold text-accent-light mb-2">📖 Ce que tu dois savoir</h2>
					<ul className="text-sm text-text-secondary space-y-2">
						<li>• <strong>Builtins</strong> : exécutés dans le processus parent (echo, cd, pwd, export, unset, env, exit)</li>
						<li>• <strong>Externes</strong> : fork → exec → wait. Le parent attend la fin du fils</li>
						<li>• <strong>PATH</strong> : recherche l'exécutable dans les dossiers de PATH (séparés par <code>:</code>)</li>
						<li>• Si le chemin contient <code>/</code> → path absolu ou relatif, pas de recherche PATH</li>
						<li>• Pipeline : chaque commande dans un fork séparé, même les builtins</li>
						<li>• <strong>$?</strong> = exit status de la dernière commande (ou du dernier élément du pipe)</li>
					</ul>
				</div>
				<div className="bento-card">
					<h2 className="font-semibold text-red-400 mb-2">⚠️ Pièges fréquents</h2>
					<ul className="text-sm text-text-secondary space-y-2">
						<li>• Commande non trouvée → exit <strong>127</strong>, pas 1</li>
						<li>• Permission refusée → exit <strong>126</strong></li>
						<li>• Ne pas oublier de <strong>fermer les FD</strong> du pipe dans le parent ET les enfants</li>
						<li>• Dans un pipeline, ce n'est PAS le parent qui exécute les builtins</li>
						<li>• <code>cd</code> dans un pipe n'a aucun effet sur le shell parent</li>
						<li>• <strong>waitpid</strong> : attendre TOUS les enfants du pipe, récupérer le status du dernier</li>
					</ul>
				</div>
			</div>

			{/* Process Graph */}
			<div className="bento-card">
				<h2 className="font-semibold mb-3">🔬 Process Graph — Visualisation</h2>

				<div className="flex flex-wrap gap-2 mb-4">
					{SCENARIOS.map((sc, i) => (
						<button
							key={i}
							onClick={() => setScenario(i)}
							className={`btn-secondary text-xs ${i === scenario ? 'border-accent text-accent-light' : ''}`}
						>
							{sc.label}
						</button>
					))}
				</div>

				<div className="bg-surface rounded-xl p-4 mb-4">
					<code className="text-accent-light font-mono text-lg">{s.cmd}</code>
					<p className="text-sm text-text-muted mt-2">{s.desc}</p>
				</div>

				{/* Process boxes */}
				<div className="flex flex-wrap gap-4 mb-4">
					{s.processes.map((proc, i) => (
						<motion.div
							key={i}
							initial={{ opacity: 0, y: 10 }}
							animate={{ opacity: 1, y: 0 }}
							transition={{ delay: i * 0.15 }}
							className={`p-4 rounded-xl border-2 min-w-[200px] ${PROCESS_COLORS[i % PROCESS_COLORS.length]}`}
						>
							<div className="font-semibold text-sm text-text-primary mb-1">{proc.name}</div>
							<div className="text-xs text-text-secondary">{proc.action}</div>
							{proc.waits.length > 0 && (
								<div className="mt-2 text-xs text-text-muted">
									attend : {proc.waits.map(w => `P${w}`).join(', ')}
								</div>
							)}
						</motion.div>
					))}
				</div>

				{/* Exit status */}
				<div className="p-3 rounded-xl bg-surface border border-surface-border">
					<span className="text-xs font-semibold text-accent-light">$? = </span>
					<span className="text-sm font-mono text-text-primary">{s.exitStatus}</span>
				</div>
			</div>

			{/* Glossary */}
			<div className="bento-card">
				<h2 className="font-semibold mb-2">📚 Glossaire rapide</h2>
				<div className="grid md:grid-cols-2 gap-2 text-sm">
					{[
						['fork()', 'Duplique le processus. Retourne 0 au fils, PID au parent.'],
						['exec()', 'Remplace le processus courant par un nouveau programme.'],
						['wait() / waitpid()', 'Le parent attend la fin d\'un fils et récupère son status.'],
						['argv', 'Tableau de strings passé au programme exécuté.'],
						['envp', 'Tableau de l\'environnement (VAR=val) passé à exec.'],
						['exit status', 'Code retourné par un processus (0 = succès, >0 = erreur).'],
						['PATH', 'Liste de dossiers où chercher les exécutables.'],
						['process group', 'Groupe de processus liés (ex: un pipeline).'],
					].map(([term, def]) => (
						<div key={term} className="p-2 rounded-lg bg-surface">
							<code className="text-accent-light font-mono text-xs">{term}</code>
							<span className="text-text-muted text-xs ml-2">{def}</span>
						</div>
					))}
				</div>
			</div>
		</div>
	)
}
