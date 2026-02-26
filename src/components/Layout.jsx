import { useState } from 'react'
import { Outlet, NavLink, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { usePreferences } from '../hooks/useLocalStorage'

const NAV_ITEMS = [
	{ to: '/', label: 'Dashboard', icon: '⌘' },
	{ to: '/pipeline', label: 'Pipeline Shell', icon: '⚙' },
	{ to: '/lexer', label: 'Lexer', icon: '✂' },
	{ to: '/parser', label: 'Parser', icon: '🌳' },
	{ to: '/expander', label: 'Expander', icon: '↔' },
	{ to: '/executor', label: 'Executor', icon: '▶' },
	{ to: '/fd-redirections', label: 'FD & Redirections', icon: '📁' },
	{ to: '/builtins', label: 'Builtins', icon: '🔧' },
	{ to: '/signaux', label: 'Signaux', icon: '⚡' },
	{ to: '/tests', label: 'Tests', icon: '✓' },
	{ to: '/roadmap', label: 'Roadmap', icon: '🗺' },
	{ to: '/debug', label: 'Debug Toolkit', icon: '🔍' },
]

export default function Layout() {
	const [sidebarOpen, setSidebarOpen] = useState(false)
	const [prefs, setPrefs] = usePreferences()
	const location = useLocation()

	return (
		<div className="flex min-h-screen">
			{/* Mobile overlay */}
			<AnimatePresence>
				{sidebarOpen && (
					<motion.div
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						exit={{ opacity: 0 }}
						onClick={() => setSidebarOpen(false)}
						className="fixed inset-0 bg-black/60 z-40 lg:hidden"
					/>
				)}
			</AnimatePresence>

			{/* Sidebar */}
			<aside className={`
        fixed top-0 left-0 h-full w-64 bg-surface-card border-r border-surface-border
        z-50 flex flex-col transition-transform duration-200
        lg:translate-x-0 lg:static lg:z-auto
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
				<div className="p-5 border-b border-surface-border">
					<h1 className="text-lg font-bold text-text-primary flex items-center gap-2">
						<span className="w-8 h-8 rounded-lg accent-gradient flex items-center justify-center text-white text-sm font-bold">m</span>
						Minishell Guide
					</h1>
					<p className="text-xs text-text-muted mt-1">Guide interactif — 42</p>
				</div>

				<nav className="flex-1 overflow-y-auto py-3 px-3 space-y-0.5">
					{NAV_ITEMS.map(item => (
						<NavLink
							key={item.to}
							to={item.to}
							end={item.to === '/'}
							onClick={() => setSidebarOpen(false)}
							className={({ isActive }) =>
								`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150
                ${isActive
									? 'bg-accent/15 text-accent-light border border-accent/20'
									: 'text-text-secondary hover:text-text-primary hover:bg-surface-hover border border-transparent'
								}`
							}
						>
							<span className="text-base w-5 text-center">{item.icon}</span>
							{item.label}
						</NavLink>
					))}
				</nav>

				<div className="p-4 border-t border-surface-border">
					<label className="flex items-center gap-2 text-xs text-text-muted cursor-pointer">
						<input
							type="checkbox"
							checked={prefs.reducedMotion}
							onChange={e => setPrefs({ ...prefs, reducedMotion: e.target.checked })}
							className="rounded border-surface-border accent-accent"
						/>
						Réduire les animations
					</label>
				</div>
			</aside>

			{/* Main content */}
			<div className="flex-1 flex flex-col min-w-0">
				{/* Topbar */}
				<header className="h-14 border-b border-surface-border bg-surface-card/80 backdrop-blur-sm 
                          flex items-center px-4 lg:px-6 sticky top-0 z-30">
					<button
						onClick={() => setSidebarOpen(true)}
						className="lg:hidden p-2 -ml-2 rounded-lg hover:bg-surface-hover transition-colors mr-3"
					>
						<svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" className="text-text-secondary">
							<rect y="3" width="20" height="2" rx="1" />
							<rect y="9" width="20" height="2" rx="1" />
							<rect y="15" width="20" height="2" rx="1" />
						</svg>
					</button>
					<div className="text-sm text-text-muted">
						{NAV_ITEMS.find(n => n.to === location.pathname)?.label || 'Minishell Guide'}
					</div>
					<div className="ml-auto flex items-center gap-2">
						<span className="tag">bash-like</span>
					</div>
				</header>

				{/* Page content */}
				<main className="flex-1 p-4 lg:p-8 overflow-y-auto">
					<AnimatePresence mode="wait">
						<motion.div
							key={location.pathname}
							initial={prefs.reducedMotion ? {} : { opacity: 0, y: 8 }}
							animate={{ opacity: 1, y: 0 }}
							exit={prefs.reducedMotion ? {} : { opacity: 0, y: -8 }}
							transition={{ duration: 0.2 }}
						>
							<Outlet />
						</motion.div>
					</AnimatePresence>
				</main>
			</div>
		</div>
	)
}
