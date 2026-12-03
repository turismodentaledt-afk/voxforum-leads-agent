export default function Message({ title, text }: { title: string; text: string }) {
  return (
    <main className="center-page">
      <div className="card card-narrow" style={{ textAlign: 'center' }}>
        <h1 className="h1">{title}</h1>
        <p className="muted">{text}</p>
      </div>
    </main>
  )
}
