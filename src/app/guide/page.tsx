import { ESSAY_PROMPTS } from "@/lib/drafts";

const PRINCIPLES = [
  ["One post, one idea.", "If you need “and also”, it's two posts."],
  ["Write the one-sentence version first.", "If you can't, you're not ready."],
  ["Explain before you argue.", "Define every term the first time."],
  ["Concrete beats abstract.", "A number, a name, a place in every section."],
  ["Quote little, link everything.", "Credit ideas to their source."],
  ["Cut the first paragraph of the first draft.", "It's usually warm-up."],
  ["Read it aloud before publishing.", ""],
];

export default function GuidePage() {
  return (
    <div>
      <h1 className="title">How to write</h1>
      <ol className="mt-5 space-y-3">
        {PRINCIPLES.map(([rule, why], i) => (
          <li key={rule} className="card flex gap-4">
            <span className="font-serif text-2xl text-muted">{i + 1}</span>
            <p className="prose-serif"><strong>{rule}</strong> {why}</p>
          </li>
        ))}
      </ol>
      <h2 className="section">Two formats</h2>
      <div className="card prose-serif space-y-2">
        <p><strong>Daily note, 300 to 500 words.</strong> One idea, explained plainly, with one source.</p>
        <p><strong>Essay, 800 to 1,500 words.</strong> Five moves, then your sources:</p>
        <ol className="list-decimal space-y-1 pl-5">
          {ESSAY_PROMPTS.map((p) => <li key={p}>{p}</li>)}
          <li>Sources: links to everything used.</li>
        </ol>
      </div>
    </div>
  );
}
