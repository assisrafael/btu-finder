export function Header({ kicker, title }: { kicker: string; title: string }) {
  return (
    <header class="header">
      <p class="kicker">{kicker}</p>
      <h1>{title}</h1>
    </header>
  );
}
