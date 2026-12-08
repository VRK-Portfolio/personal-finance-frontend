import './App.css'
import { useRoutes } from 'react-router'
import { routes } from './routes'

function App() {
  return (
    <>
      <main>
        {useRoutes(routes)}
      </main>
    </>
  )
}

export default App
