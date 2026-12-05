export default function ResearchTab({ on, html }) {
  return (
    <div
      className={'tabpane' + (on ? ' on' : '')}
      data-t="research"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}
