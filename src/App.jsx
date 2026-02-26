import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import Pipeline from './pages/Pipeline'
import Lexer from './pages/Lexer'
import Parser from './pages/Parser'
import Expander from './pages/Expander'
import Executor from './pages/Executor'
import FdRedirections from './pages/FdRedirections'
import Builtins from './pages/Builtins'
import Signaux from './pages/Signaux'
import Tests from './pages/Tests'
import Roadmap from './pages/Roadmap'
import DebugToolkit from './pages/DebugToolkit'

export default function App() {
	return (
		<Routes>
			<Route element={<Layout />}>
				<Route index element={<Dashboard />} />
				<Route path="pipeline" element={<Pipeline />} />
				<Route path="lexer" element={<Lexer />} />
				<Route path="parser" element={<Parser />} />
				<Route path="expander" element={<Expander />} />
				<Route path="executor" element={<Executor />} />
				<Route path="fd-redirections" element={<FdRedirections />} />
				<Route path="builtins" element={<Builtins />} />
				<Route path="signaux" element={<Signaux />} />
				<Route path="tests" element={<Tests />} />
				<Route path="roadmap" element={<Roadmap />} />
				<Route path="debug" element={<DebugToolkit />} />
			</Route>
		</Routes>
	)
}
