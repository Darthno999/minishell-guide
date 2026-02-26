# Minishell Guide — 42

Guide interactif pour le projet **minishell** de l'école 42.

## 🚀 Installation & lancement

```bash
cd minishell_guide
npm install
npm run dev
```

L'application s'ouvre sur `http://localhost:5173`.

## 📦 Stack

- **React 18** + **Vite 5**
- **Tailwind CSS 3** (design "Monochrome Kinetic Bento")
- **Framer Motion 11** (animations + transitions)
- **react-router-dom 6** (navigation)
- **localStorage** (persistance automatique)

## 🏗 Structure

```
src/
├── main.jsx              # Point d'entrée React
├── App.jsx               # Router (12 routes)
├── index.css             # Tailwind + design system
├── hooks/
│   └── useLocalStorage.js # Hooks de persistance
├── components/
│   └── Layout.jsx        # Sidebar + topbar + transitions
└── pages/
    ├── Dashboard.jsx     # Accueil + progression
    ├── Pipeline.jsx      # Vue d'ensemble Lexer→Executor
    ├── Lexer.jsx         # Simulateur de tokenisation
    ├── Parser.jsx        # Visualisation de structure
    ├── Expander.jsx      # Simulateur d'expansion
    ├── Executor.jsx      # Process graph
    ├── FdRedirections.jsx # Simulateur FD routing
    ├── Builtins.jsx      # Spécifications comportementales
    ├── Signaux.jsx       # Matrice état × signal
    ├── Tests.jsx         # Bibliothèque de tests
    ├── Roadmap.jsx       # Guide de réalisation
    └── DebugToolkit.jsx  # Méthode de debugging
```

## 💾 Persistance

Toutes les données sont sauvegardées automatiquement dans `localStorage` :
- Progression des modules
- Statut de la roadmap
- Résultats des tests (passé/échoué)
- Notes personnelles
- Préférence "réduire les animations"

## ♿ Accessibilité

- Support `prefers-reduced-motion` + toggle manuel
- Navigation responsive (sidebar mobile avec hamburger)
- Contraste élevé (thème sombre)

## ⚠️ Anti-solution

Ce guide **n'est pas** une solution minishell. Il fournit :
- Concepts et schémas mentaux
- Invariants et comportements attendus
- Matrices de tests et cas limites
- Méthodologie de debugging

Aucun code C complet ni algorithme détaillé n'est fourni.
