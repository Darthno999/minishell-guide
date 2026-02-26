import { useState } from 'react'
import { motion } from 'framer-motion'
import { useProgress } from '../hooks/useLocalStorage'

const CHECKLIST_BEFORE_FIX = [
	'Reproduire le bug de manière fiable',
	'Réduire le cas de test au minimum',
	'Isoler le composant responsable (lexer? parser? exec? FD?)',
	'Corriger le bug',
	'Retester le cas original',
	'Vérifier la non-régression (les autres tests passent toujours)',
]

const SYMPTOM_TEMPLATES = [
	{ label: 'Crash / Segfault', suggestions: ['Valgrind pour trouver l\'accès invalide', 'Vérifier les NULL returns (malloc, access)', 'Vérifier les double free'] },
	{ label: 'Hang / Blocage', suggestions: ['FD non fermé dans un pipe', 'processus qui attend un read sur un pipe jamais fermé', 'heredoc sans condition de sortie'] },
	{ label: 'Mauvaise sortie', suggestions: ['Afficher les tokens après le lexer', 'Afficher la structure après le parser', 'Vérifier l\'expansion des variables'] },
	{ label: 'Leak mémoire', suggestions: ['Valgrind --leak-check=full', 'Vérifier les chemins d\'erreur (return sans free)', 'Vérifier readline (rl_clear_history)'] },
	{ label: 'FD leak', suggestions: ['ls -la /proc/$$/fd avant/après', 'Compter les close() dans le code pipe/redir', 'Vérifier que le parent ferme ses bouts de pipe'] },
	{ label: 'Signal mal géré', suggestions: ['Quel état ? (prompt/exec/heredoc)', 'Quel signal ? (SIGINT/SIGQUIT/EOF)', 'Le handler du parent interfère-t-il ?'] },
	{ label: '$? incorrect', suggestions: ['Vérifier la mise à jour après CHAQUE commande', 'Vérifier waitpid + WEXITSTATUS', 'Vérifier les builtins (ils doivent aussi setter $?)'] },
]

export default function DebugToolkit() {
	const [progress, setProgress] = useProgress()
	const [sessions, setSessions] = useState([])
	const [currentSession, setCurrentSession] = useState({
		symptom: '',
		hypothesis: '',
		instrumentation: '',
		expected: '',
		actual: '',
		conclusion: '',
		nextTest: '',
	})

	function saveSession() {
		if (!currentSession.symptom) return
		setSessions(prev => [...prev, { ...currentSession, id: Date.now() }])
		setCurrentSession({ symptom: '', hypothesis: '', instrumentation: '', expected: '', actual: '', conclusion: '', nextTest: '' })
	}

	return (
		<div className="space-y-6">
			<div>
				<h1 className="section-title">Debug Toolkit 🔍</h1>
				<p className="section-subtitle">Méthode structurée de debugging — symptôme → hypothèse → test → conclusion</p>
			</div>

			{/* Checklist before fix */}
			<div className="bento-card">
				<h2 className="font-semibold text-accent-light mb-3">📋 Checklist avant de corriger un bug</h2>
				<div className="space-y-2">
					{CHECKLIST_BEFORE_FIX.map((item, i) => (
						<motion.div
							key={i}
							initial={{ opacity: 0, x: -5 }}
							animate={{ opacity: 1, x: 0 }}
							transition={{ delay: i * 0.05 }}
							className="flex items-center gap-3 p-2 rounded-lg bg-surface"
						>
							<span className="text-accent font-bold text-sm w-6">{i + 1}.</span>
							<span className="text-sm text-text-secondary">{item}</span>
						</motion.div>
					))}
				</div>
			</div>

			{/* Symptom templates */}
			<div className="bento-card">
				<h2 className="font-semibold mb-3">🔥 Symptômes fréquents — suggestions rapides</h2>
				<div className="grid md:grid-cols-2 gap-3">
					{SYMPTOM_TEMPLATES.map((s, i) => (
						<div key={i} className="p-3 rounded-xl bg-surface border border-surface-border">
							<div className="font-semibold text-sm text-red-400 mb-2">{s.label}</div>
							<ul className="space-y-1">
								{s.suggestions.map((sug, j) => (
									<li key={j} className="text-xs text-text-muted flex items-start gap-1.5">
										<span className="text-accent mt-0.5">→</span> {sug}
									</li>
								))}
							</ul>
						</div>
					))}
				</div>
			</div>

			{/* Debug session form */}
			<div className="bento-card">
				<h2 className="font-semibold mb-3">📝 Nouvelle session de debug</h2>
				<div className="space-y-4">
					<div>
						<label className="text-xs font-semibold text-text-muted uppercase tracking-wider mb-1 block">Symptôme observé</label>
						<textarea
							value={currentSession.symptom}
							onChange={e => setCurrentSession({ ...currentSession, symptom: e.target.value })}
							className="input-field h-20 resize-none"
							placeholder="Décris ce que tu observes (erreur, crash, mauvaise sortie, hang...)"
						/>
					</div>
					<div>
						<label className="text-xs font-semibold text-text-muted uppercase tracking-wider mb-1 block">Hypothèse testable</label>
						<textarea
							value={currentSession.hypothesis}
							onChange={e => setCurrentSession({ ...currentSession, hypothesis: e.target.value })}
							className="input-field h-16 resize-none"
							placeholder="Ex: Le pipe n'est pas fermé côté parent après le fork du 2ème enfant"
						/>
					</div>
					<div>
						<label className="text-xs font-semibold text-text-muted uppercase tracking-wider mb-1 block">Instrumentation (comment vérifier)</label>
						<textarea
							value={currentSession.instrumentation}
							onChange={e => setCurrentSession({ ...currentSession, instrumentation: e.target.value })}
							className="input-field h-16 resize-none"
							placeholder="Ex: Ajouter fprintf(stderr) après chaque close(), vérifier /proc/$$/fd"
						/>
					</div>
					<div className="grid md:grid-cols-2 gap-4">
						<div>
							<label className="text-xs font-semibold text-green-400 uppercase tracking-wider mb-1 block">Résultat attendu</label>
							<textarea
								value={currentSession.expected}
								onChange={e => setCurrentSession({ ...currentSession, expected: e.target.value })}
								className="input-field h-16 resize-none"
								placeholder="Ce qu'on devrait voir si l'hypothèse est correcte"
							/>
						</div>
						<div>
							<label className="text-xs font-semibold text-red-400 uppercase tracking-wider mb-1 block">Résultat réel</label>
							<textarea
								value={currentSession.actual}
								onChange={e => setCurrentSession({ ...currentSession, actual: e.target.value })}
								className="input-field h-16 resize-none"
								placeholder="Ce qu'on observe réellement"
							/>
						</div>
					</div>
					<div>
						<label className="text-xs font-semibold text-text-muted uppercase tracking-wider mb-1 block">Conclusion + prochain test</label>
						<textarea
							value={currentSession.conclusion}
							onChange={e => setCurrentSession({ ...currentSession, conclusion: e.target.value })}
							className="input-field h-16 resize-none"
							placeholder="L'hypothèse est-elle confirmée ? Quel est le prochain test ?"
						/>
					</div>
					<button onClick={saveSession} className="btn-primary">Sauvegarder la session</button>
				</div>
			</div>

			{/* Saved sessions */}
			{sessions.length > 0 && (
				<div className="bento-card">
					<h2 className="font-semibold mb-3">📂 Sessions précédentes ({sessions.length})</h2>
					<div className="space-y-3">
						{sessions.map((session, i) => (
							<motion.div
								key={session.id}
								initial={{ opacity: 0 }}
								animate={{ opacity: 1 }}
								className="p-4 rounded-xl bg-surface border border-surface-border"
							>
								<div className="text-sm font-semibold text-red-400 mb-2">🔴 {session.symptom}</div>
								{session.hypothesis && <div className="text-xs text-text-muted mb-1"><strong>Hypothèse :</strong> {session.hypothesis}</div>}
								{session.instrumentation && <div className="text-xs text-text-muted mb-1"><strong>Instrumentation :</strong> {session.instrumentation}</div>}
								<div className="grid grid-cols-2 gap-2 mt-2">
									{session.expected && <div className="text-xs p-2 rounded bg-green-500/5 text-green-400"><strong>Attendu :</strong> {session.expected}</div>}
									{session.actual && <div className="text-xs p-2 rounded bg-red-500/5 text-red-400"><strong>Réel :</strong> {session.actual}</div>}
								</div>
								{session.conclusion && <div className="text-xs text-text-secondary mt-2"><strong>Conclusion :</strong> {session.conclusion}</div>}
							</motion.div>
						))}
					</div>
				</div>
			)}

			{/* Instrumentation tips */}
			<div className="bento-card">
				<h2 className="font-semibold mb-2">🛠 Outils d'instrumentation</h2>
				<div className="grid md:grid-cols-2 gap-2 text-sm">
					{[
						['valgrind --leak-check=full', 'Détecte les fuites mémoire'],
						['ls -la /proc/$$/fd', 'Liste les FD ouverts du shell'],
						['strace -f ./minishell', 'Trace les appels système (fork, exec, pipe, dup2, close)'],
						['fprintf(stderr, ...)', 'Logs ciblés sans polluer stdout'],
						['echo $?', 'Vérifie le dernier exit status'],
						['Compteur FD maison', 'Incrémente à chaque open, décrémente à chaque close'],
					].map(([tool, desc]) => (
						<div key={tool} className="p-2 rounded-lg bg-surface">
							<code className="text-accent-light font-mono text-xs">{tool}</code>
							<div className="text-text-muted text-xs mt-0.5">{desc}</div>
						</div>
					))}
				</div>
			</div>
		</div>
	)
}
