// Renders one or more JSON-LD objects. Escapes "<" so content cannot break out
// of the script tag.
export default function JsonLd({ data }) {
  const nodes = Array.isArray(data) ? data : [data];
  return (
    <>
      {nodes.filter(Boolean).map((node, i) => (
        <script
          key={i}
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(node).replace(/</g, "\\u003c"),
          }}
        />
      ))}
    </>
  );
}
