import { useState } from 'react'
import { motion } from 'framer-motion'

const STAGES = [
	{
		id: 'input',
		title: 'Entrée',
		desc: 'Ligne brute saisie par l\'utilisateur (via readline)',
		io: 'string (ex: \'echo "hello" | wc -l\')',
		color: 'border-gray-500',
	},
	{
		id: 'lexer',
		title: 'Lexer (Tokenisation)',
		desc: 'Découpe la ligne en tokens : mots, opérateurs (|, <, >, >>, <<), gestion des quotes.',
		io: 'string → liste de tokens [{type, value}]',
		invariants: [
			'Chaque caractère appartient à exactement un token',
			'Les quotes appairées encapsulent tout leur contenu en un seul token',
			'Les opérateurs (|, <, >, >>, <<) sont des tokens séparés',
		],
		errors: ['Quote non fermée → erreur syntaxe', 'Opérateur en fin de ligne → erreur'],
		color: 'border-blue-500',
	},
	{
		id: 'parser',
		title: 'Parser (Structuration)',
		desc: 'Transforme la liste de tokens en une structure exploitable (AST minimal ou liste de commandes pipeline).',
		io: 'tokens → structure {cmds: [{argv, redirections}], pipes}',
		invariants: [
			'Chaque commande a un argv (possiblement vide si que des redirections)',
			'Les redirections sont attachées à la commande à laquelle elles appartiennent',
			'L\'ordre des redirections est celui de la ligne originale',
		],
		errors: ['| sans commande avant/après', 'Redirection sans fichier cible'],
		color: 'border-green-500',
	},
	{
		id: 'expander',
		title: 'Expander (Expansion)',
		desc: 'Résout les variables ($VAR, $?) et applique les règles de quoting.',
		io: 'structure avec $VAR → structure avec valeurs résolues',
		invariants: [
			'Simple quotes : aucune expansion, tout est littéral',
			'Double quotes : expansion de $VAR, pas de word splitting',
			'$? = exit status de la dernière commande exécutée',
		],
		errors: ['Variable indéfinie → chaîne vide (pas d\'erreur)', '$? non mis à jour correctement'],
		color: 'border-yellow-500',
	},
	{
		id: 'executor',
		title: 'Executor (Exécution)',
		desc: 'Exécute chaque commande : builtins directement, externes via fork/exec/wait. Gère les pipes et redirections.',
		io: 'structure → exécution + exit status',
		invariants: [
			'Les builtins s\'exécutent dans le processus parent (sauf dans un pipe)',
			'Les externes utilisent fork → exec → wait',
			'Tous les FD ouverts doivent être fermés proprement',
			'$? est mis à jour après chaque commande',
		],
		errors: ['Commande introuvable → exit 127', 'Permission refusée → exit 126', 'FD leaks → hangs'],
		color: 'border-red-500',
	},
]

export default function Pipeline() {
	const [activeStage, setActiveStage] = useState(null)

	return (
		<div className="space-y-6">
			<div>
				<h1 className="section-title">Pipeline Shell</h1>
				<p className="section-subtitle">
					La structure mentale fondamentale : Lexer → Parser → Expander → Executor
				</p>
			</div>

			<div className="bento-card">
				<p className="text-sm text-text-secondary mb-4">
					<strong className="text-accent-light">Référence bash-like :</strong> l'objectif est de reproduire le comportement
					attendu par le sujet, en s'aidant de bash pour vérifier les cas limites.
					Ce n'est pas une compatibilité POSIX parfaite, mais un ensemble de comportements précis à respecter.
				</p>
				<p className="text-sm text-text-secondary">
					<strong>Important :</strong> minishell = gérer correctement les cas limites.
					Le pipeline ci-dessous montre le flux général ; chaque module détaille les pièges.
				</p>
			</div>

			{/* Pipeline visualization */}
			<div className="flex flex-col gap-3">
				{STAGES.map((stage, i) => (
					<div key={stage.id}>
						<motion.div
							whileHover={{ scale: 1.01 }}
							whileTap={{ scale: 0.99 }}
							onClick={() => setActiveStage(activeStage === stage.id ? null : stage.id)}
							className={`bento-card cursor-pointer border-l-4 ${stage.color}`}
						>
							<div className="flex items-center justify-between">
								<div>
									<h3 className="font-bold text-text-primary">{stage.title}</h3>
									<p className="text-sm text-text-secondary mt-1">{stage.desc}</p>
								</div>
								<span className="text-text-muted text-xl">{activeStage === stage.id ? '−' : '+'}</span>
							</div>

							{activeStage === stage.id && (
								<motion.div
									initial={{ height: 0, opacity: 0 }}
									animate={{ height: 'auto', opacity: 1 }}
									className="mt-4 space-y-3 border-t border-surface-border pt-4"
								>
									<div>
										<span className="text-xs font-semibold text-accent-light uppercase tracking-wider">Entrée/Sortie</span>
										<p className="text-sm font-mono text-text-secondary mt-1">{stage.io}</p>
									</div>
									{stage.invariants && (
										<div>
											<span className="text-xs font-semibold text-green-400 uppercase tracking-wider">Invariants</span>
											<ul className="mt-1 space-y-1">
												{stage.invariants.map((inv, j) => (
													<li key={j} className="text-sm text-text-secondary flex items-start gap-2">
														<span className="text-green-400 mt-0.5">✓</span> {inv}
													</li>
												))}
											</ul>
										</div>
									)}
									{stage.errors && (
										<div>
											<span className="text-xs font-semibold text-red-400 uppercase tracking-wider">Erreurs typiques</span>
											<ul className="mt-1 space-y-1">
												{stage.errors.map((err, j) => (
													<li key={j} className="text-sm text-text-secondary flex items-start gap-2">
														<span className="text-red-400 mt-0.5">✗</span> {err}
													</li>
												))}
											</ul>
										</div>
									)}
								</motion.div>
							)}
						</motion.div>

						{i < STAGES.length - 1 && (
							<div className="flex justify-center py-1">
								<motion.div
									animate={{ y: [0, 4, 0] }}
									transition={{ repeat: Infinity, duration: 1.5 }}
									className="text-text-muted text-lg"
								>
									↓
								</motion.div>
							</div>
						)}
					</div>
				))}
			</div>

			<div className="bento-card">
				<h3 className="font-semibold mb-2">💡 Conseil</h3>
				<p className="text-sm text-text-secondary">
					Implémente chaque étape de manière isolée avec des tests unitaires avant de connecter le pipeline.
					Un lexer solide → un parser fiable → un expander prévisible → un executor propre.
					À vérifier dans ton <code className="text-accent-light">minishell.pdf</code> pour les comportements exacts attendus.
				</p>
			</div>
		</div>
	)
}
