import PageHeader from '@/components/ui/PageHeader';

export default function LegalPage({ title, sections }) {
  return (
    <>
      <PageHeader title={title} subtitle="Last updated: January 2026" crumbs={[{ label: title }]} />
      <div className="container-x max-w-3xl py-14">
        {sections.map(([h, t]) => (
          <section key={h} className="mb-10">
            <h2 className="text-2xl font-semibold">{h}</h2>
            <p className="mt-3 leading-relaxed text-ink-soft">{t}</p>
          </section>
        ))}
      </div>
    </>
  );
}
