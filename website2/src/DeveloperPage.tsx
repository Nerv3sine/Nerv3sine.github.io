import TriangleTransition from './TriangleTransition'
import './App.css'

const keepPatternVisible = () => undefined

function DeveloperPage() {
  return (
    <main className="developer-page">
      <TriangleTransition direction="cover" onComplete={keepPatternVisible} animate={false} />
    </main>
  )
}

export default DeveloperPage
