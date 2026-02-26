import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useProgress } from '../hooks/useLocalStorage'

const MODULES = [
	{ id: 'pipeline', label: 'Pipeline Shell', path: '/pipeline' },
	{ id: 'lexer', label: 'Lexer', path: '/lexer' },
	{ id: 'parser', label: 'Parser', path: '/parser' },
	{ id: 'expander', label: 'Expander', path: '/expander' },
	{ id: 'executor', label: 'Executor', path: '/executor' },
	{ id: 'fd', label: 'FD & Redirections', path: '/fd-redirections' },
	{ id: 'builtins', label: 'Builtins', path: '/builtins' },
	{ id: 'signaux', label: 'Signaux', path: '/signaux' },
]

const RISKS = [
	{ label: 'Parsing', level: 'high', color: 'text-red-400' },
	{ label: 'File Descriptors', level: 'high', color: 'text-red-400' },
	{ label: 'Signaux', level: 'medium', color: 'text-yellow-400' },
	{ label: 'Mémoire', level: 'medium', color: 'text-yellow-400' },
]

const QUICK_SCENARIOS = [
	{ cmd: 'echo hello | wc -l', desc: 'Pipeline simple' },
	{ cmd: 'cat < in.txt | grep a > out.txt', desc: 'Redirections + pipe' },
	{ cmd: "echo \"$USER\" '$HOME'", desc: 'Quotes et expansion' },
	{ cmd: '<< EOF cat | wc', desc: 'Heredoc + pipe' },
]

const BLOCKER_OPTIONS = [
	{ label: 'Mon lexer ne gère pas les quotes', action: 'Va sur le module Lexer, section "Quotes"', link: '/lexer' },
	{ label: 'Les pipes ne ferment pas les FD', action: 'Module FD & Redirections — section "Pipes"', link: '/fd-redirections' },
	{ label: 'Ctrl-C ne marche pas bien', action: 'Module Signaux — matrice des états', link: '/signaux' },
	{ label: '$? ne se met pas à jour', action: 'Module Expander — section "$?"', link: '/expander' },
	{ label: 'Les redirections écrasent au lieu d\'append', action: 'Module FD — section ">>"', link: '/fd-redirections' },
	{ label: 'cd ne change pas le répertoire', action: 'Module Builtins — section "cd"', link: '/builtins' },
]

export default function Dashboard() {
	const [progress, setProgress] = useProgress()
	const completedCount = progress.completedModules?.length || 0

	return (
		<div className="space-y-6">
			<div>
				<h1 className="section-title">Dashboard</h1>
				<p className="section-subtitle">Vue d'ensemble de ton projet minishell</p>
			</div>

			{/* Stats row */}
			<div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
				<motion.div whileHover={{ y: -2 }} className="bento-card text-center">
					<div className="text-3xl font-bold text-accent">{completedCount}</div>
					<div className="text-xs text-text-muted mt-1">Modules complétés</div>
					<div className="text-xs text-text-muted">/ {MODULES.length}</div>
				</motion.div>
				{RISKS.map(r => (
					<motion.div key={r.label} whileHover={{ y: -2 }} className="bento-card">
						<div className={`text-sm font-semibold ${r.color}`}>● {r.level}</div>
						<div className="text-xs text-text-muted mt-1">{r.label}</div>
					</motion.div>
				))}
			</div>

			{/* Progress bar */}
			<div className="bento-card">
				<div className="flex items-center justify-between mb-2">
					<span className="text-sm font-medium">Progression globale</span>
					<span className="text-sm text-accent">{Math.round((completedCount / MODULES.length) * 100)}%</span>
				</div>
				<div className="w-full h-2 bg-surface rounded-full overflow-hidden">
					<motion.div
						className="h-full accent-gradient rounded-full"
						initial={{ width: 0 }}
						animate={{ width: `${(completedCount / MODULES.length) * 100}%` }}
						transition={{ duration: 0.5, ease: 'easeOut' }}
					/>
				</div>
				<div className="flex flex-wrap gap-2 mt-4">
					{MODULES.map(m => (
						<Link
							key={m.id}
							to={m.path}
							className={`tag cursor-pointer hover:scale-105 transition-transform ${progress.completedModules?.includes(m.id) ? 'bg-accent/30 text-white' : ''
								}`}
						>
							{progress.completedModules?.includes(m.id) ? '✓ ' : ''}{m.label}
						</Link>
					))}
				</div>
			</div>

			<div className="grid lg:grid-cols-2 gap-4">
				{/* Où je bloque ? */}
				<div className="bento-card">
					<h2 className="text-lg font-semibold mb-3">🔥 Où je bloque ?</h2>
					<div className="space-y-2">
						{BLOCKER_OPTIONS.map((b, i) => (
							<Link
								key={i}
								to={b.link}
								className="block p-3 rounded-xl bg-surface hover:bg-surface-hover border border-surface-border 
                         hover:border-accent/30 transition-all text-sm group"
							>
								<div className="font-medium text-text-primary group-hover:text-accent-light transition-colors">{b.label}</div>
								<div className="text-text-muted text-xs mt-0.5">→ {b.action}</div>
							</Link>
						))}
					</div>
				</div>

				{/* Scénarios rapides */}
				<div className="bento-card">
					<h2 className="text-lg font-semibold mb-3">⚡ Scénarios rapides</h2>
					<p className="text-xs text-text-muted mb-3">Commandes à tester dans ton minishell et comparer avec bash</p>
					<div className="space-y-2">
						{QUICK_SCENARIOS.map((s, i) => (
							<motion.div
								key={i}
								whileHover={{ x: 4 }}
								className="p-3 rounded-xl bg-surface border border-surface-border"
							>
								<code className="text-accent-light font-mono text-sm">{s.cmd}</code>
								<div className="text-xs text-text-muted mt-1">{s.desc}</div>
							</motion.div>
						))}
					</div>
				</div>
			</div>

			{/* Quick links */}
			<div className="bento-card">
				<h2 className="text-lg font-semibold mb-3">🚀 Accès rapides</h2>
				<div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
					<Link to="/tests" className="btn-secondary text-center text-sm">Auto-évaluation</Link>
					<Link to="/roadmap" className="btn-secondary text-center text-sm">Roadmap</Link>
					<Link to="/lexer" className="btn-secondary text-center text-sm">Simulateur Lexer</Link>
					<Link to="/fd-redirections" className="btn-secondary text-center text-sm">Simulateur FD</Link>
					<Link to="/signaux" className="btn-secondary text-center text-sm">Matrice Signaux</Link>
					<Link to="/debug" className="btn-secondary text-center text-sm">Debug Toolkit</Link>
					<Link to="/builtins" className="btn-secondary text-center text-sm">Builtins</Link>
					<Link to="/pipeline" className="btn-secondary text-center text-sm">Vue Pipeline</Link>
				</div>
			</div>
		</div>
	)
}
