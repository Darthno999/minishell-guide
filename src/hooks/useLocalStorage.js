import { useState, useEffect } from 'react'

export function useLocalStorage(key, initialValue) {
	const [value, setValue] = useState(() => {
		try {
			const item = localStorage.getItem(key)
			return item ? JSON.parse(item) : initialValue
		} catch { return initialValue }
	})

	useEffect(() => {
		try { localStorage.setItem(key, JSON.stringify(value)) }
		catch { /* quota exceeded */ }
	}, [key, value])

	return [value, setValue]
}

export function useProgress() {
	return useLocalStorage('minishell-progress', {
		completedModules: [],
		roadmapChecks: {},
		testResults: {},
		notes: {},
		quizResults: {},
	})
}

export function usePreferences() {
	return useLocalStorage('minishell-prefs', {
		reducedMotion: false,
	})
}
