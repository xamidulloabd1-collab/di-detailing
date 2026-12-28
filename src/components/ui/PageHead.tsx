export function PageHead({ title, intro }: { title: string; intro?: string }) {
  return (
    <div className="wrap pb-10 pt-32 md:pt-40">
      <h1 className="h1">{title}</h1>
      {intro && <p className="lead mt-4">{intro}</p>}
    </div>
  );
}
