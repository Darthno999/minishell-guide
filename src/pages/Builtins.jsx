import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

const BUILTINS = [
	{
		name: 'echo',
		synopsis: 'echo [-n] [texte ...]',
		contrat: 'Affiche les arguments séparés par des espaces, suivis d\'un saut de ligne.',
		options: '-n : supprime le saut de ligne final.',
		casLimites: [
			'echo (sans argument) → affiche juste un \\n',
			'echo -n → rien du tout (pas de \\n)',
			'echo -n -n -n hello → "hello" sans \\n',
			'echo -nnnnn hello → "hello" sans \\n (flags combinés)',
			'echo -n -a hello → "-a hello" (flag invalide = argument)',
			'echo hello    world → "hello world" (espaces multiples réduits par le shell, pas echo)',
		],
		pieges: [
			'Seule l\'option -n est gérée. Pas de -e, -E, etc.',
			'Plusieurs -n consécutifs sont valides',
			'-n doit être le premier argument pour être traité comme une option',
		],
		testsMinimaux: [
			'echo hello',
			'echo -n hello',
			'echo -nnnnn hello',
			'echo ""',
			'echo -n',
			'echo $?',
		],
	},
	{
		name: 'cd',
		synopsis: 'cd [chemin]',
		contrat: 'Change le répertoire courant.',
		options: null,
		casLimites: [
			'cd (sans argument) → $HOME',
			'cd ~ → pas forcément requis (vérifier le sujet)',
			'cd /nonexistent → erreur, aucun changement',
			'cd /tmp → changer aussi $PWD et $OLDPWD',
			'cd - → retour au $OLDPWD (bash-like, vérifier si requis)',
		],
		pieges: [
			'cd doit mettre à jour $PWD et $OLDPWD',
			'cd s\'exécute dans le parent (sinon aucun effet)',
			'cd dans un pipe → fork → le changement de répertoire est perdu',
			'trop d\'arguments → erreur',
		],
		testsMinimaux: [
			'cd /tmp && pwd',
			'cd',
			'cd nonexistent',
			'cd /tmp && cd - && pwd',
		],
	},
	{
		name: 'pwd',
		synopsis: 'pwd',
		contrat: 'Affiche le répertoire de travail courant.',
		options: 'Aucune option. (pas de -L/-P)',
		casLimites: [
			'pwd après cd → doit refléter le changement',
			'pwd dans un pipe → fonctionne normalement',
		],
		pieges: [
			'Pas de gestion de liens symboliques requise (sauf si le sujet le précise)',
			'Utiliser getcwd() ou la variable $PWD maintenue',
		],
		testsMinimaux: [
			'pwd',
			'cd /tmp && pwd',
		],
	},
	{
		name: 'export',
		synopsis: 'export [NAME[=VALUE] ...]',
		contrat: 'Sans arguments : affiche les variables exportées. Avec arguments : ajoute/modifie une variable d\'environnement.',
		options: 'Sans options.',
		casLimites: [
			'export → liste triée (comme bash : declare -x VAR="val")',
			'export VAR=hello → crée/modifie VAR',
			'export VAR → exporte sans valeur (VAR existe dans env)',
			'export 1VAR=x → erreur (nom invalide, commence par chiffre)',
			'export VAR=a VAR=b → VAR vaut b',
			'export ""=val → erreur (nom vide)',
		],
		pieges: [
			'Le nom doit être [a-zA-Z_][a-zA-Z0-9_]*',
			'export sans = : la variable existe mais n\'a pas de valeur visible dans env',
			'L\'affichage trié par export sans argument',
			'Gestion du caractère = dans la valeur : export V=a=b → V vaut "a=b"',
		],
		testsMinimaux: [
			'export',
			'export TEST=hello && env | grep TEST',
			'export 42INVALID=x',
			'export A=1 B=2 && echo $A $B',
		],
	},
	{
		name: 'unset',
		synopsis: 'unset [NAME ...]',
		contrat: 'Supprime une ou plusieurs variables d\'environnement.',
		options: 'Sans options.',
		casLimites: [
			'unset VAR → supprime VAR de l\'environnement',
			'unset NONEXISTENT → pas d\'erreur (silencieux)',
			'unset PATH → supprime PATH (commandes externes ne marchent plus !)',
		],
		pieges: [
			'unset sans argument → rien ne se passe, pas d\'erreur',
			'Attention à unset PATH : c\'est valide mais casse les exec',
			'Noms invalides → erreur',
		],
		testsMinimaux: [
			'export T=1 && unset T && echo $T',
			'unset',
			'unset NONEXISTENT',
		],
	},
	{
		name: 'env',
		synopsis: 'env',
		contrat: 'Affiche toutes les variables d\'environnement.',
		options: 'Sans options ni arguments.',
		casLimites: [
			'env avec arguments → erreur ou ignoré (vérifier le sujet)',
			'L\'affichage est au format VAR=VALUE, une par ligne',
		],
		pieges: [
			'Ne pas oublier les variables ajoutées par export',
			'Les variables sans valeur (export VAR sans =) peuvent ne pas apparaître dans env',
		],
		testsMinimaux: [
			'env',
			'export X=42 && env | grep X',
		],
	},
	{
		name: 'exit',
		synopsis: 'exit [n]',
		contrat: 'Quitte minishell avec le code n (ou le dernier $?).',
		options: null,
		casLimites: [
			'exit → quitte avec $?',
			'exit 0 → quitte avec 0',
			'exit 42 → quitte avec 42',
			'exit 256 → quitte avec 0 (modulo 256)',
			'exit -1 → quitte avec 255',
			'exit abc → erreur "numeric argument required", quitte avec 2',
			'exit 1 2 → erreur "too many arguments", ne quitte PAS',
		],
		pieges: [
			'exit avec argument non numérique : exit code = 2',
			'exit avec trop d\'arguments : affiche l\'erreur mais NE quitte PAS',
			'exit dans un pipe → exécuté dans un fork, le parent ne quitte pas',
			'Afficher "exit" sur stderr/stdout avant de quitter (comme bash)',
			'Les valeurs sont tronquées modulo 256 : exit 256 → 0',
		],
		testsMinimaux: [
			'exit',
			'exit 42',
			'exit abc',
			'exit 1 2',
			'exit -1',
			'exit 999',
		],
	},
]

export default function Builtins() {
	const [active, setActive] = useState('echo')
	const builtin = BUILTINS.find(b => b.name === active)

	return (
		<div className="space-y-6">
			<div>
				<h1 className="section-title">Builtins</h1>
				<p className="section-subtitle">Spécification comportementale et tests pour chaque builtin</p>
			</div>

			{/* Builtin tabs */}
			<div className="flex flex-wrap gap-2">
				{BUILTINS.map(b => (
					<button
						key={b.name}
						onClick={() => setActive(b.name)}
						className={`btn-secondary text-sm font-mono ${active === b.name ? 'border-accent text-accent-light bg-accent/10' : ''
							}`}
					>
						{b.name}
					</button>
				))}
			</div>

			<AnimatePresence mode="wait">
				{builtin && (
					<motion.div
						key={builtin.name}
						initial={{ opacity: 0, y: 8 }}
						animate={{ opacity: 1, y: 0 }}
						exit={{ opacity: 0, y: -8 }}
						className="space-y-4"
					>
						{/* Synopsis */}
						<div className="bento-card">
							<div className="flex items-center gap-3 mb-3">
								<code className="text-xl font-mono font-bold text-accent-light">{builtin.name}</code>
								<span className="tag">{builtin.name === 'echo' || builtin.name === 'cd' || builtin.name === 'exit' ? 'critique' : 'standard'}</span>
							</div>
							<div className="bg-surface rounded-xl p-3 font-mono text-sm text-text-secondary mb-2">
								{builtin.synopsis}
							</div>
							<p className="text-sm text-text-secondary">{builtin.contrat}</p>
							{builtin.options && (
								<p className="text-sm text-text-muted mt-1"><strong>Options :</strong> {builtin.options}</p>
							)}
						</div>

						{/* Cas limites */}
						<div className="bento-card">
							<h3 className="font-semibold text-yellow-400 mb-2">🎯 Cas limites à tester</h3>
							<ul className="space-y-1">
								{builtin.casLimites.map((c, i) => (
									<li key={i} className="text-sm text-text-secondary flex items-start gap-2">
										<span className="text-yellow-400 mt-0.5 shrink-0">•</span>
										<code className="font-mono text-xs bg-surface rounded px-1 py-0.5 break-all">{c}</code>
									</li>
								))}
							</ul>
						</div>

						{/* Pièges */}
						<div className="bento-card">
							<h3 className="font-semibold text-red-400 mb-2">⚠️ Pièges fréquents</h3>
							<ul className="space-y-1">
								{builtin.pieges.map((p, i) => (
									<li key={i} className="text-sm text-text-secondary flex items-start gap-2">
										<span className="text-red-400 mt-0.5 shrink-0">✗</span> {p}
									</li>
								))}
							</ul>
						</div>

						{/* Tests */}
						<div className="bento-card">
							<h3 className="font-semibold text-green-400 mb-2">✅ Tests minimaux</h3>
							<div className="space-y-1">
								{builtin.testsMinimaux.map((t, i) => (
									<div key={i} className="bg-surface rounded-lg p-2 font-mono text-sm text-accent-light">
										$ {t}
									</div>
								))}
							</div>
						</div>
					</motion.div>
				)}
			</AnimatePresence>
		</div>
	)
}
