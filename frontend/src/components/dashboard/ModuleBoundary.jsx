import { Component } from "react"

export default class ModuleBoundary extends Component {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <section className="workspace panel" role="alert">
        <h2>We couldn’t open this module</h2>
        <p>Check your connection and reload the page. Unsaved form entries may be lost.</p>
        <button onClick={() => window.location.reload()}>Reload workspace</button>
      </section>
    )
  }
}
