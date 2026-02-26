import { useState, useMemo } from 'react'
import { motion } from 'framer-motion'
import { useProgress } from '../hooks/useLocalStorage'

const CATEGORIES = [
	{
		id: 'parsing', label: 'Parsing', icon: '✂',
		tests: [
			{ cmd: "echo hello", expected: 'hello', hint: 'Commande basique' },
			{ cmd: '""', expected: 'Erreur command not found', hint: 'Mot vide' },
			{ cmd: "'unclosed", expected: 'Erreur syntaxe (quote non fermée)', hint: 'Vérifier le lexer' },
			{ cmd: '|', expected: 'Erreur syntaxe', hint: 'Pipe seul' },
			{ cmd: '| ls', expected: 'Erreur syntaxe', hint: 'Pipe en début' },
			{ cmd: 'ls |', expected: 'Erreur syntaxe (ou attente suite dans bash)', hint: 'Vérifier le sujet' },
			{ cmd: '> > file', expected: 'Erreur syntaxe', hint: 'Deux redirections sans cible' },
			{ cmd: 'echo "hello     world"', expected: 'hello     world (espaces préservés)', hint: 'Quotes préservent les espaces' },
			{ cmd: "echo 'hello\"world'", expected: 'hello"world', hint: 'Double quote dans simples' },
			{ cmd: 'echo hello"world"test', expected: 'helloworldtest', hint: 'Quotes collées' },
		],
	},
	{
		id: 'expansion', label: 'Expansion', icon: '↔',
		tests: [
			{ cmd: 'echo $USER', expected: 'affiche le nom d\'utilisateur', hint: 'Variable standard' },
			{ cmd: "echo '$USER'", expected: '$USER (littéral)', hint: 'Simple quotes' },
			{ cmd: 'echo "$USER"', expected: 'valeur de USER', hint: 'Double quotes' },
			{ cmd: 'echo $?', expected: '0 (ou dernier exit status)', hint: 'Exit status' },
			{ cmd: 'nonexistent_cmd; echo $?', expected: '127', hint: 'Status après erreur' },
			{ cmd: 'echo $UNDEFINED_VAR', expected: '(rien — chaîne vide)', hint: 'Variable indéfinie' },
			{ cmd: 'echo "$UNDEFINED_VAR"', expected: '(ligne vide)', hint: 'Vide dans quotes' },
			{ cmd: 'echo $', expected: '$', hint: '$ seul = littéral' },
			{ cmd: 'echo "hello $USER world"', expected: 'hello <user> world', hint: 'Expansion dans double quotes' },
		],
	},
	{
		id: 'redirections', label: 'Redirections', icon: '📁',
		tests: [
			{ cmd: 'echo hello > out && cat out', expected: 'hello', hint: 'Redirection basique' },
			{ cmd: 'echo a > out && echo b >> out && cat out', expected: 'a\\nb', hint: 'Append' },
			{ cmd: 'cat < /etc/hostname', expected: 'Contenu du fichier', hint: 'Redir stdin' },
			{ cmd: '> out echo hello && cat out', expected: 'hello', hint: 'Redir avant commande' },
			{ cmd: 'echo a > f1 > f2 && cat f1 && cat f2', expected: 'f1 vide, f2 contient "a"', hint: 'Redirs multiples' },
			{ cmd: 'cat < nonexistent', expected: 'Erreur : No such file', hint: 'Fichier absent' },
			{ cmd: '<< EOF cat', expected: 'Lit lignes jusqu\'à EOF', hint: 'Heredoc basique' },
		],
	},
	{
		id: 'pipes', label: 'Pipes', icon: '|',
		tests: [
			{ cmd: 'echo hello | cat', expected: 'hello', hint: 'Pipe simple' },
			{ cmd: 'echo hello | cat | cat | cat', expected: 'hello', hint: 'Pipeline long' },
			{ cmd: 'ls | grep src | wc -l', expected: 'Nombre de fichiers contenant "src"', hint: 'Pipeline 3 cmd' },
			{ cmd: 'cat /dev/urandom | head -c 100 | wc -c', expected: '100', hint: 'Fermeture FD correcte' },
			{ cmd: 'echo test | cat | cat | cat | cat | wc -l', expected: '1', hint: 'Beaucoup de pipes' },
			{ cmd: 'cat | cat | ls', expected: 'ls s\'exécute, les cat attendent', hint: 'Mélange' },
		],
	},
	{
		id: 'builtins', label: 'Builtins', icon: '🔧',
		tests: [
			{ cmd: 'echo -n hello', expected: 'hello (sans \\n)', hint: 'Option -n' },
			{ cmd: 'echo -nnn hello', expected: 'hello (sans \\n)', hint: 'Flags combinés' },
			{ cmd: 'cd /tmp && pwd', expected: '/tmp', hint: 'cd + pwd' },
			{ cmd: 'cd nonexistent', expected: 'Erreur', hint: 'cd erreur' },
			{ cmd: 'export TEST=42 && echo $TEST', expected: '42', hint: 'Export' },
			{ cmd: 'export TEST=42 && unset TEST && echo $TEST', expected: '(vide)', hint: 'Unset' },
			{ cmd: 'exit abc', expected: 'Erreur numeric argument, exit 2', hint: 'Exit non numérique' },
			{ cmd: 'exit 1 2', expected: 'Erreur too many arguments, NE quitte PAS', hint: 'Exit trop d\'args' },
			{ cmd: 'env | grep PATH', expected: 'PATH=...', hint: 'Env affiche PATH' },
		],
	},
	{
		id: 'signaux', label: 'Signaux', icon: '⚡',
		tests: [
			{ cmd: '(prompt) Ctrl-C', expected: 'Nouveau prompt, ligne annulée', hint: 'État prompt' },
			{ cmd: '(prompt) Ctrl-\\', expected: 'Rien (ignoré)', hint: 'État prompt' },
			{ cmd: '(prompt vide) Ctrl-D', expected: '"exit", shell se ferme', hint: 'EOF' },
			{ cmd: 'sleep 100, puis Ctrl-C', expected: 'sleep interrompu, nouveau prompt', hint: 'État exécution' },
			{ cmd: 'sleep 100, puis Ctrl-\\', expected: 'sleep quitte, nouveau prompt', hint: 'État exécution' },
			{ cmd: '<< EOF cat, puis Ctrl-C', expected: 'Heredoc annulé, retour prompt', hint: 'État heredoc' },
		],
	},
	{
		id: 'memoire', label: 'Mémoire', icon: '🧠',
		tests: [
			{ cmd: 'Valgrind: valgrind --leak-check=full ./minishell', expected: '0 leaks', hint: 'Tester après chaque fonctionnalité' },
			{ cmd: 'FD leaks: ls -la /proc/$$/fd', expected: 'Seulement 0, 1, 2', hint: 'Après pipe/redir' },
			{ cmd: 'Stress: boucle de commandes', expected: 'Pas de croissance mémoire', hint: 'Boucle 1000 echo' },
			{ cmd: 'Double free: exit rapide après erreur parse', expected: 'Pas de crash', hint: 'Chemins d\'erreur' },
			{ cmd: 'Heredoc abort: << EOF, Ctrl-C répété', expected: 'Pas de leak', hint: 'Cleanup heredoc' },
		],
	},
]

export default function Tests() {
	const [progress, setProgress] = useProgress()
	const [activeCategory, setActiveCategory] = useState('parsing')
	const [search, setSearch] = useState('')
	const [filterStatus, setFilterStatus] = useState('all') // all, passed, failed, untested

	const category = CATEGORIES.find(c => c.id === activeCategory)

	const filteredTests = useMemo(() => {
		if (!category) return []
		return category.tests.filter(t => {
			const matchSearch = !search || t.cmd.toLowerCase().includes(search.toLowerCase()) ||
				t.expected.toLowerCase().includes(search.toLowerCase())
			const testKey = `${activeCategory}-${t.cmd}`
			const status = progress.testResults?.[testKey]
			const matchFilter = filterStatus === 'all' ||
				(filterStatus === 'passed' && status === 'passed') ||
				(filterStatus === 'failed' && status === 'failed') ||
				(filterStatus === 'untested' && !status)
			return matchSearch && matchFilter
		})
	}, [category, search, filterStatus, activeCategory, progress.testResults])

	function toggleTest(cmd, newStatus) {
		setProgress(prev => ({
			...prev,
			testResults: { ...prev.testResults, [`${activeCategory}-${cmd}`]: newStatus },
		}))
	}

	function setNote(cmd, note) {
		setProgress(prev => ({
			...prev,
			notes: { ...prev.notes, [`${activeCategory}-${cmd}`]: note },
		}))
	}

	const passedCount = category?.tests.filter(t => progress.testResults?.[`${activeCategory}-${t.cmd}`] === 'passed').length || 0
	const totalCount = category?.tests.length || 0

	return (
		<div className="space-y-6">
			<div>
				<h1 className="section-title">Tests & Évaluation</h1>
				<p className="section-subtitle">Bibliothèque de scénarios de test — marque tes résultats</p>
			</div>

			{/* Category tabs */}
			<div className="flex flex-wrap gap-2">
				{CATEGORIES.map(c => {
					const passed = c.tests.filter(t => progress.testResults?.[`${c.id}-${t.cmd}`] === 'passed').length
					return (
						<button
							key={c.id}
							onClick={() => setActiveCategory(c.id)}
							className={`btn-secondary text-xs flex items-center gap-1 ${activeCategory === c.id ? 'border-accent text-accent-light' : ''
								}`}
						>
							<span>{c.icon}</span> {c.label}
							<span className="text-text-muted ml-1">{passed}/{c.tests.length}</span>
						</button>
					)
				})}
			</div>

			{/* Search + filter */}
			<div className="flex flex-wrap gap-3">
				<input
					value={search}
					onChange={e => setSearch(e.target.value)}
					className="input-field flex-1 min-w-[200px]"
					placeholder="Rechercher un test..."
				/>
				<div className="flex gap-1">
					{['all', 'passed', 'failed', 'untested'].map(f => (
						<button
							key={f}
							onClick={() => setFilterStatus(f)}
							className={`btn-secondary text-xs ${filterStatus === f ? 'border-accent text-accent-light' : ''}`}
						>
							{f === 'all' ? 'Tous' : f === 'passed' ? '✓ Passés' : f === 'failed' ? '✗ Échoués' : '○ Non testés'}
						</button>
					))}
				</div>
			</div>

			{/* Progress */}
			<div className="bento-card">
				<div className="flex items-center justify-between mb-2">
					<span className="text-sm font-medium">{category?.label} — Progression</span>
					<span className="text-sm text-accent">{passedCount}/{totalCount}</span>
				</div>
				<div className="w-full h-2 bg-surface rounded-full overflow-hidden">
					<motion.div
						className="h-full accent-gradient rounded-full"
						animate={{ width: `${totalCount > 0 ? (passedCount / totalCount) * 100 : 0}%` }}
					/>
				</div>
			</div>

			{/* Test list */}
			<div className="space-y-3">
				{filteredTests.map((test, i) => {
					const testKey = `${activeCategory}-${test.cmd}`
					const status = progress.testResults?.[testKey]
					const note = progress.notes?.[testKey] || ''
					return (
						<motion.div
							key={test.cmd}
							initial={{ opacity: 0, y: 5 }}
							animate={{ opacity: 1, y: 0 }}
							transition={{ delay: i * 0.03 }}
							className={`bento-card border-l-4 ${status === 'passed' ? 'border-l-green-500' :
									status === 'failed' ? 'border-l-red-500' : 'border-l-surface-border'
								}`}
						>
							<div className="flex items-start justify-between gap-4">
								<div className="flex-1 min-w-0">
									<code className="text-sm font-mono text-accent-light break-all">$ {test.cmd}</code>
									<div className="text-xs text-text-muted mt-1">Attendu : {test.expected}</div>
									<div className="text-xs text-text-muted">💡 {test.hint}</div>
									{status === 'failed' && (
										<div className="text-xs text-red-400 mt-1">
											→ Vérifie le module correspondant et isole le problème
										</div>
									)}
								</div>
								<div className="flex gap-1 shrink-0">
									<button
										onClick={() => toggleTest(test.cmd, status === 'passed' ? null : 'passed')}
										className={`w-8 h-8 rounded-lg text-xs font-bold transition-all ${status === 'passed' ? 'bg-green-500/20 text-green-400 border border-green-500/30' : 'bg-surface text-text-muted border border-surface-border'
											}`}
										title="Marquer comme passé"
									>✓</button>
									<button
										onClick={() => toggleTest(test.cmd, status === 'failed' ? null : 'failed')}
										className={`w-8 h-8 rounded-lg text-xs font-bold transition-all ${status === 'failed' ? 'bg-red-500/20 text-red-400 border border-red-500/30' : 'bg-surface text-text-muted border border-surface-border'
											}`}
										title="Marquer comme échoué"
									>✗</button>
								</div>
							</div>
							<input
								value={note}
								onChange={e => setNote(test.cmd, e.target.value)}
								className="mt-2 w-full bg-surface border border-surface-border rounded-lg px-3 py-1.5 text-xs text-text-secondary
                         focus:outline-none focus:border-accent/40 placeholder:text-text-muted"
								placeholder="Notes..."
							/>
						</motion.div>
					)
				})}
			</div>
		</div>
	)
}
