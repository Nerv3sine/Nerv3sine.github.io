import TriangleTransition from './TriangleTransition'
import './App.css'

const keepPatternVisible = () => undefined

function DeveloperPage() {
  return (
    <main className="developer-page">
      <TriangleTransition direction="cover" onComplete={keepPatternVisible} animate={false} />
      <div className="developer-glass-row" aria-hidden="true">
        <div className="developer-glass-panel" />
        <div className="developer-glass-panel" />
        <div className="developer-glass-panel" />
        <div className="developer-glass-panel" />
      </div>
    </main>
  )
}

export default DeveloperPage
