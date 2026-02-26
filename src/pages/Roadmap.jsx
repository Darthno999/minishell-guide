import { motion } from 'framer-motion'
import { useProgress } from '../hooks/useLocalStorage'

const ROADMAP_ITEMS = [
	{
		id: 'r1',
		title: '1. Lecture du sujet',
		dod: 'Tous les comportements à reproduire sont listés. Checklist des fonctions autorisées vérifiée.',
		risks: 'Oublier un comportement → le découvrir en éval',
		tests: 'Relire le PDF, lister les builtins, les opérateurs, les cas d\'erreur',
		details: 'Faire une checklist exhaustive de chaque exigence du sujet. Comparer avec bash pour les zones floues.',
	},
	{
		id: 'r2',
		title: '2. Boucle principale + prompt + historique',
		dod: 'readline fonctionne, prompt s\'affiche, historique (flèches) marche, Ctrl-D quitte.',
		risks: 'Fuites mémoire avec readline (utiliser rl_clear_history)',
		tests: 'Lancer le shell, taper des commandes, naviguer dans l\'historique, Ctrl-D',
		details: 'Commencer avec une boucle qui lit, affiche, puis free. Vérifier avec valgrind dès le début.',
	},
	{
		id: 'r3',
		title: '3. Lexer stable',
		dod: 'Tokenisation correcte de tous les cas : mots, opérateurs, quotes simples/doubles, erreurs de syntaxe.',
		risks: 'Gestion des quotes collées, échappement prématuré',
		tests: 'Utiliser le simulateur Lexer de ce guide. Tester : echo"hello", \'a\'"b"c, << EOF',
		details: 'Le lexer est la base. Un lexer fragile = tout le reste casse. Tester abondamment avant de passer au parser.',
	},
	{
		id: 'r4',
		title: '4. Parser stable',
		dod: 'Structure de commandes correcte : argv, redirections, pipes. Erreurs syntaxe détectées.',
		risks: 'Oublier que les redirections peuvent être n\'importe où : > out echo hello',
		tests: 'Utiliser le simulateur Parser. Tester les cas limites : |, ls |, > >, << EOF cat | wc',
		details: 'Le parser transforme la liste de tokens en structure. Pas d\'exécution ici, juste la représentation.',
	},
	{
		id: 'r5',
		title: '5. Expander (quotes + $ + $?)',
		dod: '$VAR résolu. $? mis à jour. Quotes simples = littéral. Quotes doubles = expansion $.',
		risks: '$? non mis à jour après chaque commande. $ seul mal géré.',
		tests: 'Utiliser le simulateur Expander. echo "$USER" vs echo \'$USER\'. echo $? après erreurs.',
		details: 'L\'expansion se fait après le parsing, sur les tokens. Le résultat modifie les argv et les cibles de redir.',
	},
	{
		id: 'r6',
		title: '6. Exécution simple (commande seule)',
		dod: 'fork/exec/wait marche. PATH résolu. Erreurs 127/126 gérées. Builtins simples (echo, pwd, env).',
		risks: 'Oublier de close les FD. Ne pas gérer correctement les chemins absolus/relatifs.',
		tests: 'ls, /bin/ls, echo hello, nonexistent_cmd (→ 127), /etc/passwd (→ 126)',
		details: 'Commencer par exécuter une seule commande externe, puis ajouter les builtins un par un.',
	},
	{
		id: 'r7',
		title: '7. Redirections',
		dod: '<, >, >> et << fonctionnent. Ordre des redirections respecté. Fichiers créés/tronqués correctement.',
		risks: 'Oublier O_TRUNC pour >, mauvais ordre de dup2, FD leaks',
		tests: '> out echo hi, >> log echo line, cat < file, << EOF cat, > a > b echo x',
		details: 'Les redirections sont appliquées avant exec. L\'ordre d\'application = l\'ordre dans la ligne.',
	},
	{
		id: 'r8',
		title: '8. Pipes multi-commandes + gestion FD',
		dod: 'N commandes en pipeline fonctionnent. Pas de hang. Tous les FD fermés.',
		risks: 'FD leaks → hang. Oublier de fermer les bouts du pipe dans le parent.',
		tests: 'echo a | cat, echo a | cat | cat | cat, cat /dev/urandom | head -c 10 | wc -c',
		details: 'Pour N commandes : N-1 pipes. Chaque enfant ferme les bouts qu\'il n\'utilise pas. Le parent ferme tout.',
	},
	{
		id: 'r9',
		title: '9. Builtins complets',
		dod: 'echo -n, cd, pwd, export, unset, env, exit — tous avec cas limites gérés.',
		risks: 'cd ne met pas à jour PWD/OLDPWD. exit ne gère pas modulo 256. export avec noms invalides.',
		tests: 'Voir la page Builtins de ce guide pour la liste complète.',
		details: 'Les builtins s\'exécutent dans le parent sauf dans un pipe. Tester chaque builtin isolément puis en pipe.',
	},
	{
		id: 'r10',
		title: '10. Signaux (prompt / heredoc / enfant)',
		dod: 'Ctrl-C, Ctrl-\\, Ctrl-D corrects dans les 3 états. Pas de signal qui tue le shell.',
		risks: 'Le handler SIGINT du parent interfère avec l\'enfant. readline et signaux = complexe.',
		tests: 'Voir la page Signaux — tester CHAQUE cellule de la matrice état × signal.',
		details: 'Les signaux sont le point le plus subtil. Utiliser sigaction, pas signal. Tester après chaque changement.',
	},
	{
		id: 'r11',
		title: '11. Stabilisation & nettoyage',
		dod: '0 leaks (valgrind). 0 FD leaks. Tous les tests passent. Non-régression vérifiée.',
		risks: 'Corriger un bug → en introduire un autre. Oublier des free dans les chemins d\'erreur.',
		tests: 'Valgrind sur tous les scénarios. ls -la /proc/$$/fd. Relancer tous les tests.',
		details: 'Dernière phase : stabiliser, nettoyer, vérifier que rien n\'a régressé. Passer le minishell tester.',
	},
]

export default function Roadmap() {
	const [progress, setProgress] = useProgress()

	function toggleCheck(id) {
		setProgress(prev => ({
			...prev,
			roadmapChecks: {
				...prev.roadmapChecks,
				[id]: prev.roadmapChecks?.[id] === 'done' ? 'todo' :
					prev.roadmapChecks?.[id] === 'inprogress' ? 'done' : 'inprogress',
			},
		}))
	}

	const STATUS_STYLES = {
		todo: 'border-l-surface-border',
		inprogress: 'border-l-yellow-500',
		done: 'border-l-green-500',
	}

	const STATUS_LABELS = {
		todo: '○ À faire',
		inprogress: '◐ En cours',
		done: '● Terminé',
	}

	const completedCount = ROADMAP_ITEMS.filter(item => progress.roadmapChecks?.[item.id] === 'done').length

	return (
		<div className="space-y-6">
			<div>
				<h1 className="section-title">Roadmap</h1>
				<p className="section-subtitle">Guide de réalisation pas à pas — clique pour changer le statut</p>
			</div>

			{/* Progress */}
			<div className="bento-card">
				<div className="flex items-center justify-between mb-2">
					<span className="text-sm font-medium">Avancement global</span>
					<span className="text-sm text-accent">{completedCount}/{ROADMAP_ITEMS.length}</span>
				</div>
				<div className="w-full h-2 bg-surface rounded-full overflow-hidden">
					<motion.div
						className="h-full accent-gradient rounded-full"
						animate={{ width: `${(completedCount / ROADMAP_ITEMS.length) * 100}%` }}
					/>
				</div>
			</div>

			{/* Roadmap items */}
			<div className="space-y-3">
				{ROADMAP_ITEMS.map((item, i) => {
					const status = progress.roadmapChecks?.[item.id] || 'todo'
					return (
						<motion.div
							key={item.id}
							initial={{ opacity: 0, x: -10 }}
							animate={{ opacity: 1, x: 0 }}
							transition={{ delay: i * 0.05 }}
							className={`bento-card border-l-4 cursor-pointer ${STATUS_STYLES[status]}`}
							onClick={() => toggleCheck(item.id)}
						>
							<div className="flex items-start justify-between gap-4">
								<div className="flex-1">
									<div className="flex items-center gap-2 mb-1">
										<h3 className={`font-semibold ${status === 'done' ? 'text-green-400 line-through' : 'text-text-primary'}`}>
											{item.title}
										</h3>
										<span className={`text-xs px-2 py-0.5 rounded-full ${status === 'done' ? 'bg-green-500/15 text-green-400' :
												status === 'inprogress' ? 'bg-yellow-500/15 text-yellow-400' : 'bg-surface text-text-muted'
											}`}>
											{STATUS_LABELS[status]}
										</span>
									</div>
									<p className="text-sm text-text-secondary mt-1">{item.details}</p>

									<div className="grid md:grid-cols-3 gap-3 mt-3">
										<div className="p-2 rounded-lg bg-surface">
											<div className="text-xs font-semibold text-green-400 mb-1">✓ Definition of Done</div>
											<p className="text-xs text-text-muted">{item.dod}</p>
										</div>
										<div className="p-2 rounded-lg bg-surface">
											<div className="text-xs font-semibold text-red-400 mb-1">⚠ Risques</div>
											<p className="text-xs text-text-muted">{item.risks}</p>
										</div>
										<div className="p-2 rounded-lg bg-surface">
											<div className="text-xs font-semibold text-blue-400 mb-1">🧪 Tests associés</div>
											<p className="text-xs text-text-muted">{item.tests}</p>
										</div>
									</div>
								</div>
							</div>
						</motion.div>
					)
				})}
			</div>
		</div>
	)
}
